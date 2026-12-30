import { useEffect } from 'react';
import { useApp } from './AppStore';
import { useMediaQuery } from './useMediaQuery';

/** Applique le thème et la réduction d'animations sur <html>. */
export function useTheme(): void {
  const { settings } = useApp();
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.classList.toggle('reduce-motion', settings.reduceMotion);
    root.lang = settings.language;
  }, [dark, settings.reduceMotion, settings.language]);
}
