import type { EventState, Settings } from '@/types';
import { MINUTES_PER_DAY, clamp, formatDuration, formatTime, isWithin, parseTime } from './time';
import { buildWaterSlots } from './hydration';

export type BlockKind = 'focus' | 'shortBreak' | 'longBreak' | 'lunch';

export interface ScheduleBlock {
  id: string;
  kind: BlockKind;
  start: number;
  end: number;
  index: number;
}

export type EventKind =
  | 'dayStart'
  | 'focus'
  | 'break'
  | 'lunch'
  | 'water'
  | 'movement'
  | 'eatingOpen'
  | 'eatingClosing'
  | 'dayEnd';

export interface ScheduleEvent {
  id: string;
  kind: EventKind;
  /** Minutes depuis minuit. */
  start: number;
  /** Fin du bloc ; égale à `start` pour un évènement ponctuel. */
  end: number;
  title: string;
  detail: string;
  volumeMl?: number;
  index?: number;
  /** Un évènement ponctuel attend une action de l'utilisatrice. */
  actionable: boolean;
}

export interface DayShape {
  dayStart: number;
  dayEnd: number;
  lunchStart: number;
  lunchEnd: number;
  totalMinutes: number;
  lunchMinutes: number;
  workingMinutes: number;
}

/** Longueurs clés de la journée : présence totale, déjeuner, temps réellement disponible. */
export function getDayShape(settings: Settings): DayShape {
  const dayStart = parseTime(settings.dayStart);
  const dayEnd = parseTime(settings.dayEnd);
  const lunchStart = parseTime(settings.lunchStart);
  const lunchEnd = parseTime(settings.lunchEnd);
  const totalMinutes = Math.max(0, dayEnd - dayStart);
  const overlapStart = Math.max(dayStart, lunchStart);
  const overlapEnd = Math.min(dayEnd, lunchEnd);
  const lunchMinutes = Math.max(0, overlapEnd - overlapStart);
  return {
    dayStart,
    dayEnd,
    lunchStart,
    lunchEnd,
    totalMinutes,
    lunchMinutes,
    workingMinutes: Math.max(0, totalMinutes - lunchMinutes),
  };
}

/** Segments de travail : avant le déjeuner, puis après. */
export function getWorkSegments(settings: Settings): Array<[number, number]> {
  const { dayStart, dayEnd, lunchStart, lunchEnd, lunchMinutes } = getDayShape(settings);
  if (lunchMinutes <= 0) return dayEnd > dayStart ? [[dayStart, dayEnd]] : [];
  const segments: Array<[number, number]> = [];
  if (lunchStart > dayStart) segments.push([dayStart, Math.min(lunchStart, dayEnd)]);
  if (lunchEnd < dayEnd) segments.push([Math.max(lunchEnd, dayStart), dayEnd]);
  return segments.filter(([a, b]) => b - a >= 1);
}

const MIN_BLOCK_MINUTES = 5;

/** Alternance concentration / pause, interrompue par le déjeuner et bornée par la fin de journée. */
export function buildBlocks(settings: Settings): ScheduleBlock[] {
  const focus = Math.max(5, settings.focusMinutes);
  const shortBreak = Math.max(1, settings.shortBreakMinutes);
  const longBreak = Math.max(1, settings.longBreakMinutes);
  const cadence = Math.max(1, settings.sessionsBeforeLongBreak);

  const blocks: ScheduleBlock[] = [];
  let focusIndex = 0;
  let breakIndex = 0;

  for (const [segStart, segEnd] of getWorkSegments(settings)) {
    let cursor = segStart;
    let next: 'focus' | 'break' = 'focus';
    while (cursor < segEnd) {
      if (next === 'focus') {
        const end = Math.min(cursor + focus, segEnd);
        if (end - cursor < MIN_BLOCK_MINUTES) break;
        focusIndex += 1;
        blocks.push({ id: `focus-${focusIndex}`, kind: 'focus', start: cursor, end, index: focusIndex });
        cursor = end;
        next = 'break';
      } else {
        const isLong = focusIndex > 0 && focusIndex % cadence === 0;
        const duration = isLong ? longBreak : shortBreak;
        const end = Math.min(cursor + duration, segEnd);
        if (end - cursor < 2) break;
        breakIndex += 1;
        blocks.push({
          id: `break-${breakIndex}`,
          kind: isLong ? 'longBreak' : 'shortBreak',
          start: cursor,
          end,
          index: breakIndex,
        });
        cursor = end;
        next = 'focus';
      }
    }
  }

  const shape = getDayShape(settings);
  if (shape.lunchMinutes > 0) {
    blocks.push({
      id: 'lunch',
      kind: 'lunch',
      start: Math.max(shape.dayStart, shape.lunchStart),
      end: Math.min(shape.dayEnd, shape.lunchEnd),
      index: 1,
    });
  }

  return blocks.sort((a, b) => a.start - b.start);
}

