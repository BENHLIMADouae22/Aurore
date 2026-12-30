import { DEFAULT_SETTINGS, LIMITS, SETTINGS_VERSION } from '@/config/defaults';
import type { DateKey, DayRecord, Settings, Task, TimerState } from '@/types';
import { clamp, isValidTime } from '@/lib/time';
import { IndexedDbAdapter } from './indexeddb';
import { MemoryAdapter } from './memory';
import type { StorageAdapter } from './types';

let adapter: StorageAdapter | null = null;

export function setStorageAdapter(next: StorageAdapter): void {
  adapter = next;
}

export function getStorageAdapter(): StorageAdapter {
  if (adapter) return adapter;
  const hasIndexedDb = typeof indexedDB !== 'undefined';
  adapter = hasIndexedDb ? new IndexedDbAdapter() : new MemoryAdapter();
  return adapter;
}

/** Bascule silencieuse vers la mémoire si la base locale est refusée (navigation privée). */
async function safe<T>(operation: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    console.warn('[aurore] stockage indisponible, repli en mémoire', error);
    if (!(adapter instanceof MemoryAdapter)) adapter = new MemoryAdapter();
    return fallback;
  }
}

export function createEmptyDay(date: DateKey): DayRecord {
  return {
    date,
    water: [],
    movements: [],
    focusLog: [],
    meals: [],
    events: {},
    fastStartedAt: null,
    fastEndedAt: null,
    weightKg: null,
    notes: '',
  };
}

const TIME_KEYS = ['dayStart', 'dayEnd', 'lunchStart', 'lunchEnd', 'eatingStart', 'eatingEnd'] as const;

/** Une valeur illisible (heure vide, nombre hors bornes) ne doit jamais bloquer l'ouverture. */
function sanitizeSettings(settings: Settings): Settings {
  const next = { ...settings };
  for (const key of TIME_KEYS) {
    if (!isValidTime(next[key])) next[key] = DEFAULT_SETTINGS[key];
  }
  for (const key of Object.keys(LIMITS) as Array<keyof typeof LIMITS>) {
    const [min, max] = LIMITS[key];
    next[key] = Number.isFinite(next[key]) ? clamp(next[key], min, max) : DEFAULT_SETTINGS[key];
  }
  return next;
}

export function mergeSettings(stored: Partial<Settings> | undefined): Settings {
  if (!stored) return { ...DEFAULT_SETTINGS };
  return sanitizeSettings({
    ...DEFAULT_SETTINGS,
    ...stored,
    version: SETTINGS_VERSION,
    notifications: { ...DEFAULT_SETTINGS.notifications, ...(stored.notifications ?? {}) },
  });
}

export async function loadSettings(): Promise<Settings> {
  return safe(async () => {
    const stored = await getStorageAdapter().get<Settings>('settings', 'current');
    return mergeSettings(stored);
  }, { ...DEFAULT_SETTINGS });
}

export async function saveSettings(settings: Settings): Promise<void> {
  await safe(() => getStorageAdapter().put('settings', 'current', settings), undefined);
}

export async function loadDay(date: DateKey): Promise<DayRecord> {
  return safe(async () => {
    const stored = await getStorageAdapter().get<DayRecord>('days', date);
    return stored ? { ...createEmptyDay(date), ...stored } : createEmptyDay(date);
  }, createEmptyDay(date));
}

export async function saveDay(day: DayRecord): Promise<void> {
  await safe(() => getStorageAdapter().put('days', day.date, day), undefined);
}

export async function loadAllDays(): Promise<DayRecord[]> {
  return safe(async () => {
    const days = await getStorageAdapter().getAll<DayRecord>('days');
    return days.sort((a, b) => a.date.localeCompare(b.date));
  }, []);
}

export async function loadTasks(): Promise<Task[]> {
  return safe(async () => {
    const tasks = await getStorageAdapter().getAll<Task>('tasks');
    return tasks.sort((a, b) => a.createdAt - b.createdAt);
  }, []);
}

export async function saveTask(task: Task): Promise<void> {
  await safe(() => getStorageAdapter().put('tasks', task.id, task), undefined);
}

export async function deleteTask(id: string): Promise<void> {
  await safe(() => getStorageAdapter().remove('tasks', id), undefined);
}

export async function loadTimer(): Promise<TimerState | undefined> {
  return safe(() => getStorageAdapter().get<TimerState>('meta', 'timer'), undefined);
}

export async function saveTimer(timer: TimerState): Promise<void> {
  await safe(() => getStorageAdapter().put('meta', 'timer', timer), undefined);
}

export async function loadFlag(key: string): Promise<boolean> {
  return safe(async () => (await getStorageAdapter().get<boolean>('meta', key)) === true, false);
}

export async function saveFlag(key: string, value: boolean): Promise<void> {
  await safe(() => getStorageAdapter().put('meta', key, value), undefined);
}

export async function clearAll(): Promise<void> {
  const storage = getStorageAdapter();
  await safe(async () => {
    await storage.clear('days');
    await storage.clear('tasks');
    await storage.clear('meta');
    await storage.clear('settings');
  }, undefined);
}

export async function exportAll(): Promise<string> {
  const [settings, days, tasks] = await Promise.all([loadSettings(), loadAllDays(), loadTasks()]);
  return JSON.stringify({ app: 'aurore', exportedAt: new Date().toISOString(), settings, days, tasks }, null, 2);
}
