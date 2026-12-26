// Datos que mete el usuario. Todo lo demás se calcula en plan.ts.

export type Load = {
  id: string;
  name: string;
  qty: number;
  W: number;
  hours: number; // horas equivalentes al día a esa potencia
  surge: number; // veces la potencia en el arranque
  sim: boolean; // puede coincidir con los demás
};

export type Panel = {
  name: string;
  W: number;
  Voc: number;
  Vmp: number;
  Isc: number;
  Imp: number;
  beta: number; // %/°C de Voc (negativo)
  gamma: number; // %/°C de potencia (negativo)
  w_mm: number;
  h_mm: number;
  maxFuse: number;
};

/** De dónde sale el consumo en vacío. */
export type IdleFrom = 'maker' | 'measured' | 'estimate' | 'user';

export type EstField = 'pvVstart' | 'pvImax' | 'size';

export type Inverter = {
  id: string;
  brand: string;
  name: string;
  charger: string; // nombre del regulador si va aparte
  separate: boolean; // regulador solar aparte
  W: number; // potencia continua
  VA: number;
  surgeW: number;
  idleW: number;
  idleFrom: IdleFrom;
  eff: number; // %
  cells: number; // celdas LiFePO4 en serie que pide su batería: 16 (48 V), 8 (24 V), 4 (12 V)
  pvVmax: number;
  pvVmin: number;
  pvVstart: number;
  mppts: 1 | 2; // entradas independientes de paneles
  pvImax: number; // por entrada
  pvWmax: number; // en total
  pvWtrk: number | null; // por entrada, si el fabricante lo limita
  chargeA: number;
  neutral: 'internal' | 'external' | 'unknown';
  manualFuse: number | null;
  manualCable: number | null;
  w_mm: number;
  h_mm: number;
  est: EstField[]; // datos sin confirmar en una ficha: van con un valor prudente
};

export type Battery = {
  mode: 'module' | 'cells';
  // módulo comercial
  modV: number;
  modAh: number;
  modA: number; // corriente máxima continua por módulo
  // pack propio de celdas LiFePO4
  cellAh: number;
  packA: number; // corriente máxima continua del pack (la menor entre celdas y BMS)
  count: number | null; // null = automático
};

export type Site = {
  province: string; // id o 'custom'
  customLat: number;
  customH: (number | null)[]; // kWh/m²·día en horizontal
  tilt: number;
  az: number;
  shade: number; // % de pérdidas por sombras
  tmin: number | null; // null = la mínima histórica de la provincia
};

export type Backup = 'none' | 'grid' | 'generator';

export type Project = {
  v: 1;
  name: string;
  loads: Load[];
  site: Site;
  days: number;
  dod: number; // %
  pr: number; // % rendimiento global de paneles a batería
  margin: number; // % de paneles de más
  panel: Panel;
  inverter: Inverter;
  battery: Battery;
  array: { auto: boolean; ns: number; np: number };
  len: { string: number; trunk: number; battery: number; charger: number; ac: number };
  backup: Backup;
  mount: { kind: 'roof' | 'ground'; w: number; h: number; edge: number; portrait: boolean };
  wall: { w: number; h: number };
  done: string[]; // comprobaciones marcadas
};

export const PANELS: Panel[] = [
  { name: '410 W', W: 410, Voc: 37.3, Vmp: 31.5, Isc: 13.95, Imp: 13.04, beta: -0.275, gamma: -0.35, w_mm: 1134, h_mm: 1722, maxFuse: 25 },
  { name: '450 W', W: 450, Voc: 39.1, Vmp: 32.9, Isc: 14.4, Imp: 13.7, beta: -0.25, gamma: -0.3, w_mm: 1134, h_mm: 1762, maxFuse: 25 },
  { name: '550 W', W: 550, Voc: 49.9, Vmp: 41.96, Isc: 14.0, Imp: 13.11, beta: -0.275, gamma: -0.35, w_mm: 1134, h_mm: 2278, maxFuse: 25 },
];

