import { isInsideGeofence, distanceMeters } from '@/src/location/geofence';
import { getLastKnownPosition } from '@/src/location/position';
import { getCurrentSSID } from '@/src/location/wifi';
import { getAllPlaces } from './store';
import type { Place } from './types';

/**
 * Resolve current place. When multiple places share the same WiFi (e.g. bedroom vs hall),
 * we use geofence to pick the room you're actually in. If overlapping geofences,
 * we pick the place whose center is closest to current position.
 */
export async function resolveCurrentPlace(): Promise<Place | null> {
  const places = await getAllPlaces();
  if (places.length === 0) return null;

  const [ssid, coords] = await Promise.all([getCurrentSSID(), getLastKnownPosition()]);

  if (coords) {
    const withGeofence = places.filter(
      (p) =>
        p.geofence_lat != null &&
        p.geofence_lng != null &&
        p.geofence_radius_m != null &&
        p.geofence_radius_m > 0
    );
    const containing = withGeofence.filter((p) =>
      isInsideGeofence(
        coords.latitude,
        coords.longitude,
        p.geofence_lat!,
        p.geofence_lng!,
        p.geofence_radius_m!
      )
    );
    if (containing.length === 1) return containing[0];
    if (containing.length > 1) {
      const first = containing[0];
      const closest = containing.reduce(
        (best, p) => {
          const d = distanceMeters(
            coords.latitude,
            coords.longitude,
            p.geofence_lat!,
            p.geofence_lng!
          );
          return d < best.d ? { place: p, d } : best;
        },
        {
          place: first,
          d: distanceMeters(
            coords.latitude,
            coords.longitude,
            first.geofence_lat!,
            first.geofence_lng!
          ),
        }
      );
      return closest.place;
    }
  }

  // No geofence match: use WiFi if available
  if (ssid) {
    const byWifi = places.find(
      (p) => p.wifi_ssid && p.wifi_ssid.trim().toLowerCase() === ssid.trim().toLowerCase()
    );
    if (byWifi) return byWifi;
  }

  return null;
}
