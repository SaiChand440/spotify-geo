import * as Location from 'expo-location';

export interface Coords {
  latitude: number;
  longitude: number;
}

export async function requestLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function requestBackgroundLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestBackgroundPermissionsAsync();
  return status === 'granted';
}

export async function getLastKnownPosition(): Promise<Coords | null> {
  try {
    const loc = await Location.getLastKnownPositionAsync();
    console.log('last known position', loc);
    return loc ? { latitude: loc.coords.latitude, longitude: loc.coords.longitude } : null;
  } catch {
    return null;
  }
}

/** Higher accuracy for setting geofence centres (e.g. "Use current location"). */
export async function getCurrentPosition(options?: { highAccuracy?: boolean }): Promise<Coords | null> {
  const hasPermission = await requestLocationPermission();
  if (!hasPermission) return null;
  try {
    const loc = await Location.getCurrentPositionAsync({
      accuracy:
        options?.highAccuracy === true
          ? Location.Accuracy.High
          : Location.Accuracy.Balanced,
    });
    return { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
  } catch {
    return getLastKnownPosition();
  }
}
