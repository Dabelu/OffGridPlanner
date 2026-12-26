// Hoja de dibujo: una lista de primitivas que pinta igual la app (react-native-svg) y el archivo SVG/PDF.
// Tamaño A3 apaisado en puntos: 1 unidad = 1/72 de pulgada al imprimir en A3.

export type Prim =
  | { k: 'path'; d: string; stroke?: string; fill?: string; w?: number; dash?: string; round?: boolean }
  | { k: 'text'; x: number; y: number; s: string; size: number; fill: string; anchor: 'start' | 'middle' | 'end'; bold?: boolean };

export type DrawingId = 'single' | 'wiring' | 'strings' | 'mount' | 'wall' | 'battery';
export type Drawing = { id: DrawingId; title: string; w: number; h: number; items: Prim[]; problem: boolean };

export const FONT = 'Arial, Helvetica, sans-serif';
export const K = {
  ink: '#16222C',
  mid: '#53636F',
  faint: '#A7B2BA',
  hair: '#D5DCE1',
  tint: '#F1F5F7',
  sun: '#F3B61F',
  sunSoft: '#FDF3D3',
  bus: '#C9792B',
  red: '#B3261E',
  pv: '#1F4E79',
  pvSoft: '#E4EDF5',
};

export type Wire = 'p' | 'n' | 'L' | 'N' | 'PE';
export const WIRE: Record<Wire, string> = { p: '#D0321F', n: '#16222C', L: '#80502B', N: '#2C74D6', PE: '#2F9A44' };

// Anchos de Arial/Helvetica (milésimas de em), de 32 a 126.
const W =
  '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'
    .split(' ')
    .map(Number);

export function textWidth(s: string, size: number, bold = false): number {
  let t = 0;
  for (const ch of s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) {
    const c = ch.charCodeAt(0);
    t += c >= 32 && c <= 126 ? W[c - 32] : 584;
  }
  return (t / 1000) * size * (bold ? 1.07 : 1);
}

export function wrap(s: string, max: number, size: number, bold = false): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of s.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size, bold) > max) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

const r2 = (v: number) => Math.round(v * 100) / 100;
export type Pt = [number, number];
type Stroke = { stroke?: string; fill?: string; w?: number; dash?: string };
type TextOpt = { size?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; bold?: boolean; max?: number; lh?: number };

export class Sheet {
  items: Prim[] = [];
  readonly w = 1191;
  readonly h = 842;

