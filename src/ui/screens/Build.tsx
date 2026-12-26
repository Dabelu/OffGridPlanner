import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { bom } from '../../calc/bom';
import { Button, Columns, Section, T, s } from '../controls';
import { copyText } from '../save';
import { C } from '../theme';
import type { ScreenProps } from './types';

export function Build({ p, r, d, update }: ScreenProps) {
  const t = d.build;
  const items = bom(p, r, d);
  const [copied, setCopied] = useState(false);
  const toggle = (id: string) => update((q) => ({ ...q, done: q.done.includes(id) ? q.done.filter((x) => x !== id) : [...q.done, id] }));
  return (
    <Columns
      left={
        <Section title={t.steps} hint={t.stepsHint}>
          <View style={{ gap: 24 }}>
            {t.phases.map((ph) => {
              const done = ph.items.filter(([id]) => p.done.includes(id)).length;
              return (
                <View key={ph.id}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
                    <T style={{ fontSize: 18, fontWeight: '700', flex: 1 }}>{ph.title}</T>
                    <T style={{ fontSize: 14.5, color: done === ph.items.length ? C.ok : C.muted, fontWeight: '600' }}>{t.progress(done, ph.items.length)}</T>
                  </View>
                  {ph.items.map(([id, text]) => {
                    const on = p.done.includes(id);
                    return (
                      <Pressable key={id} onPress={() => toggle(id)} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={text} style={x.item}>
                        <View style={[x.box, on && { backgroundColor: C.ok, borderColor: C.ok }]}>
                          <T style={{ color: '#fff', fontSize: 15, fontWeight: '700', lineHeight: 18 }}>{on ? '✓' : ''}</T>
                        </View>
                        <T style={{ flex: 1, fontSize: 16.5, lineHeight: 23, color: on ? C.muted : C.ink }}>{text}</T>
                      </Pressable>
                    );
                  })}
                </View>
              );
            })}
          </View>
        </Section>
      }
      right={
        <Section
          title={t.list}
          hint={t.listHint}
          aside={
            <Button
              label={copied ? t.copied : t.copy}
              onPress={async () => {
                if (await copyText(items.map((i) => `${i.qty}\t${i.text}`).join('\n'))) {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }
              }}
            />
          }
        >
          <View style={[s.result, { gap: 0, paddingVertical: 8 }]}>
            {items.map((i, k) => (
              <View key={k} style={[x.buy, k > 0 && { borderTopWidth: 1, borderTopColor: C.line }]}>
                <T style={{ width: 62, fontSize: 16.5, fontWeight: '700' }}>{i.qty}</T>
                <T style={{ flex: 1, fontSize: 16, lineHeight: 22 }}>{i.text}</T>
              </View>
            ))}
          </View>
        </Section>
      }
    />
  );
}
const x = StyleSheet.create({
  item: { flexDirection: 'row', gap: 13, paddingVertical: 11, borderTopWidth: 1, borderTopColor: C.line, alignItems: 'flex-start', minHeight: 46 },
  box: { width: 24, height: 24, borderRadius: 5, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  buy: { flexDirection: 'row', gap: 10, paddingVertical: 10 },
});
