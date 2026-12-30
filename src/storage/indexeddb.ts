import { STORE_NAMES, StorageError, type StorageAdapter, type StoreName } from './types';

const DB_NAME = 'aurore';
const DB_VERSION = 1;

function promisify<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new StorageError('Opération IndexedDB refusée', request.error));
  });
}

export class IndexedDbAdapter implements StorageAdapter {
  readonly name = 'indexeddb';
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    if (this.db) return;
    this.db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const store of STORE_NAMES) {
          if (!db.objectStoreNames.contains(store)) db.createObjectStore(store);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new StorageError('Base locale inaccessible', request.error));
      request.onblocked = () => reject(new StorageError('Base locale bloquée par un autre onglet'));
    });
  }

  private tx(store: StoreName, mode: IDBTransactionMode): IDBObjectStore {
    if (!this.db) throw new StorageError('Base locale non initialisée');
    return this.db.transaction(store, mode).objectStore(store);
  }

  async get<T>(store: StoreName, key: string): Promise<T | undefined> {
    await this.init();
    return promisify(this.tx(store, 'readonly').get(key) as IDBRequest<T | undefined>);
  }

  async getAll<T>(store: StoreName): Promise<T[]> {
    await this.init();
    return promisify(this.tx(store, 'readonly').getAll() as IDBRequest<T[]>);
  }

  async put<T>(store: StoreName, key: string, value: T): Promise<void> {
    await this.init();
    await promisify(this.tx(store, 'readwrite').put(value as unknown as object, key));
  }

  async remove(store: StoreName, key: string): Promise<void> {
    await this.init();
    await promisify(this.tx(store, 'readwrite').delete(key));
  }

  async clear(store: StoreName): Promise<void> {
    await this.init();
    await promisify(this.tx(store, 'readwrite').clear());
  }
}
