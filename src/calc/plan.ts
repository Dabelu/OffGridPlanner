// Dimensionado completo. Solo números y códigos de aviso: los textos están en src/i18n.
import { DAYS, bestTilt, tiltedYear } from './solar';
import { provinceById } from './provinces';
import type { Load, Project } from './model';
import { PARALLEL, AC_CABLE, BATT_CABLE, BREAKERS, FUSES_DC, FUSES_PV, ISOLATORS_DC, PV_CABLE, RHO_70, SPD_UCPV, peFor } from './tables';

export type Level = 'bad' | 'warn' | 'info';
export type CheckCode =
  | 'noLoads' | 'noSun' | 'invPower' | 'invMargin' | 'invSurge' | 'idleShare'
  | 'strNone' | 'vocCold' | 'vmpHot' | 'pvImax' | 'pvPower' | 'pvShort' | 'hvdc'
  | 'battVoltage' | 'battShort' | 'battDischarge' | 'battCharge' | 'battFuse'
  | 'cableNone' | 'dropHigh' | 'neutralUnknown' | 'roofFit' | 'wallFit';
export type Check = { code: CheckCode; level: Level; a?: number; b?: number; seg?: SegId };

export type SegId = 'string' | 'trunk' | 'charger' | 'battery' | 'ac';
export type Segment = {
  id: SegId;
  tag: string; // W1, W2…
  I: number; // corriente de trabajo
  Idesign: number; // 1,25·I máxima
  V: number;
  L: number;
  mm2: number;
  par: 1 | 2; // cables por polo
  Iz: number; // del conjunto
  dropV: number;
  dropPct: number;
  dropMax: number;
  fits: boolean;
  fuse: number | null; // calibre de la protección del tramo
  pe: number;
  poles: 2 | 3;
};

export type LayoutFit = {
  cols: number;
  rows: number;
  fits: boolean;
  capacity: number;
  pw: number; // m, ancho de panel en planta tal como va puesto
  ph: number; // m, alto de panel sobre el plano del panel
  blockW: number;
  blockH: number; // m, medido sobre la superficie dibujada
  pitch: number; // m, entre inicios de fila (suelo)
  gap: number;
};

export type Plan = {
  // consumo
  Eac: number; // kWh/día de los aparatos
  Eidle: number; // kWh/día del inversor
  Eday: number; // kWh/día que sale de la batería
  idleShare: number;
  Psim: number;
  Psurge: number;
  surgeLoad: Load | null;
  // sol
  lat: number;
  tmin: number;
  H: number[]; // kWh/m²·día en horizontal
  psh: number[];
  worst: number;
  bestTilt: number;
  // batería
  Vbat: number;
  Vmin: number;
  Cneed: number; // kWh
  unitKWh: number;
  units: number;
  Cinst: number;
  AhInst: number;
  autonomy: number;
  battMaxA: number;
  battChargeA: number; // la que puede llegar de los paneles
  // paneles
  kWpNeed: number;
  nNeed: number;
  ns: number;
  np: number;
  n: number;
  kWp: number;
  trk: number; // entradas de paneles que se usan
  npT: number; // series en paralelo en la entrada más cargada
  inputs: number[]; // series en cada entrada
  nsMin: number;
  nsMax: number;
  npMax: number; // por entrada
  VocCold: number; // de un panel
  VmpHot: number;
  strVoc: number;
  strVocStc: number;
  strVmp: number;
  strVmpHot: number;
  prod: number[]; // kWh/día por mes
  // corrientes
  Iinv: number; // de batería a plena potencia
  Iac: number;
  segs: Segment[];
  seg: Record<SegId, Segment>;
  stringFuse: number | null; // null: no hace falta con 1 o 2 series
  isolatorA: number;
  spdV: number;
  layout: LayoutFit;
  wallNeed: number; // m
  checks: Check[];
};

const cellV = 3.2;
const cellVmin = 3.0;
const Thot = 70; // °C de celda en verano
const GAP = 0.02; // m entre paneles

const up = (list: number[], x: number) => list.find((v) => v >= x - 1e-9) ?? null;

