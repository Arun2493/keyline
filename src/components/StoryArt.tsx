import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';
import { allOf } from '../lib/all';
import { regionOf } from '../lib/geo';
import { DRAWINGS, guessScene } from '../lib/scenes';
import { hash } from '../lib/text';
import { useStore } from '../store';
import { MARKER } from '../theme';
import type { Edition, Scene, Show, Story } from '../types';
import { PlaceMap } from './DotMap';

const INK = '#000000';
/** `m` is the marker colour of the topic, `p` the same colour mixed with white. */
type Tone = { m: string; p: string };
/** A colour with this share of white in it. */
export const blend = (hex: string, white: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - white) + 255 * white).toString(16).padStart(2, '0')).join('')}`;
export const paler = (hex: string) => blend(hex, 0.64);
const range = (n: number, from = 0) => Array.from({ length: n }, (_, i) => i + from);

// ---- Film ----
const Audience = ({ m }: { m: string }) => (
  <G>
    {range(15, -2).map((i) => <G key={`b${i}`}><Rect x={i * 42 - 32} y={184} width={40} height={60} rx={15} fill={INK} stroke={m} strokeWidth={3} /><Circle cx={i * 42 - 12} cy={172} r={15} fill={INK} stroke={m} strokeWidth={3} /></G>)}
    {range(13, -2).map((i) => <G key={`f${i}`}><Rect x={i * 46 - 8} y={212} width={44} height={60} rx={17} fill={INK} stroke={m} strokeWidth={3} /><Circle cx={i * 46 + 14} cy={199} r={17} fill={INK} stroke={m} strokeWidth={3} /></G>)}
  </G>
);
const Screen = ({ m, p }: Tone) => (
  <>
    <Rect x={62} y={18} width={276} height={122} fill={p} />
    <Circle cx={248} cy={72} r={38} fill={m} />
    <Path d="M62 140V104H84V82H108V112H120V64H132V52H138V64H150V96H168V76H196V118H210V98H238V108H254V88H262V70H268V88H282V116H298V92H322V104H338V140Z" fill={INK} />
    <Path d="M92 92h6v8h-6zM126 76h6v8h-6zM138 90h6v8h-6zM176 86h6v8h-6zM184 102h6v8h-6zM218 108h6v8h-6zM266 98h6v8h-6zM306 102h6v8h-6z" fill={p} />
    <Audience m={m} />
  </>
);
const Clapper = ({ m, p }: Tone) => (
  <G transform="rotate(-6 200 120)">
    <Rect x={104} y={92} width={196} height={112} rx={5} fill={INK} />
    <Rect x={122} y={134} width={102} height={9} fill={p} />
    <Rect x={122} y={155} width={66} height={9} fill={p} />
    <Rect x={122} y={176} width={84} height={9} fill={p} />
    <Path d="M246 140L280 160L246 180Z" fill={m} />
    {range(4).map((i) => <Path key={i} d={`M${120 + i * 48} 92h24l-14 26h-24Z`} fill={p} />)}
    <G transform="rotate(-15 108 88)">
      <Rect x={104} y={62} width={196} height={26} rx={4} fill={INK} />
      {range(4).map((i) => <Path key={i} d={`M${112 + i * 48} 62h24l14 26h-24Z`} fill={p} />)}
    </G>
  </G>
);
const Reel = ({ m, p }: Tone) => (
  <>
    <G transform="rotate(-9 200 110)">
      <Rect x={-60} y={118} width={540} height={88} fill={INK} />
      {range(20).map((i) => <G key={i}><Rect x={-52 + i * 27} y={125} width={13} height={9} rx={2} fill={m} /><Rect x={-52 + i * 27} y={190} width={13} height={9} rx={2} fill={m} /></G>)}
      {range(6).map((i) => <Rect key={i} x={-46 + i * 92} y={142} width={78} height={40} fill={p} />)}
    </G>
    <Circle cx={130} cy={92} r={74} fill={INK} stroke={m} strokeWidth={5} />
    {range(5).map((i) => <Circle key={i} cx={130 + 42 * Math.sin((i * 2 * Math.PI) / 5)} cy={92 - 42 * Math.cos((i * 2 * Math.PI) / 5)} r={17} fill={m} />)}
    <Circle cx={130} cy={92} r={8} fill={m} />
  </>
);
const star = (x: number, y: number, r: number) => range(10).map((i) => { const q = i % 2 ? r * 0.42 : r, a = (i * Math.PI) / 5; return `${(x + q * Math.sin(a)).toFixed(1)},${(y - q * Math.cos(a)).toFixed(1)}`; }).join(' ');
const TICKET = 'M96 66H304V94A17 17 0 0 0 304 128V156H96V128A17 17 0 0 0 96 94Z';
const Tickets = ({ m, p }: Tone) => (
  <>
    <G transform="rotate(24 200 110)"><Path d={TICKET} fill={p} /></G>
    <G transform="rotate(-9 200 110)">
      <Path d={TICKET} fill={INK} stroke={m} strokeWidth={5} />
      <Polygon points={star(158, 113, 27)} fill={m} />
      {range(7).map((i) => <Rect key={i} x={216} y={74 + i * 12} width={4} height={7} fill={m} />)}
      <Rect x={236} y={92} width={42} height={9} fill={p} /><Rect x={236} y={110} width={42} height={9} fill={p} /><Rect x={236} y={128} width={24} height={9} fill={p} />
    </G>
  </>
);

// ---- Series ----
const Television = ({ m, p }: Tone) => (
  <>
    <Rect x={108} y={24} width={196} height={126} rx={12} fill={INK} />
    <Rect x={120} y={36} width={172} height={102} rx={4} fill={p} />
    <Path d="M190 62L232 87L190 112Z" fill={INK} />
    <Path d="M152 150L140 172M260 150L272 172" stroke={INK} strokeWidth={8} strokeLinecap="round" />
    <Rect x={-120} y={172} width={640} height={70} fill={INK} />
    {range(5, -1).map((i) => <Rect key={i} x={26 + i * 122} y={186} width={104} height={50} fill="none" stroke={m} strokeWidth={3} />)}
    <Path d="M352 172V96" stroke={INK} strokeWidth={7} /><Path d="M326 98L338 54H366L378 98Z" fill={p} />
    <Path d="M46 172C40 140 26 128 14 122M46 172C46 136 46 118 42 98M46 172C52 140 64 128 78 122" stroke={INK} strokeWidth={8} strokeLinecap="round" fill="none" />
  </>
);
const Episodes = ({ m, p }: Tone) => (
  <>
    {range(6, -1).map((i) => <G key={i}><Rect x={-38 + i * 122} y={52} width={108} height={82} rx={6} fill={i === 1 ? INK : p} /><Rect x={-38 + i * 122} y={148} width={108} height={8} fill={p} /></G>)}
    <Rect x={-160} y={148} width={108} height={8} fill={INK} /><Rect x={-38} y={148} width={108} height={8} fill={INK} /><Rect x={84} y={148} width={46} height={8} fill={INK} />
    <Path d="M124 72L160 93L124 114Z" fill={m} />
    <Circle cx={292} cy={76} r={11} fill={m} /><Path d="M206 134V118L234 92L258 116L276 102L314 134Z" fill={m} />
    <Path d="M354 134V96H372V80H384V134Z" fill={m} /><Circle cx={344} cy={74} r={9} fill={m} />
    <Path d="M0 78L30 93L0 108Z" fill={m} />
  </>
);

// ---- Music ----
const Vinyl = ({ m, p }: Tone) => (
  <>
    <Circle cx={172} cy={112} r={96} fill={INK} />
    {[84, 74, 64, 54, 44].map((r) => <Circle key={r} cx={172} cy={112} r={r} fill="none" stroke={m} strokeWidth={1.6} />)}
    <Circle cx={172} cy={112} r={31} fill={p} /><Circle cx={172} cy={112} r={5} fill={INK} />
    <Path d="M326 34L306 128L248 158" stroke={INK} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" fill="none" />
    <Circle cx={326} cy={34} r={19} fill={INK} /><Circle cx={326} cy={34} r={7} fill={m} />
  </>
);
const HEIGHTS = [22, 36, 26, 48, 30, 58, 44, 86, 120, 74, 148, 104, 162, 128, 88, 140, 70, 112, 52, 92, 64, 38, 54, 26, 46, 30, 40, 22];
const Waves = ({ p }: Tone) => <>{HEIGHTS.map((h, i) => <Rect key={i} x={-74 + i * 20} y={110 - h / 2} width={11} height={h} rx={5.5} fill={i < 15 ? INK : p} />)}</>;
const Microphone = ({ m, p }: Tone) => (
  <>
    {[78, 108, 138].map((r) => <Circle key={r} cx={236} cy={78} r={r} fill="none" stroke={p} strokeWidth={13} />)}
    <G transform="rotate(38 236 78)">
      <Path d="M214 118H258L250 268H222Z" fill={INK} />
      <Rect x={206} y={102} width={60} height={18} rx={4} fill={INK} stroke={m} strokeWidth={3} />
      <Rect x={198} y={24} width={76} height={82} rx={38} fill={INK} />
      <Path d="M206 50H266M200 66H272M206 82H266M220 32V100M236 28V104M252 32V100" stroke={m} strokeWidth={2.4} />
    </G>
  </>
);

// ---- Games ----
const Gamepad = ({ m, p }: Tone) => (
  <>
    <Path d="M200 60C200 30 236 40 236 10V-10" stroke={INK} strokeWidth={6} fill="none" />
    <Path d="M122 58H278C330 58 352 108 358 158C361 192 326 200 306 176L280 144H120L94 176C74 200 39 192 42 158C48 108 70 58 122 58Z" fill={INK} />
    <Path d="M114 78h18v18h18v18h-18v18h-18v-18h-18v-18h18z" fill={p} />
    <Circle cx={278} cy={84} r={10} fill={m} /><Circle cx={300} cy={105} r={10} fill={p} /><Circle cx={256} cy={105} r={10} fill={p} /><Circle cx={278} cy={126} r={10} fill={p} />
    <Rect x={178} y={94} width={18} height={8} rx={4} fill={m} /><Rect x={204} y={94} width={18} height={8} rx={4} fill={m} />
  </>
);
const HEART = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
const Hearts = ({ p }: Tone) => (
  <>{range(3).map((n) => <G key={n}>{HEART.flatMap((row, y) => [...row].map((v, x) => (v === '1' ? <Rect key={`${x}-${y}`} x={34 + n * 121 + x * 13} y={70 + y * 13} width={13.4} height={13.4} fill={n < 2 ? INK : p} /> : null)))}</G>)}</>
);

// ---- Stage and people ----
const Curtain = ({ m, p }: Tone) => (
  <>
    <Path d="M200 -20L286 196H114Z" fill={p} /><Ellipse cx={200} cy={196} rx={92} ry={18} fill="#FFFFFF" />
    <Path d="M200 196V92" stroke={INK} strokeWidth={6} /><Rect x={189} y={62} width={22} height={38} rx={11} fill={INK} /><Path d="M178 196H222" stroke={INK} strokeWidth={8} strokeLinecap="round" />
    <Path d="M-120 0H112C108 70 88 128 44 156C54 180 58 204 60 230H-120Z" fill={INK} /><Path d="M520 0H288C292 70 312 128 356 156C346 180 342 204 340 230H520Z" fill={INK} />
    {[24, 52, 80].map((x) => <G key={x}><Path d={`M${x} 20C${x} 80 ${x * 0.62} 118 ${x * 0.42} 150`} stroke={m} strokeWidth={2.5} fill="none" /><Path d={`M${400 - x} 20C${400 - x} 80 ${400 - x * 0.62} 118 ${400 - x * 0.42} 150`} stroke={m} strokeWidth={2.5} fill="none" /></G>)}
    {range(13, -2).map((i) => <Path key={i} d={`M${i * 50 - 25} -4H${i * 50 + 25}V10A25 22 0 0 1 ${i * 50 - 25} 10Z`} fill={INK} stroke={m} strokeWidth={2.5} />)}
  </>
);
const Star = ({ m, p }: Tone) => (
  <>
    <Path d="M-20 240L150 -30H232L60 240Z" fill={p} /><Path d="M420 240L250 -30H168L340 240Z" fill={p} />
    <Polygon points={star(200, 88, 72)} fill={INK} />
    <Audience m={m} />
  </>
);

/** "stars" stands for the people of film and music. "people" is the drawing of a family. */
const ART: Record<Exclude<Show, 'people'> | 'stars', ((t: Tone) => React.ReactElement)[]> = {
  film: [Screen, Clapper, Reel, Tickets], series: [Television, Episodes], music: [Vinyl, Waves, Microphone], games: [Gamepad, Hearts], stage: [Curtain], stars: [Star],
};

/** These read from left to right, so they are never mirrored. */
const ONE_WAY = new Set<Scene>(['vote', 'market', 'paper', 'book']);
const scenes = new WeakMap<Story, Scene>();
/** What the drawing shows: what the newsroom chose, or else the best guess from the words. */
function sceneOf(s: Story): Scene {
  let x = scenes.get(s);
  if (!x) scenes.set(s, (x = s.scene && DRAWINGS[s.scene] ? s.scene : guessScene(s.headline, s.summary, s.topic)));
  return x;
}
export const kindOf = (s: Story) => s.show ?? sceneOf(s);

/** What rocks, flies or rolls. The other drawings only settle into their place. */
export const SWAYS = new Set<string>(['ship', 'sea', 'flood', 'plane', 'wind', 'storm', 'animal', 'forest', 'football', 'cricket', 'race', 'car', 'bus', 'space', 'quake']);
/** One drawing, cut to any size. `n` picks another one of the same kind, or turns it around. `chalk` draws in white on a dark field. */
export function Drawing({ art, marker, width, height, n = 0, chalk }: { art: Scene | Show | 'stars'; marker: string; width: number; height: number; n?: number; chalk?: boolean }) {
  const tones = chalk ? { k: '#FFFFFF', m: marker, p: blend(marker, 0.44), w: MARKER.world } : { k: INK, m: marker, p: paler(marker), w: '#FFFFFF' };
  const show = art in ART ? ART[art as 'film'] : undefined, Art = show?.[n % show.length], scene = art as Scene;
  // The drawing always fills the height. On a wide field, more of its sides shows.
  return (
    <View style={{ width, height, backgroundColor: marker, overflow: 'hidden' }}>
      {width > 9 && height > 9 ? (
        <Svg width={width} height={height} viewBox="0 0 400 220" preserveAspectRatio={width / height > 400 / 220 ? 'xMidYMid meet' : 'xMidYMid slice'}>
          {Art ? <Art m={marker} p={paler(marker)} /> : DRAWINGS[scene] ? (
            <G transform={n % 2 && !ONE_WAY.has(scene) ? 'translate(400 0) scale(-1 1)' : undefined}>
              {DRAWINGS[scene].map(([tone, d, line], i) => (line ? <Path key={i} d={d} fill="none" stroke={tones[tone]} strokeWidth={line} strokeLinecap="round" strokeLinejoin="round" /> : <Path key={i} d={d} fill={tones[tone]} />))}
            </G>
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
}

/** Stories of the same kind take turns, so the same drawing does not come twice in a row. */
const turns = new WeakMap<Edition, Map<string, number>>();
function turn(edition: Edition | null | undefined, s: Story): number {
  if (!edition) return 0;
  let map = turns.get(edition);
  if (!map) {
    const seen = new Map<string, number>();
    map = new Map(allOf(edition).map((x) => { const k = kindOf(x), n = seen.get(k) ?? 0; seen.set(k, n + 1); return [x.id, n] as const; }));
    turns.set(edition, map);
  }
  return map.get(s.id) ?? parseInt(hash(`${s.id}${kindOf(s)}`).slice(-3), 36);
}

/** Stands in when no photo fits a story: a drawing of what the story is about. */
/** With `map` it shows where it happened, for a place where the same drawing stands already. */
export function StoryArt({ story: s, width, height, map }: { story: Story; width: number; height: number; map?: boolean }) {
  const edition = useStore((x) => x.edition), kind = kindOf(s), marker = MARKER[s.topic], lit = s.countries.filter((iso) => regionOf(iso)).slice(0, 2);
  // A globe says nothing about a story. The part of the world where it happened does.
  if ((kind === 'world' || map) && lit.length && s.show !== 'people') return <View style={{ width, height, backgroundColor: marker, overflow: 'hidden' }}>{width > 9 && height > 9 ? <PlaceMap lit={lit} width={width} height={height} ink={INK} dim="rgba(0,0,0,0.3)" far="rgba(0,0,0,0.12)" /> : null}</View>;
  return <Drawing art={s.show === 'people' ? 'stars' : kindOf(s)} marker={MARKER[s.topic]} width={width} height={height} n={turn(edition, s)} />;
}
