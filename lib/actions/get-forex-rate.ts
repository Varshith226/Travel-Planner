"use server";

export async function getForexRate(fromCurrency: string, toCurrency: string) {
  if (fromCurrency === toCurrency) {
    return { rate: 1, from: fromCurrency, to: toCurrency };
  }

  try {
    // Using exchangerate-api.com free tier (150 requests/month)
    const res = await fetch(
      `https://api.exchangerate-api.com/v4/latest/${fromCurrency}`,
      { next: { revalidate: 3600 } } // Cache for 1 hour
    );

    if (!res.ok) {
      throw new Error(`Failed to fetch forex rate: ${res.statusText}`);
    }

    const data = await res.json();
    const rate = data.rates[toCurrency];

    if (!rate) {
      throw new Error(`Exchange rate not found for ${toCurrency}`);
    }

    return { rate, from: fromCurrency, to: toCurrency };
  } catch (error) {
    console.error("Forex rate error:", error);
    throw error;
  }
}
