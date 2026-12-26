import test from 'node:test';
import assert from 'node:assert/strict';
import { PROVINCES } from '../src/calc/provinces';
import { bestTilt, tiltedYear } from '../src/calc/solar';
import { arrange, computePlan, layoutPanels } from '../src/calc/plan';
import { INVERTERS, PANELS, Project, defaultProject, inverterById } from '../src/calc/model';

const names = { project: 'x', fridge: 'f', computer: 'c', tv: 't', microwave: 'm', kettle: 'k', lights: 'l', router: 'r' };
const base = () => defaultProject(names);
const near = (a: number, b: number, tol: number, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b} ± ${tol}`);

test('provincias: 52 filas y la media anual impresa', () => {
  assert.equal(PROVINCES.length, 52);
  assert.equal(new Set(PROVINCES.map((p) => p.id)).size, 52);
  for (const p of PROVINCES) near(p.H.reduce((a, b) => a + b) / 12, p.year, 0.1, p.name);
});

test('inclinación 0 devuelve la radiación horizontal', () => {
  for (const p of PROVINCES) {
    const H = p.H.map((h) => h / 3.6);
    tiltedYear(p.lat, H, 0, 0).forEach((v, m) => near(v, H[m], 0.005 * H[m] + 1e-6, p.name));
  }
});

test('en invierno conviene inclinar y girar al este o al oeste es simétrico', () => {
  const m = PROVINCES.find((p) => p.id === 'm')!;
  const H = m.H.map((h) => h / 3.6);
  const flat = tiltedYear(m.lat, H, 0, 0);
  const t60 = tiltedYear(m.lat, H, 60, 0);
  assert.ok(t60[11] > 1.4 * flat[11], `dic ${t60[11]} vs ${flat[11]}`);
  assert.ok(t60[5] < flat[5]);
  const bt = bestTilt(m.lat, H, 0);
  assert.ok(bt >= 50 && bt <= 75, `mejor ${bt}`);
  near(tiltedYear(m.lat, H, 45, -60)[11], tiltedYear(m.lat, H, 45, 60)[11], 1e-9);
  assert.ok(tiltedYear(m.lat, H, 45, 180)[11] < flat[11]);
});

test('ejemplo a mano: consumo, batería y corriente', () => {
  const p = base();
  const r = computePlan(p);
  // 880 + 1200 + 240 + 300 + 400 + 360 + 240 Wh
  near(r.Eac, 3.62, 1e-9);
  near(r.Eidle, 1.32, 1e-9);
  near(r.Eday, 3.62 / 0.92 + 1.32, 1e-9);
  near(r.Cneed, (2 * r.Eday) / 0.9, 1e-9);
  assert.equal(r.units, 3); // 11,7 kWh en módulos de 5,12
  assert.equal(r.Psim, 3602);
  near(r.Psurge, 3602 + 1200 * 0.5, 1e-9); // microondas ×1,5 = +600; nevera ×6 = +550
  near(r.Iinv, 6200 / (0.92 * 48), 1e-6); // 140,4 A
  assert.equal(r.seg.battery.fuse, 200); // 1,25 × 140,4 = 175,5
  assert.equal(r.seg.battery.mm2, 70); // 202 A ≥ 200 A
  assert.equal(r.seg.ac.fuse, 32); // 27 A
  assert.equal(r.seg.ac.mm2, 6);
  // Voc de Madrid a −16 °C: 37,3·(1 + 0,00275·41)
  near(r.VocCold, 41.506, 0.001);
  assert.equal(r.nsMax, 12);
  assert.equal(r.npMax, 1);
});

test('caída de tensión a mano', () => {
  const p = base();
  const s = computePlan(p).seg.ac;
  near(s.dropV, (2 * 0.0178 * 1.1965 * 6 * (6200 / 230)) / 6, 1e-6);
});

test('Victron: manda el fusible y el cable de su manual', () => {
  for (const [i, f, c] of [['mp3000', 125, 35], ['mp5000', 200, 70]] as const) {
    const p = base();
    p.inverter = { ...inverterById(i) };
    const r = computePlan(p);
    assert.equal(r.seg.battery.fuse, f);
    assert.equal(r.seg.battery.mm2, c);
  }
});

test('reparto en series: respeta límites y no pone paneles de más', () => {
  assert.deepEqual(arrange(8, 4, 12, 1), { ns: 8, np: 1, short: false });
  assert.deepEqual(arrange(8, 2, 5, 2), { ns: 4, np: 2, short: false });
  assert.deepEqual(arrange(20, 2, 5, 2), { ns: 5, np: 2, short: true });
  assert.equal(arrange(8, 6, 5, 2), null);
  assert.equal(arrange(8, 1, 5, 0), null);
});

test('dos entradas: se reparte por igual y cada una respeta su tope', () => {
  // 18 paneles, 2 a 12 en serie, una serie por entrada
  assert.deepEqual(arrange(18, 2, 12, 1, 2), { ns: 9, np: 2, short: false });
  // Con una sola entrada no caben
  assert.deepEqual(arrange(18, 2, 12, 1, 1), { ns: 12, np: 1, short: true });
  // Nunca 3 series en 2 entradas
  assert.equal(arrange(9, 3, 3, 2, 2)!.np, 4);
  // Caben 12 en una serie, pero una entrada solo aprovecha 9: mejor repartir
  assert.deepEqual(arrange(12, 2, 12, 1, 2, 9), { ns: 6, np: 2, short: false });

  const p = base();
  p.inverter = { ...inverterById('anenji11') };
  p.array = { auto: false, ns: 8, np: 2 };
  let r = computePlan(p);
  assert.deepEqual([r.trk, r.npT, r.inputs], [2, 1, [1, 1]]);
  near(r.seg.trunk.I, p.panel.Imp, 1e-9); // cada W2 lleva una serie, no dos
  assert.ok(!r.checks.some((c) => c.code === 'pvImax'));
  p.array.np = 3; // una entrada con dos series: 27,9 A > 18 A
  r = computePlan(p);
  assert.deepEqual(r.inputs, [2, 1]);
  assert.ok(r.checks.some((c) => c.code === 'pvImax' && c.level === 'bad'));
  // Las mismas dos series en un inversor de una entrada de 18 A no valen
  p.inverter = { ...inverterById('growatt5') };
  p.array = { auto: false, ns: 8, np: 2 };
  assert.ok(computePlan(p).checks.some((c) => c.code === 'pvImax'));
});

test('11 kW a 48 V: dos cables por polo detrás de un fusible de 315 A', () => {
  const p = base();
  p.inverter = { ...inverterById('easun11') };
  const s = computePlan(p).seg.battery;
  near(s.I, 11000 / (0.92 * 48), 1e-6); // 249 A
  assert.deepEqual([s.fuse, s.mm2, s.par], [315, 70, 2]);
  near(s.Iz, 2 * 0.8 * 202, 1e-9); // 323 A ≥ 315 A
  near(s.dropV, (2 * 0.0178 * 1.1965 * s.L * s.I) / 140, 1e-6);
});

test('lista de inversores: datos coherentes', () => {
  assert.equal(new Set(INVERTERS.map((i) => i.id)).size, INVERTERS.length);
  assert.deepEqual(INVERTERS.map((i) => i.brand), INVERTERS.map((i) => i.brand).sort((a, b) => a.localeCompare(b)));
  for (const i of INVERTERS) {
    assert.ok(i.name.startsWith(i.brand), i.id);
    assert.ok(i.pvVmin < i.pvVmax && i.pvVstart < i.pvVmax && i.surgeW >= i.W && i.VA >= i.W, i.id);
    assert.ok(!i.pvWtrk || i.pvWtrk * i.mppts >= i.pvWmax, i.id);
    assert.equal(i.cells, 16, i.id);
  }
});

test('barrido: nunca se rompen los límites de seguridad', () => {
  let cases = 0;
  for (const prov of PROVINCES)
    for (const inv of INVERTERS)
      for (const pan of PANELS)
        for (const k of [0.3, 1, 2.5]) {
          const p: Project = base();
          p.site.province = prov.id;
          p.inverter = { ...inv };
          p.panel = { ...pan };
          p.loads = p.loads.map((l) => ({ ...l, hours: Math.min(24, l.hours * k) }));
          const r = computePlan(p);
          const id = `${prov.name} ${inv.id} ${pan.name} ×${k}`;
          cases++;
          assert.ok(r.strVoc <= inv.pvVmax, `${id}: Voc`);
          assert.ok(r.npT * pan.Isc <= inv.pvImax, `${id}: Isc`);
          assert.equal(r.inputs.reduce((a, b) => a + b), r.np, `${id}: series repartidas`);
          assert.ok(r.inputs.length <= inv.mppts && r.inputs.every((k) => k >= 1), `${id}: entradas`);
          assert.ok(r.ns >= r.nsMin, `${id}: nsMin`);
          assert.ok(r.n >= 1 && Number.isFinite(r.kWp), `${id}: n`);
          for (const s of r.segs) {
            assert.ok(s.fits, `${id}: ${s.id}`);
            assert.ok(s.Iz >= s.Idesign - 1e-9, `${id}: Iz ${s.id}`);
            assert.ok(s.par === 1 || s.id === 'battery', `${id}: dos cables ${s.id}`);
            if (s.fuse) {
              assert.ok(s.fuse <= s.Iz, `${id}: fusible > cable ${s.id}`);
              assert.ok(s.fuse >= s.I, `${id}: fusible < I ${s.id}`);
            }
          }
          if (r.n < r.nNeed) assert.ok(r.checks.some((c) => c.code === 'pvShort'), id);
          for (const v of [...r.psh, ...r.prod, r.Cinst, r.autonomy]) assert.ok(Number.isFinite(v), id);
        }
  assert.equal(cases, 52 * INVERTERS.length * 3 * 3);
});

test('avisos: serie demasiado larga, corta, y corriente', () => {
  const p = base();
  p.array = { auto: false, ns: 13, np: 1 };
  assert.ok(computePlan(p).checks.some((c) => c.code === 'vocCold' && c.level === 'bad'));
  p.array = { auto: false, ns: 2, np: 1 };
  assert.ok(computePlan(p).checks.some((c) => c.code === 'vmpHot'));
  p.array = { auto: false, ns: 6, np: 2 };
  assert.ok(computePlan(p).checks.some((c) => c.code === 'pvImax'));
  p.array.auto = true;
  p.panel.Isc = 40;
  assert.ok(computePlan(p).checks.some((c) => c.code === 'strNone'));
});

test('sin sol o sin cargas no revienta', () => {
  const p = base();
  p.site.province = 'custom';
  let r = computePlan(p);
  assert.ok(r.checks.some((c) => c.code === 'noSun'));
  assert.ok(Number.isFinite(r.kWp));
  p.loads = [];
  r = computePlan(p);
  assert.ok(r.checks.some((c) => c.code === 'noLoads'));
  p.site.customH = Array(12).fill(3);
  assert.ok(!computePlan(p).checks.some((c) => c.code === 'noSun'));
});

test('tejado: 10 × 5 m caben 16 en vertical; uno pequeño avisa', () => {
  const p = base();
  const l = layoutPanels(p, 8, 40.4);
  assert.equal(l.capacity, 16);
  assert.deepEqual([l.cols, l.rows, l.fits], [8, 1, true]);
  p.mount.w = 3;
  p.mount.h = 2.5;
  assert.equal(layoutPanels(p, 8, 40.4).fits, false);
  assert.ok(computePlan(p).checks.some((c) => c.code === 'roofFit'));
});

test('suelo: las filas no se dan sombra (IDAE, 61° − latitud)', () => {
  const p = base();
  p.site.tilt = 45;
  p.mount = { kind: 'ground', w: 6, h: 14, edge: 0.3, portrait: true };
  const l = layoutPanels(p, 8, 40.4);
  const h = l.ph * Math.sin(Math.PI / 4);
  near(l.pitch - l.ph * Math.cos(Math.PI / 4), h / Math.tan((20.6 * Math.PI) / 180), 1e-9);
});
