import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@/config/defaults';
import { getFastingStatus, getFastingWindows, isFastingDayRespected } from '@/lib/fasting';
import { createEmptyDay } from '@/storage/repository';
import type { DayRecord } from '@/types';

const settings = DEFAULT_SETTINGS;
const at = (hours: number, minutes = 0) => new Date(2026, 7, 24, hours, minutes, 0);

describe('jeûne de 20:00 à 12:00', () => {
  it('compte seize heures de jeûne et huit heures de fenêtre', () => {
    const windows = getFastingWindows(settings);
    expect(windows.fastingMinutes).toBe(16 * 60);
    expect(windows.eatingMinutes).toBe(8 * 60);
    expect(windows.label).toBe('16/8');
  });

  it('démarre le jeûne à la fermeture de la fenêtre', () => {
    const status = getFastingStatus(settings, at(20, 0));
    expect(status.phase).toBe('fasting');
    expect(status.elapsedMinutes).toBe(0);
    expect(status.switchesAt).toBe('12:00');
  });

  it('est à la moitié du jeûne à 04:00', () => {
    const status = getFastingStatus(settings, at(4, 0));
    expect(status.phase).toBe('fasting');
    expect(status.elapsedMinutes).toBe(8 * 60);
    expect(status.ratio).toBeCloseTo(0.5, 5);
    expect(status.remainingMinutes).toBe(8 * 60);
  });

  it('passe la nuit sans casser le calcul au changement de jour', () => {
    expect(getFastingStatus(settings, at(23, 30)).elapsedMinutes).toBe(210);
    expect(getFastingStatus(settings, at(0, 30)).elapsedMinutes).toBe(270);
  });

  it('ouvre la fenêtre alimentaire à midi', () => {
    const status = getFastingStatus(settings, at(12, 30));
    expect(status.phase).toBe('eating');
    expect(status.elapsedMinutes).toBe(30);
    expect(status.switchesAt).toBe('20:00');
  });
});

describe('démarrage manuel', () => {
  it('prend le relais sur la fenêtre automatique', () => {
    const day: DayRecord = { ...createEmptyDay('2026-08-24'), fastStartedAt: at(14, 0).getTime() };
    const status = getFastingStatus(settings, at(18, 0), day);
    expect(status.manual).toBe(true);
    expect(status.phase).toBe('fasting');
    expect(status.elapsedMinutes).toBe(240);
  });
});

describe('jours respectés', () => {
  const withMeals = (times: string[]): DayRecord => ({
    ...createEmptyDay('2026-08-24'),
    meals: times.map((time, index) => ({
      id: String(index),
      slot: 'lunch' as const,
      name: 'Repas',
      time,
      foods: [],
      portion: '',
      notes: '',
      eaten: true,
    })),
  });

  it('valide un jour dont tous les repas sont dans la fenêtre', () => {
    expect(isFastingDayRespected(settings, withMeals(['12:30', '16:30', '19:15']))).toBe(true);
  });

  it('invalide un jour avec un repas après la fermeture', () => {
    expect(isFastingDayRespected(settings, withMeals(['12:30', '20:45']))).toBe(false);
  });

  it('n’invente pas un jour respecté sans aucun repas enregistré', () => {
    expect(isFastingDayRespected(settings, createEmptyDay('2026-08-24'))).toBe(false);
  });
});
