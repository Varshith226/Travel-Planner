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
      <Card className="relative border border-purple-200">
        <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">Cost Estimator</CardHeader>
        <CardContent className="bg-blue-50">
          <p className="text-slate-600 mb-4">Get an AI-powered cost estimation for your trip</p>
          <Button onClick={handleEstimate} disabled={loading} className="w-full bg-gradient-to-r from-purple-400 to-pink-400 hover:from-purple-500 hover:to-pink-500 text-white">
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
                <Loader className="h-10 w-10 animate-spin text-purple-600" />
                <p className="text-sm text-slate-700">Estimating costs…</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-purple-200">
      <CardHeader className="flex flex-row items-center justify-between bg-gradient-to-r from-purple-50 to-pink-50">
        <span className="text-slate-800 font-semibold">Cost Estimation</span>
        <Button
          onClick={() => setEstimate(null)}
          variant="outline"
          size="sm"
          className="border-purple-300 text-purple-700 hover:bg-purple-50"
        >
          Reset
        </Button>
      </CardHeader>
      <CardContent className="bg-gradient-to-br from-blue-50 via-white to-pink-50 pt-6">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="border border-purple-200 rounded-lg p-3 bg-purple-50">
              <p className="text-xs font-medium text-purple-700 uppercase">Accommodation</p>
              <p className="text-lg font-bold text-purple-900">
                ${estimate.accommodation}
              </p>
            </div>
            <div className="border border-blue-200 rounded-lg p-3 bg-blue-50">
              <p className="text-xs font-medium text-blue-700 uppercase">Transportation</p>
              <p className="text-lg font-bold text-blue-900">
                ${estimate.transportation}
              </p>
            </div>
            <div className="border border-pink-200 rounded-lg p-3 bg-pink-50">
              <p className="text-xs font-medium text-pink-700 uppercase">Food & Dining</p>
              <p className="text-lg font-bold text-pink-900">
                ${estimate.food}
              </p>
            </div>
            <div className="border border-green-200 rounded-lg p-3 bg-green-50">
              <p className="text-xs font-medium text-green-700 uppercase">Activities (total)</p>
              <p className="text-lg font-bold text-green-900">
                ${estimate.activities.total}
              </p>
            </div>
            <div className="border border-yellow-200 rounded-lg p-3 col-span-2 bg-yellow-50">
              <p className="text-xs font-medium text-yellow-700 uppercase">Miscellaneous (10-15%)</p>
              <p className="text-lg font-bold text-yellow-900">
                ${estimate.miscellaneous}
              </p>
            </div>
          </div>

          {estimate.activities.perLocation.length > 0 && (
            <div className="border border-purple-200 rounded-lg p-4 bg-purple-50 col-span-2">
              <p className="text-xs font-medium text-purple-700 uppercase mb-3">Activities Breakdown (per location)</p>
              <ul className="space-y-2">
                {estimate.activities.perLocation.map((p, i) => (
                  <li key={i} className="flex justify-between items-start bg-white p-3 rounded border border-purple-100">
                    <div className="pr-4">
                      <p className="font-medium text-slate-800">{p.location}</p>
                      {p.notes && <p className="text-sm text-slate-600">{p.notes}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-purple-700">${p.amount}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t border-purple-200 pt-4 mt-4">
            <p className="text-sm text-slate-700 mb-2 font-medium">Estimated Total Cost Range:</p>
            <div className="bg-gradient-to-r from-purple-100 to-pink-100 border border-purple-200 rounded-lg p-4">
              <p className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                ${estimate.minTotal.toLocaleString()} - ${estimate.maxTotal.toLocaleString()}
              </p>
            </div>
          </div>

          <Button onClick={() => setEstimate(null)} variant="outline" className="w-full border-purple-300 text-purple-700 hover:bg-purple-50">
            Get New Estimate
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
