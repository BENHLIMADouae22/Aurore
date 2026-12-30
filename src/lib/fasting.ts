import type { DayRecord, Settings } from '@/types';
import { MINUTES_PER_DAY, clamp, formatTime, minutesOfDay, parseTime } from './time';

export type FastingPhase = 'fasting' | 'eating';

export interface FastingWindows {
  eatingStart: number;
  eatingEnd: number;
  eatingMinutes: number;
  fastingMinutes: number;
  label: string;
}

export interface FastingStatus {
  phase: FastingPhase;
  elapsedMinutes: number;
  totalMinutes: number;
  remainingMinutes: number;
  ratio: number;
  /** Heure de bascule vers l'autre phase, au format HH:MM. */
  switchesAt: string;
  manual: boolean;
}

/** Fenêtres du protocole 16/8 (par défaut 12:00–20:00 pour manger). */
export function getFastingWindows(settings: Settings): FastingWindows {
  const eatingStart = parseTime(settings.eatingStart);
  const eatingEnd = parseTime(settings.eatingEnd);
  const eatingMinutes = ((eatingEnd - eatingStart) % MINUTES_PER_DAY + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const fastingMinutes = MINUTES_PER_DAY - eatingMinutes;
  return {
    eatingStart,
    eatingEnd,
    eatingMinutes,
    fastingMinutes,
    label: `${Math.round(fastingMinutes / 60)}/${Math.round(eatingMinutes / 60)}`,
  };
}

function inEatingWindow(minute: number, windows: FastingWindows): boolean {
  const { eatingStart, eatingEnd } = windows;
  if (eatingStart === eatingEnd) return false;
  if (eatingStart < eatingEnd) return minute >= eatingStart && minute < eatingEnd;
  return minute >= eatingStart || minute < eatingEnd;
}

/**
 * État du jeûne à un instant donné.
 * Exemple : avec 12:00–20:00, à 04:00 le jeûne dure depuis 8 h sur 16 h.
 */
export function getFastingStatus(settings: Settings, now: Date, day?: DayRecord | null): FastingStatus {
  const windows = getFastingWindows(settings);
  const minute = minutesOfDay(now);

  if (day?.fastStartedAt && !day.fastEndedAt) {
    const elapsed = Math.max(0, (now.getTime() - day.fastStartedAt) / 60000);
    const total = windows.fastingMinutes;
    return {
      phase: 'fasting',
      elapsedMinutes: elapsed,
      totalMinutes: total,
      remainingMinutes: Math.max(0, total - elapsed),
      ratio: clamp(elapsed / total, 0, 1),
      switchesAt: formatTime(minutesOfDay(new Date(day.fastStartedAt)) + total),
      manual: true,
    };
  }

  if (inEatingWindow(minute, windows)) {
    const elapsed = ((minute - windows.eatingStart) % MINUTES_PER_DAY + MINUTES_PER_DAY) % MINUTES_PER_DAY;
    return {
      phase: 'eating',
      elapsedMinutes: elapsed,
      totalMinutes: windows.eatingMinutes,
      remainingMinutes: Math.max(0, windows.eatingMinutes - elapsed),
      ratio: clamp(elapsed / windows.eatingMinutes, 0, 1),
      switchesAt: formatTime(windows.eatingEnd),
      manual: false,
    };
  }

  const elapsed = ((minute - windows.eatingEnd) % MINUTES_PER_DAY + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return {
    phase: 'fasting',
    elapsedMinutes: elapsed,
    totalMinutes: windows.fastingMinutes,
    remainingMinutes: Math.max(0, windows.fastingMinutes - elapsed),
    ratio: clamp(elapsed / windows.fastingMinutes, 0, 1),
    switchesAt: formatTime(windows.eatingStart),
    manual: false,
  };
}

/** Un jour est « respecté » si aucun repas n'a été enregistré hors fenêtre. */
export function isFastingDayRespected(settings: Settings, day: DayRecord): boolean {
  const windows = getFastingWindows(settings);
  const meals = day.meals.filter((m) => m.eaten);
  if (meals.length === 0) return false;
  return meals.every((meal) => inEatingWindow(parseTime(meal.time), windows));
}