/**
 * Micro-pauses actives. Elles se calent sur les pauses du cycle de concentration
 * en respectant l'intervalle minimal demandé ; si aucune pause n'est disponible,
 * on retombe sur une cadence régulière.
 */
export function buildMovementSlots(settings: Settings): number[] {
  const interval = clamp(settings.movementIntervalMinutes, 15, 180);
  const shape = getDayShape(settings);
  const breaks = buildBlocks(settings).filter((b) => b.kind === 'shortBreak' || b.kind === 'longBreak');
  const slots: number[] = [];
  let last = -Infinity;

  for (const block of breaks) {
    if (block.start - last >= interval - 10) {
      slots.push(block.start);
      last = block.start;
    }
  }

  if (slots.length === 0) {
    for (let t = shape.dayStart + interval; t <= shape.dayEnd - settings.movementDurationMinutes; t += interval) {
      if (isWithin(t, shape.lunchStart, shape.lunchEnd)) continue;
      slots.push(t);
    }
  }

  return slots;
}

function blockTitle(block: ScheduleBlock): { title: string; detail: string } {
  switch (block.kind) {
    case 'focus':
      return {
        title: `Concentration ${block.index}`,
        detail: `${formatDuration(block.end - block.start)} de travail sans interruption`,
      };
    case 'shortBreak':
      return { title: 'Pause courte', detail: `${formatDuration(block.end - block.start)} pour souffler et bouger` };
    case 'longBreak':
      return { title: 'Pause longue', detail: `${formatDuration(block.end - block.start)} pour vraiment décrocher` };
    case 'lunch':
      return {
        title: 'Pause déjeuner',
        detail: `${formatTime(block.start)} – ${formatTime(block.end)} · les sessions sont suspendues`,
      };
    default:
      return { title: '', detail: '' };
  }
}

/** Chronologie complète de la journée, triée par heure. */
export function buildSchedule(settings: Settings): ScheduleEvent[] {
  const shape = getDayShape(settings);
  const events: ScheduleEvent[] = [];

  events.push({
    id: 'day-start',
    kind: 'dayStart',
    start: shape.dayStart,
    end: shape.dayStart,
    title: 'Début de journée',
    detail: `Présence ${formatDuration(shape.totalMinutes)} · temps de travail ${formatDuration(shape.workingMinutes)}`,
    actionable: false,
  });

  for (const block of buildBlocks(settings)) {
    const { title, detail } = blockTitle(block);
    events.push({
      id: block.id,
      kind: block.kind === 'focus' ? 'focus' : block.kind === 'lunch' ? 'lunch' : 'break',
      start: block.start,
      end: block.end,
      title,
      detail,
      index: block.index,
      actionable: block.kind === 'focus',
    });
  }

  buildWaterSlots(settings).forEach((slot, i) => {
    events.push({
      id: `water-${i + 1}`,
      kind: 'water',
      start: slot.minutes,
      end: slot.minutes,
      title: `Boire ${slot.volumeMl} ml`,
      detail: `Prise ${i + 1} sur ${slot.total}`,
      volumeMl: slot.volumeMl,
      index: i + 1,
      actionable: true,
    });
  });

  buildMovementSlots(settings).forEach((minute, i) => {
    events.push({
      id: `movement-${i + 1}`,
      kind: 'movement',
      start: minute,
      end: minute + settings.movementDurationMinutes,
      title: 'Micro-pause active',
      detail: `${settings.movementDurationMinutes} minutes de mouvement pour relancer la circulation`,
      index: i + 1,
      actionable: true,
    });
  });

  const eatingStart = parseTime(settings.eatingStart);
  const eatingEnd = parseTime(settings.eatingEnd);
  const closingReminder = (eatingEnd - settings.lastMealReminderMinutes + MINUTES_PER_DAY) % MINUTES_PER_DAY;

  events.push({
    id: 'eating-open',
    kind: 'eatingOpen',
    start: eatingStart,
    end: eatingStart,
    title: 'Fenêtre alimentaire ouverte',
    detail: `Vous pouvez manger jusqu’à ${formatTime(eatingEnd)}`,
    actionable: false,
  });

  events.push({
    id: 'eating-closing',
    kind: 'eatingClosing',
    start: closingReminder,
    end: closingReminder,
    title: 'Dernier repas bientôt',
    detail: `La fenêtre se referme à ${formatTime(eatingEnd)}`,
    actionable: false,
  });

  events.push({
    id: 'day-end',
    kind: 'dayEnd',
    start: shape.dayEnd,
    end: shape.dayEnd,
    title: 'Fin de la journée de travail',
    detail: 'Les sessions s’arrêtent automatiquement',
    actionable: false,
  });

  return events.sort((a, b) => a.start - b.start || a.end - b.end);
}

