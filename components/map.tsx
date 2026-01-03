"use client";

import { Location } from "@/app/generated/prisma";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useState, useRef } from "react";

interface MapProps {
  itineraries: Location[];
}

const defaultIcon = L.icon({
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  shadowSize: [41, 41],
});

L.Marker.prototype.options.icon = defaultIcon;

export default function Map({ itineraries }: MapProps) {
  const [isClient, setIsClient] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsClient(true);
    
    return () => {
      // Cleanup Leaflet instances on unmount
      if (containerRef.current) {
        const maps = (L as any)._leafletInstances;
        if (maps) {
          maps.forEach((map: any) => {
            try {
              map.remove();
            } catch (e) {
              // Ignore cleanup errors
            }
          });
        }
      }
    };
  }, []);

  if (!isClient) {
    return null;
  }

  const center: [number, number] =
    itineraries.length > 0
      ? [itineraries[0].lat, itineraries[0].lng]
      : [0, 0];

  return (
    <div ref={containerRef} style={{ width: "100%", height: "100%" }} suppressHydrationWarning>
      <MapContainer center={center} zoom={8} style={{ width: "100%", height: "100%" }} key={`map-${center[0]}-${center[1]}`}>
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        {itineraries.map((location, key) => (
          <Marker
            key={key}
            position={[location.lat, location.lng]}
            icon={defaultIcon}
          >
            <Popup>{location.locationTitle}</Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
