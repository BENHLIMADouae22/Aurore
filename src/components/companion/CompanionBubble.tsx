import { useEffect } from 'react';
import { Check, Play, SkipForward, Undo2, X } from 'lucide-react';
import { Button } from '@/components/ui';
import { speak, stopSpeaking, type CompanionMessage } from '@/lib/companion';
import { startTimer } from '@/lib/focus';
import { unlockAudio } from '@/lib/sound';
import { useApp } from '@/state/AppStore';

/** Bulle du compagnon, avec les mêmes actions que les notifications. */
export function CompanionBubble({ message, waiting }: { message: CompanionMessage; waiting: number }) {
  const { dismissCompanion, setEventStatus, timer, setTimer } = useApp();
  const close = () => dismissCompanion(message.id);

  return (
    <div
      role="status"
      className="companion-bubble relative rounded-xl2 border border-white/70 bg-white/95 p-4 shadow-lift dark:border-white/10 dark:bg-plum-800/95"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="eyebrow">{message.title}</p>
          <p className="mt-1 text-sm text-plum-700 dark:text-cream-100">{message.text}</p>
        </div>
        <Button variant="ghost" size="sm" className="-mr-2 -mt-2" aria-label="Fermer le message" onClick={close}>
          <X size={16} aria-hidden="true" />
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {message.eventId ? (
          <>
            <Button
              size="sm"
              variant="primary"
              icon={<Check size={14} aria-hidden="true" />}
              onClick={() => {
                setEventStatus(message.eventId as string, 'done');
                close();
              }}
            >
              C’est fait
            </Button>
            <Button
              size="sm"
              icon={<Undo2 size={14} aria-hidden="true" />}
              onClick={() => {
                setEventStatus(message.eventId as string, 'snoozed');
                close();
              }}
            >
              Dans 5 min
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<SkipForward size={14} aria-hidden="true" />}
              onClick={() => {
                setEventStatus(message.eventId as string, 'skipped');
                close();
              }}
            >
              Passer
            </Button>
          </>
        ) : null}
        {message.offerStart && timer.status !== 'running' ? (
          <Button
            size="sm"
            variant="primary"
            icon={<Play size={14} aria-hidden="true" />}
            onClick={() => {
              void unlockAudio();
              setTimer(startTimer(timer, Date.now()));
              close();
            }}
          >
            {timer.mode === 'focus' ? 'Démarrer la session' : 'Démarrer la pause'}
          </Button>
        ) : null}
        {!message.eventId && !message.offerStart ? (
          <Button size="sm" variant="primary" onClick={close}>
            D’accord
          </Button>
        ) : null}
      </div>
      {waiting > 0 ? (
        <p className="mt-2 text-xs text-plum-400 dark:text-blush-200/70">
          {waiting} autre{waiting > 1 ? 's' : ''} message{waiting > 1 ? 's' : ''} ensuite
        </p>
      ) : null}
    </div>
  );
}

/** Lit à voix haute chaque nouveau message, si la voix est activée. */
export function useCompanionVoice(message: CompanionMessage | undefined): void {
  const { settings } = useApp();
  const { companionVoice, volume } = settings;
  const id = message?.id;
  const text = message?.text;
  useEffect(() => {
    if (!companionVoice || !id || !text) return;
    speak(text, volume);
    return stopSpeaking;
    // Changer le volume ne doit pas relancer la lecture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companionVoice, id, text]);
}
