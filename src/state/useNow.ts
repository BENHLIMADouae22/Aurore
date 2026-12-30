import { useEffect, useState } from 'react';

/** Émis par la fenêtre flottante, que le navigateur ne ralentit pas quand l'onglet est caché. */
export const TICK_EVENT = 'aurore:tick';

/** Horloge partagée : un seul intervalle par composant, arrêté au démontage. */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    const onVisible = () => setNow(new Date());
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(TICK_EVENT, onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(TICK_EVENT, onVisible);
    };
  }, [intervalMs]);
  return now;
}
