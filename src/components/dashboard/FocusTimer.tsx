import { Pause, Play, Plus, RotateCcw, SkipForward } from 'lucide-react';
import { Button, ProgressRing, Select } from '@/components/ui';
import { useApp } from '@/state/AppStore';
import { useNow } from '@/state/useNow';
import { addMinutes, advanceTimer, pauseTimer, progressRatio, remainingMs, resetTimer, startTimer, timerLabel } from '@/lib/focus';
import { unlockAudio } from '@/lib/sound';
import { formatClock } from '@/lib/time';

const RING_COLORS: Record<string, [string, string]> = {
  focus: ['#A793D2', '#DA8F98'],
  shortBreak: ['#8FB79B', '#C4B5E4'],
  longBreak: ['#F2B98F', '#A793D2'],
};

export function FocusTimer({ showTaskPicker = true }: { showTaskPicker?: boolean }) {
  const { timer, setTimer, settings, tasks } = useApp();
  const now = useNow(500);
  const remaining = remainingMs(timer, now.getTime());
  const ratio = progressRatio(timer, now.getTime());
  const openTasks = tasks.filter((task) => !task.completed);
  const activeTask = tasks.find((task) => task.id === timer.taskId) ?? null;

  const handleStart = () => {
    void unlockAudio();
    setTimer(startTimer(timer, Date.now()));
  };

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-8">
      <ProgressRing
        ratio={ratio}
        size={176}
        thickness={13}
        gradient={RING_COLORS[timer.mode] ?? RING_COLORS.focus}
        ariaLabel={`Progression de la session ${timerLabel(timer.mode)}`}
        label={
          <>
            <span className="eyebrow">{timerLabel(timer.mode)}</span>
            <span className="font-display text-4xl tabular-nums text-plum-700 dark:text-cream-50" aria-live="polite">
              {formatClock(remaining)}
            </span>
            <span className="mt-1 text-xs text-plum-400 dark:text-blush-200/70">
              {timer.completedSessions} session{timer.completedSessions > 1 ? 's' : ''} aujourd’hui
            </span>
          </>
        }
      />

      <div className="w-full flex-1 space-y-3">
        {showTaskPicker ? (
          <div>
            <label className="field-label" htmlFor="focus-task">
              Tâche associée
            </label>
            <Select
              id="focus-task"
              value={timer.taskId ?? ''}
              onChange={(event) => setTimer({ ...timer, taskId: event.target.value || null })}
            >
              <option value="">Aucune tâche</option>
              {openTasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </Select>
            {activeTask ? (
              <p className="mt-1 text-xs text-plum-400 dark:text-blush-200/70">
                {activeTask.doneSessions} / {activeTask.plannedSessions} session
                {activeTask.plannedSessions > 1 ? 's' : ''} effectuées
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {timer.status === 'running' ? (
            <Button variant="primary" icon={<Pause size={16} aria-hidden="true" />} onClick={() => setTimer(pauseTimer(timer, Date.now()))}>
              Pause
            </Button>
          ) : (
            <Button variant="primary" icon={<Play size={16} aria-hidden="true" />} onClick={handleStart}>
              {timer.status === 'paused' ? 'Reprendre' : 'Démarrer'}
            </Button>
          )}
          <Button icon={<Plus size={16} aria-hidden="true" />} onClick={() => setTimer(addMinutes(timer, 5))}>
            5 minutes
          </Button>
          <Button icon={<RotateCcw size={16} aria-hidden="true" />} onClick={() => setTimer(resetTimer(timer, settings))}>
            Réinitialiser
          </Button>
          <Button
            variant="ghost"
            icon={<SkipForward size={16} aria-hidden="true" />}
            onClick={() => setTimer(advanceTimer(timer, settings, Date.now()))}
          >
            Suivant
          </Button>
        </div>

        <p className="text-xs text-plum-400 dark:text-blush-200/70">
          Cycle {settings.focusMinutes} / {settings.shortBreakMinutes} · pause longue de {settings.longBreakMinutes} min toutes les{' '}
          {settings.sessionsBeforeLongBreak} sessions.
        </p>
      </div>
    </div>
  );
}
