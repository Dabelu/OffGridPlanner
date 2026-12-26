import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { mathLoads } from '../../calc/explain';
import { num as n } from '../../calc/format';
import { Load, newId } from '../../calc/model';
import { Button, CheckList, Columns, Line, MathSteps, NumField, Result, Section, T, TextField, Toggle } from '../controls';
import { C } from '../theme';
import type { ScreenProps } from './types';

export function Loads({ p, r, d, update, checks, runName }: ScreenProps) {
  const t = d.loads;
  const narrow = useWindowDimensions().width < 520;
  const set = (id: string, patch: Partial<Load>) => update((q) => ({ ...q, loads: q.loads.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  const top = Math.max(...p.loads.map((l) => l.qty * l.W * l.hours), 1);
  return (
    <Columns
      left={
        <Section title={t.title} hint={t.hint}>
          <View style={{ gap: 0 }}>
            {p.loads.map((l) => {
              const wh = l.qty * l.W * l.hours;
              return (
                <View key={l.id} style={x.row}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
                    <TextField name={d.gear.name} value={l.name} onChange={(v) => set(l.id, { name: v })} />
                    <View style={{ width: 96, alignItems: 'flex-end', paddingBottom: 4 }}>
                      <T style={{ fontSize: 19, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                        {wh >= 1000 ? `${n(wh / 1000)} kWh` : `${n(wh)} Wh`}
                      </T>
                      <T style={{ fontSize: 13.5, color: C.muted }}>{t.perDay}</T>
                    </View>
                  </View>
                  <View style={{ height: 5, marginTop: 9, marginBottom: 11, borderRadius: 3, backgroundColor: C.panel }}>
                    <View style={{ height: 5, borderRadius: 3, width: `${(100 * wh) / top}%`, backgroundColor: C.sunDeep }} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    <NumField small label={t.qty} value={l.qty} int max={200} onChange={(v) => set(l.id, { qty: v! })} />
                    <NumField small label={t.W} unit="W" value={l.W} max={20000} onChange={(v) => set(l.id, { W: v! })} />
                    <NumField small label={t.hours} unit="h" value={l.hours} max={24} onChange={(v) => set(l.id, { hours: v! })} />
                    <NumField small label={t.surge} unit="×" value={l.surge} min={1} max={12} onChange={(v) => set(l.id, { surge: v! })} />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 }}>
                    <View style={{ flex: 1 }}>
                      <Toggle label={t.sim} value={l.sim} onChange={(v) => set(l.id, { sim: v })} />
                    </View>
                    <Pressable onPress={() => update((q) => ({ ...q, loads: q.loads.filter((o) => o.id !== l.id) }))} accessibilityRole="button" accessibilityLabel={`${d.ui.remove}: ${l.name}`} style={{ minHeight: 44, justifyContent: 'center' }}>
                      <T style={{ fontSize: 15, textDecorationLine: 'underline', color: C.muted }}>{narrow ? '✕' : d.ui.remove}</T>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
          <Button
            label={`+ ${d.ui.add}`}
            onPress={() => update((q) => ({ ...q, loads: [...q.loads, { id: newId(), name: d.defaults.newLoad, qty: 1, W: 100, hours: 1, surge: 1, sim: true }] }))}
          />
        </Section>
      }
      right={
        <>
          <Result title={t.result}>
            <Line label={t.appliances} value={n(r.Eac)} unit={d.sum.perDay} />
            <Line label={t.losses} value={n(r.Eday - r.Eidle - r.Eac)} unit={d.sum.perDay} />
            <Line label={t.inverterIdle} value={n(r.Eidle)} unit={d.sum.perDay} />
            <Line label={t.total} value={n(r.Eday)} unit={d.sum.perDay} strong />
            <View style={x.stack} accessibilityLabel={`${t.appliances} ${n(r.Eac)}, ${t.inverterIdle} ${n(r.Eidle)}`}>
              <View style={{ flex: Math.max(r.Eac, 1e-6), backgroundColor: C.sunDeep }} />
              <View style={{ flex: Math.max(r.Eday - r.Eidle - r.Eac, 1e-6), backgroundColor: C.faint }} />
              <View style={{ flex: Math.max(r.Eidle, 1e-6), backgroundColor: C.ink }} />
            </View>
            <View style={{ height: 8 }} />
            <Line label={t.sim2} value={n(r.Psim, 4)} unit="W" />
            <Line label={t.surge2} value={n(r.Psurge, 4)} unit="W" />
            <MathSteps d={d} steps={mathLoads(p, r, d)} />
          </Result>
          <CheckList checks={checks} d={d} runName={runName} />
        </>
      }
    />
  );
}
const x = StyleSheet.create({
  row: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.line },
  stack: { flexDirection: 'row', height: 14, borderRadius: 4, overflow: 'hidden', marginTop: 8, gap: 2 },
});
