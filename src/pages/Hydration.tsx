import { useMemo } from 'react';
import { Check, Droplets, Trash2 } from 'lucide-react';
import { Button, Card, Chip, EmptyState, Field, ProgressRing, SectionTitle, Select, Toggle } from '@/components/ui';
import { NumberInput } from '@/components/ui/fields';
import { GLASS_SIZES, QUICK_WATER_AMOUNTS, LIMITS } from '@/config/defaults';
import { buildWaterSlots, redistributeRemaining, summarizeHydration } from '@/lib/hydration';
import { formatMl } from '@/lib/format';
import { formatTime, minutesOfDay, parseTime } from '@/lib/time';
import { useApp } from '@/state/AppStore';
import { useNow } from '@/state/useNow';

export function Hydration() {
  const { settings, updateSettings, day, addWater, removeWater, setEventStatus } = useApp();
  const now = useNow(30_000);
  const minute = minutesOfDay(now);
  const summary = summarizeHydration(settings, day.water);
  const slots = useMemo(() => buildWaterSlots(settings), [settings]);
  const catchUp = useMemo(
    () => (summary.reached ? [] : redistributeRemaining(settings, summary.consumedMl, minute)),
    [settings, summary.consumedMl, summary.reached, minute],
  );

  const missed = slots.filter(
    (slot) =>
      slot.minutes + (day.events[slot.id]?.snoozeMinutes ?? 0) < minute &&
      !['done', 'skipped'].includes(day.events[slot.id]?.status ?? 'pending'),
  ).length;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Card className="relative overflow-hidden">
        <SectionTitle eyebrow="Hydratation" title="Objectif du jour" />
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <div className="relative">
            <ProgressRing
              ratio={summary.ratio}
              size={188}
              thickness={15}
              gradient={['#C4B5E4', '#DA8F98']}
              ariaLabel="Progression de l’hydratation"
              label={
                <>
                  <span className="font-display text-3xl text-plum-700 dark:text-cream-50">{formatMl(summary.consumedMl)}</span>
                  <span className="text-sm text-plum-400 dark:text-blush-200/70">sur {formatMl(summary.goalMl)}</span>
                </>
              }
            />
            {summary.reached ? (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                {[0, 1, 2, 3, 4].map((index) => (
                  <span
                    key={index}
                    className="absolute bottom-6 h-2.5 w-2.5 rounded-full bg-blush-300 animate-rise"
                    style={{ left: `${18 + index * 16}%`, animationDelay: `${index * 0.35}s` }}
                  />
                ))}
              </div>
            ) : null}
          </div>

          <div className="w-full flex-1 space-y-4">
            <p className="text-sm text-plum-500 dark:text-blush-200/80">
              {summary.reached
                ? 'Objectif atteint, bravo. Continuez à boire selon votre soif.'
                : `Il reste ${formatMl(summary.remainingMl)} à boire${minute < parseTime(settings.dayEnd) ? ` avant ${settings.dayEnd}` : ' aujourd’hui'}.`}
            </p>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {QUICK_WATER_AMOUNTS.map((amount) => (
                <Button key={amount} icon={<Droplets size={15} aria-hidden="true" />} onClick={() => addWater(amount)}>
                  {amount} ml
                </Button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Objectif quotidien (ml)">
                {(id) => (
                  <NumberInput id={id} min={LIMITS.waterGoalMl[0]} max={LIMITS.waterGoalMl[1]} step={50} value={settings.waterGoalMl} onValue={(value) => updateSettings({ waterGoalMl: value })} />
                )}
              </Field>
              <Field label="Contenance du verre">
                {(id) => (
                  <Select
                    id={id}
                    value={settings.glassSizeMl}
                    onChange={(event) => updateSettings({ glassSizeMl: Number(event.target.value) })}
                  >
                    {GLASS_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size} ml
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>

            <Toggle
              checked={settings.hydrationDuringLunch}
              onChange={(next) => updateSettings({ hydrationDuringLunch: next })}
              label="Rappels pendant le déjeuner"
              description={`Désactivé par défaut : aucune prise n’est programmée entre ${settings.lunchStart} et ${settings.lunchEnd}.`}
            />
          </div>
        </div>

        <p className="mt-4 rounded-xl2 bg-lavender-50 px-4 py-3 text-sm text-plum-500 dark:bg-white/5 dark:text-blush-200/80">
          L’eau nature est autorisée pendant le jeûne : boire ne rompt pas votre fenêtre de jeûne.
        </p>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionTitle
            eyebrow="Prises prévues"
            title={`${slots.length} verres répartis`}
            action={missed > 0 ? <Chip tone="peach">{missed} en retard</Chip> : null}
          />
          <ul className="space-y-2">
            {slots.map((slot) => {
              const status = day.events[slot.id]?.status ?? 'pending';
              const snooze = day.events[slot.id]?.snoozeMinutes ?? 0;
              return (
                <li
                  key={slot.id}
                  className="flex items-center gap-3 rounded-xl2 border border-cream-300/70 bg-white/60 px-4 py-2.5 dark:border-white/5 dark:bg-plum-800/50"
                >
                  <time className="font-mono text-sm tabular-nums text-plum-500 dark:text-blush-200/80">
                    {formatTime(slot.minutes + snooze)}
                  </time>
                  <span className="flex-1 text-sm">{slot.volumeMl} ml</span>
                  {status === 'done' ? (
                    <Chip tone="sage">Bu</Chip>
                  ) : status === 'skipped' ? (
                    <Chip tone="neutral">Ignoré</Chip>
                  ) : (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Check size={14} aria-hidden="true" />}
                      onClick={() => {
                        setEventStatus(slot.id, 'done');
                      }}
                    >
                      Bu
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>

          {catchUp.length > 0 ? (
            <div className="mt-4 rounded-xl2 bg-blush-50 px-4 py-3 dark:bg-white/5">
              <p className="eyebrow">Nouveau rythme proposé</p>
              <p className="mt-1 text-sm text-plum-500 dark:text-blush-200/80">
                {catchUp.map((slot) => `${formatTime(slot.minutes)} · ${slot.volumeMl} ml`).join('  ·  ')}
              </p>
            </div>
          ) : null}
        </Card>

        <Card>
          <SectionTitle eyebrow="Journal" title="Ce que vous avez bu" />
          {day.water.length === 0 ? (
            <EmptyState title="Rien d’enregistré" description="Utilisez les boutons rapides pour ajouter votre premier verre." />
          ) : (
            <ul className="space-y-2">
              {[...day.water].reverse().map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center gap-3 rounded-xl2 border border-cream-300/70 bg-white/60 px-4 py-2.5 dark:border-white/5 dark:bg-plum-800/50"
                >
                  <Droplets size={16} aria-hidden="true" className="text-blush-400" />
                  <span className="flex-1 text-sm">{entry.ml} ml</span>
                  <time className="font-mono text-xs tabular-nums text-plum-400 dark:text-blush-200/70">
                    {new Date(entry.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </time>
                  <Button size="sm" variant="ghost" aria-label="Annuler cette prise" onClick={() => removeWater(entry.id)}>
                    <Trash2 size={15} aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
