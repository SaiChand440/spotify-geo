import Constants from 'expo-constants';

const SPOTIFY_CLIENT_ID =
  (Constants.expoConfig?.extra?.spotifyClientId as string) ??
  process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID ??
  '';

export const SPOTIFY_SCOPES =
  'user-read-playback-state user-modify-playback-state';
export const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
export const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
export const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

export function getSpotifyClientId(): string {
  return SPOTIFY_CLIENT_ID;
}
