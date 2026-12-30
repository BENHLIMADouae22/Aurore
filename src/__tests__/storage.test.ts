import { beforeEach, describe, expect, it } from 'vitest';
import { IndexedDbAdapter } from '@/storage/indexeddb';
import { MemoryAdapter } from '@/storage/memory';
import {
  createEmptyDay,
  loadDay,
  loadSettings,
  loadTasks,
  loadTimer,
  mergeSettings,
  saveDay,
  saveSettings,
  saveTask,
  saveTimer,
  setStorageAdapter,
} from '@/storage/repository';
import { DEFAULT_SETTINGS } from '@/config/defaults';
import { createTimer, startTimer } from '@/lib/focus';
import type { StorageAdapter } from '@/storage/types';

describe('persistance des données', () => {
  const adapters: Array<[string, () => StorageAdapter]> = [
    ['mémoire', () => new MemoryAdapter()],
    ['IndexedDB', () => new IndexedDbAdapter()],
  ];

  for (const [name, factory] of adapters) {
    describe(`adaptateur ${name}`, () => {
      beforeEach(async () => {
        const adapter = factory();
        await adapter.init();
        for (const store of ['settings', 'days', 'tasks', 'meta'] as const) await adapter.clear(store);
        setStorageAdapter(adapter);
      });

      it('relit les réglages enregistrés', async () => {
        await saveSettings({ ...DEFAULT_SETTINGS, waterGoalMl: 2000, onboarded: true });
        const settings = await loadSettings();
        expect(settings.waterGoalMl).toBe(2000);
        expect(settings.onboarded).toBe(true);
      });

      it('relit la journée et ses prises d’eau', async () => {
        const day = createEmptyDay('2026-08-24');
        day.water.push({ id: 'w1', ml: 250, at: 1 });
        day.events['water-1'] = { status: 'done', snoozeMinutes: 0, updatedAt: 1 };
        await saveDay(day);
        const reloaded = await loadDay('2026-08-24');
        expect(reloaded.water).toHaveLength(1);
        expect(reloaded.events['water-1']?.status).toBe('done');
      });

      it('renvoie une journée vide pour une date inconnue', async () => {
        const day = await loadDay('2000-01-01');
        expect(day.water).toEqual([]);
        expect(day.meals).toEqual([]);
      });

      it('relit les tâches et le minuteur', async () => {
        await saveTask({ id: 't1', title: 'Relire le dossier', priority: 'high', plannedSessions: 2, doneSessions: 0, completed: false, createdAt: 1 });
        const tasks = await loadTasks();
        expect(tasks).toHaveLength(1);
        expect(tasks[0]?.title).toBe('Relire le dossier');

        const timer = startTimer(createTimer(DEFAULT_SETTINGS, 'focus'), 1000);
        await saveTimer(timer);
        const reloaded = await loadTimer();
        expect(reloaded?.status).toBe('running');
        expect(reloaded?.startedAt).toBe(1000);
      });
    });
  }
});

describe('fusion des réglages', () => {
  it('complète une configuration ancienne avec les valeurs par défaut', () => {
    const merged = mergeSettings({ waterGoalMl: 2000 } as never);
    expect(merged.waterGoalMl).toBe(2000);
    expect(merged.dayStart).toBe('09:00');
    expect(merged.notifications.water).toBe(true);
  });

  it('renvoie les valeurs par défaut si rien n’est stocké', () => {
    expect(mergeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
  });
});
