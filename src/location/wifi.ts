/**
 * Get current WiFi SSID. On iOS requires "Access WiFi Information" capability
 * and location permission. May return null if unavailable or not permitted.
 */
export async function getCurrentSSID(): Promise<string | null> {
  try {
    const { NetworkInfo } = await import('react-native-network-info');
    const ssid = await NetworkInfo.getSSID();
    console.log("ssid", ssid);
    return ssid && ssid !== 'Unknown' ? ssid : null;
  } catch (error) {
    console.error('error getting current SSID', error);
    return null;
  }
}
