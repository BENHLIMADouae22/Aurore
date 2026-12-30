import type { DayRecord, EventState, EventStatus, FocusLogEntry, Settings } from '@/types';
import { suggestMovement } from '@/data/movements';
import { createId } from './id';
import { buildSchedule, type ScheduleEvent } from './schedule';
import { MINUTES_PER_DAY, dateFromKey, minutesOfDay } from './time';

/**
 * Transitions de la journée. Une action « Terminé » a toujours le même effet,
 * qu'elle vienne du tableau de bord, du planning, d'une bannière, du compagnon
 * ou d'une notification système : elle change le statut ET alimente le suivi.
 */

export const DEFAULT_SNOOZE_MINUTES = 5;
/** Une prise libre valide un rappel d'eau prévu au plus tard dans ce délai. */
const EARLY_WATER_MINUTES = 15;

function withEvent(day: DayRecord, id: string, status: EventStatus, snoozeMinutes: number, now: number): DayRecord {
  const next: EventState = { status, snoozeMinutes, updatedAt: now };
  return { ...day, events: { ...day.events, [id]: next } };
}

function isOpen(day: DayRecord, id: string): boolean {
  const status = day.events[id]?.status ?? 'pending';
  return status === 'pending' || status === 'snoozed';
}

function effectiveStart(day: DayRecord, event: ScheduleEvent): number {
  return event.start + (day.events[event.id]?.snoozeMinutes ?? 0);
}

/** Dernier évènement encore ouvert du type demandé, déjà dû (ou presque). */
function latestDue(day: DayRecord, settings: Settings, kind: ScheduleEvent['kind'], minute: number): ScheduleEvent | null {
  const due = buildSchedule(settings).filter(
    (event) => event.kind === kind && isOpen(day, event.id) && effectiveStart(day, event) <= minute,
  );
  return due[due.length - 1] ?? null;
}

function removeLinkedEntries(day: DayRecord, eventId: string): DayRecord {
  return {
    ...day,
    water: day.water.filter((entry) => entry.slotId !== eventId),
    movements: day.movements.filter((entry) => entry.eventId !== eventId),
    focusLog: day.focusLog.filter((entry) => !(entry.eventId === eventId && entry.manual)),
  };
}

export function applyEventStatus(
  day: DayRecord,
  settings: Settings,
  eventId: string,
  status: EventStatus,
  now: number,
  snoozeBy: number = DEFAULT_SNOOZE_MINUTES,
): DayRecord {
  const previous = day.events[eventId];
  const offset = previous?.snoozeMinutes ?? 0;
  const event = buildSchedule(settings).find((item) => item.id === eventId);

  if (status === 'snoozed') {
    if (!event) return withEvent(day, eventId, status, offset + snoozeBy, now);
    // Le report part de maintenant : reporter à 14 h un rappel de 9 h le replace à 14 h 05.
    const base = Math.max(event.start + offset, Math.floor(minutesOfDay(new Date(now))));
    const target = Math.min(base + snoozeBy, MINUTES_PER_DAY - 1);
    return withEvent(day, eventId, status, target - event.start, now);
  }

  if (status === 'pending') return withEvent(removeLinkedEntries(day, eventId), eventId, status, offset, now);

  if (status === 'done' && previous?.status !== 'done' && event) {
    const next = withEvent(day, eventId, status, offset, now);
    if (event.kind === 'water') {
      return { ...next, water: [...day.water, { id: createId('water'), ml: event.volumeMl ?? settings.glassSizeMl, at: now, slotId: eventId }] };
    }
    if (event.kind === 'movement') {
      const movement = suggestMovement(day.movements.length);
      return {
        ...next,
        movements: [
          ...day.movements,
          { id: createId('move'), movementId: movement.id, at: now, durationSeconds: settings.movementDurationMinutes * 60, eventId },
        ],
      };
    }
    if (event.kind === 'focus' && !day.focusLog.some((entry) => entry.eventId === eventId)) {
      const minutes = Math.round(event.end - event.start);
      return {
        ...next,
        focusLog: [
          ...day.focusLog,
          { id: createId('focus'), startedAt: now - minutes * 60_000, endedAt: now, minutes, taskId: null, eventId, manual: true },
        ],
      };
    }
    return next;
  }

  return withEvent(day, eventId, status, offset, now);
}

