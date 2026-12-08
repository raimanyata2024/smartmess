import fs from "fs";
import path from "path";
import type { DB } from "./types";
import { buildSeed } from "./seed";
import { PHOTO_LIBRARY, matchPhoto } from "./image-library";

/** Where the JSON store lives: ./data locally, /tmp on Vercel. */
export const DATA_DIR = process.env.DATA_DIR || (process.env.VERCEL ? "/tmp/smartmess" : path.join(process.cwd(), "data"));
const FILE = path.join(DATA_DIR, "db.json");
const VERSION = 6;

const g = globalThis as unknown as {
  __smartmessDb?: DB;
  __smartmessRev?: number;
  __smartmessMemo?: Map<string, { rev: number; value: unknown }>;
  __smartmessAutoAt?: number;
};
const bump = () => {
  g.__smartmessRev = (g.__smartmessRev ?? 0) + 1;
};

function load(): DB {
  if (g.__smartmessDb) return g.__smartmessDb;
  let db: DB | undefined;
  try {
    if (fs.existsSync(FILE)) {
      db = JSON.parse(fs.readFileSync(FILE, "utf8")) as DB;
      if (db.version !== VERSION) db = undefined;
    }
  } catch {
    db = undefined;
  }
  if (!db) {
    db = buildSeed();
    persist(db);
  }
  if (fillMissingPhotos(db)) persist(db);
  g.__smartmessDb = db;
  return db;
}

/** Gives every dish without a photo the best library match (uploads first). Returns true if anything changed. */
export function fillMissingPhotos(db: DB): boolean {
  const photos = [...(db.photos ?? []), ...PHOTO_LIBRARY];
  let changed = false;
  for (const dish of db.dishes) {
    if (dish.image) continue;
    const m = matchPhoto(dish.name, photos);
    if (m) {
      dish.image = m.url;
      changed = true;
    }
  }
  return changed;
}

function persist(db: DB) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, FILE);
  } catch (e) {
    console.warn("[smartmess] could not persist data store:", (e as Error).message);
  }
}

/** Read-only snapshot of the store. */
export function db(): DB {
  return load();
}

/** Run a mutation and persist it. Node runs this synchronously, so writes never interleave. */
export function mutate<T>(fn: (db: DB) => T): T {
  const d = load();
  const out = fn(d);
  bump();
  persist(d);
  return out;
}

/**
 * Caches a value derived from the store (e.g. a lookup index) until the next mutation,
 * so hot paths do O(1) lookups instead of scanning every record on each request.
 */
export function memo<T>(key: string, build: (d: DB) => T): T {
  const cache = (g.__smartmessMemo ??= new Map());
  const rev = g.__smartmessRev ?? 0;
  const hit = cache.get(key);
  if (hit && hit.rev === rev) return hit.value as T;
  const value = build(load());
  cache.set(key, { rev, value });
  return value;
}

/** Replaces the store with freshly generated demo data. */
export function resetDb() {
  g.__smartmessDb = buildSeed();
  g.__smartmessAutoAt = undefined; // fresh data: let the next page load run automations immediately
  bump();
  persist(g.__smartmessDb);
}