export function siteSun(p: Project): { lat: number; H: number[] | null; tminHist: number | null } {
  if (p.site.province === 'custom') {
    const H = p.site.customH;
    const ok = H.length === 12 && H.every((v): v is number => v !== null && v > 0 && v < 12);
    return { lat: p.site.customLat, H: ok ? (H as number[]) : null, tminHist: null };
  }
  const pr = provinceById(p.site.province);
  return pr ? { lat: pr.lat, H: pr.H.map((h) => h / 3.6), tminHist: pr.tmin } : { lat: 40, H: null, tminHist: null };
}

type Cable = { mm2: number; Iz: number };

function sizeSegment(o: {
  id: SegId; tag: string; table: Cable[]; I: number; Imax: number; V: number; L: number; dropMax: number;
  fuses: number[] | null; minmm2?: number; fixedFuse?: number | null; poles: 2 | 3; double?: boolean;
}): Segment {
  const Idesign = 1.25 * o.Imax;
  const fuse = o.fuses ? (o.fixedFuse ?? up(o.fuses, o.id === 'ac' ? o.Imax : Idesign)) : null;
  const drop = (mm2: number) => (2 * RHO_70 * o.L * o.I) / mm2;
  const search = (par: 1 | 2, table: Cable[]) => {
    const list = table.map((c) => ({ ...c, par, Iz: par === 1 ? c.Iz : 2 * PARALLEL * c.Iz }));
    const hot = list.filter((c) => c.Iz >= Idesign && (fuse === null || c.Iz >= fuse) && c.mm2 * par >= (o.minmm2 ?? 0));
    return hot.find((c) => (100 * drop(c.mm2 * par)) / o.V <= o.dropMax) ?? hot[hot.length - 1] ?? null;
  };
  // Por encima de 95 mm² un cable apenas se puede doblar: mejor dos por polo.
  const found = search(1, o.double ? o.table.filter((c) => c.mm2 <= 95) : o.table) ?? (o.double ? search(2, o.table) : null);
  const last = o.table[o.table.length - 1];
  const pick = found ?? { ...last, par: 1 as const };
  const dropV = drop(pick.mm2 * pick.par);
  return {
    id: o.id, tag: o.tag, I: o.I, Idesign, V: o.V, L: o.L, mm2: pick.mm2, par: pick.par, Iz: pick.Iz,
    dropV, dropPct: o.V > 0 ? (100 * dropV) / o.V : 0, dropMax: o.dropMax,
    fits: found !== null && !(o.fuses && fuse === null), fuse, pe: peFor(pick.mm2), poles: o.poles,
  };
}

/**
 * Reparte n paneles en series y paralelos que el regulador admita, con el menor número de paneles.
 * Con varias entradas (MPPT) las series se reparten por igual entre ellas; `maxPerTrk` son los paneles
 * que cada entrada aprovecha.
 */
export function arrange(
  n: number, nsMin: number, nsMax: number, npMax: number, mppts = 1, maxPerTrk = Infinity,
): { ns: number; np: number; short: boolean } | null {
  if (nsMax < 1 || npMax < 1 || nsMin > nsMax) return null;
  let best: { ns: number; np: number; over: number } | null = null;
  for (let np = 1; np <= npMax * mppts; np++) {
    const trk = Math.min(mppts, np);
    if (np % trk) continue;
    const ns = Math.max(nsMin, Math.ceil(n / np));
    if (ns > nsMax) continue;
    const over = (ns * np) / trk > maxPerTrk ? 1 : 0;
    if (!best || over < best.over || (over === best.over && ns * np < best.ns * best.np)) best = { ns, np, over };
  }
  return best ? { ns: best.ns, np: best.np, short: false } : { ns: nsMax, np: npMax * mppts, short: true };
}

