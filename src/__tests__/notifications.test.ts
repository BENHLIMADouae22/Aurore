import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@/config/defaults';
import { applySnooze, buildSchedule, getNextEvent } from '@/lib/schedule';
import { parseTime } from '@/lib/time';

const settings = DEFAULT_SETTINGS;

describe('report d’une notification', () => {
  it('décale l’heure effective de cinq minutes', () => {
    const schedule = buildSchedule(settings);
    const entries = applySnooze(schedule, { 'water-1': 5 });
    const water = entries.find((entry) => entry.id === 'water-1');
    expect(water?.start).toBe(parseTime('09:15'));
    expect(water?.effectiveStart).toBe(parseTime('09:20'));
  });

  it('cumule plusieurs reports successifs', () => {
    const entries = applySnooze(buildSchedule(settings), { 'water-1': 15 });
    expect(entries.find((entry) => entry.id === 'water-1')?.effectiveStart).toBe(parseTime('09:30'));
  });

  it('replace l’évènement reporté au bon endroit de la file', () => {
    const entries = applySnooze(buildSchedule(settings), { 'water-1': 5 });
    const starts = entries.map((entry) => entry.effectiveStart);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
  });

  it('propose l’évènement suivant après l’heure courante', () => {
    const entries = applySnooze(buildSchedule(settings), {});
    const next = getNextEvent(entries, parseTime('09:16'));
    expect(next?.effectiveStart).toBeGreaterThan(parseTime('09:16'));
  });

  it('ne renvoie plus rien après la fin de la journée', () => {
    const entries = applySnooze(buildSchedule(settings), {});
    expect(getNextEvent(entries, parseTime('23:00'))).toBeNull();
  });
});
