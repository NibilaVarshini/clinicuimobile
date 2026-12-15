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

export const STORAGE_KEYS = {
  SESSION: 'session',
};
