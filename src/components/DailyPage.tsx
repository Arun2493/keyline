import React from 'react';
import { View } from 'react-native';
import { dailyOf } from '../lib/daily';
import { fit, lines } from '../lib/fit';
import { tongue } from '../lib/lang';
import { dayMonth, now } from '../lib/time';
import { useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Daily } from '../types';
import { PAGE_FOOT, PAGE_HEAD, PageFoot, PageHead } from './Page';
import { along, Press, Swatch, Txt } from './ui';

const GAP = 14;
/** A word stands large. A whole proverb gets smaller letters and two lines. */
const termSize = (t: string, width: number, k: number) => fit([31, 27, 24, 21], (x) => lines(t, x * k, width, 'extra', true) * 100 + (x > 27 ? 1 : 0), t.length > 24 ? 200 : 101);
const Label = ({ children }: { children: string }) => <View style={{ alignSelf: 'flex-start' }}><Swatch color={MARKER.science} size={14}>{children}</Swatch></View>;
/** In another language the word stays English, because its meaning explains it. */
const SAYING = /proverb|phrase|idiom|saying/;
const wordTitle = (kind = '') => (tongue() === 'en' && SAYING.test(kind) ? 'Saying of the day' : tongue() === 'en' ? 'Word of the day' : 'English word of the day');

/** What fits on one page. The word comes first, then the history of the day, and the fact at the end. */
function useFit(d: Daily | undefined, room: number, width: number) {
  const { k } = useTheme();
  if (!d) return { then: [] as Daily['then'], fact: false, word: false, size: 17 };
  // More of the history in smaller letters is better than one line of it in large ones.
  for (const [size, n, fact] of [[19, 3, 1], [18, 3, 1], [17, 3, 1], [16, 3, 1], [17, 2, 1], [16, 2, 1], [15, 3, 1], [15, 2, 1], [16, 1, 1], [15, 1, 1], [16, 2, 0], [15, 2, 0], [15, 1, 0], [15, 0, 0]]) {
    const text = (t: string, w: number, face: 'regular' | 'medium' = 'regular') => lines(t, size * k, w, face) * size * 1.38 * k, then = n ? d.then.slice(-n) : [];
    const word = d.word ? 27 * k + lines(d.word.term, termSize(d.word.term, width - 90, k) * k, width - 90, 'extra', true) * termSize(d.word.term, width - 90, k) * 1.24 * k + text(d.word.meaning, width) + (d.word.use ? text(`“${d.word.use}”`, width) + 4 : 0) + GAP : 0, past = then.length ? 27 * k + then.reduce((h, t) => h + text(t.text, width - 62 * k) + 5, 0) + GAP : 0, more = fact && d.fact ? 27 * k + text(d.fact.text, width - 32, 'medium') + 30 : 0;
    if (word + past + more <= room) return { then, fact: !!fact && !!d.fact, word: !!d.word, size };
  }
  return { then: [], fact: false, word: !!d.word, size: 15 };
}
function Body({ d, room, width, grow }: { d: Daily; room: number; width: number; grow?: boolean }) {
  const { c, k } = useTheme(), f = useFit(d, room, width), { size } = f, big = termSize(d.word?.term ?? '', width - 90, k);
  return (
    <View style={grow ? { flex: 1, justifyContent: 'space-evenly' } : { gap: GAP }}>
      {d.word && f.word ? (
        <Press href={d.word.url} label={`${d.word.term}. ${d.word.meaning} Read it at Wiktionary`} style={{ gap: 3 }}>
          <Label>{wordTitle(d.word.kind)}</Label>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 9 }}>
            <Txt asIs size={big} lh={big * 1.24} font="extra" tight numberOfLines={2} style={{ flexShrink: 1 }}>{SAYING.test(d.word.kind) ? d.word.term[0].toUpperCase() + d.word.term.slice(1) : d.word.term}</Txt>
            {d.word.kind && !(tongue() === 'en' && SAYING.test(d.word.kind)) ? <Txt size={15} lh={20} color={c.soft}>{d.word.kind}</Txt> : null}
          </View>
          <Txt size={size} lh={size * 1.38}>{d.word.meaning}</Txt>
          {d.word.use ? <Txt asIs size={size} lh={size * 1.38} color={c.soft} style={{ paddingTop: 4 }}>{`“${d.word.use}”`}</Txt> : null}
        </Press>
      ) : null}
      {f.then.length ? (
        <View style={{ gap: 5 }}>
          <Label>On this day</Label>
          {f.then.map((t) => (
            <Press key={t.url + t.year} href={t.url} label={`${t.year}: ${t.text} Read it at Wikipedia`} style={{ flexDirection: 'row', gap: 10 }}>
              <Txt asIs size={size} lh={size * 1.38} font="extra" color={c.pen} style={{ width: 52 * k }}>{String(t.year)}</Txt>
              <Txt size={size} lh={size * 1.38} style={{ flex: 1 }}>{t.text}</Txt>
            </Press>
          ))}
        </View>
      ) : null}
      {d.fact && f.fact ? (
        <Press href={d.fact.url} label={`${d.fact.text} Read it at Wikipedia`} style={{ backgroundColor: c.surface, borderRadius: 14, padding: 16, paddingTop: 13, gap: 5 }}>
          <Label>Did you know?</Label>
          <Txt size={size} lh={size * 1.38} font="medium">{d.fact.text}</Txt>
        </Press>
      ) : null}
    </View>
  );
}

/** A short break between the stories. */
export function DailyCard({ height, width, onNext }: { height: number; width: number; onNext: () => void }) {
  const { c, k } = useTheme(), d = useStore((s) => dailyOf(s.edition));
  return (
    <View style={{ height, backgroundColor: c.bg }}>
      <PageHead title="Good to know" note={dayMonth(now())} color={MARKER.science} />
      <View style={[{ flex: 1, paddingHorizontal: 20, paddingVertical: 8, overflow: 'hidden' }, along()]}>
        {d ? <Body d={d} room={height - PAGE_FOOT - PAGE_HEAD * k - 30} width={width - 40} grow /> : null}
      </View>
      <PageFoot onNext={onNext} note={d?.word?.use && tongue() === 'en' ? 'From Wikipedia' : 'From Wiktionary and Wikipedia'} />
    </View>
  );
}
/** The same in the recap. */
export function DailyPart({ width }: { width: number }) {
  const d = useStore((s) => dailyOf(s.edition));
  return d ? (
    <View style={{ paddingTop: 34, gap: 12 }}>
      <Txt size={22} lh={28} font="extra" tight accessibilityRole="header">Good to know</Txt>
      <Body d={d} room={9999} width={width} />
    </View>
  ) : null;
}
