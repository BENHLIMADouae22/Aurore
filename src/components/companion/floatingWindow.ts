import { useSyncExternalStore } from 'react';
import { TICK_EVENT } from '@/state/useNow';

/**
 * Petite fenêtre toujours au premier plan (Document Picture-in-Picture,
 * Chrome et Edge sur ordinateur) : le compagnon reste visible sur le bureau
 * même quand une autre application est utilisée.
 */

interface DocumentPictureInPicture {
  requestWindow: (options: { width: number; height: number }) => Promise<Window>;
}

let current: Window | null = null;
const listeners = new Set<() => void>();

function publish(next: Window | null): void {
  current = next;
  listeners.forEach((listener) => listener());
}

function pictureInPicture(): DocumentPictureInPicture | undefined {
  return (window as unknown as { documentPictureInPicture?: DocumentPictureInPicture }).documentPictureInPicture;
}

export function floatingWindowSupported(): boolean {
  return typeof window !== 'undefined' && pictureInPicture() !== undefined;
}

/** À appeler depuis un clic : le navigateur l'exige. */
export async function openFloatingWindow(): Promise<boolean> {
  const api = pictureInPicture();
  if (!api) return false;
  if (current) return true;
  try {
    const popup = await api.requestWindow({ width: 340, height: 440 });
    for (const node of document.querySelectorAll('style, link[rel="stylesheet"]')) {
      const copy = popup.document.importNode(node, true);
      // La fenêtre s'ouvre sur about:blank : un chemin relatif n'y mènerait nulle part.
      if (node instanceof HTMLLinkElement) (copy as HTMLLinkElement).href = node.href;
      popup.document.head.append(copy);
    }
    popup.document.title = 'Aurore';
    popup.document.documentElement.lang = document.documentElement.lang;
    const syncTheme = () => (popup.document.documentElement.className = document.documentElement.className);
    syncTheme();
    const themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    // Cette fenêtre reste visible : son horloge n'est pas ralentie comme celle d'un onglet caché.
    popup.setInterval(() => window.dispatchEvent(new Event(TICK_EVENT)), 1000);
    popup.addEventListener('pagehide', () => {
      themeObserver.disconnect();
      publish(null);
    });
    publish(popup);
    return true;
  } catch (error) {
    console.warn('[aurore] fenêtre flottante refusée', error);
    return false;
  }
}

export function closeFloatingWindow(): void {
  current?.close();
}

export function useFloatingWindow(): Window | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
}
