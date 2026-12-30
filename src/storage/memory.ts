import { STORE_NAMES, type StorageAdapter, type StoreName } from './types';

/** Repli en mémoire : tests, navigation privée, IndexedDB indisponible. */
export class MemoryAdapter implements StorageAdapter {
  readonly name = 'memory';
  private data = new Map<StoreName, Map<string, unknown>>();

  constructor() {
    for (const store of STORE_NAMES) this.data.set(store, new Map());
  }

  private bucket(store: StoreName): Map<string, unknown> {
    let bucket = this.data.get(store);
    if (!bucket) {
      bucket = new Map();
      this.data.set(store, bucket);
    }
    return bucket;
  }

  async init(): Promise<void> {
    /* rien à préparer */
  }

  async get<T>(store: StoreName, key: string): Promise<T | undefined> {
    return this.bucket(store).get(key) as T | undefined;
  }

  async getAll<T>(store: StoreName): Promise<T[]> {
    return Array.from(this.bucket(store).values()) as T[];
  }

  async put<T>(store: StoreName, key: string, value: T): Promise<void> {
    this.bucket(store).set(key, structuredClone(value));
  }

  async remove(store: StoreName, key: string): Promise<void> {
    this.bucket(store).delete(key);
  }

  async clear(store: StoreName): Promise<void> {
    this.bucket(store).clear();
  }
}
