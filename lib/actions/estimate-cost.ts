"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";
import { Location, Trip } from "@/app/generated/prisma";

interface TripWithLocations extends Trip {
  locations: Location[];
}

export async function estimateTripCost(trip: TripWithLocations) {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (!apiKey) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is not set");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const modelName = process.env.GENERATIVE_AI_MODEL || "gemini-2.5-flash";
  const model = genAI.getGenerativeModel({ model: modelName });

  const tripDays = Math.round(
    (trip.endDate.getTime() - trip.startDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  const locationsList = trip.locations
    .map((loc) => `- ${loc.locationTitle}`)
    .join("\n");

  const prompt = `You are a travel cost estimator. Based on the following trip information, provide a realistic cost estimation breakdown.

Trip Information:
- Title: ${trip.title}
- Description: ${trip.description}
- Duration: ${tripDays} days
- Locations: 
${locationsList}

Please provide:
1. Estimated accommodation cost (per night average)
2. Estimated transportation cost (excluding international flights cost)
3. Estimated food & dining cost (per day average)
4. Detailed activities & attractions cost: for this key produce an object with two fields:
   - \`perLocation\`: an array where each item is an object with \`location\` (string), \`amount\` (number), and optional \`notes\` (string) describing the activity examples
   - \`total\`: the numeric total activities cost (sum of perLocation amounts)
5. Miscellaneous/emergency fund (recommend 10-15% of total)
6. Total estimated cost range (min-max)

Give all costs in USD.

Format your response as JSON with these exact keys: accommodation, transportation, food, activities, miscellaneous, minTotal, maxTotal. The \`activities\` key must be an object with \`perLocation\` (array) and \`total\` (number). Provide numbers only (no currency symbols or commas).`;

  let responseText: string;
  try {
    const result = await model.generateContent(prompt);
    responseText = result.response.text();
  } catch (e: any) {
    const msg = e?.message || String(e);
    throw new Error(
      `Generative AI request failed for model '${modelName}': ${msg}. Ensure your API key has access to this model and that the model name is correct. You can set a different model via the GENERATIVE_AI_MODEL env var.`
    );
  }

  // Parse JSON from response
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Could not parse cost estimation from AI response");
  }

  const costEstimate = JSON.parse(jsonMatch[0]);

  // Normalize activities into structured form { total: number, perLocation: [{location, amount, notes}] }
  let activitiesStructured: { total: number; perLocation: { location: string; amount: number; notes?: string }[] } = {
    total: 0,
    perLocation: [],
  };

  try {
    const a = costEstimate.activities;
    if (typeof a === "object" && a !== null) {
      const perLocation = Array.isArray(a.perLocation)
        ? a.perLocation.map((item: any) => ({
            location: String(item.location || ""),
            amount: parseInt(item.amount ?? item.price ?? 0) || 0,
            notes: item.notes ? String(item.notes) : undefined,
          }))
        : [];

      const total = parseInt(a.total ?? 0) || perLocation.reduce((s: number, p: any) => s + (p.amount || 0), 0);
      activitiesStructured = { total, perLocation };
    } else if (typeof a === "number" || (typeof a === "string" && /^\d+$/.test(a))) {
      const total = parseInt(String(a));
      activitiesStructured = { total, perLocation: [] };
    }
  } catch (e) {
    // leave default empty structured activities on parse failure
  }

  return {
    accommodation: parseInt(costEstimate.accommodation),
    transportation: parseInt(costEstimate.transportation),
    food: parseInt(costEstimate.food),
    activities: activitiesStructured,
    miscellaneous: parseInt(costEstimate.miscellaneous),
    minTotal: parseInt(costEstimate.minTotal),
    maxTotal: parseInt(costEstimate.maxTotal),
    raw: responseText,
  };
}
