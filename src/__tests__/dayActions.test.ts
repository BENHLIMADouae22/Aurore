import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS as settings } from '@/config/defaults';
import { addFocusEntry, addMovementEntry, addWaterEntry, applyEventStatus, carryOverFast, removeWaterEntry } from '@/lib/dayActions';
import { totalWater } from '@/lib/hydration';
import { applySnooze, buildSchedule, getDueActions } from '@/lib/schedule';
import { createEmptyDay } from '@/storage/repository';

const at = (h: number, m = 0) => new Date(2026, 7, 24, h, m).getTime();
const empty = createEmptyDay('2026-08-24');

describe('actions du planning', () => {
  it('« Terminé » alimente le suivi une seule fois', () => {
    let day = applyEventStatus(empty, settings, 'water-1', 'done', at(9, 20));
    day = applyEventStatus(day, settings, 'water-1', 'done', at(9, 21));
    expect(totalWater(day.water)).toBe(250);
    day = applyEventStatus(day, settings, 'movement-1', 'done', at(9, 50));
    expect(day.movements).toHaveLength(1);
  });

  it('« Annuler » retire ce qui avait été ajouté', () => {
    const done = applyEventStatus(empty, settings, 'water-1', 'done', at(9, 20));
    const undone = applyEventStatus(done, settings, 'water-1', 'pending', at(9, 21));
    expect(undone.water).toEqual([]);
    expect(undone.events['water-1']?.status).toBe('pending');
  });

  it('reporte à partir de maintenant, pas de l’heure prévue', () => {
    const day = applyEventStatus(empty, settings, 'water-1', 'snoozed', at(14));
    const offset = day.events['water-1']!.snoozeMinutes;
    const entry = applySnooze(buildSchedule(settings), { 'water-1': offset }).find((item) => item.id === 'water-1')!;
    expect(entry.effectiveStart).toBe(14 * 60 + 5);
  });

  it('repropose une action reportée une fois l’échéance passée', () => {
    const day = applyEventStatus(empty, settings, 'water-1', 'snoozed', at(9, 15));
    const entries = applySnooze(buildSchedule(settings), { 'water-1': day.events['water-1']!.snoozeMinutes });
    expect(getDueActions(entries, 9 * 60 + 18, day.events).map((e) => e.id)).not.toContain('water-1');
    expect(getDueActions(entries, 9 * 60 + 20, day.events)[0]?.id).toBe('water-1');
  });
});

describe('suivi libre relié au planning', () => {
  it('une prise libre valide le rappel dû, et son retrait le rouvre', () => {
    const day = addWaterEntry(empty, settings, 250, at(9, 20));
    expect(day.events['water-1']?.status).toBe('done');
    const reverted = removeWaterEntry(day, day.water[0]!.id, at(9, 21));
    expect(reverted.water).toEqual([]);
    expect(reverted.events['water-1']?.status).toBe('pending');
  });

  it('un mouvement libre valide la micro-pause due', () => {
    expect(addMovementEntry(empty, settings, 'walk', 180, at(9, 55)).events['movement-1']?.status).toBe('done');
  });

  it('une session mesurée remplace le bloc coché à la main', () => {
    const manual = applyEventStatus(empty, settings, 'focus-1', 'done', at(9, 40));
    const day = addFocusEntry(manual, settings, { minutes: 50, taskId: null, endedAt: at(9, 52) });
    expect(day.focusLog).toHaveLength(1);
    expect(day.focusLog[0]).toMatchObject({ minutes: 50, eventId: 'focus-1' });
  });

  it('une session du soir ne valide aucun bloc', () => {
    const day = addFocusEntry(empty, settings, { minutes: 50, taskId: null, endedAt: at(19) });
    expect(day.focusLog).toHaveLength(1);
    expect(day.events).toEqual({});
  });
});

describe('jeûne au passage de minuit', () => {
  it('se poursuit le lendemain, sauf s’il est terminé', () => {
    const yesterday = { ...createEmptyDay('2026-08-23'), fastStartedAt: 42 };
    expect(carryOverFast(empty, yesterday).fastStartedAt).toBe(42);
    expect(carryOverFast(empty, { ...yesterday, fastEndedAt: 50 }).fastStartedAt).toBeNull();
    expect(carryOverFast({ ...empty, fastStartedAt: 42, fastEndedAt: 60 }, yesterday).fastEndedAt).toBe(60);
  });
});
