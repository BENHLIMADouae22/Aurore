import { Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui';
import type { CompanionMessage } from '@/lib/companion';
import { pauseTimer, remainingMs, startTimer, timerLabel } from '@/lib/focus';
import { formatClock } from '@/lib/time';
import { useApp } from '@/state/AppStore';
import { useNow } from '@/state/useNow';
import { Companion3D } from './Companion3D';
import { CompanionBubble } from './CompanionBubble';
import { useCurrentMood } from './useCurrentMood';

/** Contenu de la fenêtre flottante : le personnage, ses messages et le minuteur. */
export function FloatingPanel({ message, waiting }: { message?: CompanionMessage; waiting: number }) {
  const { timer, setTimer } = useApp();
  const now = useNow(1000);
  const ambient = useCurrentMood(now);
  const running = timer.status === 'running';

  return (
    <div className="flex h-screen flex-col bg-aurore p-3 dark:bg-aurore-dark">
      <Companion3D mood={message?.mood ?? ambient} talkKey={message?.id} className="min-h-0 flex-1" />
      {message ? <CompanionBubble key={message.id} message={message} waiting={waiting} /> : null}
      <div className="mt-2 flex items-center justify-between gap-2">
        <p>
          <span className="eyebrow block">{timerLabel(timer.mode)}</span>
          <span className="font-display text-2xl tabular-nums text-plum-700 dark:text-cream-50">
            {formatClock(remainingMs(timer, now.getTime()))}
          </span>
        </p>
        <Button
          size="sm"
          variant="primary"
          icon={running ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          onClick={() => setTimer(running ? pauseTimer(timer, Date.now()) : startTimer(timer, Date.now()))}
        >
          {running ? 'Pause' : 'Démarrer'}
        </Button>
      </div>
    </div>
  );
}