// Fuentes de cada modelo en README.md. Lo que no confirma ninguna ficha va en `est` con un valor prudente.
type Spec = Partial<Inverter> & Pick<Inverter, 'id' | 'brand' | 'name' | 'W' | 'idleW' | 'idleFrom' | 'pvWmax' | 'chargeA' | 'w_mm' | 'h_mm'>;
const inv = (x: Spec): Inverter => ({
  charger: '', separate: false, VA: x.W, surgeW: 2 * x.W, eff: 92, cells: 16,
  pvVmax: 500, pvVmin: 60, pvVstart: 150, mppts: 1, pvImax: 27, pvWtrk: null,
  neutral: 'unknown', manualFuse: null, manualCable: null, est: [], ...x,
});

export const INVERTERS: Inverter[] = [
  inv({ id: 'anenji62', brand: 'ANENJI', name: 'ANENJI ANJ-6200W-48V', W: 6200, idleW: 55, idleFrom: 'estimate', pvWmax: 6500, chargeA: 120, w_mm: 295, h_mm: 438 }),
  inv({ id: 'anenji11', brand: 'ANENJI', name: 'ANENJI ANJ-11KW-48V-P', W: 11000, idleW: 80, idleFrom: 'estimate', mppts: 2, pvImax: 18, pvWmax: 11000, pvWtrk: 5500, chargeA: 160, w_mm: 403, h_mm: 540, est: ['pvVstart'] }),
  inv({ id: 'anern62', brand: 'Anern', name: 'Anern AN-SCI-EVO-6200', W: 6200, idleW: 55, idleFrom: 'estimate', pvVstart: 120, pvWmax: 6500, chargeA: 120, w_mm: 350, h_mm: 450 }),
  inv({ id: 'deye3.6', brand: 'Deye', name: 'Deye SUN-3.6K-SG03LP1-EU', W: 3600, idleW: 80, idleFrom: 'estimate', pvVmin: 150, pvVstart: 125, mppts: 2, pvImax: 17, pvWmax: 4680, chargeA: 90, w_mm: 330, h_mm: 580 }),
  inv({ id: 'deye5', brand: 'Deye', name: 'Deye SUN-5K-SG03LP1-EU', W: 5000, idleW: 80, idleFrom: 'measured', pvVmin: 150, pvVstart: 125, mppts: 2, pvImax: 17, pvWmax: 6500, chargeA: 120, w_mm: 330, h_mm: 580 }),
  inv({ id: 'deye6', brand: 'Deye', name: 'Deye SUN-6K-SG03LP1-EU', W: 6000, idleW: 80, idleFrom: 'estimate', pvVmin: 150, pvVstart: 125, mppts: 2, pvImax: 17, pvWmax: 7800, chargeA: 135, w_mm: 330, h_mm: 580 }),
  inv({ id: 'easun62', brand: 'EASUN', name: 'EASUN SMG II 6.2KP', W: 6200, idleW: 55, idleFrom: 'estimate', pvWmax: 6500, chargeA: 120, w_mm: 300, h_mm: 450, est: ['pvVstart'] }),
  inv({ id: 'easun62b', brand: 'EASUN', name: 'EASUN SMG III 6.2KW', W: 6200, idleW: 55, idleFrom: 'estimate', pvImax: 15, pvWmax: 6500, chargeA: 100, w_mm: 295, h_mm: 358, est: ['pvVstart'] }),
  inv({ id: 'easun11', brand: 'EASUN', name: 'EASUN SMG II 11KP', W: 11000, idleW: 80, idleFrom: 'estimate', mppts: 2, pvImax: 18, pvWmax: 11000, pvWtrk: 5500, chargeA: 160, w_mm: 415, h_mm: 540, est: ['pvVstart'] }),
  inv({ id: 'growatt5', brand: 'Growatt', name: 'Growatt SPF 5000 ES', W: 5000, eff: 93, idleW: 60, idleFrom: 'maker', pvVmax: 450, pvVmin: 120, pvVstart: 150, pvImax: 18, pvWmax: 6000, chargeA: 100, w_mm: 330, h_mm: 485 }),
  inv({ id: 'must52', brand: 'MUST', name: 'MUST PV18-5248 PRO', W: 5200, idleW: 55, idleFrom: 'estimate', pvVmax: 450, pvVmin: 150, pvVstart: 150, pvImax: 18, pvWmax: 5000, chargeA: 80, w_mm: 295, h_mm: 528, est: ['pvVstart'] }),
  inv({ id: 'powmr62k', brand: 'PowMr', name: 'PowMr POW-HVM6200W-48V', W: 6200, idleW: 55, idleFrom: 'maker', pvWmax: 6500, chargeA: 120, w_mm: 324, h_mm: 449, est: ['pvVstart', 'size'] }),
  inv({ id: 'powmr62m', brand: 'PowMr', name: 'PowMr POW-HVM6.2M-48V-N', W: 6200, idleW: 35, idleFrom: 'maker', pvVmin: 90, pvVstart: 150, pvImax: 18, pvWmax: 6500, chargeA: 120, w_mm: 324, h_mm: 449, est: ['pvImax', 'size'] }),
  inv({ id: 'srne5', brand: 'SRNE', name: 'SRNE HF4850S80-H', W: 5000, idleW: 50, idleFrom: 'maker', pvVmin: 120, pvVstart: 150, pvImax: 22, pvWmax: 5500, chargeA: 80, w_mm: 322, h_mm: 426, est: ['pvVstart'] }),
  inv({
    id: 'mp3000', brand: 'Victron', name: 'Victron MultiPlus-II 48/3000', charger: 'SmartSolar 250/60', separate: true,
    W: 2400, VA: 3000, surgeW: 5500, idleW: 11, idleFrom: 'maker', eff: 94,
    pvVmax: 245, pvVmin: 60, pvVstart: 62, pvImax: 35, pvWmax: 3440, chargeA: 60,
    neutral: 'internal', manualFuse: 125, manualCable: 35, w_mm: 275, h_mm: 506,
  }),
  inv({
    id: 'mp5000', brand: 'Victron', name: 'Victron MultiPlus-II 48/5000', charger: 'SmartSolar 250/60', separate: true,
    W: 4000, VA: 5000, surgeW: 9000, idleW: 18, idleFrom: 'maker', eff: 95,
    pvVmax: 245, pvVmin: 60, pvVstart: 62, pvImax: 35, pvWmax: 3440, chargeA: 60,
    neutral: 'internal', manualFuse: 200, manualCable: 70, w_mm: 320, h_mm: 560,
  }),
  inv({ id: 'axpert6', brand: 'Voltronic', name: 'Voltronic Axpert VM III TWIN 6K', W: 6000, idleW: 55, idleFrom: 'estimate', pvWmax: 6000, chargeA: 120, w_mm: 300, h_mm: 435, est: ['pvVstart'] }),
];
export const inverterById = (id: string): Inverter => INVERTERS.find((i) => i.id === id) ?? INVERTERS[0];

