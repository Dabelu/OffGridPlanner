import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { Project } from '../../calc/model';
import { buildDrawings } from '../../draw';
import { toPdf } from '../../draw/pdf';
import { Drawing, DrawingId, toSvg } from '../../draw/sheet';
import { Sheet, Viewer } from '../DrawingView';
import { Button, CheckList, Chips, Grid, NumField, Section, T } from '../controls';
import { saveFile } from '../save';
import { C, WIDE } from '../theme';
import type { ScreenProps } from './types';

const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'planos';

export function Plans({ p, r, d, update, checks, runName }: ScreenProps) {
  const t = d.plans;
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState<DrawingId | null>(null);
  const [msg, setMsg] = useState(false);
  const today = new Date();
  const date = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
  const all = useMemo(() => buildDrawings({ p, r, d, date }), [p, r, d, date]);
  const cur = all.find((x) => x.id === open) ?? null;
  const save = async (name: string, data: string, type: string) => setMsg(!(await saveFile(name, data, type)));
  const pdf = (list: Drawing[], name: string) => save(`${slug(p.name)}-${name}.pdf`, toPdf(list, p.name), 'application/pdf');
  const mount = (x: Partial<Project['mount']>) => update((q) => ({ ...q, mount: { ...q.mount, ...x } }));
  const wall = (x: Partial<Project['wall']>) => update((q) => ({ ...q, wall: { ...q.wall, ...x } }));
  const cols = width >= 1180 ? 3 : width >= 640 ? 2 : 1;
  return (
    <View style={{ gap: 30 }}>
      <Section title={t.title} aside={<Button kind="solid" label={t.pdfAll} onPress={() => pdf(all, 'planos')} />}>
        {msg ? <T style={{ color: C.bad, fontWeight: '600' }}>{t.failed}</T> : null}
        <CheckList checks={checks} d={d} runName={runName} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -9 }}>
          {all.map((x) => (
            <View key={x.id} style={{ width: `${100 / cols}%`, padding: 9 }}>
              <Pressable onPress={() => setOpen(x.id)} accessibilityRole="button" accessibilityLabel={`${t.open}: ${x.title}`} style={({ pressed, hovered }: any) => [st.card, (hovered || pressed) && { borderColor: C.ink }]}>
                <Sheet drawing={x} />
                <View style={st.foot}>
                  <T style={{ fontSize: 17.5, fontWeight: '700' }}>{x.title}</T>
                  <T style={{ fontSize: 15, lineHeight: 20, color: x.problem ? C.bad : C.muted, marginTop: 2 }}>{x.problem ? t.fix : t.short[x.id]}</T>
                </View>
              </Pressable>
            </View>
          ))}
        </View>
      </Section>
      <View style={{ flexDirection: width >= WIDE ? 'row' : 'column', gap: 40 }}>
        <View style={{ flex: width >= WIDE ? 1.6 : undefined }}>
          <Section title={t.mount}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
              <Chips options={(['roof', 'ground'] as const).map((id) => ({ id, label: t.kind[id] }))} value={p.mount.kind} onChange={(kind) => mount({ kind })} />
              <Chips options={(['portrait', 'landscape'] as const).map((id) => ({ id, label: t.orient[id] }))} value={p.mount.portrait ? 'portrait' : 'landscape'} onChange={(o) => mount({ portrait: o === 'portrait' })} />
            </View>
            <Grid>
              <NumField label={t.mw} unit="m" value={p.mount.w} min={1} max={60} onChange={(w) => mount({ w: w! })} />
              <NumField label={p.mount.kind === 'roof' ? t.mhRoof : t.mhGround} unit="m" value={p.mount.h} min={1} max={60} onChange={(h) => mount({ h: h! })} />
              <NumField label={t.edge} unit="m" value={p.mount.edge} max={3} onChange={(edge) => mount({ edge: edge! })} />
            </Grid>
          </Section>
        </View>
        <View style={{ flex: width >= WIDE ? 1 : undefined }}>
          <Section title={t.wall}>
            <Grid>
              <NumField label={t.ww} unit="m" value={p.wall.w} min={1} max={12} onChange={(w) => wall({ w: w! })} />
              <NumField label={t.wh} unit="m" value={p.wall.h} min={2} max={6} onChange={(h) => wall({ h: h! })} />
            </Grid>
          </Section>
        </View>
      </View>
      {cur ? <Viewer drawing={cur} d={d} onClose={() => setOpen(null)} onPdf={() => pdf([cur], slug(cur.title))} onSvg={() => save(`${slug(p.name)}-${slug(cur.title)}.svg`, toSvg(cur), 'image/svg+xml')} /> : null}
    </View>
  );
}
const st = StyleSheet.create({
  card: { flex: 1, borderWidth: 1.5, borderColor: C.line, borderRadius: 10, overflow: 'hidden', backgroundColor: '#fff' },
  foot: { flexGrow: 1, paddingHorizontal: 15, paddingVertical: 12, borderTopWidth: 1.5, borderTopColor: C.line, backgroundColor: C.panel },
});
