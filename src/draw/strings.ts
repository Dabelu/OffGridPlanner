import { num as n } from '../calc/format';
import { Ctx, frame } from './frame';
import { K, WIRE } from './sheet';

export const STRING_TINT = ['#DCEAF6', '#FBE9C8', '#DDF0E0', '#F3DDEC', '#E3E0F5', '#F6DDD7'];

export function strings(c: Ctx) {
  const { r, d, p } = c;
  const t = d.draw;
  const problem = r.checks.some((k) => ['vocCold', 'vmpHot', 'pvImax', 'strNone'].includes(k.code));
  const { s, done } = frame(c, 'strings', 3, d.plans.short.strings, t.noScale, problem);
  const rows = Math.min(3, r.np);
  const shownN = Math.min(14, r.ns);
  const x0 = 96;
  const pitch = Math.min(rows === 1 ? 134 : 110, 1020 / shownN);
  const pw = Math.min(rows === 1 ? 88 : 70, pitch - 14);
  const ph = rows === 1 ? 132 : 88;
  const rh = ph + 70;
  for (let i = 0; i < rows; i++) {
    const y = 132 + i * rh;
    s.text(44, y - 14, t.serie(i + 1), { size: 14, bold: true });
    s.text(44 + 80, y - 14, `${r.trk > 1 ? `${t.input(i < r.npT ? 1 : 2)}  ·  ` : ''}Voc ${n(r.strVocStc)} V  ·  ${t.cold(n(r.strVoc))}  ·  Isc ${n(p.panel.Isc, 4)} A`, { size: 12, fill: K.mid });
    const yc = y + ph + 16;
    // puentes por debajo
    for (let k = 0; k < shownN - 1; k++) {
      const a = x0 + k * pitch + pw * 0.72;
      const b = x0 + (k + 1) * pitch + pw * 0.28;
      const m = (a + b) / 2;
      s.wire('p', [[a, y + ph], [a, yc], [m, yc]]);
      s.wire('n', [[m, yc], [b, yc], [b, y + ph]]);
      s.rect(m - 5, yc - 4, 10, 8, { fill: '#FFFFFF', w: 1.2, r: 2 });
    }
    const first = x0 + pw * 0.28;
    const last = x0 + (shownN - 1) * pitch + pw * 0.72;
    const yOut = yc + 18;
    s.wire('n', [[first, y + ph], [first, yOut], [64, yOut]]);
    s.text(46, yOut + 5, '−', { size: 17, bold: true });
    s.wire('p', [[last, y + ph], [last, yOut], [Math.min(1140, last + 60), yOut]]);
    s.text(Math.min(1140, last + 60) + 4, yOut + 5, '+', { size: 17, bold: true, fill: WIRE.p });
    for (let k = 0; k < shownN; k++) {
      const x = x0 + k * pitch;
      s.rect(x, y, pw, ph, { fill: STRING_TINT[i % STRING_TINT.length], stroke: K.pv, w: 1.7, r: 3 });
      s.text(x + pw / 2, y + 27, `${i + 1}.${k + 1}`, { size: pw > 50 ? 13 : 11.5, bold: true, anchor: 'middle', fill: K.pv });
      s.text(x + pw / 2, y + ph * 0.62, `${n((k + 1) * p.panel.Voc)} V`, { size: pw > 50 ? 11 : 10, anchor: 'middle', fill: K.mid });
      s.text(x + pw * 0.28, y + ph - 6, '−', { size: 13, bold: true, anchor: 'middle' });
      s.text(x + pw * 0.72, y + ph - 6, '+', { size: 13, bold: true, anchor: 'middle', fill: WIRE.p });
    }
  }
  let y = 132 + rows * rh + 2;
  if (r.np > rows) s.text(44, y - 6, `… × ${r.np}`, { size: 14, bold: true });
  y = Math.max(y + 18, 330);
  s.text(44, y, t.measure, { size: 14, bold: true });
  y += 22;
  const notes = [t.measureVoc(n(r.strVocStc), n(r.strVoc)), ...(r.np > 1 ? [t.measureEq] : []), t.measurePol, t.measureOpen, t.sameModel];
  for (const l of notes) {
    s.circle(48, y - 4, 2.4, { fill: K.ink });
    y = s.text(58, y, l, { size: 12.5, max: 720 }) + 5;
  }
  return done();
}