let seq = 0;
export const newId = () => `l${Date.now().toString(36)}${(seq++).toString(36)}`;

export function defaultProject(n: {
  project: string; fridge: string; computer: string; tv: string; microwave: string; kettle: string; lights: string; router: string;
}): Project {
  return {
    v: 1,
    name: n.project,
    loads: [
      { id: 'a', name: n.fridge, qty: 1, W: 110, hours: 8, surge: 6, sim: true },
      { id: 'b', name: n.computer, qty: 3, W: 50, hours: 8, surge: 1, sim: true },
      { id: 'c', name: n.tv, qty: 1, W: 60, hours: 4, surge: 1, sim: true },
      { id: 'd', name: n.microwave, qty: 1, W: 1200, hours: 0.25, surge: 1.5, sim: true },
      { id: 'e', name: n.kettle, qty: 1, W: 2000, hours: 0.2, surge: 1, sim: true },
      { id: 'f', name: n.lights, qty: 8, W: 9, hours: 5, surge: 1, sim: true },
      { id: 'g', name: n.router, qty: 1, W: 10, hours: 24, surge: 1, sim: true },
    ],
    site: { province: 'm', customLat: 40, customH: Array(12).fill(null), tilt: 30, az: 0, shade: 0, tmin: null },
    days: 2,
    dod: 90,
    pr: 75,
    margin: 10,
    panel: { ...PANELS[0] },
    inverter: { ...INVERTERS[0] },
    battery: { mode: 'module', modV: 51.2, modAh: 100, modA: 100, cellAh: 280, packA: 140, count: null },
    array: { auto: true, ns: 8, np: 1 },
    len: { string: 15, trunk: 2, battery: 1.5, charger: 1.5, ac: 6 },
    backup: 'grid',
    mount: { kind: 'roof', w: 10, h: 5, edge: 0.3, portrait: true },
    wall: { w: 3, h: 2.4 },
    done: [],
  };
}
