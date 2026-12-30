import { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Scale, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Modal,
  ProgressRing,
  SectionTitle,
  Select,
  TextInput,
} from '@/components/ui';
import { TimeInput } from '@/components/ui/fields';
import { MEAL_SUGGESTIONS, PLATE_PARTS, SLOT_LABEL } from '@/data/meals';
import { getFastingStatus, getFastingWindows, isFastingDayRespected } from '@/lib/fasting';
import { createId } from '@/lib/id';
import { formatWeight } from '@/lib/format';
import { dateFromKey, formatDuration, formatShortDate, formatWeekday } from '@/lib/time';
import { useApp } from '@/state/AppStore';
import { useNow } from '@/state/useNow';
import type { Meal, MealSlot } from '@/types';

function BalancedPlate() {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <figure className="flex items-center gap-4">
      <svg viewBox="0 0 140 140" className="h-32 w-32" role="img" aria-label="Assiette équilibrée : moitié légumes, un quart protéines, un quart féculents">
        <circle cx="70" cy="70" r="62" fill="var(--illus-soft)" />
        {PLATE_PARTS.map((part) => {
          const length = circumference * part.share;
          const element = (
            <circle
              key={part.id}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={part.color}
              strokeWidth="26"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 70 70)"
            />
          );
          offset += length;
          return element;
        })}
        <circle cx="70" cy="70" r="26" className="fill-cream-50 dark:fill-plum-800" />
      </svg>
      <figcaption className="space-y-1.5 text-sm">
        {PLATE_PARTS.map((part) => (
          <span key={part.id} className="flex items-center gap-2 text-plum-500 dark:text-blush-200/80">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: part.color }} />
            {part.label} · {Math.round(part.share * 100)} %
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

const EMPTY_MEAL: Omit<Meal, 'id'> = {
  slot: 'lunch',
  name: '',
  time: '12:30',
  foods: [],
  portion: '',
  notes: '',
  eaten: false,
};

export function Fasting() {
  const { settings, day, history, upsertMeal, removeMeal, startFast, endFast, setWeight } = useApp();
  const now = useNow(30_000);
  const status = getFastingStatus(settings, now, day);
  const windows = getFastingWindows(settings);
  const [editing, setEditing] = useState<Meal | null>(null);
  const [foodsText, setFoodsText] = useState('');

  const recentDays = useMemo(() => [...history.filter((record) => record.date !== day.date), day].slice(-7), [history, day]);
  const respectedCount = recentDays.filter((record) => isFastingDayRespected(settings, record)).length;

  const openEditor = (meal: Meal) => {
    setEditing(meal);
    setFoodsText(meal.foods.join(', '));
  };

  const saveEditor = () => {
    if (!editing) return;
    upsertMeal({
      ...editing,
      name: editing.name.trim() || SLOT_LABEL[editing.slot],
      foods: foodsText
        .split(',')
        .map((food) => food.trim())
        .filter(Boolean),
    });
    setEditing(null);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Card>
        <SectionTitle
          eyebrow={`Protocole ${windows.label}`}
          title={status.phase === 'fasting' ? 'Jeûne en cours' : 'Fenêtre alimentaire ouverte'}
          action={<Chip tone={status.phase === 'fasting' ? 'lavender' : 'peach'}>{status.manual ? 'démarré manuellement' : 'automatique'}</Chip>}
        />
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <ProgressRing
            ratio={status.ratio}
            size={180}
            thickness={14}
            gradient={status.phase === 'fasting' ? ['#8B75BC', '#C4B5E4'] : ['#F2B98F', '#DA8F98']}
            ariaLabel={status.phase === 'fasting' ? 'Progression du jeûne' : 'Progression de la fenêtre alimentaire'}
            label={
              <>
                <span className="font-display text-3xl text-plum-700 dark:text-cream-50">{formatDuration(status.elapsedMinutes)}</span>
                <span className="text-sm text-plum-400 dark:text-blush-200/70">sur {formatDuration(status.totalMinutes)}</span>
              </>
            }
          />
          <div className="flex-1 space-y-3">
            <p className="text-sm text-plum-500 dark:text-blush-200/80">
              Fenêtre alimentaire de {settings.eatingStart} à {settings.eatingEnd}. Jeûne de {settings.eatingEnd} à{' '}
              {settings.eatingStart}, soit {formatDuration(windows.fastingMinutes)}.
            </p>
            <p className="text-sm text-plum-500 dark:text-blush-200/80">
              {status.phase === 'fasting' ? 'Ouverture prévue à' : 'Fermeture prévue à'}{' '}
              <strong className="font-medium text-plum-700 dark:text-cream-50">{status.switchesAt}</strong> · reste{' '}
              {formatDuration(status.remainingMinutes)}.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={startFast} disabled={status.manual}>
                Commencer le jeûne maintenant
              </Button>
              <Button onClick={endFast} disabled={!status.manual}>
                Terminer le jeûne
              </Button>
            </div>
            <p className="rounded-xl2 bg-lavender-50 px-4 py-3 text-sm text-plum-500 dark:bg-white/5 dark:text-blush-200/80">
              L’eau nature, le thé et le café sans sucre sont compatibles avec la période de jeûne.
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <SectionTitle
            eyebrow="Repas"
            title="Journée alimentaire"
            action={
              <Button
                size="sm"
                icon={<Plus size={15} aria-hidden="true" />}
                onClick={() => openEditor({ ...EMPTY_MEAL, id: createId('meal') })}
              >
                Ajouter
              </Button>
            }
          />
          {day.meals.length === 0 ? (
            <EmptyState title="Aucun repas planifié" description="Ajoutez votre déjeuner, une collation et votre dîner pour garder le rythme." />
          ) : (
            <ul className="space-y-2">
              {[...day.meals]
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((meal) => (
                  <li
                    key={meal.id}
                    className="flex flex-wrap items-center gap-3 rounded-xl2 border border-cream-300/70 bg-white/60 px-4 py-3 dark:border-white/5 dark:bg-plum-800/50"
                  >
                    <Button
                      size="sm"
                      variant={meal.eaten ? 'primary' : 'secondary'}
                      aria-label={meal.eaten ? 'Marquer comme non pris' : 'Marquer comme pris'}
                      onClick={() => upsertMeal({ ...meal, eaten: !meal.eaten })}
                    >
                      <Check size={15} aria-hidden="true" />
                    </Button>
                    <time className="font-mono text-sm tabular-nums text-plum-500 dark:text-blush-200/80">{meal.time}</time>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-plum-700 dark:text-cream-100">{meal.name}</p>
                      {meal.foods.length > 0 ? (
                        <p className="text-xs text-plum-400 dark:text-blush-200/70">{meal.foods.join(' · ')}</p>
                      ) : null}
                      {meal.notes ? <p className="text-xs italic text-plum-400 dark:text-blush-200/70">{meal.notes}</p> : null}
                    </div>
                    <Chip tone="neutral">{SLOT_LABEL[meal.slot]}</Chip>
                    <Button size="sm" variant="ghost" aria-label={`Modifier ${meal.name}`} onClick={() => openEditor(meal)}>
                      <Pencil size={15} aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="ghost" aria-label={`Supprimer ${meal.name}`} onClick={() => removeMeal(meal.id)}>
                      <Trash2 size={15} aria-hidden="true" />
                    </Button>
                  </li>
                ))}
            </ul>
          )}

          <div className="mt-6">
            <p className="eyebrow mb-2">Idées de repas équilibrés</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {MEAL_SUGGESTIONS.map((suggestion) => (
                <li key={suggestion.id} className="card-quiet">
                  <p className="text-sm font-medium text-plum-700 dark:text-cream-100">{suggestion.name}</p>
                  <p className="mt-0.5 text-xs text-plum-400 dark:text-blush-200/70">{suggestion.foods.join(' · ')}</p>
                  <p className="mt-1.5 text-xs text-plum-500 dark:text-blush-200/80">{suggestion.why}</p>
                  <Button
                    size="sm"
                    className="mt-2"
                    onClick={() =>
                      upsertMeal({
                        id: createId('meal'),
                        slot: suggestion.slot,
                        name: suggestion.name,
                        time: suggestion.slot === 'lunch' ? '12:30' : suggestion.slot === 'snack' ? '16:30' : '19:15',
                        foods: suggestion.foods,
                        portion: '1 portion',
                        notes: '',
                        eaten: false,
                      })
                    }
                  >
                    Planifier
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <SectionTitle eyebrow="Repère" title="Assiette équilibrée" />
            <BalancedPlate />
            <p className="mt-3 text-xs text-plum-400 dark:text-blush-200/70">
              Repère visuel général. Aucune restriction ni objectif calorique n’est proposé : pour un accompagnement personnalisé,
              parlez-en à un professionnel de santé.
            </p>
          </Card>

          <Card>
            <SectionTitle eyebrow="Régularité" title={`${respectedCount} / ${recentDays.length} jours respectés`} />
            {recentDays.length === 0 ? (
              <p className="text-sm text-plum-400 dark:text-blush-200/70">L’historique se remplira au fil des jours.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {recentDays.map((record) => {
                  const respected = isFastingDayRespected(settings, record);
                  const date = dateFromKey(record.date);
                  return (
                    <li
                      key={record.date}
                      className={`flex w-16 flex-col items-center rounded-xl px-2 py-2 text-center text-xs ${
                        respected ? 'bg-sage-200 text-sage-500 dark:bg-sage-400/20 dark:text-sage-200' : 'bg-cream-200 text-plum-400 dark:bg-plum-700 dark:text-cream-200/70'
                      }`}
                    >
                      <span className="font-medium">{formatWeekday(date)}</span>
                      <span>{formatShortDate(date)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {settings.weightTracking ? (
            <Card>
              <SectionTitle eyebrow="Suivi facultatif" title="Poids du jour" />
              <div className="flex items-end gap-3">
                <Field label="Poids (kg)">
                  {(id) => (
                    <TextInput
                      id={id}
                      type="number"
                      min={30}
                      max={250}
                      step={0.1}
                      value={day.weightKg ?? ''}
                      onChange={(event) => setWeight(event.target.value === '' ? null : Number(event.target.value))}
                    />
                  )}
                </Field>
                <Scale size={20} aria-hidden="true" className="mb-3 text-blush-400" />
              </div>
              <p className="mt-2 text-xs text-plum-400 dark:text-blush-200/70">
                {day.weightKg ? `Enregistré : ${formatWeight(day.weightKg)}.` : 'Champ optionnel, à remplir seulement si cela vous est utile.'}
              </p>
            </Card>
          ) : null}
        </div>
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={day.meals.some((meal) => meal.id === editing?.id) ? 'Modifier le repas' : 'Nouveau repas'}>
        {editing ? (
          <div className="space-y-3">
            <Field label="Nom du repas">
              {(id) => (
                <TextInput
                  id={id}
                  value={editing.name}
                  placeholder="Bol de quinoa et légumes"
                  onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                />
              )}
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Moment">
                {(id) => (
                  <Select
                    id={id}
                    value={editing.slot}
                    onChange={(event) => setEditing({ ...editing, slot: event.target.value as MealSlot })}
                  >
                    <option value="lunch">Déjeuner</option>
                    <option value="snack">Collation</option>
                    <option value="dinner">Dîner</option>
                  </Select>
                )}
              </Field>
              <Field label="Heure">
                {(id) => (
                  <TimeInput id={id} value={editing.time} onValue={(time) => setEditing({ ...editing, time })} />
                )}
              </Field>
            </div>
            <Field label="Aliments" hint="Séparez par des virgules.">
              {(id) => <TextInput id={id} value={foodsText} onChange={(event) => setFoodsText(event.target.value)} />}
            </Field>
            <Field label="Portion">
              {(id) => (
                <TextInput
                  id={id}
                  value={editing.portion}
                  placeholder="1 bol, 1 assiette…"
                  onChange={(event) => setEditing({ ...editing, portion: event.target.value })}
                />
              )}
            </Field>
            <Field label="Notes personnelles">
              {(id) => (
                <TextInput
                  id={id}
                  value={editing.notes}
                  placeholder="Digestion, satiété, envie…"
                  onChange={(event) => setEditing({ ...editing, notes: event.target.value })}
                />
              )}
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button onClick={() => setEditing(null)}>Annuler</Button>
              <Button variant="primary" onClick={saveEditor}>
                Enregistrer
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
