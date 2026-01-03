"use client";

import { Location, Trip } from "@/app/generated/prisma";
import Image from "next/image";
import { Calendar, MapPin, Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { useId, useState, useMemo } from "react";
import dynamic from "next/dynamic";
const Map = dynamic(() => import("@/components/map"), { ssr: false });
import SortableItinerary from "./sortable-itinerary";
import CostEstimator from "./cost-estimator";

const COMMON_AIRPORTS = [
  { code: "BLR", name: "Bangalore, India" },
  { code: "DEL", name: "Delhi, India" },
  { code: "BOM", name: "Mumbai, India" },
  { code: "HYD", name: "Hyderabad, India" },
  { code: "MAA", name: "Chennai, India" },
  { code: "CCU", name: "Kolkata, India" },
  { code: "COK", name: "Kochi, India" },
  { code: "AMD", name: "Ahmedabad, India" },
  { code: "DXB", name: "Dubai, UAE" },
  { code: "AUH", name: "Abu Dhabi, UAE" },
  { code: "SIN", name: "Singapore" },
  { code: "BKK", name: "Bangkok, Thailand" },
  { code: "KUL", name: "Kuala Lumpur, Malaysia" },
  { code: "LHR", name: "London, UK" },
  { code: "CDG", name: "Paris, France" },
  { code: "FRA", name: "Frankfurt, Germany" },
  { code: "JFK", name: "New York, USA" },
  { code: "LAX", name: "Los Angeles, USA" },
  { code: "SFO", name: "San Francisco, USA" },
  { code: "HND", name: "Tokyo, Japan" },
  { code: "SYD", name: "Sydney, Australia" },
];

export type TripWithLocation = Trip & {
  locations: Location[];
};

interface TripDetailClientProps {
  trip: TripWithLocation;
}

export default function TripDetailClient({ trip }: TripDetailClientProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [flightFrom, setFlightFrom] = useState("");
  const [flightTo, setFlightTo] = useState("");
  const [flightDate, setFlightDate] = useState("");
  const [showFromSuggestions, setShowFromSuggestions] = useState(false);
  const [showToSuggestions, setShowToSuggestions] = useState(false);

  const fromSuggestions = useMemo(() => {
    if (!flightFrom.trim()) return [];
    return COMMON_AIRPORTS.filter((airport) =>
      airport.code.toLowerCase().includes(flightFrom.toLowerCase()) ||
      airport.name.toLowerCase().includes(flightFrom.toLowerCase())
    );
  }, [flightFrom]);

  const toSuggestions = useMemo(() => {
    if (!flightTo.trim()) return [];
    return COMMON_AIRPORTS.filter((airport) =>
      airport.code.toLowerCase().includes(flightTo.toLowerCase()) ||
      airport.name.toLowerCase().includes(flightTo.toLowerCase())
    );
  }, [flightTo]);

  const handleFlightSearch = () => {
    if (!flightFrom || !flightTo || !flightDate) {
      alert("Please fill in all fields");
      return;
    }
    const url = `https://www.skyscanner.co.in/transport/flights/${flightFrom}/${flightTo}/${flightDate}/`;
    window.open(url, "_blank");
  };

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {" "}
      {trip.imageUrl && (
        <div className="w-full h-72 md:h-96 overflow-hidden rounded-xl shadow-lg relative">
          {" "}
          <Image
            src={trip.imageUrl}
            alt={trip.title}
            className="object-cover"
            fill
            priority
          />
        </div>
      )}
      <div className="bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-6 shadow rounded-lg flex flex-col md:flex-row justify-between items-start md:items-center border border-purple-200">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-800">
            {" "}
            {trip.title}
          </h1>

          <div className="flex items-center text-slate-600 mt-2">
            <Calendar className="h-5 w-5 mr-2" />
            <span className="text-lg">
              {trip.startDate.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })} -{" "}
              {trip.endDate.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}
            </span>
          </div>
        </div>
        <div className="mt-4 md:mt-0">
          <Link href={`/trips/${trip.id}/itinerary/new`}>
            <Button>
              {" "}
              <Plus className="mr-2 h-5 w-5" /> Add Location
            </Button>
          </Link>
        </div>
      </div>
      <div className="bg-gradient-to-br from-blue-50 via-white to-pink-50 p-6 shadow rounded-lg border border-blue-200">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="overview" className="text-lg">
              Overview
            </TabsTrigger>
            <TabsTrigger value="itinerary" className="text-lg">
              Itinerary
            </TabsTrigger>
            <TabsTrigger value="map" className="text-lg">
              Map
            </TabsTrigger>
            <TabsTrigger value="budget" className="text-lg">
              Budget
            </TabsTrigger>
            <TabsTrigger value="flights" className="text-lg">
              Flights
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h2 className="text-2xl font-semibold mb-4 text-slate-800"> Trip Summary</h2>
                <div className="space-y-4">
                  <div className="flex items-start">
                    <Calendar className="h-6 w-6 mr-3 text-purple-500" />
                    <div>
                      <p className="font-medium text-slate-700"> Dates</p>
                      <p className="text-sm text-slate-600">
                        {trip.startDate.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })} -{" "}
                        {trip.endDate.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}
                        <br />
                        {`${Math.round(
                          (trip.endDate.getTime() - trip.startDate.getTime()) /
                            (1000 * 60 * 60 * 24)
                        )} days(s)`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <MapPin className="h-6 w-6 mr-3 text-pink-500" />
                    <div>
                      <p className="font-medium text-slate-700"> Destinations</p>
                      <p className="text-slate-600">
                        {" "}
                        {trip.locations.length}{" "}
                        {trip.locations.length === 1 ? "location" : "locations"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="h-72 rounded-lg overflow-hidden shadow border border-blue-200">
                {activeTab === "overview" && <Map key="map-overview" itineraries={trip.locations} />}
              </div>
              {trip.locations.length === 0 && (
                <div className="text-center p-4">
                  <p className="text-slate-600">Add locations to see them on the map.</p>
                  <Link href={`/trips/${trip.id}/itinerary/new`}>
                    <Button>
                      {" "}
                      <Plus className="mr-2 h-5 w-5" /> Add Location
                    </Button>
                  </Link>
                </div>
              )}

              <div>
                <p className="text-slate-700 leading-relaxed">
                  {trip.description}
                </p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="itinerary" className="space-y-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold text-slate-800"> Full Itinerary</h2>
            </div>

            {trip.locations.length === 0 ? (
              <div className="text-center p-4">
                <p className="text-slate-600">Add locations to see them on the itinerary.</p>
                <Link href={`/trips/${trip.id}/itinerary/new`}>
                  <Button>
                    {" "}
                    <Plus className="mr-2 h-5 w-5" /> Add Location
                  </Button>
                </Link>
              </div>
            ) : (
              <SortableItinerary locations={trip.locations} tripId={trip.id} />
            )}
          </TabsContent>

          <TabsContent value="map" className="space-y-6">
            <div className="h-72 rounded-lg overflow-hidden shadow border border-blue-200">
              {activeTab === "map" && <Map key="map-tab" itineraries={trip.locations} />}
            </div>
            {trip.locations.length === 0 && (
              <div className="text-center p-4">
                <p className="text-slate-600">Add locations to see them on the map.</p>
                <Link href={`/trips/${trip.id}/itinerary/new`}>
                  <Button>
                    {" "}
                    <Plus className="mr-2 h-5 w-5" /> Add Location
                  </Button>
                </Link>
              </div>
            )}
          </TabsContent>


          <TabsContent value="flights" className="space-y-6">
            <div className="bg-gradient-to-br from-blue-50 to-pink-50 p-6 rounded-lg border border-blue-200">
              <h2 className="text-2xl font-semibold mb-4 text-slate-800">Search Flights</h2>
              <div className="space-y-4">
                <div className="relative">
                  <label className="block text-sm font-medium text-slate-700 mb-1">From (Source)</label>
                  <input
                    type="text"
                    placeholder="e.g., BLR or Bangalore"
                    value={flightFrom}
                    onChange={(e) => {
                      setFlightFrom(e.target.value);
                      setShowFromSuggestions(true);
                    }}
                    onFocus={() => setShowFromSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowFromSuggestions(false), 200)}
                    className="w-full px-3 py-2 border border-purple-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  {showFromSuggestions && fromSuggestions.length > 0 && (
                    <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-purple-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                      {fromSuggestions.map((airport) => (
                        <button
                          key={airport.code}
                          onClick={() => {
                            setFlightFrom(airport.code);
                            setShowFromSuggestions(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-purple-50 focus:bg-purple-50 focus:outline-none text-slate-700"
                        >
                          <span className="font-medium">{airport.code}</span> - {airport.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="relative">
                  <label className="block text-sm font-medium text-slate-700 mb-1">To (Destination)</label>
                  <input
                    type="text"
                    placeholder="e.g., DXB or Dubai"
                    value={flightTo}
                    onChange={(e) => {
                      setFlightTo(e.target.value);
                      setShowToSuggestions(true);
                    }}
                    onFocus={() => setShowToSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowToSuggestions(false), 200)}
                    className="w-full px-3 py-2 border border-purple-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  {showToSuggestions && toSuggestions.length > 0 && (
                    <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-purple-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                      {toSuggestions.map((airport) => (
                        <button
                          key={airport.code}
                          onClick={() => {
                            setFlightTo(airport.code);
                            setShowToSuggestions(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-purple-50 focus:bg-purple-50 focus:outline-none text-slate-700"
                        >
                          <span className="font-medium">{airport.code}</span> - {airport.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={flightDate}
                    onChange={(e) => setFlightDate(e.target.value.replace(/-/g, ""))}
                    className="w-full px-3 py-2 border border-purple-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>
                <Button onClick={handleFlightSearch} className="w-full">
                  Search Flights on Skyscanner
                </Button>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="budget" className="space-y-6">
            <CostEstimator trip={trip} />
          </TabsContent>
        </Tabs>
      </div>
      <div className="text-center">
        <Link href={`/trips`}>
          <Button> Back to Trips</Button>
        </Link>
      </div>
    </div>
  );
}
