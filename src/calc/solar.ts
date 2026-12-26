// De radiación horizontal mensual a horas de sol pico (HSP) sobre el plano de los paneles.
// Método de Duffie y Beckman (Solar Engineering of Thermal Processes):
//  · fracción difusa mensual: correlación de Erbs según el índice de claridad KT = H/H0
//  · reparto horario del día medio: Collares-Pereira y Rabl (global), Liu y Jordan (difusa)
//  · plano inclinado: cielo isótropo + albedo 0,2

const RAD = Math.PI / 180;
const ALBEDO = 0.2;
/** Día representativo de cada mes (Klein, 1977). */
const MEAN_DAY = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344];
export const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const declination = (n: number) => 23.45 * Math.sin(RAD * (360 * (284 + n)) / 365);

function sunsetAngle(lat: number, dec: number): number {
  const c = -Math.tan(lat * RAD) * Math.tan(dec * RAD);
  return Math.acos(Math.min(1, Math.max(-1, c))) / RAD;
}

/** Radiación extraterrestre horizontal del día medio, kWh/m². */
export function extraterrestrial(lat: number, month: number): number {
  const n = MEAN_DAY[month];
  const dec = declination(n);
  const ws = sunsetAngle(lat, dec);
  const E0 = 1 + 0.033 * Math.cos(RAD * (360 * n) / 365);
  return (
    ((24 / Math.PI) * 1.367 * E0) *
    (Math.cos(lat * RAD) * Math.cos(dec * RAD) * Math.sin(ws * RAD) +
      ws * RAD * Math.sin(lat * RAD) * Math.sin(dec * RAD))
  );
}

/** Fracción difusa mensual (Erbs). */
export function diffuseFraction(KT: number, ws: number): number {
  const k = Math.min(0.8, Math.max(0.3, KT));
  return ws <= 81.4
    ? 1.391 - 3.56 * k + 4.189 * k * k - 2.137 * k ** 3
    : 1.311 - 3.022 * k + 3.427 * k * k - 1.821 * k ** 3;
}

/** HSP de un mes sobre un plano inclinado `tilt`° y girado `az`° respecto al sur (este −, oeste +). */
export function tiltedMonth(lat: number, H: number, month: number, tilt: number, az: number): number {
  const dec = declination(MEAN_DAY[month]);
  const ws = sunsetAngle(lat, dec);
  const KT = H / extraterrestrial(lat, month);
  const Hd = H * diffuseFraction(KT, ws);
  const a = 0.409 + 0.5016 * Math.sin((ws - 60) * RAD);
  const b = 0.6609 - 0.4767 * Math.sin((ws - 60) * RAD);
  const den = Math.sin(ws * RAD) - ws * RAD * Math.cos(ws * RAD);
  const [sl, cl, sd, cd] = [Math.sin(lat * RAD), Math.cos(lat * RAD), Math.sin(dec * RAD), Math.cos(dec * RAD)];
  const [sb, cb, sg, cg] = [Math.sin(tilt * RAD), Math.cos(tilt * RAD), Math.sin(az * RAD), Math.cos(az * RAD)];
  const N = 96;
  const dw = (2 * ws) / N;
  let sum = 0;
  let sumRt = 0;
  for (let i = 0; i < N; i++) {
    const w = -ws + (i + 0.5) * dw;
    const cw = Math.cos(w * RAD);
    const rd = (cw - Math.cos(ws * RAD)) / den;
    const rt = (a + b * cw) * rd;
    const cosz = Math.max(0.02, cl * cd * cw + sl * sd);
    const cosi = Math.max(
      0,
      sd * sl * cb - sd * cl * sb * cg + cd * cl * cb * cw + cd * sl * sb * cg * cw + cd * sb * sg * Math.sin(w * RAD),
    );
    const I = rt * H;
    const Id = Math.min(I, rd * Hd);
    sum += (I - Id) * (cosi / cosz) + Id * ((1 + cb) / 2) + ALBEDO * I * ((1 - cb) / 2);
    sumRt += rt;
  }
  // La suma discreta de rt vale 1 en su escala; normalizar elimina el error del paso.
  return sum / sumRt;
}

export const tiltedYear = (lat: number, H: number[], tilt: number, az: number): number[] =>
  H.map((h, m) => tiltedMonth(lat, h, m, tilt, az));

/** Inclinación (múltiplo de 5°) que maximiza el peor mes. */
export function bestTilt(lat: number, H: number[], az: number): number {
  let best = 0;
  let bestV = -1;
  for (let t = 0; t <= 75; t += 5) {
    const v = Math.min(...tiltedYear(lat, H, t, az));
    if (v > bestV + 1e-3) {
      bestV = v;
      best = t;
    }
  }
  return best;
}

/** Orientación en texto a partir del ángulo respecto al sur. */
export function compassIndex(az: number): number {
  // 0 N, 1 NE, 2 E, 3 SE, 4 S, 5 SO, 6 O, 7 NO
  return ((Math.round((az + 180) / 45) % 8) + 8) % 8;
}
