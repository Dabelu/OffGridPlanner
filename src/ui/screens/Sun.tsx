import { useState } from 'react';
import { TextInput, View } from 'react-native';
import Svg, { Line as SLine, Rect, Text as SText } from 'react-native-svg';
import { mathSun } from '../../calc/explain';
import { num as n } from '../../calc/format';
import { PROVINCES } from '../../calc/provinces';
import { compassIndex } from '../../calc/solar';
import { siteSun } from '../../calc/plan';
import type { Site } from '../../calc/model';
import { Button, CheckList, Columns, Grid, Line, MathSteps, NumField, Picker, Result, Section, T, s } from '../controls';
import { C, FONT } from '../theme';
import type { ScreenProps } from './types';

function MonthChart({ r, d }: Pick<ScreenProps, 'r' | 'd'>) {
  const [w, setW] = useState(0);
  const H = 230;
  const top = 26;
  const base = H - 24;
  const max = Math.max(...r.prod, r.Eday) * 1.02 || 1;
  const y = (v: number) => base - ((base - top) * v) / max;
  const step = w / 12;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H }} accessibilityRole="image" accessibilityLabel={r.prod.map((v, i) => `${d.months[i]} ${n(v)}`).join(', ')}>
      {w > 0 ? (
        <Svg width={w} height={H}>
          {r.prod.map((v, i) => {
            const short = v < r.Eday;
            return [
              <Rect key={`b${i}`} x={i * step + step * 0.14} y={y(v)} width={step * 0.72} height={Math.max(0, base - y(v))} rx={2} fill={short ? C.bad : i === r.worst ? C.sunDeep : C.sun} />,
              <SText key={`v${i}`} x={(i + 0.5) * step} y={y(v) - 6} fontSize={12.5} fontWeight="600" textAnchor="middle" fill={C.ink} fontFamily={FONT}>
                {n(v, 2)}
              </SText>,
              <SText key={`m${i}`} x={(i + 0.5) * step} y={H - 7} fontSize={12.5} fontWeight={i === r.worst ? '700' : '400'} textAnchor="middle" fill={C.ink} fontFamily={FONT}>
                {step < 34 ? d.months[i][0] : d.months[i]}
              </SText>,
            ];
          })}
          <SLine x1={0} x2={w} y1={y(r.Eday)} y2={y(r.Eday)} stroke="#fff" strokeWidth={5} />
          <SLine x1={0} x2={w} y1={y(r.Eday)} y2={y(r.Eday)} stroke={C.ink} strokeWidth={2.2} />
          <SLine x1={0} x2={w} y1={base} y2={base} stroke={C.faint} strokeWidth={1} />
        </Svg>
      ) : null}
    </View>
  );
}

function Paste({ d, onValues }: { d: ScreenProps['d']; onValues: (v: number[]) => void }) {
  const [t, setT] = useState('');
  return (
    <TextInput
      style={[s.inputWrap, s.input, { flex: 0, minHeight: 45 }]}
      value={t}
      placeholder={d.sun.paste}
      placeholderTextColor={C.faint}
      accessibilityLabel={d.sun.paste}
      onChangeText={(v) => {
        setT(v);
        // «1,9 2,8 …» o «1.9, 2.8, …»: la coma solo separa si va seguida de espacio
        const vals = v.trim().split(/[\s;|]+|,\s+/).filter(Boolean).map((q) => Number(q.replace(',', '.')));
        if (vals.length === 12 && vals.every((q) => q > 0 && q < 12)) {
          onValues(vals);
          setT('');
        }
      }}
    />
  );
}

export function Sun({ p, r, d, update, checks, runName }: ScreenProps) {
  const t = d.sun;
  const st = p.site;
  const set = (patch: Partial<Site>) => update((q) => ({ ...q, site: { ...q.site, ...patch } }));
  const custom = st.province === 'custom';
  const hist = siteSun(p).tminHist;
  const options = [{ id: 'custom', label: t.custom }, ...[...PROVINCES].sort((a, b) => a.name.localeCompare(b.name, 'es')).map((q) => ({ id: q.id, label: q.name }))];
  const ok = !checks.some((c) => c.code === 'noSun');
  return (
    <Columns
      left={
        <>
          <Section title={t.title}>
            <Picker
              label={t.province}
              value={st.province}
              options={options}
              search={t.province}
              onChange={(id) => {
                // Al pasar a datos propios se parte de la provincia que había.
                const cur = siteSun(p);
                if (id === 'custom' && st.province !== 'custom') set({ province: id, customLat: cur.lat, customH: cur.H ? cur.H.map((v) => Math.round(v * 100) / 100) : st.customH });
                else set({ province: id });
              }}
            />
            {custom ? (
              <>
                <T style={s.hint}>{t.customHint}</T>
                <Paste d={d} onValues={(v) => set({ customH: v })} />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {st.customH.map((v, i) => (
                    <NumField small fixed="22.5%" key={i} label={d.months[i]} value={v} min={0.01} max={11.99} optional onChange={(q) => update((o) => ({ ...o, site: { ...o.site, customH: o.site.customH.map((h, j) => (j === i ? q : h)) } }))} />
                  ))}
                </View>
                <NumField label={t.lat} unit="°" value={st.customLat} min={20} max={60} onChange={(v) => set({ customLat: v! })} />
              </>
            ) : null}
          </Section>
          <Section title={t.place}>
            <Grid>
              <NumField label={t.tilt} unit="°" value={st.tilt} max={90} onChange={(v) => set({ tilt: v! })} />
              <NumField label={t.az} unit="°" value={st.az} min={-180} max={180} hint={t.azHint} onChange={(v) => set({ az: v! })} />
            </Grid>
            {ok ? st.tilt === r.bestTilt ? <T style={{ color: C.ok, fontWeight: '600' }}>{t.isBest}</T> : <Button label={t.best(n(r.bestTilt))} onPress={() => set({ tilt: r.bestTilt })} /> : null}
            <Grid>
              <NumField label={t.shade} unit="%" value={st.shade} max={90} onChange={(v) => set({ shade: v! })} />
              <NumField label={t.tmin} unit="°C" value={st.tmin} min={-50} max={20} optional placeholder={hist !== null ? n(hist) : '-10'} hint={t.tminHint(n(hist ?? -10))} onChange={(v) => set({ tmin: v })} />
            </Grid>
          </Section>
        </>
      }
      right={
        <>
          <Result title={t.chart}>
            <T style={{ fontSize: 15, color: C.muted, lineHeight: 21 }}>{t.chartHint}</T>
            <View style={{ height: 10 }} />
            {ok ? <MonthChart r={r} d={d} /> : null}
            <View style={{ height: 8 }} />
            {ok ? <T style={{ fontSize: 17, fontWeight: '700', lineHeight: 23 }}>{t.worst(d.monthsFull[r.worst], n(r.psh[r.worst]))}</T> : null}
            {ok ? (
              <>
                <Line label={`${t.produce} (${d.monthsFull[r.worst]})`} value={n(r.prod[r.worst])} unit={d.sum.perDay} tone={r.prod[r.worst] < r.Eday ? 'bad' : 'ok'} />
                <Line label={t.need} value={n(r.Eday)} unit={d.sum.perDay} />
                <MathSteps d={d} steps={mathSun(p, r, d)} />
              </>
            ) : null}
          </Result>
          <CheckList checks={checks} d={d} runName={runName} />
          <T style={{ fontSize: 14, color: C.muted, lineHeight: 19 }}>{`${t.facing(d.compass[compassIndex(st.az)])}. ${custom ? '' : t.source}`}</T>
        </>
      }
    />
  );
}
