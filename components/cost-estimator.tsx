"use client";

import { Trip, Location } from "@/app/generated/prisma";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader } from "./ui/card";
import { estimateTripCost } from "@/lib/actions/estimate-cost";
import { useState } from "react";
import { DollarSign, Loader } from "lucide-react";

interface TripWithLocations extends Trip {
  locations: Location[];
}

interface CostEstimate {
  accommodation: number;
  transportation: number;
  food: number;
  activities: {
    total: number;
    perLocation: { location: string; amount: number; notes?: string }[];
  };
  miscellaneous: number;
  minTotal: number;
  maxTotal: number;
}

export default function CostEstimator({ trip }: { trip: TripWithLocations }) {
  const [estimate, setEstimate] = useState<CostEstimate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEstimate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await estimateTripCost(trip);
      setEstimate(result as CostEstimate);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to estimate cost");
    } finally {
      setLoading(false);
    }
  };

  if (!estimate) {
    return (
      <Card className="relative">
        <CardHeader>Cost Estimator</CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">Get an AI-powered cost estimation for your trip</p>
          <Button onClick={handleEstimate} disabled={loading} className="w-full">
            {loading ? (
              <>
                <Loader className="mr-2 h-4 w-4 animate-spin" />
                Calculating...
              </>
            ) : (
              <>
                <DollarSign className="mr-2 h-4 w-4" />
                Estimate Trip Cost
              </>
            )}
          </Button>

          {error && (
            <div role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-3">
              <p className="text-sm font-semibold text-red-700">Estimate failed</p>
              <p className="text-sm text-red-600 mt-1">{error}</p>
              <div className="mt-3 flex gap-2">
                <Button onClick={handleEstimate} variant="ghost">Retry</Button>
                <Button onClick={() => setError(null)} variant="outline">Dismiss</Button>
              </div>
            </div>
          )}

          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60">
              <div className="flex flex-col items-center gap-2">
                <Loader className="h-10 w-10 animate-spin text-gray-700" />
                <p className="text-sm text-gray-700">Estimating costs…</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <span>Cost Estimation</span>
        <Button
          onClick={() => setEstimate(null)}
          variant="outline"
          size="sm"
        >
          Reset
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="border rounded-lg p-3">
              <p className="text-xs font-medium text-gray-500 uppercase">Accommodation</p>
              <p className="text-lg font-bold text-gray-900">
                ${estimate.accommodation}
              </p>
            </div>
            <div className="border rounded-lg p-3">
              <p className="text-xs font-medium text-gray-500 uppercase">Transportation</p>
              <p className="text-lg font-bold text-gray-900">
                ${estimate.transportation}
              </p>
            </div>
            <div className="border rounded-lg p-3">
              <p className="text-xs font-medium text-gray-500 uppercase">Food & Dining</p>
              <p className="text-lg font-bold text-gray-900">
                ${estimate.food}
              </p>
            </div>
            <div className="border rounded-lg p-3">
              <p className="text-xs font-medium text-gray-500 uppercase">Activities (total)</p>
              <p className="text-lg font-bold text-gray-900">
                ${estimate.activities.total}
              </p>
            </div>
            <div className="border rounded-lg p-3 col-span-2">
              <p className="text-xs font-medium text-gray-500 uppercase">Miscellaneous (10-15%)</p>
              <p className="text-lg font-bold text-gray-900">
                ${estimate.miscellaneous}
              </p>
            </div>
          </div>

          {estimate.activities.perLocation.length > 0 && (
            <div className="border rounded-lg p-3 col-span-2">
              <p className="text-xs font-medium text-gray-500 uppercase mb-2">Activities Breakdown (per location)</p>
              <ul className="space-y-2">
                {estimate.activities.perLocation.map((p, i) => (
                  <li key={i} className="flex justify-between items-start">
                    <div className="pr-4">
                      <p className="font-medium">{p.location}</p>
                      {p.notes && <p className="text-sm text-gray-500">{p.notes}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-bold">${p.amount}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t pt-4 mt-4">
            <p className="text-sm text-gray-600 mb-2">Estimated Total Cost Range:</p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-2xl font-bold text-blue-900">
                ${estimate.minTotal.toLocaleString()} - ${estimate.maxTotal.toLocaleString()}
              </p>
            </div>
          </div>

          <Button onClick={() => setEstimate(null)} variant="outline" className="w-full">
            Get New Estimate
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
