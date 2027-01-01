import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { bestOf, dayOf, LIVE, Part, partsOf, SPORT, sportsIn, winner } from '../lib/scores';
import { useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Match } from '../types';
import { PAGE_FOOT, PAGE_HEAD, PageFoot, PageHead } from './Page';
import { Sheet } from './Sheet';
import { ACROSS, along, Line1, Press, Row, Swatch, tick, Txt } from './ui';

const ROW = 62, HEAD = 40;

/** Two lines, one for each side. The winner is black, the other one grey. A tap opens the report that tells the result. */
function Result({ m, last }: { m: Match; last?: boolean }) {
  const { c, k } = useTheme(), won = winner(m), words = m.x === undefined;
  const side = (name: string, n: number | undefined, i: 0 | 1) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Txt size={17} lh={24} font={won === i ? 'bold' : 'medium'} color={won === -1 || won === i ? c.ink : c.soft} numberOfLines={1} style={{ flex: 1 }}>{name}</Txt>
      {words ? null : <Txt asIs size={20} lh={24} font="extra" color={won === -1 || won === i ? c.ink : c.soft} style={{ minWidth: 30 * k, textAlign: 'right' }}>{String(n)}</Txt>}
    </View>
  );
  return (
    <Press href={m.url} hit={0} label={`${m.a} ${m.x ?? ''}, ${m.b} ${m.y ?? ''}${m.how ? `, ${m.how}` : ''}. Read it at ${m.by}`} style={{ minHeight: ROW * k, justifyContent: 'center', borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line, paddingVertical: 5 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>{side(m.a, m.x, 0)}{side(m.b, m.y, 1)}</View>
        {words && m.how ? <Txt size={15} lh={20} font="bold" style={{ maxWidth: '42%', textAlign: 'right' }}>{m.how}</Txt> : null}
      </View>
      {!words && m.how ? <Txt size={13} lh={17} color={c.soft}>{m.how}</Txt> : null}
    </Press>
  );
}
const League = ({ title, day }: { title: string; day?: string }) => {
  const { c, k } = useTheme();
  return (
    <View style={{ height: HEAD * k, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, paddingBottom: 3 }}>
      <View style={{ flexShrink: 1 }}><Swatch color={MARKER.sport} size={14}>{title}</Swatch></View>
      {day ? <Txt size={13.5} lh={20} color={c.soft}>{day}</Txt> : null}
    </View>
  );
};
/** The day stands beside the league when all its matches were on the same one. */
const oneDay = (p: Part) => { const days = [...new Set(p.list.map((m) => dayOf(m.at)))]; return days.length === 1 ? days[0] : undefined; };

/** The first page of the Sport section. */
export function ScoresCard({ height, onNext }: { height: number; onNext: () => void }) {
  const { c, k } = useTheme(), list = useStore((s) => s.edition?.scores), [open, setOpen] = useState(false);
  const room = height - PAGE_FOOT - PAGE_HEAD * k - 16;
  // As many as fit, with the name of their league above them.
  let n = Math.min(list?.length ?? 0, 14);
  const tall = (x: number) => partsOf(bestOf(list, x)).reduce((h, p) => h + HEAD * k + p.list.length * ROW * k, 0);
  while (n > 1 && tall(n) > room) n--;
  const parts = partsOf(bestOf(list, n)), all = list?.length ?? 0;
  return (
    <View style={{ height, backgroundColor: c.bg }}>
      <PageHead title="Scores" note="The results of the last two days" color={MARKER.sport} />
      <View style={[{ flex: 1, paddingHorizontal: 20, paddingTop: 4, overflow: 'hidden' }, along()]}>
        {parts.map((p) => <View key={p.key}><League title={p.title} day={oneDay(p)} />{p.list.map((m, i) => <Result key={m.id} m={m} last={i === p.list.length - 1} />)}</View>)}
      </View>
      <PageFoot more={`All ${all} results`} onMore={() => setOpen(true)} onNext={onNext} />
      <Scores open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

/** Every result, by sport and league, and where to follow a match while it is played. */
export function Scores({ open, onClose, sport }: { open: boolean; onClose: () => void; sport?: string }) {
  const { c } = useTheme(), list = useStore((s) => s.edition?.scores), sports = sportsIn(list), [only, setOnly] = useState<string | undefined>(sport);
  return (
    <Sheet open={open} onClose={onClose} title="Scores" tall>
      {sports.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[{ marginHorizontal: -20 }, ACROSS]} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 6 }}>
          {[undefined, ...sports].map((s) => {
            const on = only === s;
            return <Press key={s ?? 'all'} role="tab" selected={on} label={s ? SPORT[s] : 'All'} onPress={() => { tick(); setOnly(s); }} style={{ height: 40, borderRadius: 20, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: on ? c.ink : c.surface }}><Txt size={15} lh={20} font="bold" color={on ? c.bg : c.ink}>{s ? SPORT[s] : 'All'}</Txt></Press>;
          })}
        </ScrollView>
      ) : null}
      {sports.filter((s) => !only || s === only).map((s) => (
        <View key={s} style={{ paddingTop: 14 }}>
          <Txt size={22} lh={28} font="extra" tight accessibilityRole="header">{SPORT[s]}</Txt>
          {partsOf(list, s).map((p) => (
            <View key={p.key} style={{ paddingBottom: 6 }}>
              {p.title === SPORT[s] ? null : <League title={p.title} day={oneDay(p)} />}
              {p.list.map((m, i) => <View key={m.id}>{oneDay(p) && p.title !== SPORT[s] ? null : <Txt size={13} lh={18} color={c.soft} style={{ paddingTop: 8, marginBottom: -4 }}>{dayOf(m.at)}</Txt>}<Result m={m} last={i === p.list.length - 1} /></View>)}
            </View>
          ))}
        </View>
      ))}
      <Txt size={22} lh={28} font="extra" tight accessibilityRole="header" style={{ paddingTop: 20, paddingBottom: 2 }}>Follow a match live</Txt>
      {LIVE.map((l, i) => <View key={l.name}>{i ? <Line1 /> : null}<Row icon="activity" title={l.name} note={l.note} href={l.url} /></View>)}
      <Txt size={14} lh={20} color={c.soft} style={{ paddingTop: 14 }}>Keyline takes each result from a match report. A tap opens the report. A match that no paper here has written about yet is missing.</Txt>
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
