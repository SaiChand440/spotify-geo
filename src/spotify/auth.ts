import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';

import {
  getSpotifyClientId,
  SPOTIFY_AUTH_URL,
  SPOTIFY_SCOPES,
  SPOTIFY_TOKEN_URL,
} from './constants';

const REDIRECT_PATH = 'callback';
const KEY_ACCESS_TOKEN = 'spotify_access_token';
const KEY_REFRESH_TOKEN = 'spotify_refresh_token';
const KEY_EXPIRES_AT = 'spotify_expires_at';

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function generateCodeVerifier(): Promise<string> {
  const random = await Crypto.getRandomBytesAsync(32);
  return base64UrlEncode(random);
}

export async function generateCodeChallenge(verifier: string): Promise<string> {
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    verifier,
    { encoding: Crypto.CryptoEncoding.BASE64 }
  );
  return digest.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Stable URI for Spotify Dashboard. In Expo Go, createURL() returns exp://host/--/callback; we use custom scheme so you can register one URI. */
export function getRedirectUri(): string {
  const scheme = Constants.expoConfig?.scheme ?? 'spotify-autoshift';
  return `${scheme}://${REDIRECT_PATH}`;
}

export async function getAuthUrl(): Promise<{ url: string; codeVerifier: string }> {
  const clientId = getSpotifyClientId();
  if (!clientId) {
    throw new Error('Spotify Client ID not set. Set EXPO_PUBLIC_SPOTIFY_CLIENT_ID or extra.spotifyClientId in app.json.');
  }
  const codeVerifier = await generateCodeVerifier();
  const codeChallenge = await generateCodeChallenge(codeVerifier);
  const stateBytes = await Crypto.getRandomBytesAsync(16);
  const state = base64UrlEncode(stateBytes);
  await SecureStore.setItemAsync('spotify_code_verifier', codeVerifier);
  await SecureStore.setItemAsync('spotify_auth_state', state);

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: getRedirectUri(),
    scope: SPOTIFY_SCOPES,
    code_challenge_method: 'S256',
    code_challenge: codeChallenge,
    state,
  });
  return { url: `${SPOTIFY_AUTH_URL}?${params.toString()}`, codeVerifier };
}

export async function exchangeCodeForTokens(code: string): Promise<void> {
  const codeVerifier = await SecureStore.getItemAsync('spotify_code_verifier');
  if (!codeVerifier) throw new Error('No code verifier found');
  const clientId = getSpotifyClientId();
  const redirectUri = getRedirectUri();

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
    client_id: clientId,
  });

  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Token exchange failed: ${res.status} ${text}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };
  const expiresAt = Date.now() + data.expires_in * 1000;
  await SecureStore.setItemAsync(KEY_ACCESS_TOKEN, data.access_token);
  await SecureStore.setItemAsync(KEY_REFRESH_TOKEN, data.refresh_token);
  await SecureStore.setItemAsync(KEY_EXPIRES_AT, String(expiresAt));
  await SecureStore.deleteItemAsync('spotify_code_verifier');
  await SecureStore.deleteItemAsync('spotify_auth_state');
}

export async function getValidAccessToken(): Promise<string | null> {
  let accessToken = await SecureStore.getItemAsync(KEY_ACCESS_TOKEN);
  const expiresAt = await SecureStore.getItemAsync(KEY_EXPIRES_AT);
  const refreshToken = await SecureStore.getItemAsync(KEY_REFRESH_TOKEN);

  if (!accessToken) return null;
  if (expiresAt && Date.now() >= Number(expiresAt) - 60_000 && refreshToken) {
    accessToken = await refreshAccessToken(refreshToken);
  }
  return accessToken;
}

async function refreshAccessToken(refreshToken: string): Promise<string> {
  const clientId = getSpotifyClientId();
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: clientId,
  });

  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    await logout();
    throw new Error(`Refresh failed: ${res.status}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    expires_in: number;
    refresh_token?: string;
  };
  const expiresAt = Date.now() + data.expires_in * 1000;
  await SecureStore.setItemAsync(KEY_ACCESS_TOKEN, data.access_token);
  await SecureStore.setItemAsync(KEY_EXPIRES_AT, String(expiresAt));
  if (data.refresh_token) {
    await SecureStore.setItemAsync(KEY_REFRESH_TOKEN, data.refresh_token);
  }
  return data.access_token;
}

export async function logout(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY_ACCESS_TOKEN);
  await SecureStore.deleteItemAsync(KEY_REFRESH_TOKEN);
  await SecureStore.deleteItemAsync(KEY_EXPIRES_AT);
}

export async function launchAuth(): Promise<void> {
  const { url } = await getAuthUrl();
  console.log('url', getRedirectUri());
  await WebBrowser.openAuthSessionAsync(url, getRedirectUri(), {
    showInRecents: true,
  });
}
