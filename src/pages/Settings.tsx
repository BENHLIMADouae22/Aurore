import { useState } from 'react';
import { Bell, BellRing, Download, RotateCcw, Volume2 } from 'lucide-react';
import { Button, Card, Chip, Field, SectionTitle, Select, Toggle } from '@/components/ui';
import { NumberInput, TimeInput } from '@/components/ui/fields';
import { FOCUS_PROFILES, GLASS_SIZES, LIMITS } from '@/config/defaults';
import { AVAILABLE_LANGUAGES } from '@/i18n';
import { notificationSupport, requestNotificationPermission, type PermissionState } from '@/lib/notifications';
import { previewChime } from '@/lib/sound';
import { exportAll } from '@/storage/repository';
import { closeFloatingWindow, floatingWindowSupported, openFloatingWindow, useFloatingWindow } from '@/components/companion/floatingWindow';
import { pickLine } from '@/lib/companion';
import { parseTime } from '@/lib/time';
import { useApp } from '@/state/AppStore';
import type { NotificationKind, ThemeMode } from '@/types';

const NOTIFICATION_LABELS: Array<{ id: NotificationKind; label: string }> = [
  { id: 'focusStart', label: 'Début de session' },
  { id: 'focusEnd', label: 'Fin de session' },
  { id: 'break', label: 'Pauses' },
  { id: 'water', label: 'Hydratation' },
  { id: 'movement', label: 'Mouvements' },
  { id: 'lunch', label: 'Déjeuner' },
  { id: 'eatingOpen', label: 'Ouverture de la fenêtre alimentaire' },
  { id: 'eatingClosing', label: 'Fin prochaine de la fenêtre' },
  { id: 'dayEnd', label: 'Fin de journée' },
];

const THEMES: Array<{ id: ThemeMode; label: string }> = [
  { id: 'light', label: 'Clair' },
  { id: 'dark', label: 'Sombre' },
  { id: 'system', label: 'Système' },
];

