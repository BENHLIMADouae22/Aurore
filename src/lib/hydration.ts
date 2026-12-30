import type { Settings, WaterEntry } from '@/types';
import { clamp, isWithin, parseTime } from './time';

export interface WaterSlot {
  id: string;
  index: number;
  total: number;
  minutes: number;
  volumeMl: number;
}

const FIRST_OFFSET_MINUTES = 15;
const LAST_MARGIN_MINUTES = 15;

function collectSlots(first: number, last: number, step: number, count: number, skip: (m: number) => boolean): number[] {
  const slots: number[] = [];
  let cursor = first;
  let guard = 0;
  while (cursor <= last && slots.length < count && guard < 500) {
    guard += 1;
    if (!skip(cursor)) slots.push(cursor);
    cursor += step;
  }
  return slots;
}

/**
 * Répartit l'objectif d'eau sur la journée de travail.
 * Avec les réglages par défaut (09:00–15:30, déjeuner 12:00–13:00, 1,5 L, verre
 * de 250 ml) on obtient 09:15, 10:15, 11:15, 13:15, 14:15 et 15:15.
 */
export function buildWaterSlots(settings: Settings): WaterSlot[] {
  const goal = Math.max(100, settings.waterGoalMl);
  const glass = clamp(settings.glassSizeMl, 50, goal);
  const count = Math.max(1, Math.ceil(goal / glass));

  const dayStart = parseTime(settings.dayStart);
  const dayEnd = parseTime(settings.dayEnd);
  const lunchStart = parseTime(settings.lunchStart);
  const lunchEnd = parseTime(settings.lunchEnd);
  const skipLunch = (m: number) => !settings.hydrationDuringLunch && isWithin(m, lunchStart, lunchEnd);

  const first = dayStart + FIRST_OFFSET_MINUTES;
  const last = Math.max(first, dayEnd - LAST_MARGIN_MINUTES);

  let minutes: number[] = [];
  for (let step = 60; step >= 10; step -= 5) {
    const candidate = collectSlots(first, last, step, count, skipLunch);
    if (candidate.length === count) {
      minutes = candidate;
      break;
    }
  }
  if (minutes.length === 0) {
    // Journée trop courte pour l'objectif : on répartit au plus serré.
    const span = Math.max(1, last - first);
    const step = span / Math.max(1, count - 1);
    minutes = Array.from({ length: count }, (_, i) => Math.round(first + i * step));
  }

  const per = Math.max(50, Math.round(goal / count / 10) * 10);
  return minutes.map((m, i) => {
    const isLast = i === count - 1;
    const volume = isLast ? Math.max(50, goal - per * (count - 1)) : per;
    return { id: `water-${i + 1}`, index: i + 1, total: count, minutes: m, volumeMl: volume };
  });
}

export function totalWater(entries: WaterEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.ml, 0);
}

export interface HydrationSummary {
  consumedMl: number;
  goalMl: number;
  remainingMl: number;
  ratio: number;
  reached: boolean;
  glassesDone: number;
  glassesTotal: number;
}

export function summarizeHydration(settings: Settings, entries: WaterEntry[]): HydrationSummary {
  const consumedMl = totalWater(entries);
  const goalMl = settings.waterGoalMl;
  const slots = buildWaterSlots(settings);
  return {
    consumedMl,
    goalMl,
    remainingMl: Math.max(0, goalMl - consumedMl),
    ratio: goalMl === 0 ? 0 : clamp(consumedMl / goalMl, 0, 1),
    reached: consumedMl >= goalMl,
    glassesDone: Math.min(slots.length, Math.floor(consumedMl / Math.max(1, settings.glassSizeMl))),
    glassesTotal: slots.length,
  };
}

/**
 * Redistribue les prises manquées sur le temps restant, sans jamais dépasser
 * la fin de journée ni descendre sous 20 minutes d'écart.
 */
export function redistributeRemaining(
  settings: Settings,
  consumedMl: number,
  nowMinute: number,
): WaterSlot[] {
  const remaining = Math.max(0, settings.waterGoalMl - consumedMl);
  if (remaining === 0) return [];
  // Journée finie : proposer six verres d'affilée n'aurait pas de sens.
  if (nowMinute + 10 > parseTime(settings.dayEnd)) return [];

  const glass = clamp(settings.glassSizeMl, 50, settings.waterGoalMl);
  const count = Math.max(1, Math.ceil(remaining / glass));
  const dayEnd = parseTime(settings.dayEnd);
  const start = Math.max(nowMinute + 10, parseTime(settings.dayStart));
  const last = Math.max(start, dayEnd - LAST_MARGIN_MINUTES);
  const span = Math.max(0, last - start);
  const step = count > 1 ? Math.max(20, span / (count - 1)) : 0;

  const per = Math.max(50, Math.round(remaining / count / 10) * 10);
  return Array.from({ length: count }, (_, i) => {
    const isLast = i === count - 1;
    return {
      id: `catchup-${i + 1}`,
      index: i + 1,
      total: count,
      minutes: Math.round(Math.min(last, start + i * step)),
      volumeMl: isLast ? Math.max(50, remaining - per * (count - 1)) : per,
    };
  });
}
