import { getValidAccessToken } from './auth';
import { SPOTIFY_API_BASE } from './constants';

export interface SpotifyDevice {
  id: string;
  name: string;
  type: string;
  is_active: boolean;
  volume_percent: number | null;
}

export interface DevicesResponse {
  devices: SpotifyDevice[];
}

export async function getDevices(): Promise<SpotifyDevice[]> {
  const token = await getValidAccessToken();
  if (!token) throw new Error('Not logged in');

  try {
    const res = await fetch(`${SPOTIFY_API_BASE}/me/player/devices`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    console.log('devices response', res);
  if (res.status === 401) throw new Error('Session expired');
  if (!res.ok) throw new Error(`Devices failed: ${res.status}`);

  const data = (await res.json()) as DevicesResponse;
  console.log('devices', data);
  return data.devices ?? [];
  } catch (error) {
    console.error('error getting devices', error);
    throw new Error('Error getting devices');
  }
}

export async function transferPlayback(
  deviceId: string,
  play: boolean = true
): Promise<void> {
  const token = await getValidAccessToken();
  if (!token) throw new Error('Not logged in');

  const res = await fetch(`${SPOTIFY_API_BASE}/me/player`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ device_ids: [deviceId], play }),
  });

  if (res.status === 401) throw new Error('Session expired');
  if (res.status === 404) throw new Error('No active device / Premium required');
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Transfer failed: ${res.status} ${text}`);
  }
}