export function SettingsPage() {
  const { settings, updateSettings, resetEverything, say } = useApp();
  const floating = useFloatingWindow();
  const badHours =
    parseTime(settings.dayEnd) <= parseTime(settings.dayStart) || parseTime(settings.lunchEnd) < parseTime(settings.lunchStart);
  const [permission, setPermission] = useState<PermissionState>(() => notificationSupport());
  const [confirmReset, setConfirmReset] = useState(false);

  const askPermission = async () => {
    const next = await requestNotificationPermission();
    setPermission(next);
  };

  const download = async () => {
    const content = await exportAll();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aurore-export-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Card>
        <SectionTitle eyebrow="Paramètres" title="Horaires" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Début de journée">
            {(id) => <TimeInput id={id} value={settings.dayStart} onValue={(value) => updateSettings({ dayStart: value })} />}
          </Field>
          <Field label="Fin de journée">
            {(id) => <TimeInput id={id} value={settings.dayEnd} onValue={(value) => updateSettings({ dayEnd: value })} />}
          </Field>
          <Field label="Début du déjeuner">
            {(id) => <TimeInput id={id} value={settings.lunchStart} onValue={(value) => updateSettings({ lunchStart: value })} />}
          </Field>
          <Field label="Fin du déjeuner">
            {(id) => <TimeInput id={id} value={settings.lunchEnd} onValue={(value) => updateSettings({ lunchEnd: value })} />}
          </Field>
        </div>
        {badHours ? (
          <p role="alert" className="mt-3 rounded-xl2 bg-peach-50 px-4 py-3 text-sm text-plum-600 dark:bg-white/5 dark:text-blush-200">
            La fin doit être après le début : avec ces horaires, le planning ne peut pas être calculé.
          </p>
        ) : null}
      </Card>

      <Card>
        <SectionTitle eyebrow="Paramètres" title="Concentration et pauses" />
        <div className="mb-4 flex flex-wrap gap-2">
          {FOCUS_PROFILES.map((profile) => (
            <Button
              key={profile.id}
              size="sm"
              variant={settings.focusProfile === profile.id ? 'primary' : 'secondary'}
              onClick={() =>
                updateSettings({
                  focusProfile: profile.id,
                  focusMinutes: profile.focusMinutes,
                  shortBreakMinutes: profile.shortBreakMinutes,
                  longBreakMinutes: profile.longBreakMinutes,
                  sessionsBeforeLongBreak: profile.sessionsBeforeLongBreak,
                })
              }
            >
              {profile.label}
            </Button>
          ))}
          <Button
            size="sm"
            variant={settings.focusProfile === 'custom' ? 'primary' : 'secondary'}
            onClick={() => updateSettings({ focusProfile: 'custom' })}
          >
            Configuration libre
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Session de concentration (min)">
            {(id) => (
              <NumberInput id={id} min={LIMITS.focusMinutes[0]} max={LIMITS.focusMinutes[1]} value={settings.focusMinutes} onValue={(value) => updateSettings({ focusMinutes: value, focusProfile: 'custom' })} />
            )}
          </Field>
          <Field label="Pause courte (min)">
            {(id) => (
              <NumberInput id={id} min={LIMITS.shortBreakMinutes[0]} max={LIMITS.shortBreakMinutes[1]} value={settings.shortBreakMinutes} onValue={(value) => updateSettings({ shortBreakMinutes: value, focusProfile: 'custom' })} />
            )}
          </Field>
          <Field label="Pause longue (min)">
            {(id) => (
              <NumberInput id={id} min={LIMITS.longBreakMinutes[0]} max={LIMITS.longBreakMinutes[1]} value={settings.longBreakMinutes} onValue={(value) => updateSettings({ longBreakMinutes: value, focusProfile: 'custom' })} />
            )}
          </Field>
          <Field label="Sessions avant pause longue">
            {(id) => (
              <NumberInput id={id} min={LIMITS.sessionsBeforeLongBreak[0]} max={LIMITS.sessionsBeforeLongBreak[1]} value={settings.sessionsBeforeLongBreak} onValue={(value) => updateSettings({ sessionsBeforeLongBreak: value, focusProfile: 'custom' })} />
            )}
          </Field>
        </div>
        <div className="mt-3">
          <Toggle
            checked={settings.autoStartBreaks}
            onChange={(next) => updateSettings({ autoStartBreaks: next })}
            label="Lancer la pause automatiquement"
            description="Le minuteur de pause démarre dès la fin d’une session."
          />
          <Toggle
            checked={settings.autoStartFocus}
            onChange={(next) => updateSettings({ autoStartFocus: next })}
            label="Lancer la session suivante automatiquement"
            description="Sinon, le compagnon vous propose de la démarrer."
          />
        </div>
      </Card>

      <Card>
        <SectionTitle
          eyebrow="Paramètres"
          title="Compagnon 3D"
          action={
            <Button
              size="sm"
              disabled={!settings.companionEnabled}
              onClick={() => say({ kind: 'break', mood: 'break', title: 'Aperçu', text: pickLine('break', Date.now() / 1000) })}
            >
              Voir un aperçu
            </Button>
          }
        />
        <Toggle
          checked={settings.companionEnabled}
          onChange={(next) => updateSettings({ companionEnabled: next })}
          label="Afficher le compagnon"
          description="Il surgit en bas de l’écran à chaque pause, verre d’eau, mouvement ou repas."
        />
        <Toggle
          checked={settings.companionVoice}
          onChange={(next) => updateSettings({ companionVoice: next })}
          label="Lire les messages à voix haute"
          description="Avec la voix française de votre appareil. Désactivé par défaut, pratique au bureau."
        />
        {floatingWindowSupported() ? (
          <Button className="mt-2" size="sm" onClick={() => (floating ? closeFloatingWindow() : void openFloatingWindow())}>
            {floating ? 'Fermer la fenêtre flottante' : 'Garder le compagnon au premier plan sur mon ordinateur'}
          </Button>
        ) : (
          <p className="mt-2 text-xs text-plum-400 dark:text-blush-200/70">
            La fenêtre flottante, visible par-dessus vos autres applications, demande Chrome ou Edge sur ordinateur.
          </p>
        )}
      </Card>

      <Card>
        <SectionTitle eyebrow="Paramètres" title="Hydratation et mouvements" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Objectif d’eau (ml)">
            {(id) => (
              <NumberInput id={id} min={LIMITS.waterGoalMl[0]} max={LIMITS.waterGoalMl[1]} step={50} value={settings.waterGoalMl} onValue={(value) => updateSettings({ waterGoalMl: value })} />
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
          <Field label="Fréquence des mouvements (min)">
            {(id) => (
              <NumberInput id={id} min={LIMITS.movementIntervalMinutes[0]} max={LIMITS.movementIntervalMinutes[1]} step={5} value={settings.movementIntervalMinutes} onValue={(value) => updateSettings({ movementIntervalMinutes: value })} />
            )}
          </Field>
          <Field label="Durée d’un mouvement (min)">
            {(id) => (
              <NumberInput id={id} min={LIMITS.movementDurationMinutes[0]} max={LIMITS.movementDurationMinutes[1]} value={settings.movementDurationMinutes} onValue={(value) => updateSettings({ movementDurationMinutes: value })} />
            )}
          </Field>
        </div>
        <Toggle
          checked={settings.hydrationDuringLunch}
          onChange={(next) => updateSettings({ hydrationDuringLunch: next })}
          label="Rappels d’hydratation pendant le déjeuner"
        />
      </Card>

      <Card>
        <SectionTitle eyebrow="Paramètres" title="Jeûne intermittent" />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Ouverture de la fenêtre">
            {(id) => <TimeInput id={id} value={settings.eatingStart} onValue={(value) => updateSettings({ eatingStart: value })} />}
          </Field>
          <Field label="Fermeture de la fenêtre">
            {(id) => <TimeInput id={id} value={settings.eatingEnd} onValue={(value) => updateSettings({ eatingEnd: value })} />}
          </Field>
          <Field label="Rappel avant fermeture (min)">
            {(id) => (
              <NumberInput id={id} min={LIMITS.lastMealReminderMinutes[0]} max={LIMITS.lastMealReminderMinutes[1]} step={5} value={settings.lastMealReminderMinutes} onValue={(value) => updateSettings({ lastMealReminderMinutes: value })} />
            )}
          </Field>
        </div>
        <Toggle
          checked={settings.weightTracking}
          onChange={(next) => updateSettings({ weightTracking: next })}
          label="Suivi du poids"
          description="Affiche un champ facultatif dans la page Jeûne et repas."
        />
      </Card>

      <Card>
        <SectionTitle
          eyebrow="Paramètres"
          title="Notifications et sons"
          action={
            <Chip tone={permission === 'granted' ? 'sage' : 'peach'}>
              {permission === 'granted' ? 'autorisées' : permission === 'denied' ? 'bloquées' : permission === 'unsupported' ? 'non gérées' : 'à autoriser'}
            </Chip>
          }
        />

        {permission !== 'granted' ? (
          <div className="mb-4 rounded-xl2 bg-peach-50 px-4 py-3 text-sm text-plum-600 dark:bg-white/5 dark:text-blush-200/80">
            <p className="font-medium">Comment activer les notifications</p>
            <ol className="mt-1.5 list-decimal space-y-1 pl-5">
              <li>Cliquez sur « Autoriser les notifications » ci-dessous et acceptez la demande du navigateur.</li>
              <li>Si rien ne s’affiche, ouvrez le cadenas à gauche de l’adresse du site et réglez « Notifications » sur « Autoriser ».</li>
              <li>Sur iPhone, ajoutez d’abord Aurore à l’écran d’accueil, puis ouvrez l’application installée.</li>
            </ol>
            <Button className="mt-3" variant="primary" icon={<Bell size={15} aria-hidden="true" />} onClick={askPermission} disabled={permission === 'unsupported'}>
              Autoriser les notifications
            </Button>
          </div>
        ) : null}

        <p className="mb-4 text-xs text-plum-400 dark:text-blush-200/70">
          Les rappels sont déclenchés par l’application. Ils fonctionnent lorsque Aurore est ouverte, y compris en arrière-plan ou
          en application installée. Aucune plateforme ne garantit une alarme navigateur entièrement fermé : dans ce cas, les
          rappels manqués s’affichent à la réouverture.
        </p>

        <div className="grid gap-1 sm:grid-cols-2">
          {NOTIFICATION_LABELS.map((item) => (
            <Toggle
              key={item.id}
              checked={settings.notifications[item.id]}
              onChange={(next) => updateSettings({ notifications: { ...settings.notifications, [item.id]: next } })}
              label={item.label}
            />
          ))}
        </div>

        <div className="mt-4 space-y-3 border-t border-cream-300/70 pt-4 dark:border-white/5">
          <Toggle checked={settings.soundEnabled} onChange={(next) => updateSettings({ soundEnabled: next })} label="Son d’alarme" />
          <Toggle checked={settings.vibration} onChange={(next) => updateSettings({ vibration: next })} label="Vibration" description="Sur les appareils compatibles." />
          <Field label={`Volume · ${Math.round(settings.volume * 100)} %`}>
            {(id) => (
              <div className="flex items-center gap-3">
                <Volume2 size={18} aria-hidden="true" className="text-blush-400" />
                <input
                  id={id}
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.volume}
                  onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
                />
                <Button size="sm" icon={<BellRing size={14} aria-hidden="true" />} onClick={() => void previewChime('water', settings.volume)}>
                  Écouter
                </Button>
              </div>
            )}
          </Field>
        </div>
      </Card>

      <Card>
        <SectionTitle eyebrow="Paramètres" title="Apparence et langue" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Thème">
            {(id) => (
              <Select id={id} value={settings.theme} onChange={(e) => updateSettings({ theme: e.target.value as ThemeMode })}>
                {THEMES.map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Langue">
            {(id) => (
              <Select id={id} value={settings.language} onChange={() => undefined} disabled>
                {AVAILABLE_LANGUAGES.map((language) => (
                  <option key={language.id} value={language.id}>
                    {language.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <Toggle
          checked={settings.reduceMotion}
          onChange={(next) => updateSettings({ reduceMotion: next })}
          label="Réduire les animations"
          description="Utile en cas de sensibilité au mouvement."
        />
      </Card>

      <Card>
        <SectionTitle eyebrow="Paramètres" title="Données" />
        <p className="text-sm text-plum-500 dark:text-blush-200/80">
          Tout est enregistré sur cet appareil, dans votre navigateur. Aucune inscription, aucun envoi vers un serveur.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button icon={<Download size={15} aria-hidden="true" />} onClick={() => void download()}>
            Exporter mes données
          </Button>
          <Button variant="ghost" onClick={() => updateSettings({ onboarded: false })}>
            Revoir la présentation
          </Button>
          {confirmReset ? (
            <>
              <Button variant="danger" icon={<RotateCcw size={15} aria-hidden="true" />} onClick={() => void resetEverything().then(() => setConfirmReset(false))}>
                Confirmer l’effacement
              </Button>
              <Button variant="ghost" onClick={() => setConfirmReset(false)}>
                Annuler
              </Button>
            </>
          ) : (
            <Button variant="ghost" icon={<RotateCcw size={15} aria-hidden="true" />} onClick={() => setConfirmReset(true)}>
              Effacer toutes les données
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
