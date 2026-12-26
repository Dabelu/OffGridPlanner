// Guardado automático en el dispositivo. Si no hay almacenamiento, la app abre con el ejemplo.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { INVERTERS, Project } from './calc/model';
import type { Lang } from './i18n';

const KEY = 'offgrid.project.v1';
const LANG = 'offgrid.lang';

/** Completa un proyecto guardado con lo que le falte de la versión actual. */
export function merge(base: Project, saved: unknown): Project {
  if (!saved || typeof saved !== 'object') return base;
  const s = saved as Partial<Project>;
  if (s.v !== 1 || !Array.isArray(s.loads)) return base;
  const out: Project = { ...base, ...s } as Project;
  for (const k of ['site', 'panel', 'inverter', 'battery', 'array', 'len', 'mount', 'wall'] as const)
    (out as Record<string, unknown>)[k] = { ...base[k], ...((s[k] as object) ?? {}) };
  // Un inversor de la lista completa sus datos nuevos con los suyos, no con los del ejemplo.
  const own = INVERTERS.find((i) => i.id === out.inverter.id);
  if (own) out.inverter = { ...own, ...((s.inverter as object) ?? {}) };
  else out.inverter = { ...out.inverter, est: [], idleFrom: 'user', ...((s.inverter as object) ?? {}) };
  if (!Array.isArray(out.done)) out.done = [];
  return out;
}

export async function loadAll(): Promise<{ project: unknown; lang: Lang | null }> {
  try {
    const [p, l] = await Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(LANG)]);
    return { project: p ? JSON.parse(p) : null, lang: l === 'es' || l === 'en' ? l : null };
  } catch {
    return { project: null, lang: null };
  }
}
export async function saveProject(p: Project) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(p));
  } catch {}
}
export async function saveLang(l: Lang) {
  try {
    await AsyncStorage.setItem(LANG, l);
  } catch {}
}
