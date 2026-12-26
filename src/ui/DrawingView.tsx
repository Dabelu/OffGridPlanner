import { ComponentRef, memo, useEffect, useMemo, useRef, useState } from 'react';
import { GestureResponderEvent, Modal, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import type { Drawing, Prim } from '../draw/sheet';
import type { Dict } from '../i18n';
import { Button, T } from './controls';
import { C } from './theme';

const Prims = memo(function Prims({ items }: { items: Prim[] }) {
  return (
    <>
      {items.map((p, i) =>
        p.k === 'path' ? (
          <Path key={i} d={p.d} fill={p.fill ?? 'none'} stroke={p.stroke ?? 'none'} strokeWidth={p.stroke ? p.w : 0} strokeDasharray={p.dash} strokeLinejoin="round" />
        ) : (
          <SvgText key={i} x={p.x} y={p.y} fontSize={p.size} fill={p.fill} textAnchor={p.anchor} fontWeight={p.bold ? '700' : '400'} fontFamily={Platform.OS === 'web' ? 'Arial, Helvetica, sans-serif' : undefined}>
            {p.s}
          </SvgText>
        ),
      )}
    </>
  );
});

/** Plano entero, sin gestos. */
export function Sheet({ drawing }: { drawing: Drawing }) {
  return (
    <View style={{ aspectRatio: drawing.w / drawing.h, width: '100%', backgroundColor: '#fff' }} accessibilityRole="image" accessibilityLabel={drawing.title}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${drawing.w} ${drawing.h}`}>
        <Prims items={drawing.items} />
      </Svg>
    </View>
  );
}

type Box = { x: number; y: number; k: number }; // k: píxeles por unidad

/** Visor a pantalla completa: arrastrar, rueda, pellizco y botones. */
export function Viewer({ drawing, onClose, onPdf, onSvg, d }: { drawing: Drawing; onClose: () => void; onPdf: () => void; onSvg: () => void; d: Dict }) {
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<Box | null>(null);
  const area = useRef<ComponentRef<typeof View>>(null);
  const st = useRef({ size, view: null as Box | null, start: null as null | { v: Box; x: number; y: number; dist: number }, off: { x: 0, y: 0 } });
  const fit = useMemo<Box | null>(() => {
    if (!size.w) return null;
    const k = Math.min(size.w / drawing.w, size.h / drawing.h) * 0.98;
    return { k, x: (drawing.w - size.w / k) / 2, y: (drawing.h - size.h / k) / 2 };
  }, [size, drawing]);
  const v = view ?? fit;
  st.current.view = v;
  st.current.size = size;
  const fitK = fit?.k ?? 1;

  const clamp = (b: Box): Box => {
    const { w, h } = st.current.size;
    const k = Math.min(fitK * 14, Math.max(fitK * 0.8, b.k));
    const lim = (p: number, total: number, seen: number) => Math.min(Math.max(p, Math.min(0, total - seen) - seen * 0.35), Math.max(0, total - seen) + seen * 0.35);
    return { k, x: lim(b.x, drawing.w, w / k), y: lim(b.y, drawing.h, h / k) };
  };
  const zoomAt = (f: number, px: number, py: number) => {
    const c = st.current.view;
    if (!c) return;
    const k = Math.min(fitK * 14, Math.max(fitK * 0.8, c.k * f));
    setView(clamp({ k, x: c.x + px / c.k - px / k, y: c.y + py / c.k - py / k }));
  };

  const pan = useMemo(() => {
    const read = (e: GestureResponderEvent) => {
      const t = e.nativeEvent.touches ?? [];
      if (t.length >= 2) return { x: (t[0].pageX + t[1].pageX) / 2, y: (t[0].pageY + t[1].pageY) / 2, dist: Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY) };
      const p = t[0] ?? e.nativeEvent;
      return { x: p.pageX, y: p.pageY, dist: 0 };
    };
    const begin = (e: GestureResponderEvent) => {
      if (st.current.view) st.current.start = { v: st.current.view, ...read(e) };
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: begin,
      onPanResponderMove: (e) => {
        const s0 = st.current.start;
        const now = read(e);
        // Al pasar de uno a dos dedos (o al revés) se empieza de nuevo para que no salte.
        if (!s0 || s0.dist > 0 !== now.dist > 0) return begin(e);
        const f = s0.dist > 0 ? now.dist / s0.dist : 1;
        const k = Math.min(fitK * 14, Math.max(fitK * 0.8, s0.v.k * f));
        const ox = s0.x - st.current.off.x;
        const oy = s0.y - st.current.off.y;
        setView(clamp({ k, x: s0.v.x + ox / s0.v.k - (ox + now.x - s0.x) / k, y: s0.v.y + oy / s0.v.k - (oy + now.y - s0.y) / k }));
      },
      onPanResponderTerminationRequest: () => false,
    });
  }, [drawing, fitK]);

  useEffect(() => setView(null), [drawing.id]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = area.current as unknown as HTMLElement | null;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX - r.left, e.clientY - r.top);
    };
    const key = (e: KeyboardEvent) => {
      const c = st.current.view;
      if (!c) return;
      const step = 60 / c.k;
      const move: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (e.key === '+' || e.key === '=') zoomAt(1.3, st.current.size.w / 2, st.current.size.h / 2);
      else if (e.key === '-') zoomAt(1 / 1.3, st.current.size.w / 2, st.current.size.h / 2);
      else if (e.key === '0') setView(null);
      else if (move[e.key]) setView(clamp({ ...c, x: c.x + move[e.key][0], y: c.y + move[e.key][1] }));
      else return;
      e.preventDefault();
    };
    el.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', key);
    };
  }, [fitK, drawing]);

  const mid = (f: number) => zoomAt(f, size.w / 2, size.h / 2);
  return (
    <Modal visible animationType="none" onRequestClose={onClose}>
      <View style={[st2.full, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={st2.bar}>
          <Button label={`‹ ${d.plans.back}`} onPress={onClose} kind="text" />
          <T style={st2.title} numberOfLines={1}>
            {drawing.title}
          </T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button label="PDF" onPress={onPdf} />
            <Button label="SVG" onPress={onSvg} />
          </View>
        </View>
        <View
          ref={area}
          style={[{ flex: 1, backgroundColor: '#E4E4DE', overflow: 'hidden' }, Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'grab', userSelect: 'none' } as object) : null]}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setSize({ w: width, h: height });
            area.current?.measureInWindow?.((x, y) => (st.current.off = { x, y }));
          }}
          {...pan.panHandlers}
          accessibilityRole="image"
          accessibilityLabel={`${drawing.title}. ${d.plans.gesture}`}
        >
          {v && size.w ? (
            <Svg width={size.w} height={size.h} viewBox={`${v.x} ${v.y} ${size.w / v.k} ${size.h / v.k}`} pointerEvents="none">
              <Path d={`M0 0H${drawing.w}V${drawing.h}H0Z`} fill="#fff" />
              <Prims items={drawing.items} />
            </Svg>
          ) : null}
        </View>
        <View style={st2.zoom} pointerEvents="box-none">
          {([['−', () => mid(1 / 1.5), d.plans.zoomOut], ['+', () => mid(1.5), d.plans.zoomIn]] as const).map(([l, f, a]) => (
            <Pressable key={l} onPress={f} accessibilityRole="button" accessibilityLabel={a} style={st2.zbtn}>
              <T style={{ fontSize: 24, fontWeight: '600', lineHeight: 28 }}>{l}</T>
            </Pressable>
          ))}
          <Pressable onPress={() => setView(null)} accessibilityRole="button" style={[st2.zbtn, { width: 'auto', paddingHorizontal: 14 }]}>
            <T style={{ fontSize: 15, fontWeight: '600' }}>{d.plans.fit}</T>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const st2 = StyleSheet.create({
  full: { flex: 1, backgroundColor: '#fff' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  title: { flex: 1, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  zoom: { position: 'absolute', bottom: 22, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8 },
  zbtn: { width: 48, height: 48, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
});
