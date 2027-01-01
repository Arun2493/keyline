import React, { useMemo } from 'react';
import { GestureResponderEvent, Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import maps from '../data/maps.json';
import { regionOf } from '../lib/geo';
import type { Region } from '../types';

interface Grid { cols: number; rows: number; dots: string }
interface Dot { x: number; y: number; of: string[] }
const opened = new Map<Grid, Dot[]>();
/**
 * The dots of a map. Every country has at least one, also the smallest: tools/build-geo.mjs refuses to make a map without that.
 * The file holds runs of dots: two signs for whose they are, and one for how many.
 */
const dotsOf = (m: Grid): Dot[] => {
  const known = opened.get(m);
  if (known) return known;
  const list: Dot[] = [];
  for (let i = 0, n = 0; i < m.dots.length; i += 3) {
    const who = parseInt(m.dots.slice(i, i + 2), 36), run = parseInt(m.dots[i + 2], 36);
    if (who) { const of = maps.order[who - 1].split('+'); for (let j = n; j < n + run; j++) list.push({ x: j % m.cols, y: Math.floor(j / m.cols), of }); }
    n += run;
  }
  opened.set(m, list);
  return list;
};
/** In the news, not in the news, and further away than what this map is about. */
const layers = (m: Grid, on: (d: Dot) => boolean, near: (d: Dot) => boolean) => {
  const out = { on: '', off: '', far: '' };
  for (const d of dotsOf(m)) out[on(d) ? 'on' : near(d) ? 'off' : 'far'] += `M${d.x + 0.5} ${d.y + 0.5}h.01`;
  return out;
};
const Dots = ({ d, color, size }: { d: string; color: string; size: number }) => (d ? <Path d={d} stroke={color} strokeWidth={size} strokeLinecap="round" fill="none" /> : null);

const W = maps.world;
/** The height of the world map for a width of 1. */
export const MAP_SHAPE = W.rows / W.cols;
/** Countries without a story on a coloured page. Lighter than those in the news, but never hard to see. */
export const QUIET = 'rgba(0,0,0,0.5)';
const FAR = 'rgba(0,0,0,0.13)';
const miller = (lat: number) => 1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * lat * Math.PI) / 180));
/** Where a place on Earth sits on the world map. */
const spot = (lat: number, lng: number) => ({ x: (lng + 180) / W.step, y: (miller(W.top) - miller(lat)) / ((W.step * Math.PI) / 180) });
/** `size` is in steps of 3.2 degrees. */
export interface MapPin { lat: number; lng: number; size: number; color: string }
const PIN = 3.2 / W.step;

/** Where on the map a finger or a mouse went down. Phones say it right away, browsers say where on the page it was. */
const spotOf = (e: GestureResponderEvent): { x: number; y: number } => {
  const n = e.nativeEvent as unknown as { locationX?: number; locationY?: number; clientX: number; clientY: number };
  if (typeof n.locationX === 'number') return { x: n.locationX, y: n.locationY! };
  const box = (e.currentTarget as unknown as { getBoundingClientRect: () => { left: number; top: number } }).getBoundingClientRect();
  return { x: n.clientX - box.left, y: n.clientY - box.top };
};
/** The country whose dot is closest to a tap, when there is one nearby. */
const nearest = (m: Grid, x: number, y: number, ok: (iso: string) => boolean = () => true): string | undefined => {
  let best: string | undefined, near = 16;
  for (const d of dotsOf(m)) {
    const far = (d.x + 0.5 - x) ** 2 + (d.y + 0.5 - y) ** 2, iso = far < near ? d.of.find(ok) : undefined;
    if (iso) { near = far; best = iso; }
  }
  return best;
};

