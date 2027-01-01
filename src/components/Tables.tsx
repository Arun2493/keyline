import React, { useMemo } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { homeOf, phoneLand, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { League } from '../types';
import { ago } from '../lib/time';
import { fit, textWidth } from '../lib/fit';
import { tongue, tr } from '../lib/lang';
import { colsFor, Group, groupsOf, groupTitle, HEAD, inOrder, mainCol } from '../lib/tables';
import { teamFlag } from '../lib/sections';
import { PAGE_FOOT, PAGE_HEAD, PageFoot, PageHead } from './Page';
import { MAX_WIDTH } from './Sheet';
import { ACROSS, along, Press, Swatch, tick, Txt } from './ui';

const ROW = 37, TOP = 40, CHIPS = 60;

/** Place, team and the numbers. The number that decides the order is bold. */
export function Table({ t, rows, title }: { t: League; rows?: number; /** "Eastern Conference" above each half, and nothing above a league that is one table. */ title?: string }) {
  const { c, k } = useTheme(), roomy = Math.min(useWindowDimensions().width, MAX_WIDTH) - 40 >= 400 * k, full = Math.min(useWindowDimensions().width, MAX_WIDTH) - 40, cols = colsFor(t, roomy), main = mainCol(t);
  const list = rows ? t.rows.slice(0, rows) : t.rows, flags = t.sport !== 'football' && t.rows.filter((r) => teamFlag(r.team)).length > t.rows.length * 0.7;
  // Each column is as wide as what stands in it, and the names get the rest.
  const widths = useMemo(() => new Map(cols.map((i) => [i, Math.ceil(Math.max(textWidth(tr(HEAD[t.cols[i]] ?? t.cols[i]), 13 * k, 'regular'), ...t.rows.map((r) => textWidth(r.vals[i], 16 * k, t.cols[i] === main ? 'extra' : 'regular')))) + 15])), [t, k, roomy, tongue()]), width = (i: number) => widths.get(i)!;
  const room = full - 27 * k - cols.reduce((n, i) => n + width(i), 0) - 4;
  return (
    <View>
      <View style={{ height: TOP * k, flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: c.ink }}>
        <View style={{ flex: 1, flexDirection: 'row' }}>{title ? <Swatch color={MARKER.sport} size={14}>{title}</Swatch> : null}</View>
        {cols.map((i) => <Txt key={i} size={13} lh={18} color={c.soft} numberOfLines={1} style={{ width: width(i), textAlign: 'right' }}>{HEAD[t.cols[i]] ?? t.cols[i]}</Txt>)}
      </View>
      {list.map((r, n) => (
        <View key={`${r.team} ${n}`} accessible accessibilityLabel={`${r.pos}. ${tr(r.team)}, ${cols.map((i) => `${tr(HEAD[t.cols[i]] ?? t.cols[i])} ${r.vals[i]}`).join(', ')}`} style={{ height: ROW * k, flexDirection: 'row', alignItems: 'center', borderBottomWidth: n === list.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
          <Txt asIs size={15} lh={20} color={c.soft} style={{ width: 27 * k }}>{String(r.pos)}</Txt>
          {flags ? <Txt asIs size={16} lh={22} style={{ width: 27 * k }}>{teamFlag(r.team)}</Txt> : null}
          <Txt size={fit([16.5, 15.5, 14.5, 13.5], (x) => textWidth(tr(r.team), x * k, n < 1 ? 'bold' : 'medium'), room - (flags ? 27 * k : 0))} lh={22} font={n < 1 ? 'bold' : 'medium'} numberOfLines={1} style={{ flex: 1 }}>{r.team}</Txt>
          {cols.map((i) => <Txt asIs key={i} size={16} lh={22} font={t.cols[i] === main ? 'extra' : 'regular'} color={t.cols[i] === main ? c.ink : c.soft} numberOfLines={1} style={{ width: width(i), textAlign: 'right' }}>{r.vals[i]}</Txt>)}
        </View>
      ))}
    </View>
  );
}
/** All leagues in the order of the reader's country, with the one that was last chosen in front. */
export function useLeagues(): { groups: Group[]; now?: Group; pick: (name: string) => void } {
  const list = useStore((s) => s.edition?.tables), land = useStore((s) => homeOf(s)?.country) ?? phoneLand(), mine = useStore((s) => s.league), set = useStore((s) => s.set);
  const groups = useMemo(() => inOrder(groupsOf(list), land), [list, land]);
  return { groups, now: groups.find((g) => g.name === mine) ?? groups[0], pick: (name) => set({ league: name }) };
}
export function LeagueChips({ groups, now, pick, edge = 20 }: { groups: Group[]; now?: Group; pick: (name: string) => void; edge?: number }) {
  const { c } = useTheme();
  // The chosen one stands first, so that it can be seen without moving the row.
  const list = now ? [now, ...groups.filter((g) => g !== now)] : groups;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" style={[{ flexGrow: 0, marginHorizontal: -edge }, ACROSS]} contentContainerStyle={{ gap: 8, paddingHorizontal: edge, alignItems: 'center' }}>
      {list.map((g) => {
        const on = g === now;
        return <Press key={g.name} role="tab" selected={on} label={groupTitle(g.name)} onPress={() => { tick(); pick(g.name); }} style={{ height: 40, borderRadius: 20, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: on ? c.ink : c.surface }}><Txt size={15} lh={20} font="bold" color={on ? c.bg : c.ink}>{groupTitle(g.name)}</Txt></Press>;
      })}
    </ScrollView>
  );
}
/** The second page of the Sport section: one table, and the others one tap away. */
export function TablesCard({ height, onNext, onAll }: { height: number; onNext: () => void; onAll: () => void }) {
  const { c, k } = useTheme(), { groups, now, pick } = useLeagues();
  if (!now) return null;
  const room = height - PAGE_FOOT - PAGE_HEAD * k - CHIPS - 8, parts = now.parts.slice(0, Math.max(1, Math.floor(room / ((TOP + 2 * ROW) * k)))), rows = Math.max(1, Math.floor((room / parts.length - TOP * k) / (ROW * k)));
  return (
    <View style={{ height, backgroundColor: c.bg }}>
      <PageHead title="Tables" note={`Updated ${ago(now.parts[0].at)}`} color={MARKER.sport} />
      <View style={{ height: CHIPS, paddingHorizontal: 20, justifyContent: 'center' }}><LeagueChips groups={groups} now={now} pick={pick} /></View>
      <View style={[{ flex: 1, paddingHorizontal: 20, overflow: 'hidden' }, along()]}>
        {parts.map((t) => <Table key={t.key} t={t} rows={rows} title={t.group} />)}
      </View>
      <PageFoot more="Whole table" onMore={onAll} onNext={onNext} />
    </View>
  );
}
/** Every line of the chosen league, with the source, as its licence asks. */
export function TablesPart() {
  const { c } = useTheme(), { groups, now, pick } = useLeagues();
  if (!now) return null;
  return (
    <View style={{ gap: 6 }}>
      <LeagueChips groups={groups} now={now} pick={pick} />
      <View style={along()}>{now.parts.map((t) => <View key={t.key} style={{ paddingBottom: 14 }}><Table t={t} title={t.group} /></View>)}</View>
      {now.name === 'NFL' ? <Txt size={14} lh={20} color={c.soft}>The leaders of the four divisions stand first, as they do in the playoffs.</Txt> : null}
      <Press href={now.parts[0].url} label="Wikipedia"><Txt size={14} lh={20} color={c.soft}>The tables come from Wikipedia, where they may be used freely (CC BY-SA 4.0). They are read again every few hours.</Txt></Press>
    </View>
  );
}
