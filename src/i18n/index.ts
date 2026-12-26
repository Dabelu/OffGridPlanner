import { es, Dict } from './es';
import { en } from './en';

export type { Dict };
export type Lang = 'es' | 'en';
export const DICTS: Record<Lang, Dict> = { es, en };
export const LANGS: Lang[] = ['es', 'en'];

/** Idioma del dispositivo si está soportado; si no, inglés. */
export function deviceLang(): Lang {
  const nav = (globalThis as any).navigator;
  let loc: string = nav?.languages?.[0] || nav?.language || '';
  if (!loc) {
    try {
      loc = Intl.DateTimeFormat().resolvedOptions().locale || '';
    } catch {}
  }
  const code = loc.slice(0, 2).toLowerCase();
  // Catalán, gallego y euskera: mejor en español que en inglés.
  return ['es', 'ca', 'gl', 'eu'].includes(code) ? 'es' : 'en';
}
