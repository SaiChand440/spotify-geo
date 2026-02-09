import { resolveCurrentPlace } from '@/src/places/resolver';
import { updatePlaceLastDeviceId } from '@/src/places/store';
import type { Place } from '@/src/places/types';
import {
  getDevices,
  getPlaybackState,
  seekToPosition,
  transferPlayback,
  type SpotifyDevice,
} from '@/src/spotify/api';

const SEEK_DELAY_MS = 400; // Wait for transfer to settle before seeking

const DEBOUNCE_MS = 8000;
const MIN_INTERVAL_MS = 1000; // Min interval between pipeline runs (e.g. for 1s auto-refresh)
let lastTransferAt = 0;
let lastPlaceId: string | null = null;
let lastPipelineRunAt = 0;
let pipelineInFlight = false;
let lastResolvedPlace: Place | null = null;
let lastResolvedDevice: SpotifyDevice | null = null;

function findDeviceForPlace(
  devices: SpotifyDevice[],
  place: Place
): SpotifyDevice | null {
  if (place.last_device_id) {
    const byId = devices.find((d) => d.id === place.last_device_id);
    if (byId) return byId;
  }
  return (
    devices.find(
      (d) =>
        d.name.trim().toLowerCase() === place.preferred_device_name.trim().toLowerCase()
    ) ?? null
  );
}

export async function runTransferPipeline(options?: {
  force?: boolean;
  play?: boolean;
}): Promise<{ place: Place | null; device: SpotifyDevice | null; transferred: boolean }> {
  const now = Date.now();
  if (pipelineInFlight) {
    return { place: lastResolvedPlace, device: lastResolvedDevice, transferred: false };
  }
  if (!options?.force && now - lastPipelineRunAt < MIN_INTERVAL_MS) {
    return { place: lastResolvedPlace, device: lastResolvedDevice, transferred: false };
  }
  pipelineInFlight = true;
  lastPipelineRunAt = now;
  const play = options?.play ?? true;
  try {
    const place = await resolveCurrentPlace();
    if (!place) {
      return { place: lastResolvedPlace, device: lastResolvedDevice, transferred: false };
    }
    lastResolvedPlace = place;
    const samePlace = lastPlaceId === place.id;
    const debounceOk = options?.force || !samePlace || now - lastTransferAt >= DEBOUNCE_MS;
    if (!debounceOk) {
      return { place, device: null, transferred: false };
    }

    let devices: SpotifyDevice[];
    try {
      devices = await getDevices();
    } catch {
      console.error('error getting devices');
      lastResolvedDevice = null;
      return { place, device: null, transferred: false };
    }

    const device = findDeviceForPlace(devices, place);
    if (!device) {
      console.error('no device found');
      lastResolvedDevice = null;
      return { place, device: null, transferred: false };
    }
    lastResolvedDevice = device;
    if (device.is_active) {
      lastPlaceId = place.id;
      lastTransferAt = now;
      return { place, device, transferred: false };
    }

    try {
      const playbackState = play ? await getPlaybackState().catch(() => null) : null;
      const progressMs = playbackState?.progress_ms ?? 0;
      const durationMs = playbackState?.item?.duration_ms;
      const captureTime = Date.now();

      await transferPlayback(device.id, play);
      await updatePlaceLastDeviceId(place.id, device.id);
      lastPlaceId = place.id;
      lastTransferAt = now;

      if (play && progressMs > 0) {
        setTimeout(async () => {
          const elapsed = Date.now() - captureTime;
          const targetMs = Math.min(
            progressMs + elapsed,
            durationMs ? durationMs - 500 : Infinity
          );
          try {
            await seekToPosition(targetMs);
          } catch (e) {
            console.warn('seek after transfer failed', e);
          }
        }, SEEK_DELAY_MS);
      }

      return { place, device, transferred: true };
    } catch {
      console.error('error transferring playback');
      return { place, device, transferred: false };
    }
  } finally {
    pipelineInFlight = false;
  }
}

export function resetTransferDebounce(): void {
  lastTransferAt = 0;
  lastPlaceId = null;
}
