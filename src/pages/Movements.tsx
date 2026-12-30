import { useEffect, useMemo, useState } from 'react';
import { Check, Play, RefreshCw, ShieldAlert, Undo2 } from 'lucide-react';
import { Button, Card, Chip, SectionTitle } from '@/components/ui';
import { MovementIllustration } from '@/components/movements/illustrations';
import { MOVEMENTS, suggestMovement } from '@/data/movements';
import { formatClock } from '@/lib/time';
import { playChime, unlockAudio } from '@/lib/sound';
import { useApp } from '@/state/AppStore';
import type { MovementDefinition } from '@/types';

function MovementCard({ movement, onReplace }: { movement: MovementDefinition; onReplace: () => void }) {
  const { logMovement, settings, pushAlert } = useApp();
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (secondsLeft === null) return;
    if (secondsLeft <= 0) {
      setSecondsLeft(null);
      setDone(true);
      logMovement(movement.id, movement.durationSeconds);
      if (settings.soundEnabled) playChime('movement', settings.volume);
      pushAlert({ title: 'Mouvement terminé', body: `${movement.name} · c’est noté.`, actionable: false });
      return;
    }
    const id = window.setTimeout(() => setSecondsLeft((value) => (value === null ? null : value - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [secondsLeft, movement, logMovement, settings.soundEnabled, settings.volume, pushAlert]);

  return (
    <Card as="li" className="flex flex-col">
      <div className="flex items-start gap-4">
        <div className="h-24 w-24 shrink-0">
          <MovementIllustration id={movement.id} alt={movement.alt} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg text-plum-700 dark:text-cream-50">{movement.name}</h3>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Chip tone="lavender">{movement.family}</Chip>
            <Chip tone="neutral">{movement.repetitions ?? `${Math.round(movement.durationSeconds / 60)} min`}</Chip>
            {done ? <Chip tone="sage">Fait</Chip> : null}
          </div>
        </div>
      </div>

      <ol className="mt-4 flex-1 list-decimal space-y-1.5 pl-5 text-sm text-plum-500 marker:text-blush-400 dark:text-blush-200/80">
        {movement.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <p className="mt-3 flex items-start gap-2 rounded-xl bg-peach-50 px-3 py-2 text-xs text-plum-500 dark:bg-white/5 dark:text-blush-200/80">
        <ShieldAlert size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-peach-500" />
        {movement.safety}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {secondsLeft === null ? (
          <Button
            variant="primary"
            icon={<Play size={15} aria-hidden="true" />}
            onClick={() => {
              void unlockAudio();
              setDone(false);
              setSecondsLeft(movement.durationSeconds);
            }}
          >
            Commencer
          </Button>
        ) : (
          <span className="font-mono text-2xl tabular-nums text-plum-700 dark:text-cream-50" aria-live="polite">
            {formatClock(secondsLeft * 1000)}
          </span>
        )}
        <Button
          icon={<Check size={15} aria-hidden="true" />}
          onClick={() => {
            setSecondsLeft(null);
            setDone(true);
            logMovement(movement.id, movement.durationSeconds);
          }}
        >
          Terminé
        </Button>
        <Button
          variant="ghost"
          icon={<Undo2 size={15} aria-hidden="true" />}
          onClick={() => {
            setSecondsLeft(null);
            pushAlert({ title: 'Mouvement reporté', body: 'Il vous sera reproposé à la prochaine micro-pause.', actionable: false });
          }}
        >
          Reporter
        </Button>
        <Button variant="ghost" icon={<RefreshCw size={15} aria-hidden="true" />} onClick={onReplace}>
          Remplacer
        </Button>
      </div>
    </Card>
  );
}

export function Movements() {
  const { day, settings } = useApp();
  const [featuredIndex, setFeaturedIndex] = useState(() => day.movements.length);
  const featured = useMemo(() => suggestMovement(featuredIndex), [featuredIndex]);
  const others = MOVEMENTS.filter((movement) => movement.id !== featured.id);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Card>
        <SectionTitle
          eyebrow="Mouvements"
          title="Micro-pause active"
          action={<Chip tone="blush">{day.movements.length} aujourd’hui</Chip>}
        />
        <p className="text-sm text-plum-500 dark:text-blush-200/80">
          Une pause active toutes les {settings.movementIntervalMinutes} minutes, de {settings.movementDurationMinutes} minutes
          environ. Voici la suggestion du moment.
        </p>
      </Card>

      <ul className="grid gap-5 lg:grid-cols-2">
        <MovementCard movement={featured} onReplace={() => setFeaturedIndex((index) => index + 1)} />
        {others.map((movement) => (
          <MovementCard key={movement.id} movement={movement} onReplace={() => setFeaturedIndex((index) => index + 1)} />
        ))}
      </ul>

      <Card>
        <p className="text-sm text-plum-500 dark:text-blush-200/80">
          Ces mouvements sont des conseils généraux de bien-être et ne remplacent pas un avis médical. Arrêtez-vous en cas de
          douleur inhabituelle et parlez-en à un professionnel de santé.
        </p>
      </Card>
    </div>
  );
}
