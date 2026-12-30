export type StoreName = 'settings' | 'days' | 'tasks' | 'meta';

export const STORE_NAMES: StoreName[] = ['settings', 'days', 'tasks', 'meta'];

/**
 * Couche de stockage abstraite. L'implémentation locale (IndexedDB) peut être
 * remplacée plus tard par une synchronisation distante (Supabase, etc.) sans
 * toucher au reste de l'application.
 */
export interface StorageAdapter {
  readonly name: string;
  init(): Promise<void>;
  get<T>(store: StoreName, key: string): Promise<T | undefined>;
  getAll<T>(store: StoreName): Promise<T[]>;
  put<T>(store: StoreName, key: string, value: T): Promise<void>;
  remove(store: StoreName, key: string): Promise<void>;
  clear(store: StoreName): Promise<void>;
}

export class StorageError extends Error {
  readonly detail: unknown;

  constructor(message: string, detail?: unknown) {
    super(message);
    this.name = 'StorageError';
    this.detail = detail;
  }
}