/** Ajoute une prise libre ; si un rappel d'eau est dû, il est validé du même coup. */
export function addWaterEntry(day: DayRecord, settings: Settings, ml: number, now: number): DayRecord {
  const due = latestDue(day, settings, 'water', minutesOfDay(new Date(now)) + EARLY_WATER_MINUTES);
  const matches = due !== null && ml >= (due.volumeMl ?? settings.glassSizeMl) / 2;
  const next = matches ? withEvent(day, due.id, 'done', day.events[due.id]?.snoozeMinutes ?? 0, now) : day;
  return { ...next, water: [...day.water, { id: createId('water'), ml, at: now, slotId: matches ? due.id : undefined }] };
}

/** Annule une prise et rouvre le rappel qu'elle avait validé. */
export function removeWaterEntry(day: DayRecord, id: string, now: number): DayRecord {
  const entry = day.water.find((item) => item.id === id);
  if (!entry) return day;
  const next = { ...day, water: day.water.filter((item) => item.id !== id) };
  if (!entry.slotId || day.events[entry.slotId]?.status !== 'done') return next;
  return withEvent(next, entry.slotId, 'pending', day.events[entry.slotId]?.snoozeMinutes ?? 0, now);
}

export function addMovementEntry(
  day: DayRecord,
  settings: Settings,
  movementId: string,
  durationSeconds: number,
  now: number,
): DayRecord {
  const due = latestDue(day, settings, 'movement', minutesOfDay(new Date(now)));
  const next = due ? withEvent(day, due.id, 'done', day.events[due.id]?.snoozeMinutes ?? 0, now) : day;
  return {
    ...next,
    movements: [...day.movements, { id: createId('move'), movementId, at: now, durationSeconds, eventId: due?.id }],
  };
}

/** Journalise une session du minuteur et valide le bloc du planning qu'elle recouvre le plus. */
export function addFocusEntry(
  day: DayRecord,
  settings: Settings,
  session: Pick<FocusLogEntry, 'minutes' | 'taskId' | 'endedAt'>,
): DayRecord {
  const midnight = dateFromKey(day.date).getTime();
  const end = (session.endedAt - midnight) / 60_000;
  const start = end - session.minutes;

  let block: ScheduleEvent | null = null;
  let best = 0;
  for (const event of buildSchedule(settings)) {
    if (event.kind !== 'focus') continue;
    const overlap = Math.min(end, event.end) - Math.max(start, event.start);
    if (overlap > best && overlap >= (event.end - event.start) / 2) {
      best = overlap;
      block = event;
    }
  }

  const blockId = block?.id;
  const next = blockId ? withEvent(day, blockId, 'done', day.events[blockId]?.snoozeMinutes ?? 0, session.endedAt) : day;
  return {
    ...next,
    focusLog: [
      // Le bloc coché à la main est remplacé par la session réellement mesurée.
      ...day.focusLog.filter((entry) => !(blockId && entry.manual && entry.eventId === blockId)),
      { id: createId('focus'), startedAt: session.endedAt - session.minutes * 60_000, ...session, eventId: blockId },
    ],
  };
}

/** Un jeûne démarré la veille au soir continue après minuit. */
export function carryOverFast(day: DayRecord, previous: DayRecord | undefined): DayRecord {
  if (!previous?.fastStartedAt || previous.fastEndedAt) return day;
  if (day.fastStartedAt || day.fastEndedAt) return day;
  return { ...day, fastStartedAt: previous.fastStartedAt };
}
