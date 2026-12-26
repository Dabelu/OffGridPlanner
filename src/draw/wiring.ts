import { num as n } from '../calc/format';
import { Ctx, frame, legend } from './frame';
import { K, Pt, Sheet, WIRE } from './sheet';

/** Dos polos con su enlace mecánico. */
function twoPole(s: Sheet, a: Pt, b: Pt, dir: 'h' | 'v', kind: 'isolator' | 'breaker', ca: string, cb: string) {
  s.contact(a[0], a[1], dir, kind, ca);
  s.contact(b[0], b[1], dir, kind, cb);
  if (dir === 'v') s.line(a[0] - 4, a[1] + 2, b[0] - 8, b[1] + 2, { dash: '3 3', w: 1, stroke: K.mid });
  else s.line(a[0], a[1] - 5, b[0], b[1] - 9, { dash: '3 3', w: 1, stroke: K.mid });
}

export function wiring(c: Ctx) {
  const { p, r, d } = c;
  const t = d.draw;
  const sep = p.inverter.separate;
  const problem = r.checks.some((k) => k.level === 'bad');
  const { s, done } = frame(c, 'wiring', 2, d.plans.short.wiring, t.noScale, problem);
  const bar = 712;
  const fuses = r.stringFuse !== null;

  // ── Tierra: primero, para que los demás cables crucen por encima ──
  s.wire('PE', [[60, bar], [1110, bar]], 5);
  s.text(64, bar - 10, t.earthBar, { size: 11.5, bold: true, fill: WIRE.PE });
  s.wire('PE', [[1110, bar], [1110, 728]], 3);
  s.earth(1110, 728);
  s.text(1128, 738, t.rod, { size: 11 });
  const pe = (pts: Pt[]) => {
    s.wire('PE', pts);
    const [x, y] = pts[pts.length - 1];
    if (y === bar) s.dot(x, y, WIRE.PE);
  };

  // ── Paneles ──
  // Con dos entradas se dibuja la 1 completa; la 2 es igual.
  const rows = Math.min(2, r.npT);
  const xs = [122, 202, 322];
  const PW = 46;
  const rowY = (i: number) => 122 + i * 66;
  const lowest = rowY(rows - 1);
  pe([[345, lowest + 22], [345, 262], [440, 262], [440, bar]]);
  s.text(354, 256, 'PE', { size: 11, bold: true, fill: WIRE.PE });
  for (let i = 0; i < rows; i++) {
    const y = rowY(i);
    const shown = r.ns >= 3 ? [1, 2, r.ns] : r.ns === 2 ? [1, 2] : [1];
    // enlaces de la serie
    shown.forEach((k, j) => {
      const x = xs[j];
      if (j > 0) {
        const px = xs[j - 1] + PW;
        s.wire('p', [[px, y], [(px + x) / 2, y]]);
        s.wire('n', [[(px + x) / 2, y], [x, y]]);
        if (k - shown[j - 1] > 1) {
          s.rect((px + x) / 2 - 12, y - 8, 24, 16, { fill: '#FFFFFF', stroke: '#FFFFFF' });
          s.text((px + x) / 2, y + 3, '…', { size: 16, bold: true, anchor: 'middle' });
        }
      }
    });
    const last = xs[shown.length - 1] + PW;
    if (i > 0) {
      s.wire('n', [[70, y], [xs[0], y]]);
      s.wire('p', [[last, y], [400, y]]);
    }
    shown.forEach((k, j) => {
      const x = xs[j];
      s.rect(x, y - 22, PW, 44, { fill: K.pvSoft, stroke: K.pv, w: 1.8, r: 3 });
      s.text(x + PW / 2, y + 4, `${i + 1}.${k}`, { size: 11.5, bold: true, anchor: 'middle', fill: K.pv });
      s.text(x + 4, y - 11, '−', { size: 12, bold: true });
      s.text(x + PW - 11, y - 11, '+', { size: 12, bold: true, fill: WIRE.p });
    });
  }
  if (r.npT > 2) s.text(232, lowest + 38, `… × ${r.npT}`, { size: 12, bold: true, anchor: 'middle' });
  s.text(462, 118, `${r.n} × ${n(p.panel.W)} W`, { size: 12, bold: true });
  s.text(462, 134, t.panelsLine(r.np, r.ns, r.trk), { size: 11.5 });
  if (fuses) s.text(462, 150, `F2: ${n(r.stringFuse!)} A gPV`, { size: 11.5 });

  // ── Caja de continua ──
  s.box(44, 292, 386, 158, '');
  s.text(86, 285, t.dcBox, { size: 12, bold: true, fill: K.mid });
  const yPos = 408;
  const yNeg = 434;
  const inX = sep ? 480 : 500;
  const lastX = xs[Math.min(3, r.ns) - 1] + PW;
  s.wire('n', [[xs[0], rowY(0)], [70, rowY(0)], [70, yNeg], [inX, yNeg]]);
  s.wire('p', [[lastX, rowY(0)], [400, rowY(0)], [400, yPos], [inX, yPos]]);
  for (let i = 0; i < rows; i++) {
    if (i > 0) {
      s.dot(70, rowY(i));
      s.dot(400, rowY(i), WIRE.p);
    }
    if (fuses) {
      s.fuse(97, rowY(i), 'h', WIRE.n);
      s.fuse(384, rowY(i), 'h', WIRE.p);
    }
  }
  twoPole(s, [70, 318], [400, 318], 'v', 'isolator', WIRE.n, WIRE.p);
  s.text(86, 312, 'Q1', { size: 11.5, bold: true });
  s.text(384, 312, `${n(r.isolatorA)} A`, { size: 11.5, anchor: 'end' });
  s.wire('n', [[70, 370], [200, 370]]);
  s.wire('p', [[400, 370], [270, 370]]);
  s.dot(70, 370);
  s.dot(400, 370, WIRE.p);
  pe([[235, 385], [235, bar]]);
  s.rect(200, 353, 70, 34, { fill: '#FFFFFF', w: 1.8, r: 3 });
  s.text(235, 367, 'SPD1', { size: 11.5, bold: true, anchor: 'middle' });
  s.text(235, 380, `${n(r.spdV, 4)} V`, { size: 10.5, anchor: 'middle' });
  s.tag(sep ? 461 : 471, (yPos + yNeg) / 2 + 0.5, 'W2');
  s.tag(425, 226, 'W1');

  // ── Inversor, regulador y batería ──
  const block = (x: number, y: number, w: number, h: number, a: string, b: string) => {
    s.rect(x, y, w, h, { fill: '#FFFFFF', w: 2.2, r: 6 });
    s.text(x + w / 2, y + 24, a, { size: 13, bold: true, anchor: 'middle' });
    s.text(x + w / 2, y + 41, b, { size: 11, anchor: 'middle', max: w - 16, fill: K.mid });
  };
  const label = (x: number, y: number, v: string, anchor: 'start' | 'middle' | 'end' = 'middle') => s.text(x, y, v, { size: 10.5, bold: true, anchor });
  const invX = sep ? 620 : 500;
  const invW = sep ? 124 : 236;
  const invR = invX + invW;
  const invB = 460;
  let bp: number;
  let bn: number;
  let batteryTop: number;
  const F1 = `${r.seg.battery.fuse ?? '?'} A`;
  if (sep) {
    // barras de continua
    const [yp, yn] = [522, 548];
    s.line(486, yp, 680, yp, { stroke: '#FFFFFF', w: 10 });
    s.line(486, yp, 680, yp, { stroke: WIRE.p, w: 6 });
    s.line(526, yn, 712, yn, { stroke: WIRE.n, w: 6 });
    const tap = (k: 'p' | 'n', x: number, y0: number, y1: number, yBar: number) => {
      s.wire(k, [[x, y0], [x, y1]]);
      s.dot(x, yBar, WIRE[k]);
    };
    tap('p', 506, invB, yp, yp);
    tap('n', 562, invB, yn, yn);
    tap('p', 645, invB, yp, yp);
    tap('n', 696, invB, yn, yn);
    s.fuse(506, 494, 'v', WIRE.p);
    s.text(494, 498, `F3 ${r.seg.charger.fuse ?? '?'} A`, { size: 11, bold: true, anchor: 'end' });
    s.tag(534, 480, 'W5');
    s.tag(670, 480, 'W3');
    block(480, 340, 112, invB - 340, t.charger, p.inverter.charger);
    bp = 600;
    bn = 660;
    batteryTop = 640;
    tap('p', bp, yp, batteryTop, yp);
    tap('n', bn, yn, batteryTop, yn);
    twoPole(s, [bp, 572], [bn, 572], 'v', 'isolator', WIRE.p, WIRE.n);
    s.text(bp - 20, 577, 'Q2', { size: 11.5, bold: true, anchor: 'end' });
    s.fuse(bp, 610, 'v', WIRE.p);
    s.text(bp - 14, 614, `F1  ${F1}`, { size: 11.5, bold: true, anchor: 'end' });
    for (const [x, k, l] of [[506, 'p', 'BAT+'], [562, 'n', 'BAT−']] as const) {
      s.terminal(x, invB, WIRE[k]);
      label(x, invB - 9, l);
    }
  } else {
    bp = 560;
    bn = 620;
    batteryTop = 616;
    s.wire('p', [[bp, invB], [bp, batteryTop]]);
    s.wire('n', [[bn, invB], [bn, batteryTop]]);
    s.tag(590, 480, 'W3');
    if (r.seg.battery.par > 1) s.text(632, 484, t.perPole, { size: 11, bold: true });
    twoPole(s, [bp, 520], [bn, 520], 'v', 'isolator', WIRE.p, WIRE.n);
    s.text(bp - 20, 525, 'Q2', { size: 11.5, bold: true, anchor: 'end' });
    s.fuse(bp, 576, 'v', WIRE.p);
    s.text(bp - 14, 580, `F1  ${F1}`, { size: 11.5, bold: true, anchor: 'end' });
  }
  pe([[invR - 14, invB], [invR - 14, bar]]);
  block(invX, 270, invW, invB - 270, t.inverter, p.inverter.name);
  const pvX = inX;
  const one = !sep && p.inverter.mppts > 1 ? '1' : '';
  if (r.trk > 1) {
    // Segunda entrada
    s.wire('p', [[pvX, 330], [484, 330], [484, 226]]);
    s.wire('n', [[pvX, 356], [462, 356], [462, 226]]);
    s.rect(452, 166, 284, 60, { fill: K.pvSoft, stroke: K.pv, w: 1.8, r: 4 });
    s.text(464, 184, `${t.input(2)}: ${t.panelsLine(r.inputs[1], r.ns, 1)}`, { size: 12, bold: true, fill: K.pv });
    t.otherInput.forEach((l, i) => s.text(464, 200 + i * 15, l, { size: 11 }));
    for (const [y, k, l] of [[330, 'p', 'PV2+'], [356, 'n', 'PV2−']] as const) {
      s.terminal(pvX, y, WIRE[k]);
      label(pvX + 9, y + 4, l, 'start');
    }
  }
  for (const [y, k, l] of [[yPos, 'p', `PV${one}+`], [yNeg, 'n', `PV${one}−`]] as const) {
    s.terminal(pvX, y, WIRE[k]);
    label(pvX + 9, y + 4, l, 'start');
  }
  if (sep) {
    s.terminal(645, invB, WIRE.p);
    s.terminal(696, invB, WIRE.n);
    label(645, invB - 9, 'BAT+');
    label(696, invB - 9, 'BAT−');
  } else {
    s.terminal(bp, invB, WIRE.p);
    s.terminal(bn, invB, WIRE.n);
    label(bp, invB - 9, 'BAT+');
    label(bn, invB - 9, 'BAT−');
  }
  s.terminal(invR - 14, invB, WIRE.PE);
  label(invR - 14, invB - 9, 'PE');
  // batería
  s.rect(bp - 40, batteryTop, bn - bp + 80, 62, { fill: K.tint, w: 2, r: 5 });
  s.terminal(bp, batteryTop, WIRE.p);
  s.terminal(bn, batteryTop, WIRE.n);
  s.text(bp + 9, batteryTop + 16, '+', { size: 14, bold: true, fill: WIRE.p });
  s.text(bn - 16, batteryTop + 16, '−', { size: 14, bold: true });
  s.text((bp + bn) / 2, batteryTop + 36, t.battery, { size: 12.5, bold: true, anchor: 'middle' });
  s.text((bp + bn) / 2, batteryTop + 52, `${n(r.Vbat)} V, ${n(r.Cinst)} kWh`, { size: 11, anchor: 'middle' });

  // ── Alterna ──
  const [yL, yN, yE] = [330, 356, 382];
  const hx = 1034; // entrada del diferencial
  const xo = p.backup === 'none' ? null : 938;
  pe([[invR, yE], [hx + 26, yE], [hx + 26, 432]]);
  s.wire('N', [[invR, yN], [hx, yN]]);
  s.wire('L', [[invR, yL], [hx, yL]]);
  if (p.inverter.neutral !== 'internal') {
    s.line(766, yN, 766, yE, { stroke: WIRE.N, w: 2.4, dash: '5 3' });
    s.dot(766, yN, WIRE.N);
    s.dot(766, yE, WIRE.PE);
  }
  for (const [y, k, l] of [[yL, 'L', 'L'], [yN, 'N', 'N'], [yE, 'PE', 'PE']] as const) {
    s.terminal(invR, y, WIRE[k]);
    label(invR - 9, y + 4, l, 'end');
  }
  s.tag(766, 305, 'W4');
  s.text(760, 484, t.npe[p.inverter.neutral], { size: 11.5, bold: true, max: 145, fill: p.inverter.neutral === 'unknown' ? K.red : K.ink });
  s.box(786, 292, 122, 158, t.acBox);
  twoPole(s, [816, yL], [816, yN], 'h', 'breaker', WIRE.L, WIRE.N);
  s.text(816, 313, `Q3  ${r.seg.ac.fuse ?? '?'} A`, { size: 11, bold: true, anchor: 'middle' });
  s.wire('L', [[886, yL], [886, 402]]);
  s.wire('N', [[862, yN], [862, 402]]);
  s.dot(886, yL, WIRE.L);
  s.dot(862, yN, WIRE.N);
  pe([[874, 430], [874, 468], [918, 468], [918, bar]]);
  s.rect(848, 402, 52, 28, { fill: '#FFFFFF', w: 1.8, r: 3 });
  s.text(874, 420, 'SPD2', { size: 11.5, bold: true, anchor: 'middle' });

  if (xo) {
    s.wire('L', [[xo + 12, 372], [xo + 12, 560]]);
    s.wire('N', [[xo + 34, 372], [xo + 34, 560]]);
    s.rect(xo, 312, 46, 62, { fill: '#FFFFFF', w: 2, r: 4 });
    s.text(xo + 23, 334, 'Q4', { size: 11.5, bold: true, anchor: 'middle' });
    s.text(xo + 23, 350, 'I-0-II', { size: 10.5, anchor: 'middle' });
    s.rect(xo - 4, 560, 60, 36, { fill: K.tint, w: 1.8, r: 4 });
    s.text(xo + 26, 582, p.backup === 'grid' ? t.grid : t.generator, { size: 12, bold: true, anchor: 'middle' });
  }

  // ── Cuadro de la casa ──
  s.box(1010, 292, 152, 300, t.house);
  s.wire('L', [[1086, yL], [1126, yL], [1126, 432]]);
  s.wire('N', [[1086, yN], [1100, yN], [1100, 432]]);
  s.rect(hx, 314, 52, 58, { fill: '#FFFFFF', w: 2, r: 4 });
  s.text(hx + 26, 338, 'Q5', { size: 11.5, bold: true, anchor: 'middle' });
  s.text(hx + 26, 354, '30 mA', { size: 10.5, anchor: 'middle' });
  s.wire('PE', [[1060, 570], [1060, bar]]);
  s.dot(1060, bar, WIRE.PE);
  s.rect(1022, 432, 128, 138, { fill: '#FFFFFF', w: 1.8, r: 4 });
  t.circuits.forEach((name, i) => {
    const y = 432 + i * 34.5;
    if (i) s.line(1022, y, 1150, y, { stroke: K.hair, w: 1 });
    s.contact(1046, y + 20, 'h', 'breaker');
    s.text(1072, y + 23, name, { size: 11.5 });
  });

  legend(s, d, 44, 775, ['p', 'n', 'L', 'N', 'PE']);
  s.text(44, 800, `F1, F2, F3: ${t.fuse.toLowerCase()}.  Q1, Q2: ${t.isolator.toLowerCase()}.  Q3: ${t.breaker.toLowerCase()}.  Q5: ${t.rcd}.`, { size: 11.5, fill: K.mid });
  return done();
}
