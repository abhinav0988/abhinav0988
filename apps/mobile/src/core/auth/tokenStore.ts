import * as SecureStore from 'expo-secure-store';

/**
 * The session token lives only in the OS keystore (Android Keystore / iOS Keychain), never in
 * AsyncStorage, logs or query caches. It is device-only, so it is not restored from backups.
 */
const KEY = 'ps.session.v1';
const OPTIONS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

let cached: string | null | undefined;

export const tokenStore = {
  async get(): Promise<string | null> {
    if (cached !== undefined) return cached;
    try {
      cached = await SecureStore.getItemAsync(KEY, OPTIONS);
    } catch {
      // Keystore entries can become unreadable (e.g. after a device lock-screen reset); treat as signed out.
      cached = null;
    }
    return cached;
  },
  async set(token: string): Promise<void> {
    cached = token;
    await SecureStore.setItemAsync(KEY, token, OPTIONS);
  },
  async clear(): Promise<void> {
    cached = null;
    await SecureStore.deleteItemAsync(KEY, OPTIONS).catch(() => {});
  },
};
