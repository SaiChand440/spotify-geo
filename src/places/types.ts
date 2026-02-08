export interface Place {
  id: string;
  name: string;
  geofence_lat: number | null;
  geofence_lng: number | null;
  geofence_radius_m: number | null;
  wifi_ssid: string | null;
  preferred_device_name: string;
  last_device_id: string | null;
}

export const PLACES_STORAGE_KEY = 'spotify_autoshift_places';
