// Local mock database persisted in AsyncStorage.
// Used by the services while USE_MOCK is true; removed from the call path
// once the FastAPI backend is connected.
import { MOCK_DELAY_MS } from '../constants/config';
import { buildSeed, SEED_VERSION } from '../mockData';
import { getItem, setItem, STORAGE_KEYS } from '../utils/storage';
import { generateId } from '../utils/id';

let db = null;
let loading = null;

export const delay = (ms = MOCK_DELAY_MS) =>
  new Promise(resolve => setTimeout(resolve, ms));

async function load() {
  if (db) return db;
  if (!loading) {
    loading = (async () => {
      const version = await getItem(STORAGE_KEYS.DB_VERSION);
      const stored = version === SEED_VERSION ? await getItem(STORAGE_KEYS.DB) : null;
      db = stored || buildSeed();
      if (!stored) await persist();
      return db;
    })();
  }
  return loading;
}

async function persist() {
  await setItem(STORAGE_KEYS.DB, db);
  await setItem(STORAGE_KEYS.DB_VERSION, SEED_VERSION);
}

const clone = value => JSON.parse(JSON.stringify(value));

export async function list(collection, filterFn) {
  await delay();
  const data = (await load())[collection] || [];
  return clone(filterFn ? data.filter(filterFn) : data);
}

export async function getById(collection, id) {
  await delay();
  const item = ((await load())[collection] || []).find(x => x.id === id);
  if (!item) throw new Error('Record not found');
  return clone(item);
}

export async function insert(collection, record, prefix) {
  await delay();
  const data = await load();
  const item = { id: generateId(prefix || collection.slice(0, 3)), ...record };
  data[collection] = [item, ...(data[collection] || [])];
  await persist();
  return clone(item);
}

export async function update(collection, id, changes) {
  await delay();
  const data = await load();
  const index = (data[collection] || []).findIndex(x => x.id === id);
  if (index === -1) throw new Error('Record not found');
  data[collection][index] = { ...data[collection][index], ...changes };
  await persist();
  return clone(data[collection][index]);
}

export async function remove(collection, id) {
  await delay();
  const data = await load();
  data[collection] = (data[collection] || []).filter(x => x.id !== id);
  await persist();
  return true;
}

export async function getObject(key) {
  await delay();
  return clone((await load())[key]);
}

export async function setObject(key, value) {
  await delay();
  const data = await load();
  data[key] = { ...data[key], ...value };
  await persist();
  return clone(data[key]);
}

/** Restore the original demo data (used from settings). */
export async function resetDb() {
  db = buildSeed();
  loading = Promise.resolve(db);
  await persist();
}
