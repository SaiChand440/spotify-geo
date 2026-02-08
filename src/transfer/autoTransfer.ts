import { resolveCurrentPlace } from '@/src/places/resolver';
import { updatePlaceLastDeviceId } from '@/src/places/store';
import type { Place } from '@/src/places/types';
import { getDevices, transferPlayback, type SpotifyDevice } from '@/src/spotify/api';

const DEBOUNCE_MS = 8000;
let lastTransferAt = 0;
let lastPlaceId: string | null = null;

function findDeviceForPlace(
  devices: SpotifyDevice[],
  place: Place
): SpotifyDevice | null {
  if (place.last_device_id) {
    const byId = devices.find((d) => d.id === place.last_device_id);
    if (byId) return byId;
  }
  const byName = devices.find(
    (d) =>
      d.name.trim().toLowerCase() === place.preferred_device_name.trim().toLowerCase()
  );
  return byName ?? null;
}

export async function runTransferPipeline(options?: {
  force?: boolean;
  play?: boolean;
}): Promise<{ place: Place | null; device: SpotifyDevice | null; transferred: boolean }> {
  console.log('running transfer pipeline');
  const play = options?.play ?? true;
  const place = await resolveCurrentPlace();
  if (!place) {
    console.log('no place found');
    return { place: null, device: null, transferred: false };
  }

  const now = Date.now();
  const samePlace = lastPlaceId === place.id;
  const debounceOk = options?.force || !samePlace || now - lastTransferAt >= DEBOUNCE_MS;
  if (!debounceOk) {
    return { place, device: null, transferred: false };
  }

  let devices: SpotifyDevice[];
  try {
    devices = await getDevices();
    console.log('devices', devices);
  } catch {
    console.error('error getting devices');
    return { place, device: null, transferred: false };
  }

  const device = findDeviceForPlace(devices, place);
  console.log('device', device);
  if (!device) {
    console.error('no device found');
    return { place, device: null, transferred: false };
  }
  if (device.is_active) {
    console.log('device is active');
    lastPlaceId = place.id;
    lastTransferAt = now;
    return { place, device, transferred: false };
  }

  try {
    await transferPlayback(device.id, play);
    await updatePlaceLastDeviceId(place.id, device.id);
    lastPlaceId = place.id;
    lastTransferAt = now;
    return { place, device, transferred: true };
  } catch {
    console.error('error transferring playback');
    return { place, device, transferred: false };
  }
}

export function resetTransferDebounce(): void {
  lastTransferAt = 0;
  lastPlaceId = null;
}
