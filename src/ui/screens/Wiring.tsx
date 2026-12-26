import { StyleSheet, View } from 'react-native';
import { mathSegment } from '../../calc/explain';
import { num as n } from '../../calc/format';
import type { Backup } from '../../calc/model';
import type { Segment } from '../../calc/plan';
import { CheckList, Chips, Columns, MathSteps, NumField, Result, Section, T, s } from '../controls';
import { C } from '../theme';
import type { ScreenProps } from './types';

function Row({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line }}>
      <T style={{ fontSize: 14.5, color: C.muted }}>{k}</T>
      <T style={{ fontSize: 16.5, fontWeight: '600', lineHeight: 22 }}>{v}</T>
    </View>
  );
}

export function Wiring({ p, r, d, update, checks, runName }: ScreenProps) {
  const t = d.wiring;
  const name = (g: Segment) => (g.id === 'trunk' && !p.inverter.separate ? t.trunkHybrid : t.seg[g.id]);
  const type = (g: Segment) => (g.id === 'ac' ? t.acType : g.id === 'string' || g.id === 'trunk' ? t.pvType : t.battType);
  return (
    <Columns
      left={
        <>
          <Section title={t.title} hint={t.hint}>
            <View>
              {r.segs.map((g) => (
                <View key={g.id} style={x.seg}>
                  <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                    <View style={x.tag}>
                      <T style={{ color: '#fff', fontWeight: '700', fontSize: 14.5 }}>{g.tag}</T>
                    </View>
                    <View style={{ flex: 1 }}>
                      <T style={{ fontSize: 17, fontWeight: '600', lineHeight: 22 }}>{name(g)}</T>
                      <T style={{ fontSize: 14.5, color: C.muted }}>{type(g)}</T>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <T style={{ fontSize: 24, fontWeight: '700', color: g.fits ? C.ink : C.bad }}>
                        {n(g.mm2)}
                        <T style={{ fontSize: 15, color: C.muted, fontWeight: '500' }}> mm²</T>
                      </T>
                      {g.par > 1 ? <T style={{ fontSize: 14.5, fontWeight: '600' }}>{d.gear.twoCables}</T> : null}
                      {g.fuse !== null ? <T style={{ fontSize: 14.5, color: C.muted }}>{`${g.id === 'ac' ? t.breaker : t.fuse} ${n(g.fuse)} A`}</T> : null}
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 18, alignItems: 'flex-end', marginTop: 10, flexWrap: 'wrap' }}>
                    <NumField fixed={128} label={t.len} unit="m" value={p.len[g.id]} min={0.1} max={300} onChange={(v) => update((q) => ({ ...q, len: { ...q.len, [g.id]: v! } }))} />
                    {([[t.current, `${n(g.I)} A`], [t.carries, `${n(g.Iz)} A`], [t.drop, `${n(g.dropPct, 2)} %`]] as const).map(([k, v], i) => (
                      <View key={k}>
                        <T style={{ fontSize: 14, color: C.muted }}>{k}</T>
                        <T style={{ fontSize: 17, fontWeight: '600', color: i === 2 && g.dropPct > g.dropMax ? C.bad : C.ink }}>{v}</T>
                      </View>
                    ))}
                  </View>
                  <MathSteps d={d} steps={mathSegment(g, d)} />
                </View>
              ))}
            </View>
          </Section>
        </>
      }
      right={
        <>
          <CheckList checks={checks} d={d} runName={runName} />
          <Section title={t.backup} hint={t.backupHint}>
            <Chips<Backup> options={(['none', 'grid', 'generator'] as const).map((id) => ({ id, label: t.backupOpt[id] }))} value={p.backup} onChange={(backup) => update((q) => ({ ...q, backup }))} />
          </Section>
          <Result title={t.prot}>
            <Row k={t.isolator} v={t.each(r.trk) + t.isolatorV(n(r.isolatorA), n(Math.ceil(r.strVoc)))} />
            <Row k={t.stringFuse} v={r.stringFuse ? t.stringFuseYes(n(r.stringFuse)) : t.stringFuseNo} />
            <Row k={t.spd} v={t.each(r.trk) + t.spdV(n(r.spdV, 4))} />
            <Row k={t.batteryFuse} v={r.seg.battery.fuse ? t.batteryFuseV(n(r.seg.battery.fuse)) : '—'} />
            <Row k={t.breaker} v={r.seg.ac.fuse ? t.breakerV(n(r.seg.ac.fuse)) : '—'} />
            <Row k={t.rcd} v={t.rcdV} />
            <Row k={t.earth} v={t.earthV} />
          </Result>
          <T style={[s.hint, { fontSize: 14 }]}>{t.sources}</T>
        </>
      }
    />
  );
}
const x = StyleSheet.create({
  seg: { paddingTop: 16, paddingBottom: 6, borderTopWidth: 1, borderTopColor: C.line },
  tag: { backgroundColor: C.ink, borderRadius: 6, paddingHorizontal: 9, paddingVertical: 4 },
});
