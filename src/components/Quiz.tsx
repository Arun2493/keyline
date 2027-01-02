import React, { useState } from 'react';
import { View } from 'react-native';
import { along, Button, Icon, Press, tick, Txt } from './ui';
import { tr } from '../lib/lang';
import { useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Question } from '../types';
import { PAGE_FOOT, PAGE_HEAD, PageFoot, PageHead } from './Page';
import { Shrink } from './Shrink';

type Ends = readonly [string, string, string];
/** What stands below the score: all right, half of them, and fewer. */
export const DAY_ENDS: Ends = ['You know the news by heart.', 'Well done. You followed the news.', 'New questions come twice a day.'];
/** The answers stay while the app is open, so the quiz goes on where it was, also on another page. */
const games = new Map<string, { at: number; picked: Record<number, number> }>();

/** One question at a time, and a score at the end. */
function Body({ list, ends }: { list: Question[]; ends: Ends }) {
  const key = list.map((q) => q.q).join(), [game, setGame] = useState(games.get(key) ?? { at: 0, picked: {} as Record<number, number> }), { at, picked } = game;
  const put = (g: typeof game) => { games.set(key, g); setGame(g); };
  const right = list.filter((q, i) => picked[i] === q.answer).length, q = list[at], asked = picked[at] !== undefined, over = at >= list.length;
  return (
      <>
        <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={tr(over ? 'Finished' : `Question ${at + 1} of ${list.length}`)}>
          {list.map((x, i) => <View key={i} style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: picked[i] === undefined ? 'rgba(0,0,0,0.18)' : picked[i] === x.answer ? '#000000' : 'rgba(0,0,0,0.45)' }} />)}
        </View>
        {over ? (
          <>
            <Txt size={72} lh={74} font="extra" tight color="#000000">{right} of {list.length}</Txt>
            <Txt size={19} lh={27} font="medium" color="#000000">{right === list.length ? ends[0] : right >= list.length / 2 ? ends[1] : ends[2]}</Txt>
            <Button onPress={() => put({ at: 0, picked: {} })} kind="ink">Try again</Button>
          </>
        ) : (
          <>
            <Txt size={22} lh={28} font="extra" tight color="#000000">{q.q}</Txt>
            <View style={{ gap: 8 }}>
              {q.options.map((o, i) => {
                const best = asked && i === q.answer, mine = asked && picked[at] === i && !best;
                return (
                  <Press key={i} disabled={asked} selected={picked[at] === i} label={o} onPress={() => { tick(); put({ at, picked: { ...picked, [at]: i } }); }}
                    style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 15, paddingVertical: 11, borderRadius: 10, backgroundColor: best ? '#000000' : asked ? 'rgba(255,255,255,0.45)' : '#FFFFFF', opacity: asked && !best && !mine ? 0.7 : 1 }}>
                    <Txt size={17} lh={23} font="bold" color={best ? '#FFFFFF' : '#000000'} style={{ flex: 1 }}>{o}</Txt>
                    {best ? <Icon name="check" size={21} weight={3.2} color="#FFFFFF" /> : mine ? <Icon name="x" size={20} weight={3} color="#000000" /> : null}
                  </Press>
                );
              })}
            </View>
            {asked ? <Txt size={16.5} lh={24} font="medium" color="#000000">{q.why}</Txt> : null}
            {asked ? <Button onPress={() => { tick(); put({ at: at + 1, picked }); }} kind="ink">{at + 1 < list.length ? 'Next question' : 'See how you did'}</Button> : null}
          </>
        )}
      </>
  );
}
/** On a page with other things. */
export const QuizBox = ({ list, ends }: { list: Question[]; ends: Ends }) => <View style={{ backgroundColor: MARKER.world, borderRadius: 14, padding: 18, gap: 14, marginTop: 6 }}><Body list={list} ends={ends} /></View>;

/** Between the stories, on a page of its own. */
export function QuizCard({ height, onNext }: { height: number; onNext: () => void }) {
  const { k } = useTheme(), list = useStore((s) => s.edition?.quiz), room = height - PAGE_FOOT - PAGE_HEAD * k;
  return (
    <View style={{ height, backgroundColor: MARKER.world }}>
      <PageHead title="Quiz of the day" note="Questions about today’s news" color={MARKER.world} />
      <View style={[{ height: room, overflow: 'hidden' }, along()]}>{list?.length ? <Shrink height={room}><View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 18, gap: 14 }}><Body list={list} ends={DAY_ENDS} /></View></Shrink> : null}</View>
      <View style={{ height: PAGE_FOOT }}><Foot onNext={onNext} /></View>
    </View>
  );
}
const Foot = ({ onNext }: { onNext: () => void }) => { const { c } = useTheme(); return <View style={{ backgroundColor: c.bg }}><PageFoot onNext={onNext} /></View>; };
