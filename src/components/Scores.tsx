import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { said, tr } from '../lib/lang';
import { bestOf, byDay, dayOf, LIVE, marks, Part, partsOf, SPORT, sportsIn, winner } from '../lib/scores';
import { teamFlag } from '../lib/sections';
import { useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Match } from '../types';
import { PAGE_FOOT, PAGE_HEAD, PageFoot, PageHead } from './Page';
import { Sheet } from './Sheet';
import { TablesCard, TablesPart } from './Tables';
import { ACROSS, along, Line1, Press, Row, Swatch, tick, Txt } from './ui';

const ROW = 62, HEAD = 40;
/** A result with a word under it needs one more line. */
const tallOf = (m: Match) => (marks(m) && m.how ? ROW + 18 : ROW);

/** Two lines, one for each side. The winner is black, the other one grey. A tap opens the report that tells the result. */
function Result({ m, last }: { m: Match; last?: boolean }) {
  const { c, k } = useTheme(), won = winner(m), both = marks(m);
  // Two national teams have their flags. "Monaco" against "Lyon" are two clubs. In golf the second line is the country of the winner.
  const flags = /^(cricket|football|rugby)$/.test(m.sport) && teamFlag(m.a) && (teamFlag(m.b) || m.b === 'West Indies') || (m.a === 'West Indies' && teamFlag(m.b)) || m.sport === 'golf';
  const side = (name: string, n: string | undefined, i: 0 | 1) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {flags && teamFlag(name) ? <Txt asIs size={17} lh={24}>{teamFlag(name)}</Txt> : null}
      <Txt size={17} lh={24} font={won === i ? 'bold' : 'medium'} color={won === -1 || won === i ? c.ink : c.soft} numberOfLines={1} style={{ flex: 1 }}>{name}</Txt>
      {n === undefined ? null : <Txt asIs size={20} lh={24} font="extra" color={won === -1 || won === i ? c.ink : c.soft} style={{ minWidth: 30 * k, textAlign: 'right' }}>{n}</Txt>}
    </View>
  );
  return (
    <Press href={m.url} hit={0} label={said([[m.a, both?.[0]], [m.b, both?.[1]], [m.how]].map((x) => x.flatMap((y) => (y ? [tr(String(y))] : [])).join(' ')).filter(Boolean).join(', '), `Read it at ${m.by}`)} style={{ minHeight: tallOf(m) * k, justifyContent: 'center', borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line, paddingVertical: 5 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>{side(m.a, both?.[0], 0)}{side(m.b, both?.[1], 1)}</View>
        {!both && m.how ? <Txt size={15} lh={20} font="bold" style={{ maxWidth: '42%', textAlign: 'right' }}>{m.how}</Txt> : null}
      </View>
      {both && m.how ? <Txt size={13} lh={17} color={c.soft}>{m.how}</Txt> : null}
    </Press>
  );
}
/** `quiet` shows only the day, when the name of the league stands above already. */
const League = ({ title, day, quiet }: { title: string; day?: string; quiet?: boolean }) => {
  const { c, k } = useTheme();
  return (
    <View style={{ height: (quiet ? 30 : HEAD) * k, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, paddingBottom: 3 }}>
      {quiet ? null : <View style={{ flexShrink: 1 }}><Swatch color={MARKER.sport} size={14}>{title}</Swatch></View>}
      {day ? <Txt size={13.5} lh={20} color={c.soft}>{day}</Txt> : null}
    </View>
  );
};
/** The day stands beside the league when all its matches were on the same one. */
const oneDay = (p: Part) => { const days = [...new Set(p.list.map((m) => dayOf(m.at)))]; return days.length === 1 ? days[0] : undefined; };

/** The first page of the Sport section. */
export function ScoresCard({ height, onNext, tables }: { height: number; onNext: () => void; /** The second page, with the tables of the leagues. */ tables?: boolean }) {
  const { c, k } = useTheme(), list = useStore((s) => s.edition?.scores), [open, setOpen] = useState(false);
  const room = height - PAGE_FOOT - PAGE_HEAD * k - 16;
  // As many as fit, with the name of their league above them.
  let n = Math.min(list?.length ?? 0, 14);
  const tall = (x: number) => partsOf(bestOf(list, x)).reduce((h, p) => h + HEAD * k + p.list.reduce((t, m) => t + tallOf(m) * k, 0), 0);
  while (n > 1 && tall(n) > room) n--;
  const parts = partsOf(bestOf(list, n)), all = list?.length ?? 0;
  if (tables) return <View><TablesCard height={height} onNext={onNext} onAll={() => setOpen(true)} /><Scores open={open} onClose={() => setOpen(false)} tables /></View>;
  return (
    <View style={{ height, backgroundColor: c.bg }}>
      <PageHead title="Scores" note="The latest results" color={MARKER.sport} />
      <View style={[{ flex: 1, paddingHorizontal: 20, paddingTop: 4, overflow: 'hidden' }, along()]}>
        {parts.map((p) => <View key={p.key}><League title={p.title} day={oneDay(p)} />{p.list.map((m, i) => <Result key={m.id} m={m} last={i === p.list.length - 1} />)}</View>)}
      </View>
      <PageFoot more={`All ${all} results`} onMore={() => setOpen(true)} onNext={onNext} />
      <Scores open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

/** Every result, by sport and league, the tables, and where to follow a match while it is played. */
export function Scores({ open, onClose, tables }: { open: boolean; onClose: () => void; tables?: boolean }) {
  const { c } = useTheme(), list = useStore((s) => s.edition?.scores), leagues = useStore((s) => s.edition?.tables?.length ?? 0), sports = sportsIn(list), [only, setOnly] = useState<string | undefined>(), [part, setPart] = useState<'results' | 'tables'>(tables ? 'tables' : 'results');
  const chip = (key: string, name: string, on: boolean, tap: () => void) => <Press key={key} role="tab" selected={on} label={name} onPress={() => { tick(); tap(); }} style={{ height: 40, borderRadius: 20, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: on ? c.ink : c.surface }}><Txt size={15} lh={20} font="bold" color={on ? c.bg : c.ink}>{name}</Txt></Press>;
  const half = (key: 'results' | 'tables', name: string) => <Press key={key} role="tab" selected={part === key} label={name} onPress={() => { tick(); setPart(key); }} style={{ flex: 1, height: 42, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: part === key ? MARKER.sport : 'transparent' }}><Txt size={16} lh={21} font="bold" color={part === key ? '#000000' : c.ink} numberOfLines={1}>{name}</Txt></Press>;
  return (
    <Sheet open={open} onClose={onClose} title={part === 'tables' ? 'Tables' : 'Scores'} tall>
      {leagues && sports.length ? <View accessibilityRole="tablist" style={[{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 10, backgroundColor: c.surface, marginBottom: 12 }, along()]}>{half('results', 'Results')}{half('tables', 'Tables')}</View> : null}
      {part === 'tables' && leagues ? <TablesPart /> : (
        <>
          {sports.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[{ flexGrow: 0, marginHorizontal: -20 }, ACROSS]} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 6 }}>
              {[chip('all', 'All', !only, () => setOnly(undefined)), ...sports.map((s) => chip(s, SPORT[s], only === s, () => setOnly(s)))]}
            </ScrollView>
          ) : null}
          {sports.filter((s) => !only || s === only).map((s) => (
            <View key={s} style={{ paddingTop: 14 }}>
              <Txt size={22} lh={28} font="extra" tight accessibilityRole="header">{SPORT[s]}</Txt>
              {partsOf(list, s).map((p) => byDay(p.list).map((d, n) => (
                <View key={`${p.key} ${d.day}`} style={[{ paddingBottom: 6 }, along()]}>
                  <League title={p.title} day={d.day} quiet={n > 0 || p.title === SPORT[s]} />
                  {d.list.map((m, i) => <Result key={m.id} m={m} last={i === d.list.length - 1} />)}
                </View>
              )))}
            </View>
          ))}
          <Txt size={22} lh={28} font="extra" tight accessibilityRole="header" style={{ paddingTop: 20, paddingBottom: 2 }}>Follow a match live</Txt>
          {LIVE.map((l, i) => <View key={l.name}>{i ? <Line1 /> : null}<Row icon="activity" title={l.name} note={l.note} href={l.url} /></View>)}
          <Txt size={14} lh={20} color={c.soft} style={{ paddingTop: 14 }}>Keyline takes the results from match reports and from Wikipedia. A tap opens the report or the scorecard.</Txt>
        </>
      )}
    </Sheet>
  );
}

/** The best results of the day, for the recap. */
export function ScoresDoor() {
  const { c } = useTheme(), list = useStore((s) => s.edition?.scores), [open, setOpen] = useState(false), best = bestOf(list, 4);
  if (best.length < 2) return null;
  return (
    <View style={{ paddingTop: 34 }}>
      <Txt size={22} lh={28} font="extra" tight accessibilityRole="header">Scores</Txt>
      {best.map((m, i) => <Result key={m.id} m={m} last={i === best.length - 1} />)}
      {(list?.length ?? 0) > best.length ? (
        <Press label={`All ${list!.length} results`} onPress={() => { tick(); setOpen(true); }} style={{ minHeight: 48, borderRadius: 8, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', marginTop: 6 }}>
          <Txt size={16} lh={21} font="bold">{`All ${list!.length} results`}</Txt>
        </Press>
      ) : null}
      <Scores open={open} onClose={() => setOpen(false)} />
    </View>
  );
}