export function layoutPanels(p: Project, n: number, lat: number): LayoutFit {
  const { mount, panel, site } = p;
  const pw = (mount.portrait ? panel.w_mm : panel.h_mm) / 1000;
  const ph = (mount.portrait ? panel.h_mm : panel.w_mm) / 1000;
  const availW = mount.w - 2 * mount.edge;
  const availH = mount.h - 2 * mount.edge;
  const cols = Math.max(0, Math.floor((availW + GAP + 1e-9) / (pw + GAP)));
  const t = (site.tilt * Math.PI) / 180;
  const flat = mount.kind === 'ground';
  const depth = flat ? ph * Math.cos(t) : ph; // lo que ocupa una fila sobre la superficie
  // Separación entre filas (IDAE): d = h / tan(61° − latitud)
  const k = Math.max(0.2, Math.tan(((61 - lat) * Math.PI) / 180));
  const pitch = flat ? depth + Math.max(0.6, (ph * Math.sin(t)) / k) : ph + GAP;
  const maxRows = availH + 1e-9 < depth ? 0 : 1 + Math.floor((availH - depth + 1e-9) / pitch);
  const capacity = cols * maxRows;
  const useCols = Math.max(1, Math.min(cols || 1, n));
  // Filas parejas cuando caben: 8 paneles en 2 × 4 mejor que 7 + 1.
  let c = useCols;
  if (n > 0 && cols > 0) {
    const rowsMin = Math.ceil(n / cols);
    c = Math.ceil(n / rowsMin);
  }
  const rows = n > 0 ? Math.ceil(n / c) : 0;
  return {
    cols: c, rows, fits: n > 0 && n <= capacity && rows <= maxRows, capacity, pw, ph, pitch, gap: GAP,
    blockW: c * pw + (c - 1) * GAP, blockH: rows > 0 ? (rows - 1) * pitch + depth : 0,
  };
}

