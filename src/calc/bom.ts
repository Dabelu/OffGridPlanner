// Lista de compra a partir del plan.
import type { Dict } from '../i18n/es';
import type { Project } from './model';
import type { Plan } from './plan';
import { num } from './format';

export type Item = { qty: string; text: string };

export function bom(p: Project, r: Plan, d: Dict): Item[] {
  const t = d.build.items;
  const n = num;
  const out: Item[] = [];
  const add = (qty: number, text: string, unit = '') => out.push({ qty: unit ? `${qty} ${unit}` : `${qty}`, text });
  const metres = (m: number) => Math.ceil(m * 1.1);
  const inv = p.inverter;
  const s = r.seg;
  add(r.n, t.panel(n(p.panel.W)));
  add(1, t.structure(r.n));
  // Mismo cable en los dos tramos: una sola línea si la sección coincide.
  const mStr = 2 * p.len.string * r.np;
  const mTrunk = 2 * p.len.trunk * r.trk;
  if (s.string.mm2 === s.trunk.mm2) add(metres(mStr + mTrunk), t.pvCable(n(s.string.mm2)), 'm');
  else {
    add(metres(mStr), t.pvCable(n(s.string.mm2)), 'm');
    add(metres(mTrunk), t.pvCable(n(s.trunk.mm2)), 'm');
  }
  add(r.np, t.mc4);
  if (r.stringFuse) add(2 * r.np, t.stringFuse(n(r.stringFuse)));
  add(r.trk, t.isolator(n(r.isolatorA), n(Math.ceil(r.strVoc))));
  add(r.trk, t.spdDc(n(r.spdV, 4)));
  add(1, t.inverter(inv.name));
  if (inv.separate) add(1, t.charger(inv.charger));
  if (p.battery.mode === 'module') add(r.units, t.module(n(p.battery.modV), n(p.battery.modAh)));
  else {
    add(r.units * inv.cells, t.cell(n(p.battery.cellAh)));
    add(r.units, t.bms(inv.cells, n(p.battery.packA)));
  }
  if (s.battery.fuse) {
    add(p.battery.mode === 'cells' && r.units > 1 ? r.units + 1 : 1, t.battFuse(n(s.battery.fuse)));
    add(1, t.battSwitch(n(s.battery.fuse)));
  }
  if (inv.separate && s.charger.fuse) add(1, t.chargerFuse(n(s.charger.fuse)));
  add(metres(2 * p.len.battery * s.battery.par), t.battCable(n(s.battery.mm2)), 'm');
  if (inv.separate) add(metres(2 * p.len.charger), t.battCable(n(s.charger.mm2)), 'm');
  if (inv.separate || r.units > 1) add(1, t.bars);
  if (s.ac.fuse) add(1, t.breaker(n(s.ac.fuse)));
  add(1, t.spdAc);
  if (p.backup !== 'none' && s.ac.fuse) add(1, t.changeover(n(s.ac.fuse)));
  add(metres(p.len.ac), t.acCable(n(s.ac.mm2)), 'm');
  add(metres(p.len.string + p.len.trunk), t.earth, 'm');
  add(5, t.earth16, 'm');
  add(1, t.lugs);
  add(1, t.labels);
  return out;
}
