import React, { useEffect, useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { allOf } from '../lib/all';
import { countryName } from '../lib/geo';
import { tongue, tr } from '../lib/lang';
import { pureEdition } from '../lib/pure';
import { namesIn, resting, restName, RESTS, restTest } from '../lib/rest';
import { dayMonth, now, weekday } from '../lib/time';
import { useStore } from '../store';
import { GOOD, MARKER, useTheme } from '../theme';
import type { Story } from '../types';
import { Sheet } from './Sheet';
import { Button, Icon, Line1, Option, Options, Press, tick, Txt, typing } from './ui';

const DAY = 864e5;
const SPANS = [{ days: 1, name: 'One day' }, { days: 7, name: 'One week' }, { days: 0, name: 'Until I end it' }] as const;
/** "Until Saturday, 2 January", or "Until you end it". */
export const untilText = (until: number) => (!until ? 'Until you end it' : until - now() < 6.5 * DAY ? `Until ${weekday(until)}` : `Until ${dayMonth(until)}`);

/** What do you want a break from, and for how long? Opened from a story, its own names stand there as well. */
export function BreakSheet({ open, onClose, story }: { open: boolean; onClose: () => void; story?: Story }) {
  const { c, sz } = useTheme();
  const { breaks, full, edition, set, say } = useStore();
  const [keys, setKeys] = useState<string[]>([]);
  const [days, setDays] = useState<number>(7);
  const [word, setWord] = useState('');
  useEffect(() => { if (open) { setKeys(resting(breaks, now())); setWord(''); } }, [open]);
  const all = useMemo(() => { const e = full ?? edition; return open && e ? allOf(pureEdition(e)) : []; }, [open, full, edition]);
  const test = restTest(keys, tr), count = (k: string) => all.filter(restTest([k], tr)).length;
  // Names that fill many headlines are the ones somebody gets tired of. Countries come first.
  const names = useMemo(() => {
    if (!story) return [];
    const some = (w: string) => all.filter(restTest([`word:${w}`])).length > 2;
    return [...new Set([...story.countries.slice(0, 2).map(countryName), ...(tongue() === 'en' ? namesIn(story) : [])])].filter(some).slice(0, 4).map((w) => `word:${w}`);
  }, [story?.id, all]);
  const choices = [...names, ...RESTS, ...keys.filter((k) => !names.includes(k) && !(RESTS as string[]).includes(k))];
  const flip = (k: string) => setKeys((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]));
  const add = () => { const w = word.trim(); if (w.length > 1 && !keys.some((k) => k.toLowerCase() === `word:${w}`.toLowerCase())) setKeys((l) => [...l, `word:${w}`]); setWord(''); };
  const n = keys.length ? all.filter(test).length : 0;
  const typed = word.trim(), list = typed.length > 1 ? [...new Set([...keys, `word:${typed}`])] : keys, same = [...list].sort().join() === resting(breaks, now()).sort().join();
  const save = () => {
    const until = days ? now() + days * DAY : 0;
    // What rests already keeps its own end.
    const next = Object.fromEntries(list.map((k) => [k, k in breaks ? breaks[k] : until]));
    if (!same) { set({ breaks: next }); if (list.length) say('Hidden. It comes back by itself.'); }
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Take a break from the news" footer={<Button onPress={save}>{n && !same ? `Hide ${n} ${n === 1 ? 'story' : 'stories'}` : 'Done'}</Button>}>
      <Txt size={16} lh={23} color={c.soft} style={{ paddingBottom: 14 }}>Tap what you do not want to see for now.</Txt>
      <Options>{choices.map((k) => <Option key={k} on={keys.includes(k)} count={count(k)} onPress={() => flip(k)}>{restName(k)}</Option>)}</Options>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 8, paddingLeft: 14, paddingRight: 6, marginTop: 12 }}>
        <TextInput value={word} onChangeText={setWord} onSubmitEditing={add} placeholder={tr('Or any word or name')} placeholderTextColor={c.soft} returnKeyType="done" accessibilityLabel={tr('Or any word or name')} style={{ flex: 1, minWidth: 0, height: 48, ...typing(), fontSize: sz(17), color: c.ink, outlineStyle: 'none' } as object} />
        <Press label="Add" onPress={add} disabled={word.trim().length < 2} style={{ width: 40, height: 40, borderRadius: 6, backgroundColor: word.trim().length > 1 ? c.pen : c.tick, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" color="#FFFFFF" /></Press>
      </View>
      <Txt size={19} lh={24} font="extra" tight accessibilityRole="header" style={{ paddingTop: 22, paddingBottom: 10 }}>For how long?</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {SPANS.map((x) => (
          <Press key={x.days} role="radio" selected={days === x.days} label={x.name} hit={3} onPress={() => { tick(); setDays(x.days); }} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 6, justifyContent: 'center', backgroundColor: days === x.days ? c.pen : c.surface }}>
            <Txt size={16} lh={21} font="bold" color={days === x.days ? c.bg : c.ink}>{x.name}</Txt>
          </Press>
        ))}
      </View>
      {edition?.good?.length ? (
        <Press label="Read only good news" onPress={() => { tick(); save(); set({ tab: 'today', visit: ['good'], unread: false, explain: undefined }); }} style={{ marginTop: 22, borderRadius: 12, backgroundColor: GOOD, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 13 }}>
          <Icon name="smile" size={27} color="#000000" />
          <View style={{ flex: 1 }}>
            <Txt size={18} lh={23} font="extra" tight color="#000000">Read only good news</Txt>
            <Txt size={14.5} lh={20} font="medium" color="#000000">{edition.good.length} {edition.good.length === 1 ? 'story' : 'stories'}</Txt>
          </View>
          <Icon name="chevron-right" size={19} color="#000000" />
        </Press>
      ) : null}
    </Sheet>
  );
}
/** What rests right now, each with its end and a way to end it. */
export function BreakRows() {
  const { c } = useTheme();
  const { breaks, set } = useStore();
  const drop = (k: string) => { const { [k]: _, ...rest } = breaks; tick(); set({ breaks: rest }); };
  return (
    <>
      {resting(breaks, now()).map((k) => (
        <View key={k}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
            <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: MARKER.lifestyle, alignItems: 'center', justifyContent: 'center' }}><Icon name="coffee" size={17} color="#000000" weight={2.2} /></View>
            <View style={{ flex: 1 }}>
              <Txt size={17} lh={23} font="bold">{restName(k)}</Txt>
              <Txt size={14} lh={19} color={c.soft}>{untilText(breaks[k])}</Txt>
            </View>
            <Press label={`End the break from ${restName(k)}`} onPress={() => drop(k)} style={{ width: 42, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={20} color={c.soft} weight={2.4} /></Press>
          </View>
          <Line1 />
        </View>
      ))}
    </>
  );
}
