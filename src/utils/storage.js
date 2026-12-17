import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@physioclinic:';

export async function getItem(key, fallback = null) {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

export async function setItem(key, value) {
  await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export async function removeItem(key) {
  await AsyncStorage.removeItem(PREFIX + key);
}

/** Removes every key that starts with one of `prefixes` (without the app prefix). */
export async function removeByPrefix(prefixes) {
  const keys = await AsyncStorage.getAllKeys();
  const doomed = keys.filter(key => prefixes.some(prefix => key.startsWith(PREFIX + prefix)));
  if (doomed.length) await AsyncStorage.multiRemove(doomed);
  return doomed.length;
}

export const STORAGE_KEYS = {
  SESSION: 'session',
};
