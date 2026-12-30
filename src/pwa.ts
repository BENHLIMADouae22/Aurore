/**
 * Enregistrement du service worker.
 * Il apporte l'installation PWA, le fonctionnement hors ligne et les actions
 * cliquables dans les notifications. Il ne programme aucune alarme en
 * arrière-plan : les plateformes ne le garantissent pas.
 */
export function registerServiceWorker(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    const url = new URL('sw.js', document.baseURI).href;
    navigator.serviceWorker.register(url, { scope: './' }).catch((error) => {
      console.warn('[aurore] service worker non enregistré', error);
    });
  });
}

export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
