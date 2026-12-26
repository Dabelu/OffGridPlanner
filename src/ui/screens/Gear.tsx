import { View } from 'react-native';
import { mathArray, mathBattery } from '../../calc/explain';
import { num as n } from '../../calc/format';
import { Battery, EstField, INVERTERS, Inverter, PANELS, Panel } from '../../calc/model';
import { CheckList, Chips, Columns, Fold, Grid, Line, MathSteps, NumField, Picker, Result, Section, T, TextField, Toggle, s } from '../controls';
import type { ScreenProps } from './types';

export function Gear({ p, r, d, update, checks, runName }: ScreenProps) {
  const t = d.gear;
  const { inverter: v, panel: a, battery: b, array } = p;
  const setInv = (x: Partial<Inverter>) => update((q) => ({ ...q, inverter: { ...q.inverter, ...x } }));
  const setPan = (x: Partial<Panel>) => update((q) => ({ ...q, panel: { ...q.panel, ...x } }));
  const setBat = (x: Partial<Battery>) => update((q) => ({ ...q, battery: { ...q.battery, ...x } }));
  const invOptions = [
    ...INVERTERS.map((i) => ({ id: i.id, label: i.name, sub: `${n(i.W / 1000)} kW  ·  ${i.cells * 3} V  ·  ${t.idleShort(n(i.idleW), i.idleFrom === 'estimate')}` })),
    { id: 'custom', label: t.custom },
  ];
  const pickInv = (id: string) => setInv(INVERTERS.find((i) => i.id === id) ?? { id: 'custom', name: t.custom, est: [], idleFrom: 'user' });
  /** Un dato que cambias tú deja de estar sin confirmar. */
  const known = (k: EstField) => v.est.filter((q) => q !== k);
  const num = (label: string, unit: string, value: number, on: (x: number) => void, max = 1e5, min = 0.01) => (
    <NumField label={label} unit={unit} value={value} min={min} max={max} onChange={(x) => on(x!)} />
  );
  const two = v.mppts > 1 && !v.separate;
  return (
    <Columns
      left={
        <>
          <Section title={t.inverter} hint={t.inverterHint}>
            <Picker label={t.model} value={v.id} options={invOptions} onChange={pickInv} search={t.find} />
            <Grid>
              {num(t.W, 'W', v.W, (W) => setInv({ W }))}
              {num(t.surgeW, 'W', v.surgeW, (surgeW) => setInv({ surgeW }))}
              <NumField label={t.idleW} unit="W" value={v.idleW} min={0} max={1000} hint={t.idleFrom[v.idleFrom] || undefined} onChange={(idleW) => setInv({ idleW: idleW!, idleFrom: 'user' })} />
            </Grid>
            {v.est.length ? <T style={s.hint}>{t.est(v.est.map((k) => t.estName[k]).join(', '))}</T> : null}
            <Fold title={d.ui.more} key={v.id} open={v.id === 'custom'}>
              <TextField wide label={t.name} value={v.name} onChange={(name) => setInv({ name })} />
              <Chips label={t.system} options={[16, 8, 4].map((c) => ({ id: String(c), label: `${c * 3} V` }))} value={String(v.cells)} onChange={(c) => setInv({ cells: Number(c) })} />
              <Grid>
                {num(t.VA, 'VA', v.VA, (VA) => setInv({ VA }))}
                {num(t.eff, '%', v.eff, (eff) => setInv({ eff }), 100, 50)}
              </Grid>
              <Toggle label={t.separate} value={v.separate} onChange={(separate) => setInv({ separate, charger: separate ? v.charger || t.charger : v.charger })} />
              {v.separate ? <TextField wide label={t.charger} value={v.charger} onChange={(charger) => setInv({ charger })} /> : null}
              {v.separate ? null : (
                <Chips label={t.mppts} options={[1, 2].map((k) => ({ id: String(k), label: String(k) }))} value={String(v.mppts)} onChange={(k) => setInv({ mppts: k === '2' ? 2 : 1 })} />
              )}
              <Grid>
                {num(t.pvVmax, 'V', v.pvVmax, (pvVmax) => setInv({ pvVmax }), 1500)}
                {num(t.pvVmin, 'V', v.pvVmin, (pvVmin) => setInv({ pvVmin }), 1500)}
                {num(t.pvVstart, 'V', v.pvVstart, (pvVstart) => setInv({ pvVstart, est: known('pvVstart') }), 1500)}
                {num(two ? t.pvImaxT : t.pvImax, 'A', v.pvImax, (pvImax) => setInv({ pvImax, est: known('pvImax') }), 500)}
                {two ? <NumField label={t.pvWtrk} unit="W" value={v.pvWtrk} min={1} optional onChange={(pvWtrk) => setInv({ pvWtrk })} /> : null}
                {num(t.pvWmax, 'W', v.pvWmax, (pvWmax) => setInv({ pvWmax }))}
                {num(t.chargeA, 'A', v.chargeA, (chargeA) => setInv({ chargeA }), 500)}
              </Grid>
              <Chips label={t.neutral} options={(['internal', 'external', 'unknown'] as const).map((id) => ({ id, label: t.neutralOpt[id] }))} value={v.neutral} onChange={(neutral) => setInv({ neutral })} />
              <Grid>
                <NumField label={t.manualFuse} unit="A" value={v.manualFuse} min={1} max={1000} optional onChange={(manualFuse) => setInv({ manualFuse })} />
                <NumField label={t.manualCable} unit="mm²" value={v.manualCable} min={1} max={150} optional onChange={(manualCable) => setInv({ manualCable })} />
                {num(t.width, 'mm', v.w_mm, (w_mm) => setInv({ w_mm, est: known('size') }), 2000, 50)}
                {num(t.height, 'mm', v.h_mm, (h_mm) => setInv({ h_mm, est: known('size') }), 2000, 50)}
              </Grid>
            </Fold>
          </Section>

          <Section title={t.battery}>
            <Chips options={(['module', 'cells'] as const).map((id) => ({ id, label: t.mode[id] }))} value={b.mode} onChange={(mode) => setBat({ mode, count: null })} />
            {b.mode === 'module' ? (
              <Grid>
                {num(t.modV, 'V', b.modV, (modV) => setBat({ modV }), 100)}
                {num(t.modAh, 'Ah', b.modAh, (modAh) => setBat({ modAh }), 2000)}
                {num(t.modA, 'A', b.modA, (modA) => setBat({ modA }), 1000)}
              </Grid>
            ) : (
              <>
                <T style={s.hint}>{t.cellsHint(v.cells, n(r.Vbat))}</T>
                <Grid>
                  {num(t.cellAh, 'Ah', b.cellAh, (cellAh) => setBat({ cellAh }), 2000)}
                  {num(t.packA, 'A', b.packA, (packA) => setBat({ packA }), 1000)}
                </Grid>
              </>
            )}
            <Grid>
              {num(t.days, '', p.days, (days) => update((q) => ({ ...q, days })), 15, 0.25)}
              {num(t.dod, '%', p.dod, (dod) => update((q) => ({ ...q, dod })), 100, 10)}
              <NumField label={t.count[b.mode]} value={b.count} int min={1} max={60} optional placeholder={`${d.ui.auto}: ${r.units}`} onChange={(count) => setBat({ count })} />
            </Grid>
          </Section>

          <Section title={t.panel} hint={t.panelHint}>
            <Chips options={PANELS.map((q) => ({ id: q.name, label: q.name }))} value={a.name} onChange={(id) => setPan(PANELS.find((q) => q.name === id)!)} />
            <Grid>
              {num(t.pW, 'W', a.W, (W) => setPan({ W, name: '' }), 1000, 10)}
              {num(t.Voc, 'V', a.Voc, (Voc) => setPan({ Voc }), 200, 1)}
              {num(t.Vmp, 'V', a.Vmp, (Vmp) => setPan({ Vmp }), 200, 1)}
              {num(t.Isc, 'A', a.Isc, (Isc) => setPan({ Isc }), 50)}
              {num(t.Imp, 'A', a.Imp, (Imp) => setPan({ Imp }), 50)}
              {num(t.width, 'mm', a.w_mm, (w_mm) => setPan({ w_mm }), 3000, 100)}
              {num(t.height, 'mm', a.h_mm, (h_mm) => setPan({ h_mm }), 3000, 100)}
            </Grid>
            <Fold title={d.ui.more}>
              <Grid>
                {num(t.beta, '%/°C', a.beta, (beta) => setPan({ beta }), 0, -1)}
                {num(t.gamma, '%/°C', a.gamma, (gamma) => setPan({ gamma }), 0, -1)}
                {num(t.maxFuse, 'A', a.maxFuse, (maxFuse) => setPan({ maxFuse }), 60, 1)}
                {num(t.pr, '%', p.pr, (pr) => update((q) => ({ ...q, pr })), 100, 30)}
                {num(t.margin, '%', p.margin, (margin) => update((q) => ({ ...q, margin })), 200, 0)}
              </Grid>
            </Fold>
          </Section>

          <Section title={t.array}>
            <Chips
              options={[{ id: 'auto', label: d.ui.auto }, { id: 'manual', label: d.ui.manual }]}
              value={array.auto ? 'auto' : 'manual'}
              onChange={(id) => update((q) => ({ ...q, array: { auto: id === 'auto', ns: r.ns, np: r.np } }))}
            />
            {!array.auto ? (
              <Grid>
                <NumField label={t.ns} int min={1} max={30} value={array.ns} onChange={(ns) => update((q) => ({ ...q, array: { ...q.array, ns: ns! } }))} />
                <NumField label={t.np} int min={1} max={12} value={array.np} onChange={(np) => update((q) => ({ ...q, array: { ...q.array, np: np! } }))} />
              </Grid>
            ) : null}
          </Section>
        </>
      }
      right={
        <>
          <CheckList checks={checks} d={d} runName={runName} />
          <Result title={t.battery}>
            <Line label={t.needKWh} value={n(r.Cneed)} unit="kWh" />
            <Line label={t.have} value={n(r.Cinst)} unit="kWh" strong tone={r.Cinst < r.Cneed - 1e-6 ? 'bad' : undefined} />
            <Line label={t.lasts} value={n(r.autonomy, 2)} unit={t.dayUnit} />
            <Line label={t.count[b.mode]} value={String(r.units)} />
            <MathSteps d={d} steps={mathBattery(p, r, d)} />
          </Result>
          <Result title={t.panel}>
            <Line label={t.needKWp} value={n(r.kWpNeed)} unit="kWp" />
            <Line label={t.have} value={n(r.kWp)} unit="kWp" strong tone={r.n < r.nNeed ? 'bad' : undefined} />
            <Line label={d.math.layout} value={d.draw.panelsLine(r.np, r.ns, r.trk)} />
            <Line label={t.range} value={t.rangeV(r.nsMin, r.nsMax)} />
            <Line label={t.strCold} value={n(r.strVoc)} unit={`V  (≤ ${n(v.pvVmax)})`} tone={r.strVoc > v.pvVmax ? 'bad' : undefined} />
            <Line label={t.strHot} value={n(r.strVmpHot)} unit="V" />
            <Line label={two ? t.currentT : t.current} value={n(r.npT * a.Isc, 4)} unit={`A  (≤ ${n(v.pvImax)})`} tone={r.npT * a.Isc > v.pvImax ? 'bad' : undefined} />
            <MathSteps d={d} steps={mathArray(p, r, d)} />
          </Result>
          <View />
        </>
      }
    />
  );
}
