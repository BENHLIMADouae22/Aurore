import type { Language } from '@/types';
import { fr, type TranslationKey } from './fr';

export type { TranslationKey };

/** Une seule langue est livrée ; la structure accepte d'autres dictionnaires. */
export const dictionaries: Record<Language, Record<string, string>> = { fr };

export const AVAILABLE_LANGUAGES: Array<{ id: Language; label: string }> = [{ id: 'fr', label: 'Français' }];

/** Traduit une clé ; retombe sur la clé elle-même si elle manque. */
export function translate(language: Language, key: TranslationKey): string {
  return dictionaries[language]?.[key] ?? fr[key] ?? key;
}
