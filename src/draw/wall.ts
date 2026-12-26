import { num as n } from '../calc/format';
import { BOX, CLEAR } from '../calc/plan';
import { Ctx, frame } from './frame';
import { K, Pt } from './sheet';

export function wall(c: Ctx) {
  const { r, d, p } = c;
  const t = d.draw;
  const { w: ww, h: wh } = p.wall;
  const inv = p.inverter;
  const need = r.wallNeed;
  const k = Math.min(620 / Math.max(ww, need), 500 / wh);
  const a3 = Math.round(((1 / k) * 72 * 1000) / 25.4);
  const { s, done } = frame(c, 'wall', 5, t.front, t.scale(a3), need > ww + 1e-9);
  const W = ww * k;
  const H = wh * k;
  const x0 = 110 + (620 - Math.max(W, need * k)) / 2;
  const floor = 640;
  const X = (m: number) => x0 + m * k;
  const Y = (m: number) => floor - m * k;
  s.rect(x0, floor - H, W, H, { fill: '#FAFBFB', w: 2 });
  s.line(x0 - 30, floor, x0 + W + 30, floor, { w: 4 });
  for (let x = x0 - 26; x < x0 + W + 26; x += 14) s.line(x, floor + 9, x + 8, floor + 2, { stroke: K.faint, w: 1 });

  const invH = inv.h_mm / 1000;
  const invW = inv.w_mm / 1000;
  const mid = Math.min(1.5, wh - CLEAR.vert - invH / 2); // altura del centro de los equipos
  const items: { id: string; w: number; h: number; name: string; tag: string }[] = [
    { id: 'dc', ...BOX.dc, name: t.dcBox, tag: 'Q1 SPD1' },
    ...(inv.separate ? [{ id: 'ch', ...BOX.charger, name: t.charger, tag: 'F3' }] : []),
    { id: 'inv', w: invW, h: invH, name: t.inverter, tag: '' },
    { id: 'ac', ...BOX.ac, name: t.acBox, tag: 'Q3 SPD2' },
  ];
  const spare = Math.max(0, ww - need) / 2;
  let x = spare + CLEAR.side;
  const pos: Record<string, { x: number; w: number; h: number }> = {};
  for (const it of items) {
    pos[it.id] = { x, w: it.w, h: it.h };
    x += it.w + CLEAR.side;
  }
  const iv = pos.inv;
  // Batería en el suelo, bajo el inversor
  const mod = p.battery.mode === 'module';
  const bw = mod ? 0.48 : 0.62;
  const bh = Math.min(0.62, mod ? 0.12 + 0.15 * r.units : 0.3 * r.units);
  const bxm = Math.min(Math.max(0.02, iv.x + iv.w / 2 - bw / 2), Math.max(0.02, Math.max(ww, need) - bw));
  // Canalizaciones
  const link = (pts: Pt[], tag: string, q: Pt) => {
    s.poly(pts, { stroke: K.faint, w: 7 });
    s.tag(q[0], q[1], tag);
  };
  const cm = (m: number) => `${Math.round(m * 100)} cm`;
  const cy = Y(mid);
  const gapMid = (a: string, b: string) => X((pos[a].x + pos[a].w + pos[b].x) / 2);
  const low = Y(mid - Math.max(invH, BOX.dc.h) / 2 - 0.12);
  const under = (id: string) => X(pos[id].x + pos[id].w / 2);
  const bot = (id: string) => Y(mid - pos[id].h / 2);
  if (inv.separate) {
    link([[under('dc'), bot('dc')], [under('dc'), low], [under('ch') - 6, low], [under('ch') - 6, bot('ch')]], 'W2', [gapMid('dc', 'ch'), low]);
    link([[under('ch') + 8, bot('ch')], [under('ch') + 8, Y(bh + 0.09)], [X(bxm) + 14, Y(bh + 0.09)], [X(bxm) + 14, Y(bh)]], 'W5', [under('ch') + 8, Y(bh + 0.24)]);
  } else link([[under('dc'), bot('dc')], [under('dc'), low], [X(iv.x + 0.06), low], [X(iv.x + 0.06), bot('inv')]], 'W2', [gapMid('dc', 'inv'), low]);
  link([[X(iv.x + iv.w / 2), bot('inv')], [X(iv.x + iv.w / 2), Y(bh)]], 'W3', [X(iv.x + iv.w / 2), Y((bh + mid - invH / 2) / 2)]);
  link([[X(iv.x + iv.w - 0.05), bot('inv')], [X(iv.x + iv.w - 0.05), low], [under('ac'), low], [under('ac'), bot('ac')]], 'W4', [gapMid('inv', 'ac'), low]);

  // Aire libre
  s.rect(X(iv.x - CLEAR.side), Y(mid + invH / 2 + CLEAR.vert), (iv.w + 2 * CLEAR.side) * k, (invH + 2 * CLEAR.vert) * k, { stroke: K.bus, w: 1.4, dash: '7 5' });
  items.forEach((it, i) => {
    const b = pos[it.id];
    s.rect(X(b.x), cy - (b.h * k) / 2, b.w * k, b.h * k, { fill: it.id === 'inv' ? K.pvSoft : '#FFFFFF', w: 2, r: 4 });
    s.text(X(b.x + b.w / 2), cy + 6, 'ABCD'[i], { size: 17, bold: true, anchor: 'middle' });
  });
  // Batería
  s.rect(X(bxm), Y(bh), bw * k, bh * k, { fill: K.tint, w: 2, r: 4 });
  if (mod) for (let i = 1; i < Math.min(r.units, 12); i++) s.line(X(bxm), Y((bh * i) / r.units), X(bxm + bw * 0.3), Y((bh * i) / r.units), { stroke: K.faint, w: 1 });
  const battLetter = 'ABCDE'[items.length];
  s.text(X(bxm + bw / 2), Y(bh / 2) + 6, battLetter, { size: 17, bold: true, anchor: 'middle' });

  // Cotas
  s.dim(x0, floor + 34, x0 + W, floor + 34, `${n(ww)} m`, 1);
  s.dim(x0 - 34, floor - H, x0 - 34, floor, `${n(wh)} m`);
  s.dim(X(iv.x), Y(mid + invH / 2) - 30, X(iv.x + iv.w), Y(mid + invH / 2) - 30, cm(iv.w));
  s.dim(X(iv.x - CLEAR.side), Y(mid + invH / 2 + CLEAR.vert) + 12, X(iv.x), Y(mid + invH / 2 + CLEAR.vert) + 12, cm(CLEAR.side), 1);
  const right = X(iv.x + iv.w + CLEAR.side) + 12;
  s.dim(right, Y(mid + invH / 2 + CLEAR.vert), right, Y(mid + invH / 2), cm(CLEAR.vert), 1);
  s.dim(x0 + 16, cy, x0 + 16, floor, `${n(mid)} m`, 1);

  // Notas
  const X2 = 801;
  let y = 124;
  const ok = need <= ww + 1e-9;
  y = s.text(X2, y, ok ? t.wallWidth(n(need), n(ww)) : t.wallNo(n(need), n(ww)), { size: 13, bold: true, fill: ok ? K.ink : K.red, max: 350 }) + 10;
  y += 6;
  const size = (w: number, h: number) => `${Math.round(w * 100)} × ${Math.round(h * 100)} cm`;
  const row = (l: string, name: string, extra: string) => {
    s.rect(X2, y - 14, 20, 19, { fill: K.tint, w: 1.2, r: 3 });
    s.text(X2 + 10, y, l, { size: 12.5, bold: true, anchor: 'middle' });
    s.text(X2 + 30, y, name, { size: 12.5, bold: true });
    s.text(X2 + 350, y, extra, { size: 12, anchor: 'end', fill: K.mid });
    y += 24;
  };
  items.forEach((it, i) => row('ABCD'[i], it.tag ? `${it.name}: ${it.tag.replace(' ', ', ')}` : it.name, size(it.w, it.h)));
  row(battLetter, `${t.battery}: ${n(r.Cinst)} kWh`, size(bw, bh));
  y += 6;
  for (const g of r.segs.filter((q) => q.id !== 'string')) {
    s.tag(X2 + 13, y - 4, g.tag);
    s.text(X2 + 34, y, g.id === 'trunk' && !inv.separate ? d.wiring.trunkHybrid : d.wiring.seg[g.id], { size: 12 });
    s.text(X2 + 350, y, `${g.par > 1 ? '2 × ' : ''}${n(g.mm2)} mm²`, { size: 12, anchor: 'end', fill: K.mid });
    y += 22;
  }
  y += 14;
  s.rect(X2 + 1, y - 13, 22, 16, { stroke: K.bus, w: 1.6, dash: '5 3' });
  y = s.text(X2 + 34, y, t.clear, { size: 12, max: 316 }) + 8;
  for (const l of [...t.wallNotes, t.battSize]) {
    s.circle(X2 + 12, y - 4, 2.4, { fill: K.ink });
    y = s.text(X2 + 34, y, l, { size: 12, max: 316 }) + 4;
  }
  return done();
}
