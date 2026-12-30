import type { NotificationKind, Settings } from '@/types';
import { playChime } from './sound';

export type PermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export interface NotifyPayload {
  kind: NotificationKind;
  title: string;
  body: string;
  eventId?: string;
  actionable?: boolean;
}

export function notificationSupport(): PermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission as PermissionState;
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    return (await Notification.requestPermission()) as PermissionState;
  } catch {
    return Notification.permission as PermissionState;
  }
}

const ACTIONS = [
  { action: 'done', title: 'Terminé' },
  { action: 'snooze', title: 'Reporter 5 min' },
  { action: 'skip', title: 'Ignorer' },
];

/**
 * Affiche une notification système si l'autorisation est accordée.
 * Retourne `false` quand rien n'a pu être affiché : l'appelant bascule alors
 * sur la bannière interne de l'application.
 */
export async function showSystemNotification(payload: NotifyPayload): Promise<boolean> {
  if (notificationSupport() !== 'granted') return false;
  const options: NotificationOptions & { actions?: typeof ACTIONS; vibrate?: number[] } = {
    body: payload.body,
    tag: payload.eventId ?? payload.kind,
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    data: { eventId: payload.eventId, kind: payload.kind },
    requireInteraction: false,
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        if (payload.actionable) options.actions = ACTIONS;
        await registration.showNotification(payload.title, options);
        return true;
      }
    }
    new Notification(payload.title, options);
    return true;
  } catch (error) {
    console.warn('[aurore] notification refusée par le navigateur', error);
    return false;
  }
}

export function vibrate(settings: Settings, pattern: number[] = [80, 60, 80]): void {
  if (!settings.vibration) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* certaines plateformes ignorent l'API */
  }
}

/** Notification complète : système (si possible) + son + vibration. */
export async function deliver(payload: NotifyPayload, settings: Settings): Promise<boolean> {
  if (!settings.notifications[payload.kind]) return true;
  if (settings.soundEnabled) playChime(payload.kind, settings.volume);
  vibrate(settings);
  return showSystemNotification(payload);
}
