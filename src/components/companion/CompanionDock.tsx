import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '@/state/AppStore';
import { Companion3D } from './Companion3D';
import { CompanionBubble, useCompanionVoice } from './CompanionBubble';
import { FloatingPanel } from './FloatingPanel';
import { useFloatingWindow } from './floatingWindow';

const AUTO_HIDE_MS = 45_000;

/** Le compagnon surgit en bas de l'écran à chaque rappel, ou parle depuis la fenêtre flottante. */
export function CompanionDock() {
  const { companionQueue, dismissCompanion, settings } = useApp();
  const floating = useFloatingWindow();
  // Le plus récent d'abord : au retour d'une absence, c'est lui qui compte.
  const message = settings.companionEnabled ? companionQueue[companionQueue.length - 1] : undefined;
  useCompanionVoice(message);
  const id = message?.id;
  const passive = message !== undefined && !message.eventId && !message.offerStart;

  // Un simple message s'efface seul, mais seulement s'il a pu être vu.
  const [seen, setSeen] = useState(() => document.visibilityState === 'visible');
  useEffect(() => {
    const update = () => setSeen(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  useEffect(() => {
    if (!id || !passive || !(seen || floating)) return;
    const timeout = window.setTimeout(() => dismissCompanion(id), AUTO_HIDE_MS);
    return () => window.clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, passive, seen, floating]);

  if (floating) return createPortal(<FloatingPanel message={message} waiting={companionQueue.length - 1} />, floating.document.body);
  if (!message) return null;

  return (
    <aside
      aria-label="Compagnon"
      className="pointer-events-none fixed inset-x-3 bottom-[4.75rem] z-40 flex items-end justify-end lg:inset-x-auto lg:bottom-4 lg:right-6"
    >
      <div key={message.id} className="companion-enter pointer-events-auto mb-16 min-w-0 max-w-xs flex-1 lg:w-80">
        <CompanionBubble message={message} waiting={companionQueue.length - 1} />
      </div>
      <Companion3D mood={message.mood} talkKey={message.id} className="h-52 w-36 shrink-0 drop-shadow-xl lg:h-72 lg:w-52" />
    </aside>
  );
}
