import { num as n } from '../calc/format';
import { Ctx, frame } from './frame';
import { K, WIRE } from './sheet';

export function battery(c: Ctx) {
  const { r, d, p } = c;
  const t = d.draw;
  const b = p.battery;
  const problem = r.checks.some((k) => ['battVoltage', 'battDischarge'].includes(k.code) && k.level === 'bad');
  const { s, done } = frame(c, 'battery', 6, d.plans.short.battery, t.noScale, problem);
  const fuse = `F1  ${r.seg.battery.fuse ?? '?'} A`;
  const out = (yp: number, yn: number, x: number, label: string) => {
    // Seccionador y fusible hasta el borde
    s.contact(x + 150, yp, 'h', 'isolator', WIRE.p);
    s.contact(x + 150, yn, 'h', 'isolator', WIRE.n);
    s.line(x + 150, yp - 3, x + 150, yn - 8, { dash: '3 3', w: 1, stroke: K.mid });
    s.text(x + 150, yp - 20, 'Q2', { size: 12, bold: true, anchor: 'middle' });
    s.fuse(x + 70, yp, 'h', WIRE.p);
    s.text(x + 70, yp - 14, fuse, { size: 12, bold: true, anchor: 'middle' });
    s.text(x + 222, yp + 5, '+', { size: 17, bold: true, fill: WIRE.p });
    s.text(x + 222, yn + 5, '−', { size: 17, bold: true });
    s.text(x + 242, (yp + yn) / 2 + 4, label, { size: 12.5, bold: true, max: 110 });
  };
  let ny: number;

  if (b.mode === 'cells') {
    const N = p.inverter.cells;
    const per = Math.min(8, N);
    const rows = Math.ceil(N / per);
    const [cw, ch, px] = [50, 128, 62];
    const x0 = 84;
    const top = (row: number) => 156 + row * 186;
    const cx = (k: number) => {
      const row = Math.floor(k / per);
      const q = k % per;
      return x0 + (row % 2 ? per - 1 - q : q) * px + cw / 2;
    };
    const yT = (k: number, pole: 'p' | 'n') => {
      const even = k % 2 === 0; // celda 1, 3…: − arriba, + abajo
      const up = pole === 'n' ? even : !even;
      return top(Math.floor(k / per)) + (up ? 22 : ch - 22);
    };
    const right = x0 + per * px + 6;
    s.text(44, 124, t.pack(1, r.units), { size: 14, bold: true });
    s.text(right + 60, 124, `${N}S · ${n(r.Vbat)} V · ${n(b.cellAh)} Ah · ${n(r.unitKWh)} kWh`, { size: 13, bold: true });
    for (let k = 0; k < N; k++) {
      const x = cx(k) - cw / 2;
      const y = top(Math.floor(k / per));
      s.rect(x, y, cw, ch, { fill: K.pvSoft, stroke: K.pv, w: 1.8, r: 4 });
      s.text(cx(k), y + ch / 2 + 5, `${k + 1}`, { size: 15, bold: true, anchor: 'middle', fill: K.pv });
    }
    // Puentes
    for (let k = 0; k < N - 1; k++) {
      const [a, ya] = [cx(k), yT(k, 'p')];
      const [e, ye] = [cx(k + 1), yT(k + 1, 'n')];
      if (Math.floor(k / per) === Math.floor((k + 1) / per)) s.line(a, ya, e, ye, { stroke: K.bus, w: 11 });
      else s.poly([[a, ya], [right + 4, ya], [right + 4, ye], [e, ye]], { stroke: K.bus, w: 7 });
    }
    // Salidas: el − de la primera al BMS, el + de la última al fusible
    const bmsX = right + 90;
    const bmsY = 178;
    const minusTop = top(0) - 14;
    s.wire('n', [[cx(0), yT(0, 'n')], [cx(0), minusTop], [bmsX - 24, minusTop], [bmsX - 24, bmsY + 30], [bmsX, bmsY + 30]], 3.4);
    const yp = rows > 1 ? top(1) + ch + 34 : top(0) + ch + 46;
    const yn = yp + 46;
    const outX = bmsX - 10;
    if (rows > 1) s.wire('p', [[cx(N - 1), yT(N - 1, 'p')], [54, yT(N - 1, 'p')], [54, yp], [outX + 210, yp]], 3.4);
    else s.wire('p', [[cx(N - 1), yT(N - 1, 'p')], [right + 20, yT(N - 1, 'p')], [right + 20, yp], [outX + 210, yp]], 3.4);
    s.wire('n', [[bmsX + 150, bmsY + 30], [bmsX + 186, bmsY + 30], [bmsX + 186, yp - 50], [bmsX - 40, yp - 50], [bmsX - 40, yn], [outX + 210, yn]], 3.4);
    out(yp, yn, outX, r.units > 1 ? t.toBars : t.toInverter);
    // Bornes
    for (let k = 0; k < N; k++)
      for (const pole of ['p', 'n'] as const) {
        const y = yT(k, pole);
        s.circle(cx(k), y, 8, { fill: '#FFFFFF', stroke: WIRE[pole], w: 2 });
        s.text(cx(k), y + 4.5, pole === 'p' ? '+' : '−', { size: 13, bold: true, anchor: 'middle', fill: WIRE[pole] });
      }
    // BMS
    s.rect(bmsX, bmsY, 150, 86, { fill: '#FFFFFF', w: 2.2, r: 6 });
    s.text(bmsX + 75, bmsY + 22, t.bms, { size: 15, bold: true, anchor: 'middle' });
    s.text(bmsX + 75, bmsY + 40, `${N}S  ·  ${n(b.packA)} A`, { size: 12, anchor: 'middle' });
    s.text(bmsX + 10, bmsY + 34, 'B−', { size: 11, bold: true });
    s.text(bmsX + 140, bmsY + 34, 'P−', { size: 11, bold: true, anchor: 'end' });
    s.terminal(bmsX, bmsY + 30, WIRE.n);
    s.terminal(bmsX + 150, bmsY + 30, WIRE.n);
    s.text(bmsX + 75, bmsY + 62, t.balance(N + 1), { size: 11, anchor: 'middle', max: 138, fill: K.mid });
    ny = yn + 44;
    if (r.units > 1) {
      s.text(44, ny, t.packsParallel(r.units), { size: 13, bold: true });
      ny += 26;
    }
  } else {
    const shown = Math.min(5, r.units);
    const [mw, mh, py] = [270, 62, 78];
    const y0 = 128;
    const x0 = 56;
    const [xp, xn] = [470, 530];
    const yB = y0 + shown * py + 16;
    const yp = y0 + 4;
    const yn = Math.max(yp + 56, yB - 6);
    // Orden pensado para los cruces: + y su barra, − por encima, barra −, salida +.
    for (let i = 0; i < shown; i++) s.wire('p', [[x0 + mw, y0 + i * py + 18], [xp, y0 + i * py + 18]], 3);
    s.line(xp, y0 - 8, xp, yB, { stroke: WIRE.p, w: 9 });
    for (let i = 0; i < shown; i++) s.wire('n', [[x0 + mw, y0 + i * py + 44], [xn, y0 + i * py + 44]], 3);
    if (yn - yp > 60) s.wire('n', [[xn, yn], [660, yn], [660, yp + 56], [810, yp + 56]], 3.4);
    else s.wire('n', [[xn, yn], [810, yn]], 3.4);
    s.line(xn, y0 - 8, xn, yB, { stroke: WIRE.n, w: 9 });
    // En diagonal: + por arriba, − por abajo
    s.wire('p', [[xp + 4, yp], [810, yp]], 3.4);
    s.text(xp, y0 - 17, t.busPlus, { size: 12, bold: true, anchor: 'middle', fill: WIRE.p });
    s.text(xn + 8, y0 - 17, t.busMinus, { size: 12, bold: true, anchor: 'middle' });
    for (let i = 0; i < shown; i++) {
      const y = y0 + i * py;
      s.rect(x0, y, mw, mh, { fill: K.tint, w: 2, r: 5 });
      s.text(x0 + 14, y + 27, t.module(i + 1), { size: 13.5, bold: true });
      s.text(x0 + 14, y + 46, `${n(b.modV)} V · ${n(b.modAh)} Ah · ${n(b.modA)} A`, { size: 12, fill: K.mid });
      s.terminal(x0 + mw, y + 18, WIRE.p);
      s.terminal(x0 + mw, y + 44, WIRE.n);
      s.text(x0 + mw - 10, y + 23, '+', { size: 14, bold: true, anchor: 'end', fill: WIRE.p });
      s.text(x0 + mw - 10, y + 49, '−', { size: 14, bold: true, anchor: 'end' });
    }
    if (r.units > shown) s.text(x0, yB + 8, t.moreModules(r.units - shown), { size: 13, bold: true });
    out(yp, yp + 56, 600, inv(c) ? t.toBars : t.toInverter);
    ny = yB + 56;
  }
  ny = Math.max(ny, 560);
  for (const l of t.battNotes[b.mode]) {
    s.circle(48, ny - 4, 2.4, { fill: K.ink });
    ny = s.text(58, ny, l, { size: 12.5, max: 700 }) + 5;
  }
  return done();
}
const inv = (c: Ctx) => c.p.inverter.separate;
