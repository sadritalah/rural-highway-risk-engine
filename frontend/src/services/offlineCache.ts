import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { DemoRoutePackageResponse } from '../types/api';

const DB_NAME = 'rural-highway-risk-db';
const DB_VERSION = 1;
const STORE_NAME = 'packages';
export const DEMO_PACKAGE_KEY = 'demo-route-v1';

export interface CachedPackageRecord {
  key: string;
  packageData: DemoRoutePackageResponse;
  downloadedAt: string; // ISO-8601 UTC timestamp of when the client cached it
}

interface RiskEngineDB extends DBSchema {
  packages: {
    key: string;
    value: CachedPackageRecord;
  };
}

let dbPromise: Promise<IDBPDatabase<RiskEngineDB>> | null = null;

function getDb(): Promise<IDBPDatabase<RiskEngineDB>> {
  if (!dbPromise) {
    dbPromise = openDB<RiskEngineDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveDemoRoutePackage(
  packageData: DemoRoutePackageResponse,
): Promise<CachedPackageRecord> {
  const db = await getDb();
  const record: CachedPackageRecord = {
    key: DEMO_PACKAGE_KEY,
    packageData,
    downloadedAt: new Date().toISOString(),
  };
  await db.put(STORE_NAME, record);
  return record;
}

export async function loadDemoRoutePackage(): Promise<CachedPackageRecord | null> {
  try {
    const db = await getDb();
    const record = await db.get(STORE_NAME, DEMO_PACKAGE_KEY);
    return record ?? null;
  } catch {
    return null;
  }
}

export async function clearDemoRoutePackage(): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_NAME, DEMO_PACKAGE_KEY);
}
