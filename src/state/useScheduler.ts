import { useEffect, useMemo, useRef } from 'react';
import { applySnooze, buildSchedule, type EventKind, type TimelineEntry } from '@/lib/schedule';
import { advanceTimer, pauseTimer, remainingMs } from '@/lib/focus';
import { deliver } from '@/lib/notifications';
import { minutesOfDay, parseTime } from '@/lib/time';
import type { NotificationKind } from '@/types';
import { useApp } from './AppStore';
import { useNow } from './useNow';

const KIND_TO_NOTIFICATION: Partial<Record<EventKind, NotificationKind>> = {
  focus: 'focusStart',
  break: 'break',
  water: 'water',
  movement: 'movement',
  lunch: 'lunch',
  eatingOpen: 'eatingOpen',
  eatingClosing: 'eatingClosing',
  dayEnd: 'dayEnd',
};

/** Chronologie du jour, reports appliqués. */
export function useTimeline(): TimelineEntry[] {
  const { settings, day } = useApp();
  return useMemo(() => {
    const snoozes: Record<string, number> = {};
    for (const [id, state] of Object.entries(day.events)) snoozes[id] = state.snoozeMinutes;
    return applySnooze(buildSchedule(settings), snoozes);
  }, [settings, day.events]);
}

/**
 * Moteur d'alarmes. Il déclenche les notifications à l'heure, suspend la
 * concentration pendant le déjeuner, clôt la journée à l'heure prévue et relaie
 * les actions cliquées dans les notifications système.
 */
export function useScheduler(): void {
  const app = useApp();
  const { ready, settings, day, timer, setTimer, logFocusSession, pushAlert } = app;
  const now = useNow(1000);
  const timeline = useTimeline();

  const firedRef = useRef<Set<string>>(new Set());
  const primedRef = useRef(false);
  const lunchPausedRef = useRef(false);
  const stateRef = useRef(app);
  stateRef.current = app;

  // Au premier rendu, on marque les évènements déjà passés comme traités :
  // ouvrir l'application à 14 h ne doit pas déclencher toutes les alarmes du matin.
  useEffect(() => {
    if (!ready || primedRef.current) return;
    const minute = minutesOfDay(new Date());
    for (const entry of timeline) {
      if (entry.effectiveStart <= minute) firedRef.current.add(`${day.date}:${entry.id}:${entry.effectiveStart}`);
    }
    primedRef.current = true;
  }, [ready, timeline, day.date]);

  useEffect(() => {
    if (!ready || !primedRef.current) return;
    const minute = minutesOfDay(now);

    for (const entry of timeline) {
      const key = `${day.date}:${entry.id}:${entry.effectiveStart}`;
      if (firedRef.current.has(key)) continue;
      if (entry.effectiveStart > minute) continue;
      if (minute - entry.effectiveStart > 3) {
        firedRef.current.add(key);
        continue;
      }

      const status = day.events[entry.id]?.status;
      if (status === 'done' || status === 'skipped') {
        firedRef.current.add(key);
        continue;
      }

      const kind = KIND_TO_NOTIFICATION[entry.kind];
      if (!kind) {
        firedRef.current.add(key);
        continue;
      }

      firedRef.current.add(key);
      void deliver(
        { kind, title: entry.title, body: entry.detail, eventId: entry.id, actionable: entry.actionable },
        settings,
      ).then((shown) => {
        if (!shown) {
          pushAlert({ id: `alert-${entry.id}`, title: entry.title, body: entry.detail, eventId: entry.id, actionable: entry.actionable });
        }
      });
    }
  }, [ready, now, timeline, day.date, day.events, settings, pushAlert]);

  // Suspension automatique pendant le déjeuner, reprise ensuite.
  useEffect(() => {
    if (!ready) return;
    const minute = minutesOfDay(now);
    const lunchStart = parseTime(settings.lunchStart);
    const lunchEnd = parseTime(settings.lunchEnd);
    const inLunch = minute >= lunchStart && minute < lunchEnd;

    if (inLunch && timer.status === 'running' && timer.mode === 'focus' && !lunchPausedRef.current) {
      lunchPausedRef.current = true;
      setTimer(pauseTimer(timer, Date.now()));
      pushAlert({
        id: 'alert-lunch-pause',
        title: 'Pause déjeuner',
        body: `La session est mise en pause. Reprise prévue à ${settings.lunchEnd}.`,
        actionable: false,
      });
    }

    if (!inLunch && lunchPausedRef.current) {
      lunchPausedRef.current = false;
      if (minute >= lunchEnd && minute < lunchEnd + 5) {
        pushAlert({
          id: 'alert-lunch-resume',
          title: 'Reprise du planning',
          body: 'Vous pouvez relancer votre session de concentration.',
          actionable: false,
        });
      }
    }
  }, [ready, now, settings.lunchStart, settings.lunchEnd, timer, setTimer, pushAlert]);

  // Fin automatique de la journée : le minuteur s'arrête.
  useEffect(() => {
    if (!ready) return;
    const minute = minutesOfDay(now);
    const dayEnd = parseTime(settings.dayEnd);
    if (minute >= dayEnd && timer.status === 'running') {
      setTimer(pauseTimer(timer, Date.now()));
    }
  }, [ready, now, settings.dayEnd, timer, setTimer]);

  // Fin d'une session : notification, journalisation, passage au mode suivant.
  useEffect(() => {
    if (!ready || timer.status !== 'running') return;
    if (remainingMs(timer, now.getTime()) > 0) return;

    const wasFocus = timer.mode === 'focus';
    if (wasFocus) logFocusSession(Math.round(timer.durationMs / 60_000), timer.taskId);

    void deliver(
      {
        kind: wasFocus ? 'focusEnd' : 'break',
        title: wasFocus ? 'Session terminée' : 'Fin de la pause',
        body: wasFocus ? 'Levez-vous, étirez-vous et buvez un peu d’eau.' : 'On repart pour une session de concentration.',
        actionable: false,
      },
      settings,
    ).then((shown) => {
      if (!shown) {
        pushAlert({
          id: 'alert-timer',
          title: wasFocus ? 'Session terminée' : 'Fin de la pause',
          body: wasFocus ? 'Levez-vous, étirez-vous et buvez un peu d’eau.' : 'On repart pour une session de concentration.',
          actionable: false,
        });
      }
    });

    setTimer(advanceTimer(timer, settings, Date.now()));
  }, [ready, now, timer, settings, setTimer, logFocusSession, pushAlert]);

  // Actions choisies directement dans une notification système.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handler = (event: MessageEvent) => {
      const data = event.data as { type?: string; action?: string; eventId?: string } | undefined;
      if (!data || data.type !== 'NOTIFICATION_ACTION' || !data.eventId) return;
      if (data.action === 'done') stateRef.current.setEventStatus(data.eventId, 'done');
      if (data.action === 'snooze') stateRef.current.setEventStatus(data.eventId, 'snoozed', 5);
      if (data.action === 'skip') stateRef.current.setEventStatus(data.eventId, 'skipped');
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }, []);

  // Un report replace l'évènement dans la file d'attente.
  useEffect(() => {
    for (const [id, entry] of Object.entries(day.events)) {
      if (entry.status !== 'snoozed') continue;
      const timelineEntry = timeline.find((item) => item.id === id);
      if (!timelineEntry) continue;
      firedRef.current.delete(`${day.date}:${id}:${timelineEntry.effectiveStart}`);
    }
  }, [day.events, day.date, timeline]);

}
