import type { NotificationKind } from '@/types';

/** Attitude du personnage 3D. */
export type CompanionMood = 'idle' | 'focus' | 'break' | 'water' | 'movement' | 'lunch' | 'goodbye';

export interface CompanionMessage {
  id: string;
  kind: NotificationKind;
  mood: CompanionMood;
  title: string;
  text: string;
  /** Rappel du planning concerné par les boutons Terminé / Reporter / Ignorer. */
  eventId?: string;
  /** Propose de lancer le minuteur. */
  offerStart?: boolean;
}

export const MOOD_BY_KIND: Record<NotificationKind, CompanionMood> = {
  focusStart: 'focus',
  focusEnd: 'break',
  break: 'break',
  water: 'water',
  movement: 'movement',
  lunch: 'lunch',
  eatingOpen: 'lunch',
  eatingClosing: 'lunch',
  dayEnd: 'goodbye',
};

const LINES: Record<NotificationKind, string[]> = {
  focusStart: [
    'On s’y met ? Choisissez une seule chose et avancez tranquillement.',
    'C’est l’heure de se concentrer. Je veille sur le temps pour vous.',
    'Nouvelle session ! Fermez les onglets inutiles, je m’occupe du reste.',
  ],
  focusEnd: [
    'Bravo, session terminée ! Levez-vous et étirez-vous un peu.',
    'Beau travail. Lâchez le clavier, vos yeux ont besoin de regarder au loin.',
    'C’est fini pour cette session. On respire, on se redresse, on relâche les épaules.',
  ],
  break: [
    'C’est l’heure de la pause ! Levez-vous avec moi.',
    'Petite pause ? Regardez par la fenêtre pendant vingt secondes.',
    'On fait une pause. Votre écran sera encore là tout à l’heure.',
  ],
  water: [
    'Un verre d’eau ? Je trinque avec vous.',
    'Petite gorgée, grande différence. À votre santé !',
    'Votre corps réclame un peu d’eau. On boit ensemble ?',
  ],
  movement: [
    'On bouge un peu ? Vos jambes vous diront merci.',
    'Debout ! Quelques minutes suffisent à relancer la circulation.',
    'Faites comme moi : on s’étire et on respire.',
  ],
  lunch: [
    'Bon appétit ! Mangez loin de l’écran si vous le pouvez.',
    'C’est l’heure du déjeuner. Prenez vraiment votre temps.',
  ],
  eatingOpen: ['Votre fenêtre alimentaire est ouverte. Régalez-vous !'],
  eatingClosing: ['La fenêtre alimentaire se referme bientôt. Pensez à votre dernier repas.'],
  dayEnd: [
    'La journée est finie. Fermez l’ordinateur, vous l’avez bien mérité !',
    'C’est terminé pour aujourd’hui. À demain !',
  ],
};

/** Choisit une réplique ; `seed` fait varier le texte au fil de la journée. */
export function pickLine(kind: NotificationKind, seed: number): string {
  const lines = LINES[kind];
  return lines[Math.abs(Math.floor(seed)) % lines.length] ?? lines[0];
}

const MAX_QUEUE = 3;

/** Fin de session et pause prévue annoncent la même chose. */
const sameTopic = (a: NotificationKind, b: NotificationKind) => MOOD_BY_KIND[a] === 'break' && MOOD_BY_KIND[b] === 'break';

/** Un nouveau message remplace le précédent du même type ; la file reste courte. */
export function enqueueMessage(queue: CompanionMessage[], message: CompanionMessage): CompanionMessage[] {
  const replaced = queue.filter((item) => item.kind === message.kind || sameTopic(item.kind, message.kind));
  const eventId = message.eventId ?? replaced.find((item) => item.eventId)?.eventId;
  return [...queue.filter((item) => !replaced.includes(item)), { ...message, eventId }].slice(-MAX_QUEUE);
}

export function greetingFor(hour: number): string {
  if (hour < 5) return 'Il est tard, pensez à dormir';
  if (hour < 12) return 'Bonjour, belle journée';
  if (hour < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

/** Lecture à voix haute par la synthèse vocale du navigateur, si elle existe. */
export function speak(text: string, volume: number): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'fr-FR';
  utterance.volume = volume;
  const voice = window.speechSynthesis.getVoices().find((item) => item.lang.startsWith('fr'));
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}
