// Desglose paso a paso de cada resultado.
import type { Dict } from '../i18n/es';
import type { Project } from './model';
import { num } from './format';
import { extraterrestrial } from './solar';
import type { Plan, Segment } from './plan';

export type Step = { label: string; expr: string };
const n = num;

export function mathLoads(p: Project, r: Plan, d: Dict): Step[] {
  const m = d.math;
  const terms = p.loads.filter((l) => l.qty * l.W * l.hours > 0).map((l) => `${l.qty}·${n(l.W)}·${n(l.hours)}`);
  const s: Step[] = [
    { label: m.eac, expr: `(${terms.join(' + ') || '0'}) / 1000 = ${n(r.Eac)} kWh` },
    { label: m.eidle, expr: `${n(p.inverter.idleW)} W · 24 h = ${n(r.Eidle)} kWh` },
    { label: m.eday, expr: `${n(r.Eac)} / ${n(p.inverter.eff / 100)} + ${n(r.Eidle)} = ${n(r.Eday)} kWh` },
    { label: m.psim, expr: `P = ${n(r.Psim, 4)} W` },
  ];
  if (r.surgeLoad)
    s.push({ label: m.psurge, expr: `${n(r.Psim, 4)} + ${n(r.surgeLoad.W)}·(${n(r.surgeLoad.surge)} − 1) = ${n(r.Psurge, 4)} W   (${r.surgeLoad.name})` });
  return s;
}

export function mathSun(p: Project, r: Plan, d: Dict): Step[] {
  const m = d.math;
  const mo = d.monthsFull[r.worst];
  const H0 = extraterrestrial(r.lat, r.worst);
  const H = r.H[r.worst];
  return [
    { label: m.kt(mo), expr: `KT = ${n(H)} / ${n(H0)} = ${n(H / H0)}` },
    { label: m.psh(mo), expr: `${m.pshNote}\n${n(H)} → ${n(r.psh[r.worst])} h   (${n(p.site.tilt)}°, ${n(p.site.az)}°)` },
    { label: m.prod(mo), expr: `${n(r.kWp)} kWp · ${n(r.psh[r.worst])} · ${n(p.pr / 100)} = ${n(r.prod[r.worst])} kWh` },
  ];
}

export function mathBattery(p: Project, r: Plan, d: Dict): Step[] {
  const m = d.math;
  return [
    { label: m.cneed, expr: `${n(r.Eday)} · ${n(p.days)} / ${n(p.dod / 100)} = ${n(r.Cneed)} kWh` },
    { label: m.units[p.battery.mode], expr: `${n(r.Cneed)} / ${n(r.unitKWh)} → ${r.units}   (${n(r.Cinst)} kWh)` },
    { label: m.auton, expr: `${n(r.Cinst)} · ${n(p.dod / 100)} / ${n(r.Eday)} = ${n(r.autonomy, 2)}` },
    { label: m.ibat, expr: `${n(p.inverter.VA, 4)} / (${n(p.inverter.eff / 100)} · ${n(r.Vmin)}) = ${n(r.Iinv)} A` },
  ];
}

export function mathArray(p: Project, r: Plan, d: Dict): Step[] {
  const m = d.math;
  const { panel: a, inverter: i } = p;
  return [
    { label: m.kwp, expr: `${n(r.Eday)} · ${n(1 + p.margin / 100)} / (${n(p.pr / 100)} · ${n(r.psh[r.worst])}) = ${n(r.kWpNeed)} kWp` },
    { label: m.npan, expr: `${n(r.kWpNeed * 1000, 4)} / ${n(a.W)} → ${r.nNeed}` },
    { label: m.voc, expr: `${n(a.Voc)} · (1 + ${n(a.beta / 100)} · (${n(r.tmin)} − 25)) = ${n(r.VocCold)} V` },
    { label: m.nsmax, expr: `${n(i.pvVmax)} / ${n(r.VocCold)} → ${r.nsMax}` },
    { label: m.vmp, expr: `${n(a.Vmp)} · (1 + ${n(a.gamma / 100)} · (70 − 25)) = ${n(r.VmpHot)} V` },
    { label: m.nsmin, expr: `máx(${n(i.pvVmin)} ; ${n(i.pvVstart)}) V → ${r.nsMin}`.replace('máx', d.decimal === ',' ? 'máx' : 'max') },
    { label: i.mppts > 1 && !i.separate ? m.npmaxT : m.npmax, expr: `${n(i.pvImax)} / ${n(a.Isc)} → ${r.npMax}` },
    { label: m.layout, expr: m.layoutV(r.ns, r.np, r.n) },
  ];
}

export function mathSegment(s: Segment, d: Dict): Step[] {
  const m = d.math;
  const out: Step[] = [{ label: m.design, expr: `1${d.decimal}25 · ${n(s.Idesign / 1.25)} = ${n(s.Idesign)} A  ≤  ${n(s.Iz)} A   (${s.par > 1 ? `2 × 0${d.decimal}8 · ` : ''}${n(s.mm2)} mm²)` }];
  if (s.fuse !== null)
    out.push({ label: s.id === 'ac' ? m.breaker : m.fuse, expr: `${n(s.id === 'ac' ? s.I : s.Idesign)} ≤ ${n(s.fuse)} ≤ ${n(s.Iz)} A` });
  out.push({ label: m.dropv, expr: `2 · ${n(0.0213)} · ${n(s.L)} · ${n(s.I)} / ${s.par > 1 ? `(2 · ${n(s.mm2)})` : n(s.mm2)} = ${n(s.dropV)} V\n${n(s.dropV)} / ${n(s.V)} = ${n(s.dropPct, 2)} %  ≤  ${n(s.dropMax)} %` });
  return out;
}
