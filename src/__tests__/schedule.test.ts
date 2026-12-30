import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@/config/defaults';
import {
  buildBlocks,
  buildMovementSlots,
  buildSchedule,
  getDayProgress,
  getDayShape,
  getWorkSegments,
  isLunchTime,
  isWorkingTime,
} from '@/lib/schedule';
import { parseTime } from '@/lib/time';

const settings = DEFAULT_SETTINGS;

describe('calcul de la journée 09:00–15:30', () => {
  it('sépare présence totale, déjeuner et temps réellement disponible', () => {
    const shape = getDayShape(settings);
    expect(shape.totalMinutes).toBe(390); // 6 h 30
    expect(shape.lunchMinutes).toBe(60);
    expect(shape.workingMinutes).toBe(330); // 5 h 30
  });

  it('découpe la journée en deux segments autour du déjeuner', () => {
    expect(getWorkSegments(settings)).toEqual([
      [parseTime('09:00'), parseTime('12:00')],
      [parseTime('13:00'), parseTime('15:30')],
    ]);
  });

  it('ne fait déborder aucun bloc hors des bornes de la journée', () => {
    for (const block of buildBlocks(settings)) {
      expect(block.start).toBeGreaterThanOrEqual(parseTime('09:00'));
      expect(block.end).toBeLessThanOrEqual(parseTime('15:30'));
    }
  });
});

describe('exclusion du déjeuner 12:00–13:00', () => {
  it('ne programme aucune session de concentration pendant le déjeuner', () => {
    const lunchStart = parseTime('12:00');
    const lunchEnd = parseTime('13:00');
    const overlapping = buildBlocks(settings).filter(
      (block) => block.kind !== 'lunch' && block.start < lunchEnd && block.end > lunchStart,
    );
    expect(overlapping).toEqual([]);
  });

  it('ne place aucune micro-pause active pendant le déjeuner', () => {
    for (const slot of buildMovementSlots(settings)) {
      expect(isLunchTime(settings, slot)).toBe(false);
    }
  });

  it('reconnaît le déjeuner comme temps non travaillé', () => {
    expect(isWorkingTime(settings, parseTime('12:30'))).toBe(false);
    expect(isWorkingTime(settings, parseTime('11:30'))).toBe(true);
  });
});

describe('reprise du travail à 13:00', () => {
  it('démarre une session de concentration exactement à 13:00', () => {
    const afterLunch = buildBlocks(settings).filter((block) => block.start >= parseTime('13:00'));
    expect(afterLunch[0]?.kind).toBe('focus');
    expect(afterLunch[0]?.start).toBe(parseTime('13:00'));
  });

  it('ne compte pas le déjeuner dans la progression de la journée', () => {
    expect(getDayProgress(settings, parseTime('12:00')).done).toBe(180);
    expect(getDayProgress(settings, parseTime('13:00')).done).toBe(180);
    expect(getDayProgress(settings, parseTime('13:30')).done).toBe(210);
    expect(getDayProgress(settings, parseTime('15:30')).ratio).toBe(1);
  });
});

describe('chronologie complète', () => {
  it('est triée, ouvre à 09:00 et clôt le travail à 15:30', () => {
    const schedule = buildSchedule(settings);
    const starts = schedule.map((event) => event.start);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
    expect(schedule[0]?.id).toBe('day-start');

    const dayEnd = schedule.find((event) => event.kind === 'dayEnd');
    expect(dayEnd?.start).toBe(parseTime('15:30'));

    // Seuls les rappels liés aux repas peuvent tomber après la fin du travail.
    const afterWork = schedule.filter((event) => event.start > parseTime('15:30'));
    expect(afterWork.map((event) => event.kind)).toEqual(['eatingClosing']);
  });

  it('contient les évènements attendus du jour', () => {
    const kinds = new Set(buildSchedule(settings).map((event) => event.kind));
    expect(kinds).toContain('focus');
    expect(kinds).toContain('break');
    expect(kinds).toContain('lunch');
    expect(kinds).toContain('water');
    expect(kinds).toContain('movement');
    expect(kinds).toContain('eatingOpen');
  });
});
