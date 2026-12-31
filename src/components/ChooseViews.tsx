import React, { useEffect, useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { REGIONS } from '../lib/geo';
import { TOPICS } from '../lib/topics';
import { flip, piecesOf, tagsOf, useStore, viewPickName, ViewPart, ViewPick, viewsFor } from '../store';
import { MARKER, REGION_COLOR, useTheme } from '../theme';
import { ART, GAP, PIC, Sign, Tile } from './Choose';
import { RegionMap } from './DotMap';
import { MAX_WIDTH, Sheet } from './Sheet';
import { Drawing } from './StoryArt';
import { Button, Option, Options, Press, tick, Txt } from './ui';

const PIECES = ['piece', 'pieces'] as const;
const pieces = (n: number) => `${n} ${PIECES[n === 1 ? 0 : 1]}`;
/** "The Hindu" stands under H. */
const order = (name: string) => name.replace(/^The /, '').toLowerCase();

/** Which editorials, or which magazines? By topic, by part of the world and by publication. Only what this edition has is on the list. */
export function ChooseViews({ part, open, onClose }: { part: ViewPart; open: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const { viewPicks, edition, outletsOff, set } = useStore();
  const room = Math.min(useWindowDimensions().width, MAX_WIDTH) - 40, third = Math.floor((room - 2 * GAP) / 3);
  // The page behind this sheet changes when the sheet closes, so every tap here is instant.
  const [picks, setPicks] = useState<ViewPick[]>(viewPicks[part]);
  useEffect(() => { if (open) setPicks(viewPicks[part]); }, [open, part]);
  const all = useMemo(() => (open ? piecesOf(part, edition, outletsOff) : []), [open, part, edition?.generatedAt, outletsOff]);
  const count = useMemo(() => {
    const m = new Map<ViewPick, number>();
    for (const o of all) for (const t of tagsOf(o)) m.set(t, (m.get(t) ?? 0) + 1);
    return m;
  }, [all]);
  // A choice from yesterday stays on the list, also when today has nothing for it. So it can always be taken away.
  const there = (p: ViewPick) => count.has(p) || picks.includes(p);
  const outlets = [...new Set([...count.keys(), ...picks])].filter((p) => p.startsWith('by:')).sort((a, b) => order(viewPickName(a)).localeCompare(order(viewPickName(b))));
  const topics = TOPICS.filter((t) => there(t.key)), regions = REGIONS.filter((r) => there(`at:${r.key}`));
  const mag = part === 'magazines', top = !picks.length, ink = top ? c.bg : c.ink;
  const n = open ? viewsFor(part, picks, edition, outletsOff).length : 0;
  const leave = () => {
    if ([...picks].sort().join('\n') !== [...viewPicks[part]].sort().join('\n')) set({ viewPicks: { ...viewPicks, [part]: picks } });
    onClose();
  };
  const head = (t: string) => <Txt size={19} lh={24} font="extra" tight accessibilityRole="header" style={{ paddingTop: 22, paddingBottom: 10 }}>{t}</Txt>;
  const tile = (p: ViewPick, color: string, width: number, art: React.ReactNode) => <Tile key={p} name={viewPickName(p)} count={count.get(p) ?? 0} unit={PIECES} on={picks.includes(p)} color={color} width={width} onPress={() => setPicks((l) => flip(l, p))}>{art}</Tile>;
  return (
    <Sheet open={open} onClose={leave} title={mag ? 'Which magazines?' : 'Which editorials?'} footer={<Button onPress={leave}>{n ? `Show ${pieces(n)}` : 'Save my choice'}</Button>}>
      <Txt size={16} lh={23} color={c.soft} style={{ paddingBottom: 14 }}>Tap as many as you like. Tap again to undo.</Txt>
      <Press role="checkbox" selected={top} label={`${mag ? 'All magazines' : 'All editorials'}, ${pieces(all.length)}`} onPress={() => { tick(); setPicks([]); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 13, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: top ? c.pen : c.surface }}>
        <Sign on={top} color={ink} back={top ? c.pen : c.surface} />
        <View style={{ flex: 1 }}>
          <Txt size={18} lh={23} font="extra" tight color={ink}>{mag ? 'All magazines' : 'All editorials'}</Txt>
          <Txt size={14.5} lh={20} font="medium" color={ink} style={{ opacity: 0.85 }}>A mix from everywhere, the newest first</Txt>
        </View>
      </Press>
      {topics.length ? head('Topics') : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
        {topics.map((t) => tile(t.key, MARKER[t.key], third, <Drawing art={ART[t.key]} marker={MARKER[t.key]} width={third} height={PIC} />))}
      </View>
      {regions.length ? head('Where it was written') : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
        {regions.map((r, i) => {
          // The longest name gets a row of its own when it would start one.
          const width = r.key === 'oceania' && i % 3 === 0 ? room : third;
          const lit = [...new Set(all.map((o) => o.country))];
          return tile(`at:${r.key}`, REGION_COLOR[r.key], width, <View style={{ height: PIC, alignItems: 'center', justifyContent: 'center' }}><RegionMap region={r.key} lit={lit} width={width - 26} height={PIC - 10} middle /></View>);
        })}
      </View>
      {outlets.length ? head(mag ? 'Magazines' : 'Newspapers and sites') : null}
      <Options>{outlets.map((p) => <Option key={p} on={picks.includes(p)} count={count.get(p) ?? 0} label={`${viewPickName(p)}, ${pieces(count.get(p) ?? 0)}`} onPress={() => setPicks((l) => flip(l, p))}>{viewPickName(p)}</Option>)}</Options>
    </Sheet>
  );
}
