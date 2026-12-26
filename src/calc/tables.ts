// Tablas de cable y protecciones. Cobre.

/** H1Z2Z2-K, EN 50618: dos cables juntos sobre superficie, ambiente 60 °C. */
export const PV_CABLE = [
  { mm2: 4, Iz: 44 },
  { mm2: 6, Iz: 57 },
  { mm2: 10, Iz: 79 },
  { mm2: 16, Iz: 107 },
];

/** ITC-BT-19, tabla 1, 40 °C, cables unipolares de PVC al aire: columna 8, la prudente de las dos candidatas. */
export const BATT_CABLE = [
  { mm2: 25, Iz: 106 },
  { mm2: 35, Iz: 131 },
  { mm2: 50, Iz: 159 },
  { mm2: 70, Iz: 202 },
  { mm2: 95, Iz: 245 },
  { mm2: 120, Iz: 284 },
  { mm2: 150, Iz: 338 },
];

/** ITC-BT-19, tabla 1, 40 °C, conductores de PVC en tubo en superficie, dos cargados: columna 5. */
export const AC_CABLE = [
  { mm2: 6, Iz: 36 },
  { mm2: 10, Iz: 50 },
  { mm2: 16, Iz: 66 },
  { mm2: 25, Iz: 84 },
  { mm2: 35, Iz: 104 },
];

/** Dos cables por polo, juntos: cada uno aguanta un 20 % menos (UNE-HD 60364-5-52, agrupamiento). */
export const PARALLEL = 0.8;

export const FUSES_DC = [40, 50, 63, 80, 100, 125, 160, 200, 250, 315];
export const FUSES_PV = [10, 12, 15, 16, 20, 25, 30, 32];
export const BREAKERS = [16, 20, 25, 32, 40, 50, 63, 80];
export const ISOLATORS_DC = [16, 25, 32, 40, 63];
/** Tensión de trabajo continua habitual en protectores de sobretensión para paneles. */
export const SPD_UCPV = [150, 300, 600, 1000];

/** Resistividad del cobre a 70 °C (Ω·mm²/m): 0,0178·(1 + 0,00393·50). */
export const RHO_70 = 0.0178 * (1 + 0.00393 * 50);

/** Conductor de protección según ITC-BT-19, tabla 2. */
export const peFor = (mm2: number): number => (mm2 <= 16 ? mm2 : mm2 <= 35 ? 16 : mm2 / 2);
