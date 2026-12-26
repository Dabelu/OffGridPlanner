import { ReactNode, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, useWindowDimensions } from 'react-native';
import type { Step } from '../calc/explain';
import { num, parseNum } from '../calc/format';
import type { Check } from '../calc/plan';
import type { Dict } from '../i18n';
import { C, FONT, WIDE } from './theme';

export function T({ children, style, ...rest }: React.ComponentProps<typeof Text>) {
  return (
    <Text {...rest} style={[s.text, style]}>
      {children}
    </Text>
  );
}

/** Dos columnas en pantallas anchas; una debajo de otra en el móvil. */
export function Columns({ left, right }: { left: ReactNode; right: ReactNode }) {
  const wide = useWindowDimensions().width >= WIDE;
  return (
    <View style={wide ? s.cols : { gap: 28 }}>
      <View style={wide ? s.colL : { gap: 28 }}>{left}</View>
      <View style={wide ? s.colR : { gap: 28 }}>{right}</View>
    </View>
  );
}

export function Section({ title, hint, children, aside }: { title: string; hint?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <View>
      <View style={s.secHead}>
        <T style={s.secTitle} accessibilityRole="header">
          {title}
        </T>
        {aside}
      </View>
      {hint ? <T style={s.hint}>{hint}</T> : null}
      <View style={{ gap: 14, marginTop: 14 }}>{children}</View>
    </View>
  );
}

export function Result({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={s.result}>
      {title ? <T style={s.resTitle}>{title}</T> : null}
      {children}
    </View>
  );
}

export function Line({ label, value, unit, strong, tone }: { label: string; value: string; unit?: string; strong?: boolean; tone?: 'bad' | 'ok' }) {
  return (
    <View style={s.line}>
      <T style={[s.lineLabel, strong && { color: C.ink, fontWeight: '600' }]}>{label}</T>
      <T style={[s.lineValue, strong && { fontSize: 22, fontWeight: '700' }, tone === 'bad' && { color: C.bad }, tone === 'ok' && { color: C.ok }]}>
        {value}
        {unit ? <Text style={s.lineUnit}> {unit}</Text> : null}
      </T>
    </View>
  );
}

export function Grid({ children }: { children: ReactNode }) {
  return <View style={s.grid}>{children}</View>;
}

/** Campo numérico: guarda el texto mientras se escribe y solo pasa valores válidos. */
export function NumField({
  label, unit, value, onChange, min = 0, max = 1e6, int, hint, optional, placeholder, sig = 6, small, fixed,
}: {
  label: string; unit?: string; value: number | null; onChange: (v: number | null) => void; min?: number; max?: number;
  int?: boolean; hint?: string; optional?: boolean; placeholder?: string; sig?: number; small?: boolean; fixed?: number | `${number}%`;
}) {
  const show = (v: number | null) => (v === null ? '' : num(v, sig));
  const [text, setText] = useState(show(value));
  const [focus, setFocus] = useState(false);
  const last = useRef(value);
  const read = (t: string): number | null | undefined => {
    if (t.trim() === '') return optional ? null : undefined;
    if (!/^\s*[-−]?\d*[.,]?\d*\s*$/.test(t)) return undefined;
    const v = parseNum(t.replace('−', '-'));
    if (isNaN(v) || v < min || v > max) return undefined;
    return int ? Math.round(v) : v;
  };
  useEffect(() => {
    // Cambios desde fuera (otro equipo, otro idioma) sin pisar lo que se está escribiendo
    if (value !== last.current || !focus) {
      if (read(text) !== value || !focus) setText(show(value));
      last.current = value;
    }
  });
  const bad = read(text) === undefined;
  return (
    <View style={[s.field, small && { flexBasis: 76, minWidth: 76 }, fixed ? { flexGrow: 0, flexBasis: 'auto', width: fixed } : null]}>
      <T style={s.label}>{label}</T>
      <View style={[s.inputWrap, small && { paddingHorizontal: 8 }, focus && { borderColor: C.ink }, bad && { borderColor: C.bad }]}>
        <TextInput
          style={s.input}
          value={text}
          accessibilityLabel={label}
          keyboardType={min < 0 ? 'numbers-and-punctuation' : 'decimal-pad'}
          placeholder={placeholder}
          placeholderTextColor={C.faint}
          selectTextOnFocus
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onChangeText={(t) => {
            setText(t);
            const v = read(t);
            if (v !== undefined) {
              last.current = v;
              onChange(v);
            }
          }}
        />
        {unit ? <T style={s.unit}>{unit}</T> : null}
      </View>
      {hint ? <T style={s.fieldHint}>{hint}</T> : null}
    </View>
  );
}

