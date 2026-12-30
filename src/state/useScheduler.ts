import { useEffect, useMemo, useRef } from 'react';
import { applySnooze, buildSchedule, type EventKind, type TimelineEntry } from '@/lib/schedule';
import { advanceTimer, finishedAt, pauseTimer, remainingMs, startTimer } from '@/lib/focus';
import { MOOD_BY_KIND, pickLine } from '@/lib/companion';
import { totalWater } from '@/lib/hydration';
import { suggestMovement } from '@/data/movements';
import { deliver, type NotifyPayload } from '@/lib/notifications';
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

/** Au-delà de ce retard, un rappel n'est plus annoncé : il reste visible « en retard ». */
const MAX_DELAY_MINUTES = 3;
/** Une session presque finie n'est pas coupée par le déjeuner ou la fin de journée. */
const GRACE_MS = 2 * 60_000;

interface Reminder extends NotifyPayload {
  offerStart?: boolean;
  /** Phrase du compagnon ; une réplique du type concerné par défaut. */
  line?: string;
}

/**
 * Moteur d'alarmes. Il déclenche les rappels à l'heure, suspend la
 * concentration au début du déjeuner et de la soirée, enchaîne sessions et
 * pauses, et relaie les actions cliquées dans les notifications système.
 */
export function useScheduler(): void {
  const app = useApp();
  const { ready, settings, day, timer } = app;
  const now = useNow(1000);
  const timeline = useTimeline();

  const firedRef = useRef<Set<string>>(new Set());
  const primedRef = useRef(false);
  const previousMinuteRef = useRef<number | null>(null);
  const lunchPausedRef = useRef(false);
  const stateRef = useRef(app);
  stateRef.current = app;

  /** Notification système, puis compagnon — ou bannière si le compagnon est désactivé. */
  const announce = (reminder: Reminder) => {
    if (!settings.notifications[reminder.kind]) return;
    if (settings.companionEnabled) {
      app.say({
        kind: reminder.kind,
        mood: MOOD_BY_KIND[reminder.kind],
        title: reminder.title,
        text: reminder.line ?? pickLine(reminder.kind, now.getMinutes() + now.getDate()),
        eventId: reminder.actionable ? reminder.eventId : undefined,
        offerStart: reminder.offerStart,
      });
    }
    void deliver(reminder, settings).then((shown) => {
      if (shown || settings.companionEnabled) return;
      app.pushAlert({
        id: `alert-${reminder.eventId ?? reminder.kind}`,
        title: reminder.title,
        body: reminder.body,
        eventId: reminder.eventId,
        actionable: reminder.actionable ?? false,
      });
    });
  };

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

  // Rappels du planning. L'heure retenue fait partie de la clé : un report crée une nouvelle échéance.
  useEffect(() => {
    if (!ready || !settings.onboarded || !primedRef.current) return;
    const minute = minutesOfDay(now);
    const due: TimelineEntry[] = [];

    for (const entry of timeline) {
      const key = `${day.date}:${entry.id}:${entry.effectiveStart}`;
      if (entry.effectiveStart > minute || firedRef.current.has(key)) continue;
      firedRef.current.add(key);
      if (minute - entry.effectiveStart > MAX_DELAY_MINUTES) continue;

      const status = day.events[entry.id]?.status;
      if (status === 'done' || status === 'skipped') continue;
      // Rappels devenus inutiles : objectif d'eau atteint, minuteur déjà lancé.
      if (entry.kind === 'water' && totalWater(day.water) >= settings.waterGoalMl) continue;
      if (entry.kind === 'focus' && timer.status === 'running' && timer.mode === 'focus') continue;
      if (entry.kind === 'break' && timer.status === 'running' && timer.mode !== 'focus') continue;
      due.push(entry);
    }

    const movement = due.find((entry) => entry.kind === 'movement');
    const pause = due.find((entry) => entry.kind === 'break');
    const suggestion = suggestMovement(day.movements.length).name;

    for (const entry of due) {
      const kind = KIND_TO_NOTIFICATION[entry.kind];
      if (!kind) continue;
      // Pause et micro-pause active tombent ensemble : une seule annonce, avec les boutons du mouvement.
      const merged = movement && pause && settings.notifications.break && settings.notifications.movement;
      if (merged && entry === movement) continue;
      const target = merged && entry === pause ? movement : entry;
      const line = pickLine(kind, now.getMinutes() + now.getDate());

      announce({
        kind,
        title: entry.title,
        body: target.detail,
        eventId: target.id,
        actionable: target.actionable && target.kind !== 'focus',
        offerStart: entry.kind === 'focus',
        line: target.kind === 'movement' ? `${line} Je propose : ${suggestion.toLowerCase()}.` : line,
      });
    }
    // `announce` est recréé à chaque rendu et ne lit que des valeurs déjà suivies ici.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, now, timeline, day, settings, timer]);

  // Minuteur : fin de session, puis suspension au passage du déjeuner et de la fin de journée.
  useEffect(() => {
    if (!ready) return;
    const minute = minutesOfDay(now);
    const previous = previousMinuteRef.current;
    previousMinuteRef.current = minute;

    const lunchStart = parseTime(settings.lunchStart);
    const lunchEnd = parseTime(settings.lunchEnd);
    const dayEnd = parseTime(settings.dayEnd);
    // On réagit au franchissement de l'heure, pas à l'état : relancer le minuteur ensuite reste possible.
    const crossed = (target: number) => previous !== null && previous < target && minute >= target;

    const nowMs = now.getTime();
    const over = timer.status === 'finished' || (timer.status === 'running' && remainingMs(timer, nowMs) <= 0);

    if (over) {
      const wasFocus = timer.mode === 'focus';
      const endedAt = finishedAt(timer, nowMs);
      const late = nowMs - endedAt > MAX_DELAY_MINUTES * 60_000;
      if (wasFocus) app.logFocusSession(Math.round(timer.durationMs / 60_000), timer.taskId, endedAt);

      const next = advanceTimer(timer, settings, nowMs);
      const nearStop = [lunchStart, dayEnd].some((target) => Math.abs(minute - target) < MAX_DELAY_MINUTES);
      const chain = !late && !nearStop && (wasFocus ? settings.autoStartBreaks : settings.autoStartFocus);
      app.setTimer(chain ? startTimer(next, nowMs) : next);

      announce({
        kind: wasFocus ? 'focusEnd' : 'focusStart',
        title: wasFocus ? 'Session terminée' : 'Fin de la pause',
        body: wasFocus ? 'Levez-vous, étirez-vous et buvez un peu d’eau.' : 'On repart pour une session de concentration.',
        actionable: false,
        offerStart: !chain && !late,
        line: late && wasFocus ? 'Votre session s’est terminée pendant votre absence. Elle est bien enregistrée.' : undefined,
      });
      return;
    }

    if ((crossed(lunchStart) || crossed(dayEnd)) && timer.status === 'running' && remainingMs(timer, nowMs) > GRACE_MS) {
      const atLunch = crossed(lunchStart) && minute < lunchEnd;
      lunchPausedRef.current = atLunch;
      app.setTimer(pauseTimer(timer, nowMs));
      app.pushAlert({
        id: 'alert-auto-pause',
        title: atLunch ? 'Pause déjeuner' : 'Fin de journée',
        body: atLunch
          ? `La session est mise en pause. Reprise prévue à ${settings.lunchEnd}.`
          : 'Le minuteur est mis en pause. Vous pouvez le relancer si vous continuez.',
        actionable: false,
      });
      return;
    }

    if (crossed(lunchEnd) && lunchPausedRef.current) {
      lunchPausedRef.current = false;
      if (timer.status === 'paused') {
        announce({
          kind: 'focusStart',
          title: 'Reprise du planning',
          body: 'Votre session vous attend là où vous l’aviez laissée.',
          actionable: false,
          offerStart: true,
        });
      }
    }
    // Même remarque que ci-dessus : les fonctions du store sont stables dans leurs effets.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, now, timer, settings]);

  // Actions choisies directement dans une notification système.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handler = (event: MessageEvent) => {
      const data = event.data as { type?: string; action?: string; eventId?: string } | undefined;
      if (!data || data.type !== 'NOTIFICATION_ACTION' || !data.eventId) return;
      const { setEventStatus, companionQueue, dismissCompanion } = stateRef.current;
      if (data.action === 'done') setEventStatus(data.eventId, 'done');
      else if (data.action === 'snooze') setEventStatus(data.eventId, 'snoozed');
      else if (data.action === 'skip') setEventStatus(data.eventId, 'skipped');
      else return;
      companionQueue.filter((item) => item.eventId === data.eventId).forEach((item) => dismissCompanion(item.id));
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }, []);
}
