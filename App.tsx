import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { num as n, setDecimal } from './src/calc/format';
import { Project, defaultProject } from './src/calc/model';
import { Check, computePlan } from './src/calc/plan';
import { DICTS, LANGS, Lang, deviceLang } from './src/i18n';
import { loadAll, merge, saveLang, saveProject } from './src/store';
import { Button, CheckList, T, TextField } from './src/ui/controls';
import { Icon } from './src/ui/icons';
import { Build } from './src/ui/screens/Build';
import { Gear } from './src/ui/screens/Gear';
import { Loads } from './src/ui/screens/Loads';
import { Plans } from './src/ui/screens/Plans';
import { Sun } from './src/ui/screens/Sun';
import { TABS, Tab, WHERE } from './src/ui/screens/types';
import { Wiring } from './src/ui/screens/Wiring';
import { C, WIDE } from './src/ui/theme';

const SCREENS = { loads: Loads, sun: Sun, gear: Gear, wiring: Wiring, plans: Plans, build: Build };

function Main() {
  const [lang, setLang] = useState<Lang>(deviceLang);
  const d = DICTS[lang];
  setDecimal(d.decimal);
  const [p, setP] = useState<Project>(() => defaultProject(d.defaults));
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('loads');
  const [showChecks, setShowChecks] = useState(false);
  const [ask, setAsk] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;

  useEffect(() => {
    loadAll().then(({ project, lang: l }) => {
      const use = l ?? lang;
      setLang(use);
      setP(merge(defaultProject(DICTS[use].defaults), project));
      setReady(true);
    });
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => saveProject(p), 300);
    return () => clearTimeout(t);
  }, [p, ready]);

  const r = useMemo(() => computePlan(p), [p]);
  const runName = (c: Check) => (!c.seg ? '' : c.seg === 'trunk' && !p.inverter.separate ? d.wiring.trunkHybrid : d.wiring.seg[c.seg]);
  const bad = r.checks.filter((c) => c.level === 'bad').length;
  const warn = r.checks.filter((c) => c.level === 'warn').length;
  const go = (t: Tab) => {
    setTab(t);
    setShowChecks(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const changeLang = (l: Lang) => {
    if (l === lang) return;
    // Los nombres del ejemplo que no se han tocado pasan al otro idioma.
    const from = Object.values(d.defaults);
    const to = Object.values(DICTS[l].defaults);
    const tr = (s: string) => (from.includes(s) ? to[from.indexOf(s)] : s);
    setP((q) => ({ ...q, name: tr(q.name), loads: q.loads.map((x) => ({ ...x, name: tr(x.name) })) }));
    setLang(l);
    saveLang(l);
  };

  const stats: { tab: Tab; k: string; v: string; u: string; sub: string }[] = [
    { tab: 'loads', k: d.sum.use, v: n(r.Eday, 2), u: d.sum.perDay, sub: d.sum.peak(`${n(r.Psim, 4)} W`) },
    { tab: 'gear', k: d.sum.battery, v: n(r.Cinst), u: 'kWh', sub: d.sum.days(n(r.autonomy, 2)) },
    { tab: 'sun', k: d.sum.panels, v: `${r.n} × ${n(p.panel.W)}`, u: 'W', sub: d.sum.worst(d.monthsFull[r.worst]) },
    { tab: 'gear', k: d.sum.inverter, v: n(p.inverter.W / 1000), u: 'kW', sub: p.inverter.name },
  ];
  const Screen = SCREENS[tab];
  const pill = bad ? d.ui.bad(bad) : warn ? d.ui.warn(warn) : d.ui.allGood;
  const Pill = (
    <Pressable onPress={() => setShowChecks(!showChecks)} accessibilityRole="button" aria-expanded={showChecks} style={[x.pill, { backgroundColor: bad ? C.bad : warn ? C.ink : C.ok }]}>
      <T style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>{pill}</T>
    </Pressable>
  );
  const Langs = (
    <View style={{ flexDirection: 'row' }}>
      {LANGS.map((l) => (
        <Pressable key={l} onPress={() => changeLang(l)} accessibilityRole="button" accessibilityLabel={DICTS[l].lang} accessibilityState={{ selected: l === lang }} style={x.lang}>
          <T style={{ fontSize: 15, fontWeight: l === lang ? '700' : '500', textDecorationLine: l === lang ? 'underline' : 'none' }}>{l.toUpperCase()}</T>
        </Pressable>
      ))}
    </View>
  );
  const dot = (t: Tab) => {
    const own = r.checks.filter((c) => WHERE[c.code] === t);
    return own.some((c) => c.level === 'bad') ? C.bad : own.some((c) => c.level === 'warn') ? C.warn : null;
  };
  const Nav = TABS.map((t) => {
    const on = t === tab;
    const mark = dot(t);
    return (
      <Pressable key={t} onPress={() => go(t)} accessibilityRole="tab" aria-selected={on} accessibilityLabel={d.tabs[t]} style={[wide ? x.navW : x.navN, on && (wide ? { backgroundColor: C.ink } : null)]}>
        <View>
          <Icon name={t} size={wide ? 23 : 23} color={on && wide ? C.sun : C.ink} />
          {mark ? <View style={[x.dot, { backgroundColor: mark, borderColor: on && wide ? C.ink : wide ? C.sun : '#fff' }]} /> : null}
        </View>
        <T style={wide ? { fontSize: 17, fontWeight: '600', color: on ? '#fff' : C.ink } : { fontSize: 12.5, fontWeight: on ? '700' : '500' }}>{d.tabs[t]}</T>
        {!wide && on ? <View style={x.under} /> : null}
      </Pressable>
    );
  });

  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', backgroundColor: C.bg }}>
      <StatusBar style="dark" />
      {wide ? (
        <View style={[x.rail, { paddingTop: insets.top + 24 }]}>
          <T style={{ fontSize: 24, fontWeight: '700', lineHeight: 27, paddingHorizontal: 12 }}>{d.appName}</T>
          <T style={{ fontSize: 14.5, paddingHorizontal: 12, marginTop: 3, marginBottom: 22, lineHeight: 19 }}>{d.tagline}</T>
          <View accessibilityRole="tablist" style={{ gap: 3 }}>
            {Nav}
          </View>
          <View style={{ flex: 1 }} />
          <View style={{ paddingHorizontal: 4 }}>{Langs}</View>
        </View>
      ) : null}
      <KeyboardAvoidingView style={{ flex: 1, minWidth: 0 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
          <View style={[x.top, !wide && { backgroundColor: C.sun, paddingTop: insets.top + 10, paddingHorizontal: 16 }]}>
            {!wide ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <T style={{ fontSize: 20, fontWeight: '700', flex: 1 }} numberOfLines={1}>
                  {d.appName}
                </T>
                {Pill}
                {Langs}
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
              {stats.map((q, i) => (
                <Pressable key={i} onPress={() => go(q.tab)} accessibilityRole="button" style={{ width: wide ? '25%' : '50%', paddingRight: 10 }}>
                  <T style={{ fontSize: 14.5, fontWeight: '600', color: wide ? C.muted : C.ink }}>{q.k}</T>
                  <T style={{ fontSize: wide ? 31 : 25, fontWeight: '700', lineHeight: wide ? 36 : 30, fontVariant: ['tabular-nums'] }} numberOfLines={1}>
                    {q.v}
                    <T style={{ fontSize: 16, fontWeight: '600' }}> {q.u}</T>
                  </T>
                  <T style={{ fontSize: 14, lineHeight: 18, color: wide ? C.muted : C.ink }} numberOfLines={1}>
                    {q.sub}
                  </T>
                </Pressable>
              ))}
            </View>
            {wide ? <View style={{ marginTop: 14 }}>{Pill}</View> : null}
            {showChecks ? (
              <View style={{ marginTop: 12 }}>
                {r.checks.length ? <CheckList checks={r.checks} d={d} runName={runName} /> : null}
              </View>
            ) : null}
          </View>
          <View style={[x.body, { paddingHorizontal: wide ? 40 : 16 }]}>
            <Screen p={p} r={r} d={d} update={setP} runName={runName} checks={r.checks.filter((c) => WHERE[c.code] === tab)} />
            <View style={x.foot}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end' }}>
                <View style={{ width: 280, maxWidth: '100%' }}>
                  <TextField label={d.ui.project} value={p.name} onChange={(name) => setP((q) => ({ ...q, name }))} />
                </View>
                {ask ? (
                  <View style={{ gap: 8 }}>
                    <T style={{ fontWeight: '600' }}>{d.ui.resetAsk}</T>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <Button
                        kind="solid"
                        label={d.ui.yes}
                        onPress={() => {
                          setP(defaultProject(d.defaults));
                          setAsk(false);
                          go('loads');
                        }}
                      />
                      <Button label={d.ui.no} onPress={() => setAsk(false)} />
                    </View>
                  </View>
                ) : (
                  <Button kind="text" label={d.ui.reset} onPress={() => setAsk(true)} />
                )}
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {!wide ? (
        <View style={[x.tabs, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
          {Nav}
        </View>
      ) : null}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

const x = StyleSheet.create({
  rail: { width: 218, backgroundColor: C.sun, paddingHorizontal: 12, paddingBottom: 18 },
  navW: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 12, minHeight: 48, borderRadius: 8 },
  navN: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 58, paddingTop: 4 },
  under: { position: 'absolute', top: 0, left: 8, right: 8, height: 4, backgroundColor: C.sunDeep, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  dot: { position: 'absolute', top: -3, right: -5, width: 11, height: 11, borderRadius: 6, borderWidth: 1.5 },
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line },
  top: { paddingHorizontal: 40, paddingTop: 26, paddingBottom: 16 },
  pill: { alignSelf: 'flex-start', borderRadius: 7, paddingHorizontal: 13, minHeight: 38, justifyContent: 'center' },
  lang: { minWidth: 44, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  body: { width: '100%', maxWidth: 1240, paddingTop: 20, paddingBottom: 40, flexGrow: 1 },
  foot: { marginTop: 44, paddingTop: 20, borderTopWidth: 1, borderTopColor: C.line },
});