/** One part of the world with all its countries. Those in the news are black. The land around it is faint. */
export function RegionMap({ region, lit, wrong, width, height, middle, onCountry }: { region: Region; lit: string[]; /** Countries that were tried in the map game and are not the right one. */ wrong?: string[]; width: number; height: number; middle?: boolean; onCountry?: (iso: string) => void }) {
  const m = maps.parts[region];
  const key = lit.join();
  const l = useMemo(() => {
    const set = new Set(lit), here = (iso: string) => regionOf(iso) === region;
    return layers(m, (d) => d.of.some((iso) => set.has(iso) && here(iso)), (d) => d.of.some(here));
  }, [region, key]);
  const missed = useMemo(() => (wrong?.length ? dotsOf(m).filter((d) => d.of.some((iso) => wrong.includes(iso))).map((d) => `M${d.x + 0.5} ${d.y + 0.5}h.01`).join('') : ''), [region, wrong?.join()]);
  const map = (
    <Svg width={width} height={height} viewBox={`0 0 ${m.cols} ${m.rows}`} preserveAspectRatio={middle ? 'xMidYMid meet' : 'xMaxYMid meet'}>
      <Dots d={l.far} color={FAR} size={0.8} />
      <Dots d={l.off} color={QUIET} size={0.8} />
      <Dots d={missed} color="#CB3427" size={0.98} />
      <Dots d={l.on} color="#000000" size={0.98} />
    </Svg>
  );
  if (!onCountry) return map;
  const step = Math.min(width / m.cols, height / m.rows), left = (width - step * m.cols) / (middle ? 2 : 1), top = (height - step * m.rows) / 2;
  const tap = (e: GestureResponderEvent) => {
    const { x, y } = spotOf(e), iso = nearest(m, (x - left) / step, (y - top) / step, (z) => regionOf(z) === region);
    if (iso) onCountry(iso);
  };
  return <Pressable onPress={tap} accessibilityLabel="Map. Tap a country for its news, or use the list below.">{map}</Pressable>;
}

/** The world in dots. Countries in `lit` stand out. With `only`, the other parts of the world step back. `pins` mark exact places. */
export function DotMap({ lit, width, color, dim, only, onCountry, pins, around }: { lit: string[]; width: number; color: string; dim: string; only?: Region[]; onCountry?: (iso: string) => void; pins?: MapPin[]; /** Shows only the part of the world around this place. */ around?: { lat: number; lng: number } }) {
  const key = lit.join(), parts = only?.join();
  const l = useMemo(() => {
    const set = new Set(lit), near = only?.length ? new Set(only) : undefined;
    return layers(W, (d) => d.of.some((iso) => set.has(iso)), (d) => !near || d.of.some((iso) => near.has(regionOf(iso)!)));
  }, [key, parts]);
  const height = width * MAP_SHAPE;
  // A third of the world, moved so that it never looks over the edge.
  const near = around && spot(around.lat, around.lng), cols = near ? W.cols / 3 : W.cols, rows = near ? W.rows / 3 : W.rows;
  const left = near ? Math.min(W.cols - cols, Math.max(0, near.x - cols / 2)) : 0, top = near ? Math.min(W.rows - rows, Math.max(0, near.y - rows / 2)) : 0;
  const map = (
    <Svg width={width} height={height} viewBox={`${left} ${top} ${cols} ${rows}`}>
      <Dots d={l.far} color={FAR} size={0.8} />
      <Dots d={l.off} color={dim} size={0.8} />
      <Dots d={l.on} color={color} size={0.98} />
      {pins?.map((p, i) => {
        const { x, y } = spot(p.lat, p.lng);
        return <Circle key={i} cx={x} cy={y} r={p.size * PIN} fill={p.color} fillOpacity={0.82} stroke="#000000" strokeWidth={0.45 * PIN} />;
      })}
    </Svg>
  );
  if (!onCountry) return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{map}</View>;
  const tap = (e: GestureResponderEvent) => {
    const { x, y } = spotOf(e), iso = nearest(W, (x / width) * W.cols, (y / height) * W.rows);
    if (iso) onCountry(iso);
  };
  return <Pressable onPress={tap} accessibilityLabel="World map. Tap a part of the world, or use the list below.">{map}</Pressable>;
}