export function computePlan(p: Project): Plan {
  const checks: Check[] = [];
  const add = (code: CheckCode, level: Level, a?: number, b?: number, seg?: SegId) => checks.push({ code, level, a, b, seg });
  const inv = p.inverter;
  const eff = inv.eff / 100;

  // ── Consumo ──
  const Eac = p.loads.reduce((s, l) => s + (l.qty * l.W * l.hours) / 1000, 0);
  const Eidle = (inv.idleW * 24) / 1000;
  const Eday = Eac / eff + Eidle;
  const idleShare = Eday > 0 ? Eidle / Eday : 0;
  const sim = p.loads.filter((l) => l.sim);
  const solo = p.loads.filter((l) => !l.sim);
  const base = sim.reduce((s, l) => s + l.qty * l.W, 0);
  // Los que no coinciden: se cuenta solo el mayor.
  const Psim = base + solo.reduce((m, l) => Math.max(m, l.qty * l.W), 0);
  let surgeLoad: Load | null = null;
  let extra = 0;
  for (const l of p.loads) {
    const e = l.W * Math.max(0, l.surge - 1);
    if (e > extra) {
      extra = e;
      surgeLoad = l;
    }
  }
  const Psurge = Psim + extra;
  if (Eac <= 0) add('noLoads', 'bad');
  if (Psim > inv.W) add('invPower', 'bad', Psim, inv.W);
  else if (Psim * 1.25 > inv.W) add('invMargin', 'warn', Psim * 1.25, inv.W);
  if (Psurge > inv.surgeW) add('invSurge', 'bad', Psurge, inv.surgeW);
  if (Eac > 0 && idleShare > 0.15) add('idleShare', 'warn', idleShare * 100, Eidle);

  // ── Sol ──
  const sun = siteSun(p);
  const H = sun.H ?? Array(12).fill(0);
  if (!sun.H) add('noSun', 'bad');
  const shade = 1 - p.site.shade / 100;
  const psh = sun.H ? tiltedYear(sun.lat, H, p.site.tilt, p.site.az).map((v) => v * shade) : H;
  const worst = psh.indexOf(Math.min(...psh));
  const tmin = p.site.tmin ?? sun.tminHist ?? -10;

  // ── Batería ──
  const Vbat = inv.cells * cellV;
  const Vmin = inv.cells * cellVmin;
  const Cneed = (Eday * p.days) / (p.dod / 100);
  const b = p.battery;
  const unitV = b.mode === 'module' ? b.modV : Vbat;
  const unitAh = b.mode === 'module' ? b.modAh : b.cellAh;
  const unitKWh = (unitV * unitAh) / 1000;
  const autoUnits = unitKWh > 0 ? Math.max(1, Math.ceil(Cneed / unitKWh - 1e-9)) : 1;
  const units = b.count ?? autoUnits;
  const Cinst = units * unitKWh;
  const autonomy = Eday > 0 ? (Cinst * p.dod) / 100 / Eday : 0;
  const battMaxA = units * (b.mode === 'module' ? b.modA : b.packA);
  if (b.mode === 'module' && Math.abs(b.modV - Vbat) > 0.1 * Vbat) add('battVoltage', 'bad', b.modV, Vbat);
  if (Cinst < Cneed - 1e-6) add('battShort', 'warn', autonomy, p.days);
  const Iinv = inv.VA / (eff * Vmin);
  if (battMaxA < Iinv) {
    // Si al menos da para tus aparatos es un aviso; si no, no sirve.
    add('battDischarge', battMaxA < Psim / (eff * Vmin) ? 'bad' : 'warn', battMaxA, Iinv);
  }

  // ── Paneles ──
  const pan = p.panel;
  const VocCold = pan.Voc * (1 + (pan.beta / 100) * (tmin - 25));
  const VmpHot = pan.Vmp * (1 + (pan.gamma / 100) * (Thot - 25));
  const nsMax = Math.floor(inv.pvVmax / VocCold + 1e-9);
  // Tiene que arrancar por la mañana y seguir dentro del rango en verano.
  const nsMin = Math.max(1, Math.ceil(inv.pvVmin / VmpHot), Math.ceil(inv.pvVstart / (pan.Voc * (1 + (pan.beta / 100) * (Thot - 25)))));
  const npMax = Math.floor(inv.pvImax / pan.Isc + 1e-9);
  const mppts = inv.separate ? 1 : inv.mppts;
  const perTrkW = inv.pvWtrk && mppts > 1 ? inv.pvWtrk : inv.pvWmax;
  const hsp = psh[worst];
  const kWpNeed = hsp > 0 ? (Eday * (1 + p.margin / 100)) / ((p.pr / 100) * hsp) : 0;
  const nNeed = Math.max(1, Math.ceil((kWpNeed * 1000) / pan.W - 1e-9));
  let ns = Math.max(1, Math.round(p.array.ns));
  let np = Math.max(1, Math.round(p.array.np));
  if (p.array.auto) {
    const r = arrange(nNeed, nsMin, nsMax, npMax, mppts, perTrkW / pan.W);
    if (r) ({ ns, np } = r);
    else {
      add('strNone', 'bad', nsMin, nsMax);
      ns = Math.max(1, Math.min(nNeed, nsMax));
      np = 1;
    }
  }
  const n = ns * np;
  const trk = Math.min(mppts, np);
  const npT = Math.ceil(np / trk);
  const inputs = trk > 1 ? [npT, np - npT] : [np];
  // Lo que de verdad aprovecha: cada entrada tiene su tope y el inversor, el suyo.
  const pvUse = Math.min(inv.pvWmax, inputs.reduce((s, k) => s + Math.min(perTrkW, k * ns * pan.W), 0));
  const kWp = (n * pan.W) / 1000;
  const strVoc = ns * VocCold;
  const strVmpHot = ns * VmpHot;
  if (strVoc > inv.pvVmax) add('vocCold', 'bad', strVoc, inv.pvVmax);
  if (ns < nsMin && nsMin <= nsMax) add('vmpHot', 'bad', strVmpHot, Math.max(inv.pvVmin, inv.pvVstart));
  if (npT * pan.Isc > inv.pvImax) add('pvImax', 'bad', npT * pan.Isc, inv.pvImax);
  if (kWp * 1000 > pvUse + 1e-6) add('pvPower', 'warn', kWp * 1000, pvUse);
  if (sun.H && n < nNeed) add('pvShort', 'warn', n, nNeed);
  if (strVoc > 120) add('hvdc', 'info', strVoc);
  const kWpUse = pvUse / 1000;
  const prod = psh.map((h) => kWpUse * h * (p.pr / 100));
  const battChargeA = Math.min(inv.chargeA, (kWp * 1000) / Vbat);
  if (battMaxA < battChargeA) add('battCharge', 'warn', battMaxA, battChargeA);

  // ── Cables y protecciones ──
  const Iac = inv.VA / 230;
  const strVmp = ns * pan.Vmp;
  const string = sizeSegment({ id: 'string', tag: 'W1', table: PV_CABLE, I: pan.Imp, Imax: pan.Isc, V: strVmp, L: p.len.string, dropMax: 1, fuses: null, poles: 2 });
  const trunk = sizeSegment({ id: 'trunk', tag: 'W2', table: PV_CABLE, I: npT * pan.Imp, Imax: npT * pan.Isc, V: strVmp, L: p.len.trunk, dropMax: 0.5, fuses: null, poles: 2 });
  const battery = sizeSegment({
    id: 'battery', tag: 'W3', table: BATT_CABLE, I: Iinv, Imax: Iinv, V: Vbat, L: p.len.battery, dropMax: 1, fuses: FUSES_DC,
    fixedFuse: inv.manualFuse, minmm2: inv.manualCable ?? undefined, poles: 2, double: true,
  });
  const ac = sizeSegment({ id: 'ac', tag: 'W4', table: AC_CABLE, I: Iac, Imax: Iac, V: 230, L: p.len.ac, dropMax: 1.5, fuses: BREAKERS, poles: 3 });
  const charger = sizeSegment({ id: 'charger', tag: 'W5', table: BATT_CABLE, I: inv.chargeA, Imax: inv.chargeA, V: Vbat, L: p.len.charger, dropMax: 1, fuses: FUSES_DC, poles: 2 });
  const seg = { string, trunk, battery, ac, charger };
  const segs = [string, trunk, battery, ac, ...(inv.separate ? [charger] : [])];
  for (const s of segs) {
    if (!s.fits) add('cableNone', 'bad', s.Idesign, undefined, s.id);
    else if (s.dropPct > s.dropMax + 1e-9) add('dropHigh', 'warn', s.dropPct, s.dropMax, s.id);
  }
  if (battery.fuse !== null && battery.fuse < battery.Idesign - 1e-9) add('battFuse', 'warn', battery.fuse, battery.Idesign);
  // Con 3 o más series en paralelo una serie averiada recibe la corriente de las demás (IEC 62548).
  const stringFuse = npT >= 3 ? FUSES_PV.find((f) => f >= 1.5 * pan.Isc && f <= 2.4 * pan.Isc && f <= pan.maxFuse) ?? pan.maxFuse : null;
  const isolatorA = up(ISOLATORS_DC, 1.25 * pan.Isc * npT) ?? ISOLATORS_DC[ISOLATORS_DC.length - 1];
  const spdV = up(SPD_UCPV, strVoc) ?? 1500;

  if (inv.neutral === 'unknown') add('neutralUnknown', 'warn');

  // ── Colocación ──
  const layout = layoutPanels(p, n, sun.lat);
  if (!layout.fits) add('roofFit', 'warn', n, layout.capacity);
  const wallNeed = wallWidth(p);
  if (wallNeed > p.wall.w + 1e-9) add('wallFit', 'warn', wallNeed, p.wall.w);

  const rank = { bad: 0, warn: 1, info: 2 };
  checks.sort((x, y) => rank[x.level] - rank[y.level]);

  return {
    Eac, Eidle, Eday, idleShare, Psim, Psurge, surgeLoad, lat: sun.lat, tmin, H, psh, worst,
    bestTilt: sun.H ? bestTilt(sun.lat, H, p.site.az) : p.site.tilt,
    Vbat, Vmin, Cneed, unitKWh, units, Cinst, AhInst: units * unitAh, autonomy, battMaxA, battChargeA,
    kWpNeed, nNeed, ns, np, n, kWp, trk, npT, inputs, nsMin, nsMax, npMax, VocCold, VmpHot, strVoc, strVocStc: ns * pan.Voc, strVmp, strVmpHot, prod,
    Iinv, Iac, segs, seg, stringFuse, isolatorA, spdV, layout, wallNeed, checks,
  };
}

// ── Pared de equipos (m) ──
export const BOX = { dc: { w: 0.3, h: 0.4 }, ac: { w: 0.3, h: 0.4 }, charger: { w: 0.25, h: 0.19 } };
export const CLEAR = { side: 0.2, vert: 0.5 };
export function wallWidth(p: Project): number {
  const items = [BOX.dc.w, ...(p.inverter.separate ? [BOX.charger.w] : []), p.inverter.w_mm / 1000, BOX.ac.w];
  return items.reduce((s, w) => s + w, 0) + CLEAR.side * (items.length + 1);
}

/** Producción anual, kWh. */
export const yearly = (perDay: number[]) => perDay.reduce((s, v, m) => s + v * DAYS[m], 0);
