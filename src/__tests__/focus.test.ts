import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@/config/defaults';
import {
  addMinutes,
  advanceTimer,
  createTimer,
  elapsedMs,
  nextMode,
  pauseTimer,
  remainingMs,
  resetTimer,
  restoreTimer,
  startTimer,
} from '@/lib/focus';
import { dateKey } from '@/lib/time';
import type { TimerState } from '@/types';

const settings = DEFAULT_SETTINGS;
const T0 = new Date(2026, 7, 24, 9, 0, 0).getTime();

describe('passage d’une session de travail à une pause', () => {
  it('enchaîne concentration puis pause courte', () => {
    const timer = createTimer(settings, 'focus');
    const next = advanceTimer(timer, settings, T0);
    expect(next.mode).toBe('shortBreak');
    expect(next.durationMs).toBe(settings.shortBreakMinutes * 60_000);
    expect(next.completedSessions).toBe(1);
    expect(next.status).toBe('idle');
  });

  it('revient à la concentration après une pause', () => {
    const breakTimer = { ...createTimer(settings, 'shortBreak'), completedSessions: 1 };
    const next = advanceTimer(breakTimer, settings, T0);
    expect(next.mode).toBe('focus');
    expect(next.durationMs).toBe(settings.focusMinutes * 60_000);
  });

  it('place une pause longue toutes les trois sessions', () => {
    const timer = { ...createTimer(settings, 'focus'), completedSessions: 2 };
    expect(nextMode(timer, settings).mode).toBe('longBreak');
    const early = { ...createTimer(settings, 'focus'), completedSessions: 0 };
    expect(nextMode(early, settings).mode).toBe('shortBreak');
  });

  it('libère la tâche associée pendant la pause', () => {
    const timer = createTimer(settings, 'focus', { taskId: 'task-1' });
    expect(advanceTimer(timer, settings, T0).taskId).toBeNull();
  });
});

describe('contrôles du minuteur', () => {
  it('mesure le temps écoulé et le temps restant', () => {
    const running = startTimer(createTimer(settings, 'focus'), T0);
    expect(elapsedMs(running, T0 + 60_000)).toBe(60_000);
    expect(remainingMs(running, T0 + 60_000)).toBe(49 * 60_000);
  });

  it('fige le compteur en pause puis le reprend', () => {
    const running = startTimer(createTimer(settings, 'focus'), T0);
    const paused = pauseTimer(running, T0 + 10 * 60_000);
    expect(paused.status).toBe('paused');
    expect(elapsedMs(paused, T0 + 30 * 60_000)).toBe(10 * 60_000);
    const resumed = startTimer(paused, T0 + 30 * 60_000);
    expect(elapsedMs(resumed, T0 + 35 * 60_000)).toBe(15 * 60_000);
  });

  it('ajoute cinq minutes et se réinitialise', () => {
    const timer = createTimer(settings, 'focus');
    expect(addMinutes(timer, 5).durationMs).toBe(55 * 60_000);
    const dirty = { ...startTimer(timer, T0), elapsedBeforePauseMs: 120_000 };
    const reset = resetTimer(dirty, settings);
    expect(reset.status).toBe('idle');
    expect(reset.elapsedBeforePauseMs).toBe(0);
    expect(reset.durationMs).toBe(50 * 60_000);
  });
});

describe('restauration après actualisation, fermeture ou veille', () => {
  it('reprend un minuteur en cours au bon endroit', () => {
    const persisted = startTimer(createTimer(settings, 'focus'), T0);
    const restored = restoreTimer(persisted, settings, T0 + 12 * 60_000);
    expect(restored.status).toBe('running');
    expect(remainingMs(restored, T0 + 12 * 60_000)).toBe(38 * 60_000);
  });

  it('marque comme terminé un minuteur dont le temps s’est écoulé hors ligne', () => {
    const persisted = startTimer(createTimer(settings, 'focus'), T0);
    const restored = restoreTimer(persisted, settings, T0 + 90 * 60_000);
    expect(restored.status).toBe('finished');
    expect(remainingMs(restored, T0 + 90 * 60_000)).toBe(0);
  });

  it('conserve une pause manuelle telle quelle', () => {
    const paused = pauseTimer(startTimer(createTimer(settings, 'focus'), T0), T0 + 5 * 60_000);
    const restored = restoreTimer(paused, settings, T0 + 3 * 3_600_000);
    expect(restored.status).toBe('paused');
    expect(remainingMs(restored, T0 + 3 * 3_600_000)).toBe(45 * 60_000);
  });

  it('repart de zéro lorsque le minuteur vient d’un autre jour', () => {
    const yesterday: TimerState = { ...startTimer(createTimer(settings, 'focus'), T0), date: '2026-08-23' };
    const restored = restoreTimer(yesterday, settings, T0);
    expect(restored.status).toBe('idle');
    expect(restored.completedSessions).toBe(0);
    expect(restored.date).toBe(dateKey(new Date(T0)));
  });

  it('crée un minuteur neuf quand rien n’est enregistré', () => {
    const restored = restoreTimer(undefined, settings, T0);
    expect(restored.mode).toBe('focus');
    expect(restored.status).toBe('idle');
  });
});