export function TextField({ label, value, onChange, wide, name }: { label?: string; name?: string; value: string; onChange: (v: string) => void; wide?: boolean }) {
  return (
    <View style={[s.field, wide && { flexBasis: '100%' }]}>
      {label ? <T style={s.label}>{label}</T> : null}
      <View style={s.inputWrap}>
        <TextInput style={s.input} value={value} onChangeText={onChange} accessibilityLabel={label ?? name} maxLength={60} />
      </View>
    </View>
  );
}

export function Chips<V extends string>({ label, options, value, onChange }: { label?: string; options: { id: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <View>
      {label ? <T style={s.label}>{label}</T> : null}
      <View style={s.chips}>
        {options.map((o) => {
          const on = o.id === value;
          return (
            <Pressable key={o.id} onPress={() => onChange(o.id)} style={[s.chip, on && s.chipOn]} accessibilityRole="radio" aria-checked={on}>
              <T style={[s.chipText, on && { color: '#fff' }]}>{o.label}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={s.toggle}>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.ink, false: C.line }} thumbColor="#fff" accessibilityLabel={label} {...({ activeThumbColor: '#fff' } as object)} />
      <T style={{ flex: 1, fontSize: 15 }}>{label}</T>
    </View>
  );
}

export function Button({ label, onPress, kind = 'line' }: { label: string; onPress: () => void; kind?: 'line' | 'solid' | 'text' }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.btn, kind === 'solid' && s.btnSolid, kind === 'text' && s.btnText, pressed && { opacity: 0.6 }]}>
      <T style={[s.btnLabel, kind === 'solid' && { color: '#fff' }, kind === 'text' && { textDecorationLine: 'underline' }]}>{label}</T>
    </Pressable>
  );
}

export function Fold({ title, children, open: initial = false }: { title: string; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <View>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" aria-expanded={open} style={s.fold}>
        <T style={s.foldTitle}>{title}</T>
        <T style={s.foldSign}>{open ? '−' : '+'}</T>
      </Pressable>
      {open ? <View style={{ gap: 14, paddingTop: 6, paddingBottom: 6 }}>{children}</View> : null}
    </View>
  );
}

export function MathSteps({ steps, d }: { steps: Step[]; d: Dict }) {
  return (
    <Fold title={d.ui.math}>
      {steps.map((x, i) => (
        <View key={i}>
          <T style={s.stepLabel}>{x.label}</T>
          <T style={s.stepExpr} selectable>
            {x.expr}
          </T>
        </View>
      ))}
    </Fold>
  );
}

export function CheckList({ checks, d, runName }: { checks: Check[]; d: Dict; runName: (c: Check) => string }) {
  if (!checks.length) return null;
  return (
    <View style={{ gap: 8 }}>
      {checks.map((c, i) => {
        const [title, fix] = d.checks[c.code](c.a ?? 0, c.b ?? 0, runName(c));
        const tone = c.level === 'bad' ? [C.badSoft, C.bad] : c.level === 'warn' ? [C.warnSoft, C.warn] : [C.panel, C.ink];
        return (
          <View key={i} style={[s.check, { backgroundColor: tone[0] }]}>
            <T style={{ fontWeight: '700', fontSize: 15.5, color: tone[1] }}>{title}</T>
            <T style={{ fontSize: 15, lineHeight: 21, marginTop: 2 }}>{fix}</T>
          </View>
        );
      })}
    </View>
  );
}

