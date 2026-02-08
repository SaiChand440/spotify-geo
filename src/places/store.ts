import AsyncStorage from '@react-native-async-storage/async-storage';
import { Place, PLACES_STORAGE_KEY } from './types';

export async function getAllPlaces(): Promise<Place[]> {
  const raw = await AsyncStorage.getItem(PLACES_STORAGE_KEY);
  if (!raw) return [];
  try {
    const list = JSON.parse(raw) as Place[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export async function getPlace(id: string): Promise<Place | null> {
  const places = await getAllPlaces();
  return places.find((p) => p.id === id) ?? null;
}

export async function savePlace(place: Place): Promise<void> {
  const places = await getAllPlaces();
  const idx = places.findIndex((p) => p.id === place.id);
  if (idx >= 0) places[idx] = place;
  else places.push(place);
  await AsyncStorage.setItem(PLACES_STORAGE_KEY, JSON.stringify(places));
}

export async function deletePlace(id: string): Promise<void> {
  const places = (await getAllPlaces()).filter((p) => p.id !== id);
  await AsyncStorage.setItem(PLACES_STORAGE_KEY, JSON.stringify(places));
}

export async function updatePlaceLastDeviceId(
  placeId: string,
  deviceId: string | null
): Promise<void> {
  const place = await getPlace(placeId);
  if (!place) return;
  place.last_device_id = deviceId;
  await savePlace(place);
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function createPlace(partial: Omit<Place, 'id' | 'last_device_id'>): Place {
  return {
    ...partial,
    id: generateId(),
    last_device_id: null,
  };
}
