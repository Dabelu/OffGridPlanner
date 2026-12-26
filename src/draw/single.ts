import { num as n } from '../calc/format';
import type { SegId, Segment } from '../calc/plan';
import { Ctx, frame } from './frame';
import { K, WIRE } from './sheet';

export const runName = (c: Ctx, id: SegId) => (id === 'trunk' && !c.p.inverter.separate ? c.d.wiring.trunkHybrid : c.d.wiring.seg[id]);
export function cableText(c: Ctx, s: Segment): string {
  const w = c.d.wiring;
  if (s.id === 'ac') return `3 × ${n(s.mm2)} mm²`;
  if (s.par > 1) return `4 × ${n(s.mm2)} mm² (${c.d.draw.perPole})`;
  return `2 × ${n(s.mm2)} mm² ${s.id === 'string' || s.id === 'trunk' ? w.pvType : ''}`.trim();
}
const battLines = (c: Ctx): string[] => {
  const { p, r } = c;
  const b = p.battery;
  return b.mode === 'module'
    ? [`${r.units} × ${n(b.modV)} V ${n(b.modAh)} Ah`, `${n(r.Cinst)} kWh`]
    : [`${r.units} × ${p.inverter.cells}S ${n(b.cellAh)} Ah`, `${n(r.Vbat)} V, ${n(r.Cinst)} kWh`];
};