export function Picker({ label, value, options, onChange, search }: { label: string; value: string; options: { id: string; label: string; sub?: string }[]; onChange: (id: string) => void; search: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const list = options.filter((o) => plain(o.label).includes(plain(q)));
  const current = options.find((o) => o.id === value)?.label ?? '';
  const close = () => {
    setOpen(false);
    setQ('');
  };
  return (
    <View>
      <T style={s.label}>{label}</T>
      <Pressable style={[s.inputWrap, { justifyContent: 'space-between' }]} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${current}`}>
        <T style={{ fontSize: 17, fontWeight: '600' }}>{current}</T>
        <T style={{ fontSize: 13, color: C.muted }}>▾</T>
      </Pressable>
      <Modal visible={open} transparent animationType="none" onRequestClose={close}>
        <Pressable style={s.veil} onPress={close} accessibilityLabel="×">
          <Pressable style={s.sheet} onPress={() => {}}>
            <TextInput style={[s.input, s.search]} value={q} onChangeText={setQ} placeholder={search} placeholderTextColor={C.faint} autoFocus accessibilityLabel={search} />
            <ScrollView keyboardShouldPersistTaps="handled">
              {list.map((o) => (
                <Pressable
                  key={o.id}
                  accessibilityRole="button"
                  onPress={() => {
                    onChange(o.id);
                    close();
                  }}
                  style={[s.option, o.id === value && { backgroundColor: C.sun }]}
                >
                  <T style={{ fontSize: 17, fontWeight: o.id === value ? '700' : o.sub ? '600' : '400' }}>{o.label}</T>
                  {o.sub ? <T style={{ fontSize: 14, color: o.id === value ? C.ink : C.muted }}>{o.sub}</T> : null}
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export const s = StyleSheet.create({
  text: { fontFamily: FONT, color: C.ink, fontSize: 16 },
  cols: { flexDirection: 'row', gap: 44, alignItems: 'flex-start' },
  colL: { flex: 1.15, minWidth: 0, gap: 32 },
  colR: { flex: 1, minWidth: 0, gap: 20 },
  secHead: { flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'space-between', flexWrap: 'wrap' },
  secTitle: { fontSize: 23, fontWeight: '700', lineHeight: 28 },
  hint: { fontSize: 15, lineHeight: 21, color: C.muted, marginTop: 4, maxWidth: 560 },
  result: { backgroundColor: C.panel, borderRadius: 10, padding: 18, gap: 4 },
  resTitle: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  line: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, paddingVertical: 5 },
  lineLabel: { fontSize: 15.5, color: C.muted, flexShrink: 1 },
  lineValue: { fontSize: 17, fontWeight: '600', textAlign: 'right', fontVariant: ['tabular-nums'] },
  lineUnit: { fontSize: 14, fontWeight: '500', color: C.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 14 },
  field: { flexGrow: 1, flexBasis: 140, minWidth: 128, maxWidth: '100%' },
  label: { fontSize: 14, fontWeight: '600', color: C.muted, marginBottom: 5 },
  fieldHint: { fontSize: 13.5, lineHeight: 18, color: C.muted, marginTop: 5 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: C.line, borderRadius: 7, backgroundColor: '#fff', paddingHorizontal: 11, minHeight: 45 },
  input: { flex: 1, minWidth: 0, fontSize: 17, fontWeight: '600', color: C.ink, fontFamily: FONT, paddingVertical: 9, ...({ outlineStyle: 'none' } as object) },
  unit: { fontSize: 14.5, color: C.muted, marginLeft: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, minHeight: 42, justifyContent: 'center', borderRadius: 7, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#fff' },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipText: { fontSize: 15.5, fontWeight: '600' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  btn: { borderWidth: 1.5, borderColor: C.ink, borderRadius: 7, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', backgroundColor: '#fff' },
  btnSolid: { backgroundColor: C.ink },
  btnText: { borderColor: 'transparent', backgroundColor: 'transparent', paddingHorizontal: 0 },
  btnLabel: { fontSize: 15.5, fontWeight: '600' },
  fold: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, gap: 12 },
  foldTitle: { fontSize: 15.5, fontWeight: '600' },
  foldSign: { fontSize: 22, width: 22, textAlign: 'center' },
  stepLabel: { fontSize: 14.5, color: C.muted, lineHeight: 19 },
  stepExpr: { fontSize: 16, fontWeight: '600', lineHeight: 23, marginTop: 1 },
  check: { borderRadius: 9, paddingHorizontal: 15, paddingVertical: 12 },
  veil: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  sheet: { backgroundColor: '#fff', borderRadius: 12, width: '100%', maxWidth: 420, height: '80%', maxHeight: 620, overflow: 'hidden' },
  search: { flex: 0, borderBottomWidth: 1.5, borderBottomColor: C.line, paddingHorizontal: 16, minHeight: 54 },
  option: { paddingHorizontal: 16, minHeight: 46, justifyContent: 'center' },
});
