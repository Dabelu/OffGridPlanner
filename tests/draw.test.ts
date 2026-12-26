import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDrawings } from '../src/draw/index';
import { Prim, textWidth, toSvg } from '../src/draw/sheet';
import { computePlan } from '../src/calc/plan';
import { INVERTERS, PANELS, Project, defaultProject, inverterById } from '../src/calc/model';
import { DICTS, LANGS } from '../src/i18n';
import { setDecimal } from '../src/calc/format';
import { bom } from '../src/calc/bom';

type Mut = [string, (p: Project) => void];
const variants: Mut[] = [
  ['ejemplo', () => {}],
  ['victron 3000 celdas', (p) => { p.inverter = { ...inverterById('mp3000') }; p.battery.mode = 'cells'; p.backup = 'none'; }],
  ['victron 5000 suelo', (p) => { p.inverter = { ...inverterById('mp5000') }; p.site.province = 'o'; p.mount = { kind: 'ground', w: 8, h: 9, edge: 0.3, portrait: false }; p.backup = 'generator'; }],
  ['tres series', (p) => { p.inverter = { ...p.inverter, pvImax: 60, pvVmax: 150, pvVstart: 60, neutral: 'external' }; p.loads[0].hours = 24; p.battery.mode = 'cells'; p.battery.cellAh = 100; p.mount.w = 5; }],
  ['muchos módulos', (p) => { p.days = 6; p.site.province = 'ss'; p.panel = { ...PANELS[2] }; p.wall = { w: 1.2, h: 2.2 }; }],
  ['pared ancha', (p) => { p.wall = { w: 6, h: 2.4 }; p.mount = { kind: 'roof', w: 25, h: 4, edge: 0.4, portrait: false }; p.site.az = -90; }],
  ['tejado mínimo', (p) => { p.mount = { kind: 'roof', w: 2.5, h: 2, edge: 0.3, portrait: true }; p.site.tilt = 10; }],
  ['24 V', (p) => { p.inverter = { ...p.inverter, cells: 8 }; p.battery.mode = 'cells'; p.battery.count = 2; p.site.tilt = 0; }],
  ['12 V suelo plano', (p) => { p.inverter = { ...p.inverter, cells: 4, VA: 1500, W: 1500 }; p.battery.mode = 'cells'; p.mount = { kind: 'ground', w: 20, h: 6, edge: 0, portrait: true }; p.site.tilt = 75; }],
  ['trece en serie', (p) => { p.array = { auto: false, ns: 13, np: 1 }; p.name = 'Casa de los abuelos en la sierra de Guara, planta baja y establo'; }],
  ...INVERTERS.map((i): Mut => [`inversor ${i.id}`, (p) => { p.inverter = { ...i }; }]),
  ['dos entradas', (p) => { p.inverter = { ...inverterById('easun11') }; p.array = { auto: false, ns: 9, np: 2 }; p.mount.w = 25; }],
  ['dos entradas, seis series', (p) => { p.inverter = { ...inverterById('deye5'), pvImax: 60 }; p.array = { auto: false, ns: 5, np: 6 }; p.backup = 'none'; p.mount.w = 25; }],
  ['dos entradas desiguales', (p) => { p.inverter = { ...inverterById('anenji11') }; p.array = { auto: false, ns: 8, np: 3 }; }],
  ['sin sol', (p) => { p.site.province = 'custom'; }],
];

const boxOf = (t: Extract<Prim, { k: 'text' }>) => {
  const w = textWidth(t.s, t.size, t.bold);
  const x = t.anchor === 'start' ? t.x : t.anchor === 'middle' ? t.x - w / 2 : t.x - w;
  return { x0: x, x1: x + w, y0: t.y - t.size * 0.74, y1: t.y + t.size * 0.2, s: t.s };
};

for (const lang of LANGS)
  for (const [name, mut] of variants)
    test(`planos legibles: ${name} (${lang})`, () => {
      const d = DICTS[lang];
      setDecimal(d.decimal);
      const p = defaultProject(d.defaults);
      mut(p);
      const r = computePlan(p);
      const all = buildDrawings({ p, r, d, date: '26/12/2026' });
      assert.equal(all.length, 6);
      const bad: string[] = [];
      for (const x of all) {
        const svg = toSvg(x);
        assert.ok(!/NaN|undefined|Infinity/.test(svg), `${x.id}: valor no válido`);
        const b = x.items.filter((i): i is Extract<Prim, { k: 'text' }> => i.k === 'text' && i.s !== '').map(boxOf);
        b.forEach((q, i) => {
          if (q.x0 < 24 || q.x1 > 1169 || q.y0 < 24 || q.y1 > 820) bad.push(`${x.id}: fuera de la hoja «${q.s}»`);
          for (const o of b.slice(i + 1)) {
            const dx = Math.min(q.x1, o.x1) - Math.max(q.x0, o.x0);
            const dy = Math.min(q.y1, o.y1) - Math.max(q.y0, o.y0);
            if (dx > 1 && dy > 1) bad.push(`${x.id}: «${q.s}» pisa «${o.s}»`);
          }
        });
      }
      assert.deepEqual([...new Set(bad)], []);
      for (const it of bom(p, r, d)) assert.ok(!/NaN|undefined/.test(it.qty + it.text), it.text);
    });