export function single(c: Ctx) {
  const { p, r, d } = c;
  const t = d.draw;
  const sep = p.inverter.separate;
  const problem = r.checks.some((k) => k.level === 'bad');
  const { s, done } = frame(c, 'single', 1, d.plans.short.single, t.noScale, problem);
  const Y = 230;
  const bar = 545;
  const w = 2;
  const pe = (x: number, y: number) => {
    s.wire('PE', [[x, y], [x, bar]], 2.2);
    s.dot(x, bar, WIRE.PE);
  };

  // Eje de continua
  s.line(135, Y, sep ? 480 : 505, Y, { w });
  // Paneles
  s.rect(65, 195, 70, 70, { fill: K.pvSoft, stroke: K.pv, w: 2 });
  s.poly([[65, 195], [100, 222], [135, 195]], { stroke: K.pv, w: 1.6 });
  for (const dx of [0, 14]) {
    s.line(78 + dx, 168, 92 + dx, 186, { stroke: K.sun, w: 2 });
    s.poly([[94 + dx, 189], [86 + dx, 186], [93 + dx, 180]], { fill: K.sun }, true);
  }
  s.text(50, 116, `${r.n} × ${n(p.panel.W)} W = ${n(r.kWp)} kWp`, { size: 12, bold: true });
  s.text(50, 132, t.panelsLine(r.np, r.ns, r.trk), { size: 11.5 });
  s.text(50, 148, t.cold(n(r.strVoc)), { size: 11.5 });
  pe(100, 265);
  s.tag(176, Y, 'W1');

  // Caja de continua
  s.box(210, 165, 225, 165, t.dcBox);
  if (r.stringFuse) {
    s.fuse(250, Y, 'h');
    s.text(250, 256, 'F2', { size: 11, bold: true, anchor: 'middle' });
    s.text(250, 270, `${n(r.stringFuse)} A`, { size: 11, anchor: 'middle' });
  }
  s.contact(320, Y, 'h', 'isolator');
  s.text(320, 256, 'Q1', { size: 11, bold: true, anchor: 'middle' });
  s.text(320, 270, `${n(r.isolatorA)} A`, { size: 11, anchor: 'middle' });
  if (r.trk > 1) s.text(224, 318, t.perTrk(r.trk), { size: 11, bold: true });
  const spdBranch = (x: number, name: string) => {
    s.dot(x, Y);
    s.line(x, Y, x, 262, { w });
    pe(x, 292);
    s.spd(x, 277);
    s.text(x - 13, 281, name, { size: 11, bold: true, anchor: 'end' });
  };
  spdBranch(405, 'SPD1');
  s.tag(sep ? 458 : 470, Y, 'W2');

  // Batería, inversor y, si va aparte, regulador
  const vertical = (x: number, y0: number, y1: number) => s.line(x, y0, x, y1, { w });
  const battery = (x: number, y0: number) => {
    // de arriba abajo: seccionador, fusible, batería
    vertical(x, y0, y0 + 105);
    s.contact(x, y0 + 28, 'v', 'isolator');
    s.text(x - 20, y0 + 32, 'Q2', { size: 11, bold: true, anchor: 'end' });
    s.fuse(x, y0 + 72, 'v');
    s.text(x - 14, y0 + 76, `F1  ${r.seg.battery.fuse ?? '?'} A`, { size: 11, bold: true, anchor: 'end' });
    s.batterySym(x, y0 + 105);
    let y = y0 + 104;
    s.text(x - 30, y, t.battery, { size: 11.5, bold: true, anchor: 'end' });
    for (const l of battLines(c)) s.text(x - 30, (y += 15), l, { size: 11, anchor: 'end' });
  };
  let invRight: number;
  if (!sep) {
    s.converter(505, 175, 110, 110, '=', '~');
    s.text(560, 151, t.inverter, { size: 12, bold: true, anchor: 'middle' });
    s.text(560, 166, p.inverter.name, { size: 11, anchor: 'middle' });
    vertical(545, 285, 330);
    battery(545, 330);
    s.tag(545, 312, 'W3');
    pe(600, 285);
    invRight = 615;
  } else {
    s.converter(480, 190, 80, 80, '=', '=');
    s.text(520, 151, t.charger, { size: 12, bold: true, anchor: 'middle' });
    s.text(520, 166, p.inverter.charger, { size: 11, anchor: 'middle', max: 108 });
    s.converter(600, 190, 80, 80, '=', '~');
    s.text(640, 134, t.inverter, { size: 12, bold: true, anchor: 'middle' });
    s.text(640, 149, p.inverter.name, { size: 11, anchor: 'middle', max: 125 });
    vertical(510, 270, 362);
    s.tag(510, 288, 'W5');
    s.fuse(510, 325, 'v');
    s.text(496, 329, `F3  ${r.seg.charger.fuse ?? '?'} A`, { size: 11, bold: true, anchor: 'end' });
    vertical(620, 270, 362);
    s.tag(620, 312, 'W3');
    battery(565, 362);
    s.line(492, 362, 640, 362, { w: 6, stroke: K.bus });
    s.text(546, 379, t.dcBus, { size: 11, anchor: 'end', fill: K.mid });
    pe(662, 270);
    invRight = 680;
  }

  // Alterna
  const acEnd = p.backup === 'none' ? 965 : 885;
  s.line(invRight, Y, acEnd, Y, { w });
  s.tag(sep ? 703 : 660, Y, 'W4');
  s.box(728, 165, 126, 165, t.acBox);
  s.contact(765, Y, 'h', 'breaker');
  s.text(765, 256, 'Q3', { size: 11, bold: true, anchor: 'middle' });
  s.text(765, 270, `${r.seg.ac.fuse ?? '?'} A`, { size: 11, anchor: 'middle' });
  spdBranch(826, 'SPD2');
  if (p.inverter.neutral !== 'internal') {
    s.line(712, Y, 712, bar, { stroke: WIRE.N, w: 1.8, dash: '6 4' });
    s.dot(712, Y, WIRE.N);
    s.dot(712, bar, WIRE.PE);
  }
  s.text(720, 400, t.npe[p.inverter.neutral], { size: 11, max: 96, fill: p.inverter.neutral === 'unknown' ? K.red : K.ink });
  if (p.backup !== 'none') {
    s.line(925, Y, 965, Y, { w });
    s.circle(885, Y, 3, { fill: K.ink });
    s.circle(925, Y, 3, { fill: K.ink });
    s.line(925, Y, 889, Y - 3, { w: 2.4 });
    s.circle(885, Y + 28, 3, { fill: K.ink });
    s.line(925, Y, 890, Y + 25, { w: 1.2, dash: '3 3' });
    s.line(885, Y + 28, 885, 350, { w });
    s.text(905, Y - 33, 'Q4', { size: 11, bold: true, anchor: 'middle' });
    s.text(905, Y - 19, 'I-0-II', { size: 11, anchor: 'middle' });
    s.circle(885, 366, 16, { fill: '#FFFFFF', stroke: K.ink, w: 2 });
    s.text(885, 372, p.backup === 'grid' ? '~' : 'G', { size: 16, bold: true, anchor: 'middle' });
    s.text(885, 398, p.backup === 'grid' ? t.grid : t.generator, { size: 11.5, anchor: 'middle' });
  }

  // Cuadro de la casa
  s.box(956, 130, 206, 270, t.house);
  s.line(965, Y, 1032, Y, { w });
  s.contact(994, Y, 'h', 'plain');
  s.path(`M994 ${Y - 13}a7 13 0 1 0 .1 0Z`, { stroke: K.ink, w: 1.4 });
  s.text(994, 260, 'Q5', { size: 11, bold: true, anchor: 'middle' });
  s.text(994, 274, '30 mA', { size: 11, anchor: 'middle' });
  s.line(1032, 160, 1032, 370, { w: 4 });
  t.circuits.forEach((name, i) => {
    const y = 172 + i * 62;
    s.line(1032, y, 1088, y, { w: 1.6 });
    s.contact(1062, y, 'h', 'breaker');
    s.text(1093, y + 4, name, { size: 11 });
  });
  pe(994, 400);

  // Tierra
  s.wire('PE', [[80, bar], [1110, bar]], 4);
  for (const x of [100, 405, sep ? 662 : 600, 826, 994]) s.dot(x, bar, WIRE.PE);
  if (p.inverter.neutral !== 'internal') s.dot(712, bar, WIRE.PE);
  s.text(120, bar - 9, t.earthBar, { size: 11.5, bold: true, fill: WIRE.PE });
  s.wire('PE', [[1110, bar], [1110, 566]], 3);
  s.earth(1110, 566);
  s.text(1128, 576, t.rod, { size: 11 });

  // Tabla de cables
  const cols = [44, 88, 290, 452, 522, 592, 650];
  const heads = [t.tag, t.run, t.type, t.length, t.amps, t.drop, t.protection];
  let y = 604;
  heads.forEach((h, i) => s.text(cols[i], y, h, { size: 11, bold: true, fill: K.mid }));
  s.line(44, y + 6, 760, y + 6, { w: 1 });
  for (const g of r.segs) {
    y += 21;
    const prot = g.id === 'string' ? (r.stringFuse ? `F2  ${n(r.stringFuse)} A` : '—') : g.id === 'trunk' ? 'Q1' : `${{ battery: 'F1', charger: 'F3', ac: 'Q3' }[g.id]}  ${g.fuse ?? '?'} A`;
    [g.tag, runName(c, g.id) + (g.id === 'trunk' && r.trk > 1 ? ` (× ${r.trk})` : ''), cableText(c, g), `${n(g.L)} m`, `${n(g.I)} A`, `${n(g.dropPct, 2)} %`, prot].forEach((v, i) =>
      s.text(cols[i], y, v, { size: 11.5, bold: i === 0 }),
    );
    s.line(44, y + 7, 760, y + 7, { w: 0.6, stroke: K.hair });
  }

  // Leyenda de aparatos
  const dw = d.wiring;
  const items: [string, string][] = [
    ['Q1', `${dw.isolator}, ${dw.isolatorV(n(r.isolatorA), n(Math.ceil(r.strVoc)))}`],
    ['Q2', `${t.isolator}: ${t.battery.toLowerCase()}`],
    ['Q3', `${t.breaker} ${r.seg.ac.fuse ?? '?'} A`],
    ...(p.backup !== 'none' ? ([['Q4', t.changeover]] as [string, string][]) : []),
    ['Q5', `${t.rcd}, ${t.existing}`],
    ['F1', `${dw.batteryFuse} ${r.seg.battery.fuse ?? '?'} A`],
    ...(r.stringFuse ? ([['F2', `${dw.stringFuse} ${n(r.stringFuse)} A gPV`]] as [string, string][]) : []),
    ...(sep ? ([['F3', `${t.fuse}: ${t.charger.toLowerCase()}, ${r.seg.charger.fuse ?? '?'} A`]] as [string, string][]) : []),
    ['SPD', dw.spdV(n(r.spdV, 4))],
  ];
  items.forEach(([a, b], i) => {
    s.text(801, 604 + i * 16.5, a, { size: 11, bold: true });
    s.text(834, 604 + i * 16.5, b, { size: 11 });
  });
  return done();
}
