import { Activity, Check, Coffee, Droplets, Moon, Salad, SkipForward, Sunrise, Timer, Undo2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, Chip, cx } from '@/components/ui';
import { effectiveEnd, type EventKind, type TimelineEntry } from '@/lib/schedule';
import { formatTime } from '@/lib/time';
import type { EventState, EventStatus } from '@/types';

const ICONS: Record<EventKind, ReactNode> = {
  dayStart: <Sunrise size={15} aria-hidden="true" />,
  focus: <Timer size={15} aria-hidden="true" />,
  break: <Coffee size={15} aria-hidden="true" />,
  lunch: <Salad size={15} aria-hidden="true" />,
  water: <Droplets size={15} aria-hidden="true" />,
  movement: <Activity size={15} aria-hidden="true" />,
  eatingOpen: <Salad size={15} aria-hidden="true" />,
  eatingClosing: <Salad size={15} aria-hidden="true" />,
  dayEnd: <Moon size={15} aria-hidden="true" />,
};

const TONES: Record<EventKind, string> = {
  dayStart: 'bg-peach-200 text-plum-600',
  focus: 'bg-lavender-200 text-lavender-600',
  break: 'bg-sage-200 text-sage-500',
  lunch: 'bg-peach-200 text-peach-500',
  water: 'bg-blush-200 text-blush-600',
  movement: 'bg-lavender-100 text-lavender-600',
  eatingOpen: 'bg-peach-100 text-peach-500',
  eatingClosing: 'bg-peach-100 text-peach-500',
  dayEnd: 'bg-cream-300 text-plum-500',
};

const STATUS_LABEL: Record<EventStatus, string> = {
  pending: 'À faire',
  done: 'Fait',
  skipped: 'Ignoré',
  snoozed: 'Reporté',
};

/** On laisse quelques minutes avant de parler de retard. */
const LATE_AFTER_MINUTES = 5;

interface TimelineProps {
  entries: TimelineEntry[];
  events: Record<string, EventState>;
  nowMinute: number;
  onStatus: (eventId: string, status: EventStatus, snoozeMinutes?: number) => void;
  limit?: number;
}

export function Timeline({ entries, events, nowMinute, onStatus, limit }: TimelineProps) {
  const visible = limit ? entries.slice(0, limit) : entries;

  return (
    <ol className="relative space-y-1">
      <span
        aria-hidden="true"
        className="absolute left-[1.15rem] top-2 bottom-2 w-px bg-gradient-to-b from-blush-200 via-lavender-200 to-transparent dark:from-blush-400/30 dark:via-lavender-400/25"
      />
      {visible.map((entry) => {
        const state = events[entry.id];
        const status: EventStatus = state?.status ?? 'pending';
        const isPast = entry.effectiveStart <= nowMinute;
        const isCurrent = entry.end > entry.start && nowMinute >= entry.effectiveStart && nowMinute < effectiveEnd(entry);
        const isLate =
          entry.actionable && nowMinute > effectiveEnd(entry) + LATE_AFTER_MINUTES && (status === 'pending' || status === 'snoozed');

        return (
          <li key={entry.id} className="relative flex gap-3 rounded-xl px-1 py-2">
            <span
              className={cx(
                'z-10 mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ring-4 ring-cream-50 transition-transform dark:ring-plum-900',
                TONES[entry.kind],
                isCurrent && 'scale-110 animate-breathe',
                !isPast && 'opacity-60',
              )}
            >
              {status === 'done' ? <Check size={15} aria-hidden="true" /> : ICONS[entry.kind]}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <time className="font-mono text-sm tabular-nums text-plum-500 dark:text-blush-200/80">
                  {formatTime(entry.effectiveStart)}
                </time>
                <p
                  className={cx(
                    'font-medium text-plum-700 dark:text-cream-100',
                    status === 'skipped' && 'text-plum-300 line-through dark:text-cream-200/40',
                  )}
                >
                  {entry.title}
                </p>
                {isCurrent ? <Chip tone="blush">en cours</Chip> : null}
                {isLate ? <Chip tone="peach">en retard</Chip> : null}
                {status !== 'pending' ? <Chip tone="neutral">{STATUS_LABEL[status]}</Chip> : null}
              </div>
              <p className="mt-0.5 text-sm text-plum-400 dark:text-blush-200/70">{entry.detail}</p>

              {entry.actionable && status !== 'done' && status !== 'skipped' ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Button size="sm" variant="primary" icon={<Check size={14} aria-hidden="true" />} onClick={() => onStatus(entry.id, 'done')}>
                    Terminé
                  </Button>
                  <Button size="sm" icon={<Undo2 size={14} aria-hidden="true" />} onClick={() => onStatus(entry.id, 'snoozed')}>
                    Reporter
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<SkipForward size={14} aria-hidden="true" />}
                    onClick={() => onStatus(entry.id, 'skipped')}
                  >
                    Ignorer
                  </Button>
                </div>
              ) : null}
              {status === 'done' || status === 'skipped' ? (
                <button
                  type="button"
                  className="mt-1 text-xs text-plum-500 underline dark:text-blush-200"
                  aria-label={`Annuler : ${entry.title}`}
                  onClick={() => onStatus(entry.id, 'pending')}
                >
                  Annuler
                </button>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