test('dos entradas: se dibujan y se compran dos veces', () => {
  const d = DICTS.es;
  setDecimal(',');
  const p = defaultProject(d.defaults);
  p.inverter = { ...inverterById('easun11') };
  p.array = { auto: false, ns: 9, np: 2 };
  const r = computePlan(p);
  const text = buildDrawings({ p, r, d, date: '' }).map((x) => x.items.map((i) => (i.k === 'text' ? i.s : '')).join('|'));
  assert.ok(text[0].includes('2 series de 9 en 2 entradas'));
  assert.ok(text[0].includes('× 2: uno por entrada'));
  assert.ok(text[0].includes('4 × 70 mm² (2 por polo)'));
  for (const l of ['PV1+', 'PV1−', 'PV2+', 'PV2−', '2 por polo']) assert.ok(text[1].includes(l), l);
  assert.ok(text[2].includes('Entrada 1') && text[2].includes('Entrada 2'));
  const list = bom(p, r, d);
  assert.equal(list.find((i) => /Seccionador de continua/.test(i.text))!.qty, '2');
  // 1 entrada: ni rastro de la segunda
  p.array.np = 1;
  const t1 = buildDrawings({ p, r: computePlan(p), d, date: '' })[1].items.map((i) => (i.k === 'text' ? i.s : '')).join('|');
  assert.ok(!t1.includes('PV2+') && t1.includes('PV1+'));
});

test('los planos dicen lo mismo que el cálculo', () => {
  const d = DICTS.es;
  setDecimal(',');
  const p = defaultProject(d.defaults);
  const r = computePlan(p);
  const text = buildDrawings({ p, r, d, date: '' }).map((x) => x.items.map((i) => (i.k === 'text' ? i.s : '')).join('|'));
  assert.ok(text[0].includes(`${r.n} × 410 W`));
  assert.ok(text[0].includes(`F1  ${r.seg.battery.fuse} A`));
  assert.ok(text[0].includes(`2 × ${r.seg.battery.mm2} mm²`));
  assert.equal((text[2].match(/\|1\.\d+\|/g) ?? []).length > 0, true);
  // Un rótulo por panel en el plano de cubierta
  assert.equal(text[3].split('|').filter((v) => /^\d+\.\d+$/.test(v)).length, r.n);
  for (const t of text) assert.ok(t.includes(d.draw.draft));
});

import { parsePath, toPdf } from '../src/draw/pdf';
import { writeFileSync } from 'node:fs';
import { merge } from '../src/store';

test('PDF: seis páginas, todas las posiciones correctas', () => {
  const d = DICTS.es;
  setDecimal(',');
  const p = defaultProject(d.defaults);
  p.name = 'Casa (nº 3) \\ Ñu 日本';
  const pdf = toPdf(buildDrawings({ p, r: computePlan(p), d, date: '26/12/2026' }), p.name);
  assert.ok(/^[\x00-\x7f]*$/.test(pdf));
  assert.equal(pdf.match(/\/Type \/Page /g)!.length, 6);
  const start = Number(pdf.match(/startxref\n(\d+)/)![1]);
  assert.equal(pdf.slice(start, start + 4), 'xref');
  [...pdf.slice(start).matchAll(/^(\d{10}) 00000 n/gm)].forEach((m, i) => assert.ok(pdf.startsWith(`${i + 1} 0 obj`, Number(m[1]))));
  assert.ok(!/NaN/.test(pdf));
  writeFileSync('/tmp/planos.pdf', pdf, 'latin1');
});

test('arcos: un círculo acaba donde empieza', () => {
  const s = parsePath('M10 20a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z');
  const last = s[s.length - 2];
  assert.equal(last[0], 'C');
  assert.ok(Math.abs((last[5] as number) - 10) < 1e-9 && Math.abs((last[6] as number) - 20) < 1e-9);
});

test('proyecto guardado incompleto o roto', () => {
  const b = defaultProject(DICTS.es.defaults);
  assert.equal(merge(b, null), b);
  assert.equal(merge(b, { v: 9 }), b);
  const m = merge(b, { v: 1, loads: [], site: { tilt: 10 } });
  assert.equal(m.site.tilt, 10);
  assert.equal(m.site.province, 'm');
  computePlan(m);
  // Un proyecto de la versión anterior: el Victron conserva lo suyo y no hereda del ejemplo
  const old = { id: 'mp3000', idleW: 11, W: 2400 };
  const v = merge(b, { v: 1, loads: [], inverter: old }).inverter;
  assert.deepEqual([v.idleFrom, v.mppts, v.est.length, v.pvVmax], ['maker', 1, 0, 245]);
  assert.equal(merge(b, { v: 1, loads: [], inverter: { ...old, id: 'custom' } }).inverter.idleFrom, 'user');
});
