import type { DateKey, Settings, TimerMode, TimerState } from '@/types';
import { dateKey } from './time';

export function minutesForMode(settings: Settings, mode: TimerMode): number {
  if (mode === 'focus') return settings.focusMinutes;
  if (mode === 'longBreak') return settings.longBreakMinutes;
  return settings.shortBreakMinutes;
}

export function createTimer(
  settings: Settings,
  mode: TimerMode,
  options: { taskId?: string | null; completedSessions?: number; date?: DateKey } = {},
): TimerState {
  return {
    mode,
    status: 'idle',
    startedAt: null,
    elapsedBeforePauseMs: 0,
    durationMs: minutesForMode(settings, mode) * 60_000,
    completedSessions: options.completedSessions ?? 0,
    taskId: options.taskId ?? null,
    date: options.date ?? dateKey(),
  };
}

export function elapsedMs(timer: TimerState, now: number): number {
  if (timer.status === 'running' && timer.startedAt !== null) {
    return timer.elapsedBeforePauseMs + (now - timer.startedAt);
  }
  return timer.elapsedBeforePauseMs;
}

export function remainingMs(timer: TimerState, now: number): number {
  return Math.max(0, timer.durationMs - elapsedMs(timer, now));
}

export function progressRatio(timer: TimerState, now: number): number {
  if (timer.durationMs <= 0) return 0;
  return Math.min(1, elapsedMs(timer, now) / timer.durationMs);
}

export function startTimer(timer: TimerState, now: number): TimerState {
  if (timer.status === 'running') return timer;
  return { ...timer, status: 'running', startedAt: now, date: dateKey(new Date(now)) };
}

export function pauseTimer(timer: TimerState, now: number): TimerState {
  if (timer.status !== 'running') return timer;
  return { ...timer, status: 'paused', elapsedBeforePauseMs: elapsedMs(timer, now), startedAt: null };
}

export function resetTimer(timer: TimerState, settings: Settings): TimerState {
  return {
    ...timer,
    status: 'idle',
    startedAt: null,
    elapsedBeforePauseMs: 0,
    durationMs: minutesForMode(settings, timer.mode) * 60_000,
  };
}

export function addMinutes(timer: TimerState, minutes: number): TimerState {
  return { ...timer, durationMs: Math.max(60_000, timer.durationMs + minutes * 60_000) };
}

/** Instant réel où le temps s'est écoulé, même si l'on ne s'en aperçoit que plus tard (veille, onglet fermé). */
export function finishedAt(timer: TimerState, now: number): number {
  if (timer.startedAt === null) return now;
  const end = timer.startedAt + timer.durationMs - (timer.status === 'finished' ? 0 : timer.elapsedBeforePauseMs);
  return Math.min(now, end);
}

/** Répercute un changement de durée tant que le minuteur n'a pas démarré. */
export function syncIdleTimer(timer: TimerState, settings: Settings): TimerState {
  return timer.status === 'idle' ? resetTimer(timer, settings) : timer;
}

/** Mode suivant : une pause longue arrive après `sessionsBeforeLongBreak` concentrations. */
export function nextMode(timer: TimerState, settings: Settings): { mode: TimerMode; completedSessions: number } {
  if (timer.mode === 'focus') {
    const completedSessions = timer.completedSessions + 1;
    const cadence = Math.max(1, settings.sessionsBeforeLongBreak);
    return { mode: completedSessions % cadence === 0 ? 'longBreak' : 'shortBreak', completedSessions };
  }
  return { mode: 'focus', completedSessions: timer.completedSessions };
}

export function advanceTimer(timer: TimerState, settings: Settings, now: number): TimerState {
  const { mode, completedSessions } = nextMode(timer, settings);
  return {
    mode,
    status: 'idle',
    startedAt: null,
    elapsedBeforePauseMs: 0,
    durationMs: minutesForMode(settings, mode) * 60_000,
    completedSessions,
    taskId: mode === 'focus' ? timer.taskId : null,
    date: dateKey(new Date(now)),
  };
}

/**
 * Reconstruit l'état du minuteur après un rechargement de page, une fermeture
 * temporaire ou une mise en veille. Un minuteur d'un autre jour est réinitialisé,
 * un minuteur dont le temps est écoulé passe en « terminé ».
 */
export function restoreTimer(persisted: TimerState | null | undefined, settings: Settings, now: number): TimerState {
  const today = dateKey(new Date(now));
  if (!persisted) return createTimer(settings, 'focus', { date: today });
  if (persisted.date !== today) {
    return createTimer(settings, 'focus', { taskId: persisted.taskId, date: today });
  }
  if (persisted.status === 'running' && persisted.startedAt !== null) {
    const remaining = remainingMs(persisted, now);
    if (remaining <= 0) {
      return {
        ...persisted,
        status: 'finished',
        startedAt: persisted.startedAt - persisted.elapsedBeforePauseMs,
        elapsedBeforePauseMs: persisted.durationMs,
      };
    }
  }
  return persisted;
}

export function timerLabel(mode: TimerMode): string {
  if (mode === 'focus') return 'Concentration';
  if (mode === 'longBreak') return 'Pause longue';
  return 'Pause courte';
}