export interface TimelineEntry extends ScheduleEvent {
  /** Heure réellement retenue après un éventuel report. */
  effectiveStart: number;
}

export function applySnooze(events: ScheduleEvent[], snoozeByEvent: Record<string, number>): TimelineEntry[] {
  return events
    .map((event) => ({ ...event, effectiveStart: event.start + (snoozeByEvent[event.id] ?? 0) }))
    .sort((a, b) => a.effectiveStart - b.effectiveStart);
}

/** Bloc en cours (concentration, pause ou déjeuner) à un instant donné. */
export function getCurrentBlock(events: ScheduleEvent[], minute: number): ScheduleEvent | null {
  // La micro-pause se déroule à l'intérieur d'une pause : c'est la pause qui est « en cours ».
  const blocks = events.filter((e) => e.end > e.start && e.kind !== 'movement');
  return blocks.find((e) => minute >= e.start && minute < e.end) ?? null;
}

/** Prochain évènement ponctuel ou bloc à venir, sans ceux déjà faits ou ignorés. */
export function getNextEvent(
  entries: TimelineEntry[],
  minute: number,
  events: Record<string, EventState> = {},
): TimelineEntry | null {
  return entries.find((e) => e.effectiveStart > minute && !isClosed(events[e.id])) ?? null;
}

function isClosed(state: EventState | undefined): boolean {
  return state?.status === 'done' || state?.status === 'skipped';
}

/** Actions dues et non traitées, la plus récente en premier (reports échus compris). */
export function getDueActions(
  entries: TimelineEntry[],
  minute: number,
  events: Record<string, EventState>,
): TimelineEntry[] {
  return entries.filter((e) => e.actionable && e.effectiveStart <= minute && !isClosed(events[e.id])).reverse();
}

/** Fin réelle d'un évènement, report compris. */
export function effectiveEnd(entry: TimelineEntry): number {
  return entry.end + entry.effectiveStart - entry.start;
}

export function isLunchTime(settings: Settings, minute: number): boolean {
  const shape = getDayShape(settings);
  return shape.lunchMinutes > 0 && isWithin(minute, shape.lunchStart, shape.lunchEnd);
}

export function isWorkingTime(settings: Settings, minute: number): boolean {
  const shape = getDayShape(settings);
  return isWithin(minute, shape.dayStart, shape.dayEnd) && !isLunchTime(settings, minute);
}

/** Progression de la journée : minutes de travail écoulées hors déjeuner, sur 0–1. */
export function getDayProgress(settings: Settings, minute: number): { done: number; total: number; ratio: number } {
  const total = getDayShape(settings).workingMinutes;
  let done = 0;
  for (const [start, end] of getWorkSegments(settings)) {
    if (minute >= end) done += end - start;
    else if (minute > start) done += minute - start;
  }
  return { done, total, ratio: total === 0 ? 0 : clamp(done / total, 0, 1) };
}

/** Nombre de sessions de concentration prévues dans la journée. */
export function countFocusSessions(settings: Settings): number {
  return buildBlocks(settings).filter((b) => b.kind === 'focus').length;
}
