import type { CompanionMood } from '@/lib/companion';
import { getCurrentBlock } from '@/lib/schedule';
import { minutesOfDay, parseTime } from '@/lib/time';
import { useApp } from '@/state/AppStore';
import { useTimeline } from '@/state/useScheduler';

/** Attitude du personnage selon le minuteur, sinon selon le planning. */
export function useCurrentMood(now: Date): CompanionMood {
  const { timer, settings } = useApp();
  const timeline = useTimeline();
  if (timer.status === 'running') return timer.mode === 'focus' ? 'focus' : 'break';
  const minute = minutesOfDay(now);
  const block = getCurrentBlock(timeline, minute);
  if (block?.kind === 'lunch') return 'lunch';
  if (block?.kind === 'break') return 'break';
  if (block?.kind === 'focus') return 'focus';
  return minute >= parseTime(settings.dayEnd) ? 'goodbye' : 'idle';
}