  path(d: string, o: Stroke = {}) {
    this.items.push({ k: 'path', d, stroke: o.stroke ?? (o.fill ? undefined : K.ink), fill: o.fill, w: o.w ?? 1.2, dash: o.dash });
  }
  poly(pts: Pt[], o: Stroke = {}, close = false) {
    this.path(pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r2(x)} ${r2(y)}`).join('') + (close ? 'Z' : ''), o);
  }
  line(x1: number, y1: number, x2: number, y2: number, o: Stroke = {}) {
    this.poly([[x1, y1], [x2, y2]], o);
  }
  rect(x: number, y: number, w: number, h: number, o: Stroke & { r?: number } = {}) {
    const r = Math.min(o.r ?? 0, w / 2, h / 2);
    const [a, b, c, d] = [x, y, x + w, y + h].map(r2);
    this.path(
      r
        ? `M${r2(x + r)} ${b}H${r2(c - r)}Q${c} ${b} ${c} ${r2(b + r)}V${r2(d - r)}Q${c} ${d} ${r2(c - r)} ${d}H${r2(a + r)}Q${a} ${d} ${a} ${r2(d - r)}V${r2(b + r)}Q${a} ${b} ${r2(a + r)} ${b}Z`
        : `M${a} ${b}H${c}V${d}H${a}Z`,
      { stroke: o.stroke ?? K.ink, fill: o.fill, w: o.w, dash: o.dash },
    );
  }
  circle(x: number, y: number, r: number, o: Stroke = {}) {
    this.path(`M${r2(x - r)} ${r2(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, o);
  }
  /** Devuelve la y de la siguiente línea libre. */
  text(x: number, y: number, s: string, o: TextOpt = {}): number {
    const size = o.size ?? 11.5;
    const lh = o.lh ?? size * 1.3;
    const lines = o.max ? wrap(s, o.max, size, o.bold) : [s];
    lines.forEach((l, i) =>
      this.items.push({ k: 'text', x: r2(x), y: r2(y + i * lh), s: l, size, fill: o.fill ?? K.ink, anchor: o.anchor ?? 'start', bold: o.bold }),
    );
    return y + lines.length * lh;
  }

  // ── Conductores ──
  /** Cable con su color. El halo blanco hace que los cruces se lean como cruces y no como uniones. */
  wire(kind: Wire, pts: Pt[], w = 2.4) {
    this.poly(pts, { stroke: '#FFFFFF', w: w + 4 });
    this.poly(pts, { stroke: WIRE[kind], w });
    if (kind === 'PE') this.poly(pts, { stroke: '#F5D90A', w: w * 0.55, dash: '5 6' });
  }
  dot(x: number, y: number, c = K.ink) {
    this.circle(x, y, 3.4, { fill: c });
  }
  terminal(x: number, y: number, c: string) {
    this.circle(x, y, 4, { fill: '#FFFFFF', stroke: c, w: 1.8 });
  }
  /** Etiqueta de cable: W1, W2… */
  tag(x: number, y: number, s: string) {
    this.rect(x - 13, y - 8.5, 26, 17, { r: 8.5, fill: K.ink, stroke: K.ink });
    this.text(x, y + 3.9, s, { size: 11, bold: true, fill: '#FFFFFF', anchor: 'middle' });
  }

  /** Cota horizontal o vertical con su texto. */
  dim(x1: number, y1: number, x2: number, y2: number, s: string, side: 1 | -1 = -1) {
    const o = { stroke: K.mid, w: 0.9 };
    this.line(x1, y1, x2, y2, o);
    const horiz = y1 === y2;
    for (const [x, y] of [[x1, y1], [x2, y2]] as Pt[]) this.line(x - 4, y + 4, x + 4, y - 4, o);
    if (horiz) this.text((x1 + x2) / 2, y1 + (side < 0 ? -6 : 14), s, { size: 11, anchor: 'middle', fill: K.mid });
    else this.text(x1 + (side < 0 ? -8 : 8), (y1 + y2) / 2 + 4, s, { size: 11, anchor: side < 0 ? 'end' : 'start', fill: K.mid });
  }

  // ── Símbolos (IEC 60617 simplificados). dir: 'h' a lo largo de x, 'v' a lo largo de y ──
  private at(x: number, y: number, dir: 'h' | 'v') {
    return ([a, b]: Pt): Pt => (dir === 'h' ? [x + a, y + b] : [x + b, y + a]);
  }
  /** Fusible de 30 de largo centrado en (x, y). */
  fuse(x: number, y: number, dir: 'h' | 'v', c = K.ink) {
    const [w, h] = dir === 'h' ? [30, 12] : [12, 30];
    this.rect(x - w / 2, y - h / 2, w, h, { fill: '#FFFFFF', stroke: c, w: 1.6 });
    const f = this.at(x, y, dir);
    this.poly([f([-15, 0]), f([15, 0])], { stroke: c, w: 1.2 });
  }
  /** Contacto abierto de 30 de largo; kind añade la marca de función. */
  contact(x: number, y: number, dir: 'h' | 'v', kind: 'isolator' | 'breaker' | 'plain', c = K.ink) {
    const f = this.at(x, y, dir);
    const [w, h] = dir === 'h' ? [30, 6] : [6, 30];
    this.rect(x - w / 2, y - h / 2, w, h, { fill: '#FFFFFF', stroke: '#FFFFFF' });
    this.poly([f([13, 0]), f([-11, -12])], { stroke: c, w: 1.8 });
    if (kind === 'isolator') this.poly([f([-13, -6]), f([-13, 6])], { stroke: c, w: 1.8 });
    if (kind === 'breaker') {
      this.poly([f([-17, -4]), f([-9, 4])], { stroke: c, w: 1.6 });
      this.poly([f([-17, 4]), f([-9, -4])], { stroke: c, w: 1.6 });
    }
  }
  earth(x: number, y: number, c = WIRE.PE) {
    [11, 7, 3].forEach((r, i) => this.line(x - r, y + i * 5, x + r, y + i * 5, { stroke: c, w: 2 }));
  }
  spd(x: number, y: number, w = 16, h = 30) {
    this.rect(x - w / 2, y - h / 2, w, h, { fill: '#FFFFFF', w: 1.6 });
    this.poly([[x, y - h / 2 + 3], [x, y + h / 2 - 6]], { w: 1.4 });
    this.poly([[x - 4, y + h / 2 - 11], [x, y + h / 2 - 4], [x + 4, y + h / 2 - 11]], { fill: K.ink }, true);
  }
  batterySym(x: number, y: number) {
    this.rect(x - 24, y - 2, 48, 28, { fill: '#FFFFFF', stroke: '#FFFFFF' });
    [[20, 2.2], [11, 4], [20, 2.2], [11, 4]].forEach(([r, w], i) => this.line(x - r, y + i * 8, x + r, y + i * 8, { w }));
    this.text(x + 28, y + 5, '+', { size: 14, bold: true, fill: WIRE.p });
  }
  /** Convertidor: '=' continua, '~' alterna. */
  converter(x: number, y: number, w: number, h: number, a: '=' | '~', b: '=' | '~') {
    this.rect(x, y, w, h, { fill: '#FFFFFF', w: 2 });
    this.line(x, y + h, x + w, y, { w: 1.2 });
    const sym = (cx: number, cy: number, t: string) => {
      if (t === '=') {
        this.line(cx - 12, cy - 4, cx + 12, cy - 4, { w: 2.2 });
        this.line(cx - 12, cy + 4, cx + 12, cy + 4, { w: 2.2, dash: '6 3' });
      } else this.path(`M${r2(cx - 13)} ${r2(cy)}q6.5 -13 13 0t13 0`, { w: 2.2 });
    };
    sym(x + w * 0.27, y + h * 0.27, a);
    sym(x + w * 0.73, y + h * 0.75, b);
  }
  box(x: number, y: number, w: number, h: number, title: string) {
    this.rect(x, y, w, h, { stroke: K.faint, w: 1.3, dash: '7 4', r: 6 });
    this.text(x + 2, y - 7, title, { size: 12, bold: true, fill: K.mid });
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function toSvg(d: Drawing, size?: { width: string; height: string }): string {
  const body = d.items
    .map((p) =>
      p.k === 'path'
        ? `<path d="${p.d}" fill="${p.fill ?? 'none'}"${p.stroke ? ` stroke="${p.stroke}" stroke-width="${p.w}"` : ''}${p.dash ? ` stroke-dasharray="${p.dash}"` : ''} stroke-linejoin="round"/>`
        : `<text x="${p.x}" y="${p.y}" font-size="${p.size}" fill="${p.fill}" text-anchor="${p.anchor}"${p.bold ? ' font-weight="700"' : ''}>${esc(p.s)}</text>`,
    )
    .join('');
  const wh = size ?? { width: '420mm', height: '297mm' };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${wh.width}" height="${wh.height}" viewBox="0 0 ${d.w} ${d.h}" font-family="${FONT}"><title>${esc(d.title)}</title><rect width="${d.w}" height="${d.h}" fill="#fff"/>${body}</svg>`;
}
