import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@/config/defaults';
import { buildWaterSlots, redistributeRemaining, summarizeHydration, totalWater } from '@/lib/hydration';
import { formatTime, parseTime } from '@/lib/time';
import type { WaterEntry } from '@/types';

const settings = DEFAULT_SETTINGS;

describe('distribution des 1,5 litre', () => {
  it('répartit six prises de 250 ml aux heures attendues', () => {
    const slots = buildWaterSlots(settings);
    expect(slots).toHaveLength(6);
    expect(slots.map((slot) => formatTime(slot.minutes))).toEqual([
      '09:15',
      '10:15',
      '11:15',
      '13:15',
      '14:15',
      '15:15',
    ]);
    expect(slots.every((slot) => slot.volumeMl === 250)).toBe(true);
  });

  it('atteint exactement l’objectif quotidien', () => {
    const total = buildWaterSlots(settings).reduce((sum, slot) => sum + slot.volumeMl, 0);
    expect(total).toBe(settings.waterGoalMl);
  });

  it('évite la pause déjeuner sauf réglage contraire', () => {
    const lunchStart = parseTime('12:00');
    const lunchEnd = parseTime('13:00');
    for (const slot of buildWaterSlots(settings)) {
      expect(slot.minutes >= lunchStart && slot.minutes < lunchEnd).toBe(false);
    }
    const withLunch = buildWaterSlots({ ...settings, hydrationDuringLunch: true });
    expect(withLunch.map((slot) => formatTime(slot.minutes))).toContain('12:15');
  });

  it('s’adapte à un autre objectif et à un autre verre', () => {
    const slots = buildWaterSlots({ ...settings, waterGoalMl: 2000, glassSizeMl: 500 });
    expect(slots).toHaveLength(4);
    expect(slots.reduce((sum, slot) => sum + slot.volumeMl, 0)).toBe(2000);
    expect(slots.every((slot) => slot.minutes <= parseTime('15:15'))).toBe(true);
  });

  it('resserre le rythme quand la journée est trop courte', () => {
    const slots = buildWaterSlots({ ...settings, dayStart: '09:00', dayEnd: '12:00', lunchStart: '12:00', lunchEnd: '12:00' });
    expect(slots).toHaveLength(6);
    expect(slots.at(-1)!.minutes).toBeLessThanOrEqual(parseTime('11:45'));
  });
});

describe('suivi de la consommation', () => {
  const entries: WaterEntry[] = [
    { id: 'a', ml: 250, at: 0 },
    { id: 'b', ml: 330, at: 1 },
  ];

  it('additionne les prises et calcule le restant', () => {
    expect(totalWater(entries)).toBe(580);
    const summary = summarizeHydration(settings, entries);
    expect(summary.remainingMl).toBe(920);
    expect(summary.reached).toBe(false);
    expect(summary.ratio).toBeCloseTo(580 / 1500, 5);
  });

  it('signale l’objectif atteint sans dépasser 100 %', () => {
    const summary = summarizeHydration(settings, [{ id: 'c', ml: 1800, at: 0 }]);
    expect(summary.reached).toBe(true);
    expect(summary.ratio).toBe(1);
    expect(summary.remainingMl).toBe(0);
  });
});

describe('report intelligent des prises manquées', () => {
  it('replanifie le volume restant sur le temps disponible', () => {
    const catchUp = redistributeRemaining(settings, 500, parseTime('13:00'));
    expect(catchUp.reduce((sum, slot) => sum + slot.volumeMl, 0)).toBe(1000);
    expect(catchUp.every((slot) => slot.minutes > parseTime('13:00'))).toBe(true);
    expect(catchUp.at(-1)!.minutes).toBeLessThanOrEqual(parseTime('15:15'));
  });

  it('ne propose rien lorsque l’objectif est atteint', () => {
    expect(redistributeRemaining(settings, 1500, parseTime('14:00'))).toEqual([]);
  });
});
