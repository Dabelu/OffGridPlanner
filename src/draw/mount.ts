import { compassIndex } from '../calc/solar';
import { num as n } from '../calc/format';
import { Ctx, frame } from './frame';
import { K, Pt, WIRE } from './sheet';
import { STRING_TINT } from './strings';

/** Escala 1:X al imprimir en A3 (1 unidad = 1/72″). */
const a3 = (pxPerM: number) => Math.round(((1 / pxPerM) * 72 * 1000) / 25.4);

export function mount(c: Ctx) {
  const { r, d, p } = c;
  const t = d.draw;
  const m = p.mount;
  const L = r.layout;
  const roof = m.kind === 'roof';
  const bx = 96;
  const by = 124;
  const [bw, bh] = [640, 540];
  const k = Math.min(bw / m.w, bh / m.h);
  const { s, done } = frame(c, 'mount', 4, d.plans.short.mount, t.scale(a3(k)), !L.fits);
  const W = m.w * k;
  const H = m.h * k;
  const x0 = bx + (bw - W) / 2;
  const y0 = by + (bh - H) / 2;
  s.rect(x0, y0, W, H, { fill: roof ? '#FBF6F0' : '#F3F7F1', w: 2 });
  if (roof) {
    // tejas
    const step = Math.max(14, 0.35 * k);
    for (let y = y0 + step; y < y0 + H - 2; y += step) s.line(x0, y, x0 + W, y, { stroke: '#EADFD3', w: 0.8 });
  }
  s.text(x0 + W / 2, y0 - 9, roof ? t.ridge : '', { size: 11.5, anchor: 'middle', fill: K.mid });
  const e = m.edge * k;
  if (e > 1) s.rect(x0 + e, y0 + e, W - 2 * e, H - 2 * e, { stroke: K.faint, w: 1, dash: '5 4' });

  // Paneles, de abajo (alero o sur) hacia arriba
  const cos = Math.cos((p.site.tilt * Math.PI) / 180);
  const depth = roof ? L.ph : L.ph * cos;
  const draw = Math.min(r.n, L.capacity);
  const cols = Math.min(L.cols, Math.max(1, Math.floor((m.w - 2 * m.edge + L.gap + 1e-9) / (L.pw + L.gap))));
  const rows = draw ? Math.ceil(draw / cols) : 0;
  const usedW = cols * L.pw + (cols - 1) * L.gap;
  const usedH = rows ? (rows - 1) * L.pitch + depth : 0;
  const px0 = x0 + (W - usedW * k) / 2;
  const base = y0 + H - (roof ? (H - usedH * k) / 2 : e); // borde inferior del bloque
  let i = 0;
  for (let row = 0; row < rows; row++) {
    const yb = base - row * L.pitch * k;
    const inRow = Math.min(cols, draw - i);
    // carriles
    for (const f of [0.22, 0.78]) {
      const y = yb - depth * k * f;
      s.line(px0 - 0.12 * k, y, px0 + (inRow * (L.pw + L.gap)) * k + 0.1 * k, y, { stroke: K.mid, w: 1.6 });
    }
    for (let q = 0; q < inRow; q++, i++) {
      const st = Math.floor(i / r.ns);
      const x = px0 + q * (L.pw + L.gap) * k;
      s.rect(x, yb - depth * k, L.pw * k, depth * k, { fill: STRING_TINT[st % STRING_TINT.length], stroke: K.pv, w: 1.6 });
      const size = Math.min(13, Math.max(10, L.pw * k * 0.26));
      s.text(x + (L.pw * k) / 2, yb - (depth * k) / 2 + 4, `${st + 1}.${(i % r.ns) + 1}`, { size, bold: true, anchor: 'middle', fill: K.pv });
    }
  }
  // Cotas
  s.dim(x0, y0 + H + 34, x0 + W, y0 + H + 34, `${n(m.w)} m`, 1);
  s.dim(x0 - 22, y0, x0 - 22, y0 + H, `${n(m.h)} m`);
  s.text(x0 + W / 2, y0 + H + 17, roof ? t.eaves : compassIndex(p.site.az) === 4 ? t.southSide : '', { size: 11.5, anchor: 'middle', fill: K.mid });
  if (draw) {
    const right = px0 + usedW * k;
    const topY = base - usedH * k;
    s.dim(px0, topY - 9, right, topY - 9, topY - y0 > 26 ? `${n(usedW)} m` : '');
    if (x0 + W - right > 58) s.dim(right + 12, topY, right + 12, base, `${n(usedH)} m`, 1);
    // Replanteo: del borde al primer panel
    const left = (px0 - x0) / k;
    const low = (y0 + H - base) / k;
    if (left * k > 44) s.dim(x0, base - depth * k * 0.5, px0, base - depth * k * 0.5, `${n(left, 2)} m`);
    if (low * k > 20) s.dim(px0 + 14, base, px0 + 14, y0 + H, `${n(low, 2)} m`, 1);
  }

  // Columna de datos
  const X = 801;
  let y = 124;
  s.text(X, y, roof ? t.roofTitle : t.groundTitle, { size: 14, bold: true });
  y += 22;
  s.text(X, y, L.fits ? t.fits(r.n, L.capacity) : t.noFit(r.n, L.capacity), { size: 12.5, bold: true, fill: L.fits ? WIRE.PE : K.red });
  const facts = [
    t.panelSize(n(L.pw), n(L.ph)),
    `${t.array}: ${n(usedW)} × ${n(usedH)} m`,
    t.tilt(n(p.site.tilt), d.compass[compassIndex(p.site.az)]),
    ...(!roof && rows > 1 ? [t.rowPitch(n(L.pitch))] : []),
    `${d.plans.edge}: ${n(m.edge)} m`,
  ];
  y += 6;
  for (const f of facts) y = s.text(X, y + 14, f, { size: 12.5, max: 350 }) - 11;

  // Norte
  const a = (-p.site.az * Math.PI) / 180;
  const [cx, cy] = [1118, 148];
  const rot = ([u, v]: Pt): Pt => [cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)];
  s.circle(cx, cy, 25, { stroke: K.faint, w: 1.2 });
  s.poly([rot([0, -22]), rot([7, 8]), rot([0, 3]), rot([-7, 8])], { fill: K.ink }, true);
  const np = rot([0, -36]);
  s.text(np[0], np[1] + 4, 'N', { size: 13, bold: true, anchor: 'middle' });

  // Vista lateral
  y += 40;
  s.text(X, y, t.side, { size: 14, bold: true });
  const gy = y + 170;
  const tr = (p.site.tilt * Math.PI) / 180;
  s.line(X, gy, X + 350, gy, { w: 2 });
  if (roof) {
    const run = Math.min(230, 118 / Math.max(0.05, Math.tan(tr)));
    const rise = run * Math.tan(tr);
    s.poly([[X + 40, gy], [X + 40 + run, gy - rise]], { stroke: '#A88F78', w: 5 });
    const [ux, uy] = [Math.cos(tr), -Math.sin(tr)];
    const len = run / Math.cos(tr);
    const off = 9;
    const at = (q: number): Pt => [X + 40 + ux * len * q + uy * off, gy + uy * len * q - ux * off];
    s.poly([at(0.2), at(0.8)], { stroke: K.pv, w: 6 });
    s.path(`M${X + 40 + 46} ${gy}A46 46 0 0 0 ${X + 40 + 46 * ux} ${gy + 46 * uy}`, { w: 1.2, stroke: K.mid });
    s.text(X + 40 + 54, gy - 8, `${n(p.site.tilt)}°`, { size: 12, bold: true });
  } else {
    const kk = Math.min(60, 300 / (L.pitch + depth), 120 / Math.max(0.1, L.ph * Math.sin(tr)));
    for (const q of [0, 1]) {
      const x = X + 14 + q * L.pitch * kk;
      s.poly([[x, gy - 4], [x + depth * kk, gy - 4 - L.ph * Math.sin(tr) * kk]], { stroke: K.pv, w: 6 });
      s.line(x + depth * kk, gy, x + depth * kk, gy - L.ph * Math.sin(tr) * kk, { stroke: K.mid, w: 1.6 });
    }
    s.dim(X + 14, gy + 20, X + 14 + L.pitch * kk, gy + 20, `${n(L.pitch)} m`, 1);
    s.line(X + 14 + depth * kk, gy - 4 - L.ph * Math.sin(tr) * kk, X + 14 + L.pitch * kk, gy - 4, { stroke: K.sun, w: 2, dash: '6 4' });
  }
  y = s.text(X, gy + 56, t.structure, { size: 12, max: 350, fill: K.mid });
  s.text(X, y + 8, t.sameModel, { size: 12, max: 350, fill: K.mid });
  return done();
}
