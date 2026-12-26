import type { Dict } from '../i18n/es';
import type { Project } from '../calc/model';
import type { Plan } from '../calc/plan';
import { Drawing, DrawingId, K, Sheet, WIRE, Wire } from './sheet';

export type Ctx = { p: Project; r: Plan; d: Dict; date: string };

/** Marco, título y cajetín comunes a todos los planos. */
export function frame(c: Ctx, id: DrawingId, no: number, sub: string, scale: string, problem: boolean): { s: Sheet; done: () => Drawing } {
  const s = new Sheet();
  const { d, p } = c;
  const title = d.plans.names[id];
  s.rect(20, 20, s.w - 40, s.h - 40, { stroke: K.ink, w: 1.4 });
  s.text(44, 58, title, { size: 21, bold: true });
  s.text(44, 78, sub, { size: 12, fill: K.mid });
  // Cajetín
  const [x, y, w, h] = [801, 752, 370, 70];
  s.rect(x, y, w, h, { fill: '#FFFFFF', w: 1.4 });
  s.line(x, y + 24, x + w, y + 24, { w: 0.9 });
  s.line(x + 210, y, x + 210, y + 24, { w: 0.9 });
  s.line(x + 130, y + 46, x + 130, y + 24, { w: 0.9 });
  s.line(x + 290, y + 46, x + 290, y + 24, { w: 0.9 });
  s.line(x, y + 46, x + w, y + 46, { w: 0.9 });
  const cell = (cx: number, cy: number, max: number, v: string, bold = false) => {
    let t = v;
    while (t.length > 3 && s.w && widthOver(t, max, bold)) t = `${t.slice(0, -2).trimEnd()}…`;
    s.text(cx, cy, t, { size: 11, bold });
  };
  cell(x + 8, y + 16, 196, p.name || '—', true);
  cell(x + 218, y + 16, 146, c.date);
  cell(x + 8, y + 39, 116, d.draw.madeWith);
  cell(x + 138, y + 39, 146, scale);
  cell(x + 298, y + 39, 66, `${no} / 6`);
  s.text(x + 8, y + 62, d.draw.draft, { size: 11, bold: true, fill: K.red });
  return { s, done: () => ({ id, title, w: s.w, h: s.h, items: s.items, problem }) };
}

import { textWidth } from './sheet';
function widthOver(t: string, max: number, bold: boolean) {
  return textWidth(t, 11, bold) > max;
}

export function legend(s: Sheet, d: Dict, x: number, y: number, kinds: Wire[]) {
  let cx = x;
  for (const k of kinds) {
    s.wire(k, [[cx, y - 4], [cx + 26, y - 4]], 3);
    s.text(cx + 33, y, d.draw.colors[k], { size: 11.5 });
    cx += 33 + textWidth(d.draw.colors[k], 11.5) + 22;
  }
}
export { WIRE };
