Spotify AutoShift – Location-based device picker

Concept

Spotify’s API does not expose device location. So “proximity to device” is implemented as:





You define places (e.g. Home, Office) with either a geofence (lat, lng, radius) and/or a WiFi SSID.



You assign one Spotify Connect device per place (e.g. “Living Room speaker” → Home).



The app infers your current place from geofence and WiFi, then transfers playback to the device assigned to that place via the Spotify Web API.

flowchart LR
  subgraph inputs [Inputs]
    GPS[GPS / Geofence]
    WiFi[WiFi SSID]
  end
  subgraph app [App]
    Resolve[Resolve current place]
    Map[Place to device mapping]
    Transfer[Transfer Playback API]
  end
  subgraph spotify [Spotify]
    Devices[GET devices]
    Put[PUT me/player]
  end
  GPS --> Resolve
  WiFi --> Resolve
  Resolve --> Map
  Map --> Transfer
  Devices --> Map
  Transfer --> Put

Spotify API usage





Auth: Authorization Code with PKCE (no client secret; required for mobile).
Scopes: user-read-playback-state, user-modify-playback-state.



List devices: GET https://api.spotify.com/v1/me/player/devices → devices[] with id, name, type, is_active.



Transfer playback: PUT https://api.spotify.com/v1/me/player body { "device_ids": ["<id>"], "play": true }.
Only one device_id; Premium required.

Device IDs can change; refetch device list and match by device name (or stored id) when resolving which device to use for a place.

Recommended stack





React Native (Expo or bare) for one codebase (iOS + Android).



Location: expo-location (Expo) or react-native-geolocation — geofencing, “when inside place” checks.



WiFi SSID: react-native-network-info (getSSID()). On iOS: enable “Access WiFi Information” and add entitlement com.apple.developer.networking.wifi-info; location permission may be required.



Tokens: expo-secure-store or react-native-keychain for access + refresh token.



Local data: SQLite (e.g. expo-sqlite) or AsyncStorage for places and place → device mapping (store place id, preferred device name or last-known device id).

Data model (local)





Place: id, name, geofence_lat, geofence_lng, geofence_radius_m (nullable), wifi_ssid (nullable), preferred_device_name (Spotify device name) or last_device_id (optional cache).



No backend required if all of this lives on device.

Core logic





Resolve current place





Get current WiFi SSID. If it matches a place’s wifi_ssid, use that place (optionally prefer WiFi over geofence when both match).



Else get last known position; if inside a geofence (distance ≤ radius), use that place.



If none match, do not transfer (or optionally “leave on current device”).



Resolve device for place





Call GET /v1/me/player/devices. Find device by preferred_device_name (or by last_device_id if still in list). Update last_device_id cache if needed.



Transfer





If resolved device exists and is not is_active, call PUT /me/player with device_ids: [resolved.id] and play: true (or false to only transfer without starting).

When to run





Foreground: On app open; after returning from background; optional “Refresh” button.



Background: Use background location or geofence enter/exit so transfers happen when you arrive/leave.  





iOS: “Always” location + background modes (Location updates) and/or geofence monitoring (region monitoring).  



Android: Foreground service or background location permission + geofencing.
Battery impact: prefer geofence enter/exit over continuous high-accuracy GPS.

Implementation order





Project setup – React Native expo app, Spotify app in Dashboard, redirect URI for mobile (e.g. spotify-autoshift://callback).



Spotify auth – PKCE flow, token exchange, refresh, secure storage.



Spotify client – Thin wrapper: getDevices(), transferPlayback(deviceId, play).



Places CRUD – Add/edit/delete places (name, geofence optional, WiFi SSID optional), assign “preferred device name” (chosen from current getDevices() list).



Location + WiFi – Request permissions; get SSID; get last/current position; implement “current place” resolution (WiFi first, then geofence).



Transfer pipeline – On trigger (e.g. app focus, geofence event): resolve place → resolve device → transfer if needed. Add debouncing so rapid movement doesn’t flip devices repeatedly.



Background – Enable background location/geofence; call same transfer pipeline on enter/exit (and optionally on significant location change).



Polish – Error handling (e.g. no Premium, no devices), simple UI to see current place/device and manual override.

Caveats





Spotify policy: Non-commercial use; no altering content; no syncing with video; no broadcasting. Personal automation is typically fine.



Device list: Only devices that have recently been used / are “available” appear; e.g. a speaker that’s off may not show until it’s used again.



iOS WiFi: SSID is only available for the connected network and may require location permission and the WiFi entitlement.

Key files to add (suggested)





src/spotify/auth.ts – PKCE, token storage, refresh.



src/spotify/api.ts – getDevices(), transferPlayback().



src/location/geofence.ts – “Am I inside this place?”; geofence registration for background.



src/location/wifi.ts – Get current SSID (via react-native-network-info).



src/places/resolver.ts – Current place from WiFi + geofence.



src/places/store.ts – CRUD and place→device mapping (SQLite or AsyncStorage).



src/transfer/autoTransfer.ts – Orchestrate: resolve place → resolve device → transfer; debounce.



Screens: Login, Place list/edit, Device picker, Settings (permissions, background).

No backend is required; all state is on-device and Spotify is called from the app with the user’s token.