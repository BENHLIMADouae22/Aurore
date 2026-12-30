import { Card, Chip, SectionTitle } from '@/components/ui';
import { Timeline } from '@/components/dashboard/Timeline';
import { countFocusSessions, getDayShape } from '@/lib/schedule';
import { buildWaterSlots } from '@/lib/hydration';
import { buildMovementSlots } from '@/lib/schedule';
import { formatDuration, minutesOfDay } from '@/lib/time';
import { useApp } from '@/state/AppStore';
import { useNow } from '@/state/useNow';
import { useTimeline } from '@/state/useScheduler';

function Stat({ label, value, hint, tone }: { label: string; value: string; hint: string; tone: 'blush' | 'lavender' | 'peach' }) {
  const tones = {
    blush: 'from-blush-100 to-blush-50 dark:from-blush-400/15 dark:to-transparent',
    lavender: 'from-lavender-100 to-lavender-50 dark:from-lavender-400/15 dark:to-transparent',
    peach: 'from-peach-100 to-peach-50 dark:from-peach-300/15 dark:to-transparent',
  } as const;
  return (
    <div className={`rounded-xl2 bg-gradient-to-br p-4 ${tones[tone]}`}>
      <p className="eyebrow">{label}</p>
      <p className="mt-1 font-display text-2xl text-plum-700 dark:text-cream-50">{value}</p>
      <p className="mt-0.5 text-xs text-plum-400 dark:text-blush-200/70">{hint}</p>
    </div>
  );
}

export function Planning() {
  const { settings, day, setEventStatus } = useApp();
  const now = useNow(30_000);
  const timeline = useTimeline();
  const shape = getDayShape(settings);
  const waterSlots = buildWaterSlots(settings);
  const movementSlots = buildMovementSlots(settings);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Card>
        <SectionTitle
          eyebrow="Planning"
          title={`Journée de ${settings.dayStart} à ${settings.dayEnd}`}
          action={<Chip tone="lavender">{countFocusSessions(settings)} sessions prévues</Chip>}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Présence totale" value={formatDuration(shape.totalMinutes)} hint={`${settings.dayStart} → ${settings.dayEnd}`} tone="lavender" />
          <Stat label="Pause déjeuner" value={formatDuration(shape.lunchMinutes)} hint={`${settings.lunchStart} → ${settings.lunchEnd}`} tone="peach" />
          <Stat label="Temps de travail" value={formatDuration(shape.workingMinutes)} hint="hors déjeuner" tone="blush" />
        </div>
        <p className="mt-4 text-sm text-plum-500 dark:text-blush-200/80">
          {waterSlots.length} prises d’eau et {movementSlots.length} micro-pauses actives sont réparties sur ce temps de travail.
          Les sessions s’interrompent pendant le déjeuner et reprennent à {settings.lunchEnd}.
        </p>
      </Card>

      <Card>
        <SectionTitle eyebrow="Chronologie complète" title="Toutes les actions du jour" />
        <Timeline entries={timeline} events={day.events} nowMinute={minutesOfDay(now)} onStatus={setEventStatus} />
      </Card>
    </div>
  );
}
