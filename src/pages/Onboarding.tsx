import { useState } from 'react';
import { ArrowLeft, ArrowRight, Bell, Check } from 'lucide-react';
import { Button, Card, Field, Select, TextInput, Toggle, cx } from '@/components/ui';
import { GLASS_SIZES } from '@/config/defaults';
import { getDayShape } from '@/lib/schedule';
import { buildWaterSlots } from '@/lib/hydration';
import { getFastingWindows } from '@/lib/fasting';
import { formatDuration, formatTime } from '@/lib/time';
import { notificationSupport, requestNotificationPermission, type PermissionState } from '@/lib/notifications';
import { unlockAudio } from '@/lib/sound';
import { useApp } from '@/state/AppStore';

const STEPS = ['Bienvenue', 'Vos horaires', 'Eau et mouvement', 'Jeûne', 'Rappels'] as const;

export function Onboarding() {
  const { settings, updateSettings } = useApp();
  const [step, setStep] = useState(0);
  const [permission, setPermission] = useState<PermissionState>(() => notificationSupport());

  const shape = getDayShape(settings);
  const slots = buildWaterSlots(settings);
  const windows = getFastingWindows(settings);

  const finish = () => {
    void unlockAudio();
    updateSettings({ onboarded: true });
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-4 py-10">
      <div className="mb-6 flex items-center gap-2" role="list" aria-label="Étapes de configuration">
        {STEPS.map((label, index) => (
          <div
            key={label}
            role="listitem"
            aria-current={index === step ? 'step' : undefined}
            className={cx(
              'h-1.5 flex-1 rounded-full transition-colors',
              index <= step ? 'bg-gradient-to-r from-blush-300 to-lavender-400' : 'bg-cream-300 dark:bg-plum-700',
            )}
          />
        ))}
      </div>

      <Card>
        <p className="eyebrow">
          Étape {step + 1} sur {STEPS.length}
        </p>

        {step === 0 ? (
          <div className="mt-2 space-y-4">
            <h1 className="font-display text-3xl text-plum-700 dark:text-cream-50">Bienvenue dans Aurore</h1>
            <p className="text-plum-500 dark:text-blush-200/80">
              Aurore organise votre journée de bureau : sessions de concentration, micro-pauses pour bouger, un litre et demi
              d’eau réparti dans la journée, et un suivi simple de votre jeûne 16/8.
            </p>
            <p className="text-sm text-plum-400 dark:text-blush-200/70">
              Tout reste sur votre appareil. Cinq questions rapides et vous pourrez commencer. Vous retrouverez chaque réglage
              dans les paramètres.
            </p>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="mt-2 space-y-4">
            <h1 className="font-display text-2xl text-plum-700 dark:text-cream-50">Vos horaires de travail</h1>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Début de journée">
                {(id) => <TextInput id={id} type="time" value={settings.dayStart} onChange={(e) => updateSettings({ dayStart: e.target.value })} />}
              </Field>
              <Field label="Fin de journée">
                {(id) => <TextInput id={id} type="time" value={settings.dayEnd} onChange={(e) => updateSettings({ dayEnd: e.target.value })} />}
              </Field>
              <Field label="Début du déjeuner">
                {(id) => <TextInput id={id} type="time" value={settings.lunchStart} onChange={(e) => updateSettings({ lunchStart: e.target.value })} />}
              </Field>
              <Field label="Fin du déjeuner">
                {(id) => <TextInput id={id} type="time" value={settings.lunchEnd} onChange={(e) => updateSettings({ lunchEnd: e.target.value })} />}
              </Field>
            </div>
            <p className="rounded-xl2 bg-lavender-50 px-4 py-3 text-sm text-plum-500 dark:bg-white/5 dark:text-blush-200/80">
              Présence de {formatDuration(shape.totalMinutes)}, dont {formatDuration(shape.lunchMinutes)} de déjeuner. Il reste{' '}
              <strong className="font-medium">{formatDuration(shape.workingMinutes)}</strong> de temps de travail réel.
            </p>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="mt-2 space-y-4">
            <h1 className="font-display text-2xl text-plum-700 dark:text-cream-50">Eau et mouvement</h1>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Objectif d’eau (ml)">
                {(id) => (
                  <TextInput id={id} type="number" min={500} max={4000} step={50} value={settings.waterGoalMl} onChange={(e) => updateSettings({ waterGoalMl: Number(e.target.value) })} />
                )}
              </Field>
              <Field label="Contenance du verre">
                {(id) => (
                  <Select id={id} value={settings.glassSizeMl} onChange={(e) => updateSettings({ glassSizeMl: Number(e.target.value) })}>
                    {GLASS_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size} ml
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Une micro-pause toutes les (min)">
                {(id) => (
                  <TextInput id={id} type="number" min={15} max={180} step={5} value={settings.movementIntervalMinutes} onChange={(e) => updateSettings({ movementIntervalMinutes: Number(e.target.value) })} />
                )}
              </Field>
              <Field label="Durée d’un mouvement (min)">
                {(id) => (
                  <TextInput id={id} type="number" min={1} max={10} value={settings.movementDurationMinutes} onChange={(e) => updateSettings({ movementDurationMinutes: Number(e.target.value) })} />
                )}
              </Field>
            </div>
            <p className="rounded-xl2 bg-blush-50 px-4 py-3 text-sm text-plum-500 dark:bg-white/5 dark:text-blush-200/80">
              {slots.length} prises prévues : {slots.map((slot) => formatTime(slot.minutes)).join(' · ')}.
            </p>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="mt-2 space-y-4">
            <h1 className="font-display text-2xl text-plum-700 dark:text-cream-50">Votre fenêtre alimentaire</h1>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Ouverture">
                {(id) => <TextInput id={id} type="time" value={settings.eatingStart} onChange={(e) => updateSettings({ eatingStart: e.target.value })} />}
              </Field>
              <Field label="Fermeture">
                {(id) => <TextInput id={id} type="time" value={settings.eatingEnd} onChange={(e) => updateSettings({ eatingEnd: e.target.value })} />}
              </Field>
            </div>
            <p className="rounded-xl2 bg-peach-50 px-4 py-3 text-sm text-plum-500 dark:bg-white/5 dark:text-blush-200/80">
              Protocole {windows.label} : {formatDuration(windows.eatingMinutes)} pour manger, {formatDuration(windows.fastingMinutes)}{' '}
              de jeûne. L’eau reste autorisée pendant le jeûne.
            </p>
            <Toggle
              checked={settings.weightTracking}
              onChange={(next) => updateSettings({ weightTracking: next })}
              label="Suivre mon poids"
              description="Optionnel, désactivé par défaut."
            />
          </div>
        ) : null}

        {step === 4 ? (
          <div className="mt-2 space-y-4">
            <h1 className="font-display text-2xl text-plum-700 dark:text-cream-50">Les rappels</h1>
            <p className="text-plum-500 dark:text-blush-200/80">
              Aurore vous prévient à chaque action : session, pause, verre d’eau, mouvement, repas. Autorisez les notifications
              pour les recevoir hors de l’onglet.
            </p>
            <Button variant="primary" icon={<Bell size={16} aria-hidden="true" />} disabled={permission === 'granted' || permission === 'unsupported'} onClick={() => void requestNotificationPermission().then(setPermission)}>
              {permission === 'granted' ? 'Notifications autorisées' : 'Autoriser les notifications'}
            </Button>
            <p className="text-sm text-plum-400 dark:text-blush-200/70">
              Si vous préférez refuser, les rappels s’afficheront directement dans l’application sous forme de bannières, avec les
              mêmes boutons Terminé, Reporter et Ignorer.
            </p>
            <Toggle checked={settings.soundEnabled} onChange={(next) => updateSettings({ soundEnabled: next })} label="Son d’alarme" />
          </div>
        ) : null}

        <div className="mt-6 flex items-center justify-between gap-3">
          <Button variant="ghost" icon={<ArrowLeft size={16} aria-hidden="true" />} disabled={step === 0} onClick={() => setStep((value) => value - 1)}>
            Retour
          </Button>
          {step < STEPS.length - 1 ? (
            <Button variant="primary" icon={<ArrowRight size={16} aria-hidden="true" />} onClick={() => setStep((value) => value + 1)}>
              Continuer
            </Button>
          ) : (
            <Button variant="primary" icon={<Check size={16} aria-hidden="true" />} onClick={finish}>
              Commencer ma journée
            </Button>
          )}
        </div>
      </Card>

      <button type="button" className="mx-auto mt-4 text-sm text-plum-400 underline dark:text-blush-200/70" onClick={finish}>
        Passer la présentation
      </button>
    </div>
  );
}
