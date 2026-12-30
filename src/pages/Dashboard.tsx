import { Link } from 'react-router-dom';
import { Activity, Check, Droplets, Pause, Play, Plus, SkipForward, Undo2 } from 'lucide-react';
import { Button, Card, Chip, ProgressBar, ProgressRing, SectionTitle } from '@/components/ui';
import { FocusTimer } from '@/components/dashboard/FocusTimer';
import { Timeline } from '@/components/dashboard/Timeline';
import { QUICK_WATER_AMOUNTS } from '@/config/defaults';
import { getCurrentBlock, getDayProgress, getNextEvent } from '@/lib/schedule';
import { summarizeHydration } from '@/lib/hydration';
import { getFastingStatus } from '@/lib/fasting';
import { formatMl } from '@/lib/format';
import { formatCountdown, formatDuration, formatTime, minutesOfDay } from '@/lib/time';
import { pauseTimer, startTimer, addMinutes } from '@/lib/focus';
import { unlockAudio } from '@/lib/sound';
import { useApp } from '@/state/AppStore';
import { useNow } from '@/state/useNow';
import { useTimeline } from '@/state/useScheduler';

export function Dashboard() {
  const { settings, day, timer, setTimer, addWater, setEventStatus, logMovement } = useApp();
  const now = useNow(1000);
  const timeline = useTimeline();
  const minute = minutesOfDay(now);

  const currentBlock = getCurrentBlock(timeline, minute);
  const nextEntry = getNextEvent(timeline, minute);
  const progress = getDayProgress(settings, minute);
  const hydration = summarizeHydration(settings, day.water);
  const fasting = getFastingStatus(settings, now, day);

  const pendingActionable = timeline.find(
    (entry) => entry.actionable && (day.events[entry.id]?.status ?? 'pending') === 'pending' && entry.effectiveStart <= minute,
  );

  const upcoming = timeline.filter((entry) => entry.effectiveStart >= minute - 30);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle
            eyebrow="En ce moment"
            title={currentBlock ? currentBlock.title : minute < progress.total ? 'Temps libre' : 'Hors journée de travail'}
            action={
              currentBlock ? (
                <Chip tone="lavender">
                  jusqu’à {formatTime(currentBlock.end)}
                </Chip>
              ) : null
            }
          />
          <p className="text-sm text-plum-500 dark:text-blush-200/80">
            {currentBlock?.detail ?? 'Aucune session programmée à cet instant. Profitez-en pour respirer.'}
          </p>

          <div className="mt-5 rounded-xl2 bg-gradient-to-br from-blush-50 to-lavender-50 p-4 dark:from-white/5 dark:to-white/[0.02]">
            <p className="eyebrow">Prochaine action</p>
            {nextEntry ? (
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
                <p className="font-display text-xl text-plum-700 dark:text-cream-50">{nextEntry.title}</p>
                <p className="text-sm text-plum-500 dark:text-blush-200/80">
                  {formatTime(nextEntry.effectiveStart)} · {formatCountdown(nextEntry.effectiveStart - minute)}
                </p>
              </div>
            ) : (
              <p className="mt-1 font-display text-xl text-plum-700 dark:text-cream-50">Plus rien de prévu aujourd’hui</p>
            )}
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-baseline justify-between text-sm">
              <span className="text-plum-500 dark:text-blush-200/80">Progression de la journée</span>
              <span className="font-medium tabular-nums">
                {formatDuration(progress.done)} / {formatDuration(progress.total)}
              </span>
            </div>
            <ProgressBar ratio={progress.ratio} ariaLabel="Progression de la journée de travail" />
          </div>
        </Card>

        <Card>
          <SectionTitle eyebrow="Actions rapides" title="Que faire maintenant" />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              icon={<Check size={16} aria-hidden="true" />}
              disabled={!pendingActionable}
              onClick={() => {
                if (!pendingActionable) return;
                setEventStatus(pendingActionable.id, 'done');
                if (pendingActionable.kind === 'water') addWater(pendingActionable.volumeMl ?? settings.glassSizeMl, pendingActionable.id);
                if (pendingActionable.kind === 'movement') logMovement('walk', settings.movementDurationMinutes * 60);
              }}
            >
              Terminé
            </Button>
            <Button
              icon={<Undo2 size={16} aria-hidden="true" />}
              disabled={!pendingActionable}
              onClick={() => pendingActionable && setEventStatus(pendingActionable.id, 'snoozed', 5)}
            >
              Reporter
            </Button>
            <Button
              variant="ghost"
              icon={<SkipForward size={16} aria-hidden="true" />}
              disabled={!pendingActionable}
              onClick={() => pendingActionable && setEventStatus(pendingActionable.id, 'skipped')}
            >
              Ignorer
            </Button>
            <Button icon={<Plus size={16} aria-hidden="true" />} onClick={() => setTimer(addMinutes(timer, 5))}>
              5 minutes
            </Button>
            {timer.status === 'running' ? (
              <Button icon={<Pause size={16} aria-hidden="true" />} onClick={() => setTimer(pauseTimer(timer, Date.now()))}>
                Pause
              </Button>
            ) : (
              <Button
                icon={<Play size={16} aria-hidden="true" />}
                onClick={() => {
                  void unlockAudio();
                  setTimer(startTimer(timer, Date.now()));
                }}
              >
                Démarrer
              </Button>
            )}
          </div>

          <p className="mt-3 text-xs text-plum-400 dark:text-blush-200/70">
            {pendingActionable
              ? `Ces boutons agissent sur : ${pendingActionable.title}.`
              : 'Aucune action en attente pour l’instant.'}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2">
            {QUICK_WATER_AMOUNTS.map((amount) => (
              <Button key={amount} size="sm" icon={<Droplets size={14} aria-hidden="true" />} onClick={() => addWater(amount)}>
                {amount} ml
              </Button>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <SectionTitle eyebrow="Concentration" title="Minuteur" action={<Link className="text-sm underline" to="/concentration">Tâches</Link>} />
        <FocusTimer />
      </Card>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="flex flex-col items-center text-center">
          <SectionTitle eyebrow="Hydratation" title={formatMl(hydration.consumedMl)} />
          <ProgressRing
            ratio={hydration.ratio}
            size={140}
            ariaLabel="Progression de l’hydratation"
            gradient={['#C4B5E4', '#DA8F98']}
            label={
              <>
                <span className="font-display text-2xl text-plum-700 dark:text-cream-50">{Math.round(hydration.ratio * 100)} %</span>
                <span className="text-xs text-plum-400 dark:text-blush-200/70">de {formatMl(hydration.goalMl)}</span>
              </>
            }
          />
          <p className="mt-3 text-sm text-plum-500 dark:text-blush-200/80">
            {hydration.reached ? 'Objectif atteint, bravo' : `Reste ${formatMl(hydration.remainingMl)} avant ${settings.dayEnd}`}
          </p>
          <Link to="/hydratation" className="mt-2 text-sm text-plum-500 underline dark:text-blush-200">
            Détail des prises
          </Link>
        </Card>

        <Card className="flex flex-col items-center text-center">
          <SectionTitle eyebrow="Jeûne intermittent" title={fasting.phase === 'fasting' ? 'Jeûne en cours' : 'Fenêtre ouverte'} />
          <ProgressRing
            ratio={fasting.ratio}
            size={140}
            ariaLabel="Progression du jeûne"
            gradient={fasting.phase === 'fasting' ? ['#8B75BC', '#C4B5E4'] : ['#F2B98F', '#DA8F98']}
            label={
              <>
                <span className="font-display text-2xl text-plum-700 dark:text-cream-50">
                  {formatDuration(fasting.elapsedMinutes)}
                </span>
                <span className="text-xs text-plum-400 dark:text-blush-200/70">sur {formatDuration(fasting.totalMinutes)}</span>
              </>
            }
          />
          <p className="mt-3 text-sm text-plum-500 dark:text-blush-200/80">
            {fasting.phase === 'fasting' ? 'Ouverture à' : 'Fermeture à'} {fasting.switchesAt}
          </p>
          <Link to="/jeune" className="mt-2 text-sm text-plum-500 underline dark:text-blush-200">
            Repas du jour
          </Link>
        </Card>

        <Card className="flex flex-col items-center text-center">
          <SectionTitle eyebrow="Mouvements" title={`${day.movements.length} aujourd’hui`} />
          <div className="grid h-[140px] w-[140px] place-items-center rounded-full bg-gradient-to-br from-lavender-100 to-blush-100 dark:from-white/5 dark:to-white/[0.02]">
            <Activity size={44} aria-hidden="true" className="text-lavender-500 dark:text-blush-200" />
          </div>
          <p className="mt-3 text-sm text-plum-500 dark:text-blush-200/80">
            Une micro-pause active toutes les {settings.movementIntervalMinutes} minutes.
          </p>
          <Link to="/mouvements" className="mt-2 text-sm text-plum-500 underline dark:text-blush-200">
            Choisir un mouvement
          </Link>
        </Card>
      </div>

      <Card>
        <SectionTitle
          eyebrow="Chronologie"
          title="Le fil de la journée"
          action={
            <Link className="text-sm underline" to="/planning">
              Tout voir
            </Link>
          }
        />
        <Timeline entries={upcoming} events={day.events} nowMinute={minute} onStatus={setEventStatus} limit={8} />
      </Card>
    </div>
  );
}
