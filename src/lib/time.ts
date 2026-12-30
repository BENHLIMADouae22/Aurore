import type { DateKey, TimeString } from '@/types';

export const MINUTES_PER_DAY = 24 * 60;

/** Convertit "09:30" en 570 minutes depuis minuit. */
export function parseTime(value: TimeString): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) throw new Error(`Heure invalide : « ${value} ». Format attendu : HH:MM.`);
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) throw new Error(`Heure hors limites : « ${value} ».`);
  return hours * 60 + minutes;
}

export function isValidTime(value: unknown): value is TimeString {
  return typeof value === 'string' && /^([01]?\d|2[0-3]):[0-5]\d$/.test(value.trim());
}

/** Convertit 570 en "09:30". Gère les débordements au-delà de minuit. */
export function formatTime(totalMinutes: number): TimeString {
  const normalized = ((Math.round(totalMinutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

export function dateKey(date: Date = new Date()): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dateFromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function shiftDateKey(key: DateKey, days: number): DateKey {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + days);
  return dateKey(date);
}

/** Horodatage absolu d'une heure "HH:MM" pour un jour donné. */
export function timestampAt(day: Date, time: TimeString): number {
  const base = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  base.setMinutes(parseTime(time));
  return base.getTime();
}

/** "5 h 30", "50 min", "1 h". */
export function formatDuration(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${String(m).padStart(2, '0')}`;
}

/** "12:04" à partir d'un nombre de millisecondes (minuteur). */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** "dans 12 min", "dans 1 h 05", "maintenant". */
export function formatCountdown(minutes: number): string {
  if (minutes <= 0) return 'maintenant';
  if (minutes < 1) return 'dans moins d’une minute';
  return `dans ${formatDuration(minutes)}`;
}

const longDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const shortDateFormatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const weekdayFormatter = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });

export function formatLongDate(date: Date): string {
  return longDateFormatter.format(date);
}

export function formatShortDate(date: Date): string {
  return shortDateFormatter.format(date);
}

export function formatWeekday(date: Date): string {
  return weekdayFormatter.format(date).replace('.', '');
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function isWithin(minute: number, start: number, end: number): boolean {
  return minute >= start && minute < end;
}
