interface GeocodeResult {
  country: string;
  formattedAddress: string;
}

export async function getCountryFromCoordinates(
  lat: number,
  lng: number
): Promise<GeocodeResult> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
  );

  if (!response.ok) {
    throw new Error(`Geocode API error: ${response.status}`);
  }

  const data = await response.json();

  const address = data.address || {};
  const country = address.country || "Unknown";
  const formattedAddress = data.display_name || "Unknown";

  return {
    country,
    formattedAddress,
  };
}
