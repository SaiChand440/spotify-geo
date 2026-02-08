const R = 6371000; // Earth radius in metres

/** Distance in metres between two points (haversine). */
export function distanceMeters(
  lat: number,
  lng: number,
  centerLat: number,
  centerLng: number
): number {
  const dLat = ((centerLat - lat) * Math.PI) / 180;
  const dLng = ((centerLng - lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat * Math.PI) / 180) *
      Math.cos((centerLat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/** Check if point (lat, lng) is inside a circle (geofence). */
export function isInsideGeofence(
  lat: number,
  lng: number,
  centerLat: number,
  centerLng: number,
  radiusM: number
): boolean {
  return distanceMeters(lat, lng, centerLat, centerLng) <= radiusM;
}
