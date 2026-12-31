import React, { useMemo } from 'react';
import { GestureResponderEvent, Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import geo from '../data/geo.json';
import { COUNTRIES } from '../lib/geo';
import type { Region } from '../types';

const D = geo.dots as number[];
const spot = (isos: Set<string>) => {
  let on = '', off = '';
  for (let i = 0; i < D.length; i += 3) {
    const p = `M${D[i] + 0.5} ${D[i + 1] + 0.5}h.01`;
    if (D[i + 2] >= 0 && isos.has(geo.order[D[i + 2]])) on += p;
    else off += p;
  }
  for (const iso of isos) {
    const at = COUNTRIES[iso]?.at;
    if (at) on += `M${at[0] + 0.5} ${at[1] + 0.5}h.01`;
  }
  return { on, off };
};

const miller = (lat: number) => 1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * lat * Math.PI) / 180));
/** Where a place on Earth sits on the dot map. */
const at = (lat: number, lng: number) => ({ x: (lng + 180) / geo.step, y: (miller(geo.top) - miller(lat)) / ((geo.step * Math.PI) / 180) });
export interface MapPin { lat: number; lng: number; size: number; color: string }

/** The corners of each part of the world: west, south, east, north. */
const FRAME: Record<Region, [number, number, number, number]> = {
  africa: [-22, -36, 54, 38], asia: [58, -12, 150, 55], 'middle-east': [24, 11, 66, 44], europe: [-26, 34, 46, 71],
  'north-america': [-170, 8, -50, 74], 'south-america': [-86, -56, -32, 14], oceania: [108, -48, 180, 6],
};
/** One part of the world in dots. Countries in the news are black, the others fainter. */
export function RegionMap({ region, lit, width, height, middle }: { region: Region; lit: string[]; width: number; height: number; middle?: boolean }) {
  const { on, off, box } = useMemo(() => {
    const [w, s, e, n] = FRAME[region], a = at(n, w), b = at(s, e), set = new Set(lit);
    let on = '', off = '';
    for (let i = 0; i < D.length; i += 3) {
      const iso = D[i + 2] >= 0 ? geo.order[D[i + 2]] : undefined;
      if (!iso || COUNTRIES[iso]?.region !== region) continue;
      if (set.has(iso)) on += `M${D[i] + 0.5} ${D[i + 1] + 0.5}h.01`; else off += `M${D[i] + 0.5} ${D[i + 1] + 0.5}h.01`;
    }
    for (const iso of set) { const p = COUNTRIES[iso]?.region === region ? COUNTRIES[iso]?.at : undefined; if (p) on += `M${p[0] + 0.5} ${p[1] + 0.5}h.01`; }
    return { on, off, box: `${a.x} ${a.y} ${b.x - a.x} ${b.y - a.y}` };
  }, [region, lit.join()]);
  return (
    <Svg width={width} height={height} viewBox={box} preserveAspectRatio={middle ? 'xMidYMid meet' : 'xMaxYMid meet'}>
      <Path d={off} stroke="rgba(0,0,0,0.24)" strokeWidth={0.7} strokeLinecap="round" fill="none" />
      <Path d={on} stroke="#000000" strokeWidth={0.98} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** The world in dots. Countries in `lit` stand out. `pins` mark exact places. */
export function DotMap({ lit, width, color, dim, onCountry, pins }: { lit: string[]; width: number; color: string; dim: string; onCountry?: (iso: string) => void; pins?: MapPin[] }) {
  const key = lit.join();
  const { on, off } = useMemo(() => spot(new Set(lit)), [key]);
  const height = (width * geo.rows) / geo.cols;
  const map = (
    <Svg width={width} height={height} viewBox={`0 0 ${geo.cols} ${geo.rows}`}>
      <Path d={off} stroke={dim} strokeWidth={0.66} strokeLinecap="round" fill="none" />
      <Path d={on} stroke={color} strokeWidth={0.98} strokeLinecap="round" fill="none" />
      {pins?.map((p, i) => {
        const { x, y } = at(p.lat, p.lng);
        return <Circle key={i} cx={x} cy={y} r={p.size} fill={p.color} fillOpacity={0.82} stroke="#000000" strokeWidth={0.45} />;
      })}
    </Svg>
  );
  if (!onCountry) return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{map}</View>;
  const tap = (e: GestureResponderEvent) => {
    const x = (e.nativeEvent.locationX / width) * geo.cols, y = (e.nativeEvent.locationY / height) * geo.rows;
    let best = -1, near = 9;
    for (let i = 0; i < D.length; i += 3) {
      const d = (D[i] + 0.5 - x) ** 2 + (D[i + 1] + 0.5 - y) ** 2;
      if (d < near && D[i + 2] >= 0) { near = d; best = D[i + 2]; }
    }
    if (best >= 0) onCountry(geo.order[best]);
  };
  return <Pressable onPress={tap} accessibilityLabel="World map. Tap a part of the world, or use the list below.">{map}</Pressable>;
}
