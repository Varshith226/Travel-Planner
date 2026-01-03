"use client";

import { useTransition, useState, useCallback } from "react";
import { Button } from "./ui/button";
import { addLocation } from "@/lib/actions/add-location";
import { debounce } from "lodash";

interface Suggestion {
  display_name: string;
  lat: string;
  lon: string;
}

export default function NewLocationClient({ tripId }: { tripId: string }) {
  const [isPending, startTransation] = useTransition();
  const [day, setDay] = useState(1);
  const [address, setAddress] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchSuggestions = useCallback(
    debounce(async (query: string) => {
      if (query.length < 2) {
        setSuggestions([]);
        return;
      }

      setLoading(true);
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            query
          )}&limit=5`
        );
        const data = await response.json();
        setSuggestions(data || []);
        setShowSuggestions(true);
      } catch (error) {
        console.error("Error fetching suggestions:", error);
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 300),
    []
  );

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setAddress(value);
    fetchSuggestions(value);
  };

  const selectSuggestion = (suggestion: Suggestion) => {
    setAddress(suggestion.display_name);
    setSuggestions([]);
    setShowSuggestions(false);
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
      <div className="w-full max-w-md mx-auto">
        <div className="bg-white p-8 shadow-lg rounded-lg border border-purple-200">
          <h1 className="text-3xl font-bold text-center mb-6 text-slate-800">
            {" "}
            Add New Location
          </h1>

          <form
            className="space-y-6"
            action={(formData: FormData) => {
              formData.append("day", day.toString());
              startTransation(() => {
                addLocation(formData, tripId);
              });
            }}
          >
            <div className="relative">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                {" "}
                Address
              </label>
              <input
                name="address"
                type="text"
                required
                value={address}
                onChange={handleAddressChange}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                className="w-full border border-purple-200 px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white text-slate-700"
                placeholder="Search for a location..."
              />
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-purple-200 rounded-md shadow-lg z-10 max-h-60 overflow-y-auto">
                  {loading ? (
                    <div className="p-3 text-center text-slate-600">Loading...</div>
                  ) : (
                    suggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => selectSuggestion(suggestion)}
                        className="w-full text-left px-4 py-2 hover:bg-purple-50 transition-colors border-b last:border-b-0"
                      >
                        <div className="font-medium text-sm text-slate-800">
                          {suggestion.display_name.split(",")[0]}
                        </div>
                        <div className="text-xs text-slate-600 truncate">
                          {suggestion.display_name}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                {" "}
                Day
              </label>
              <input
                name="dayInput"
                type="number"
                min="1"
                value={day}
                onChange={(e) => setDay(parseInt(e.target.value) || 1)}
                className="w-full border border-purple-200 px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white text-slate-700"
              />
            </div>
            <Button type="submit" className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
              {isPending ? "Adding..." : "Add Location"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
