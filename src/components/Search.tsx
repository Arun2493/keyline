import React, { useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { allOf } from '../lib/all';
import { hotWords } from '../lib/hot';
import { tr } from '../lib/lang';
import { newsSearch, xSearch } from '../lib/links';
import { matches, useStore } from '../store';
import { F, useTheme } from '../theme';
import type { Opinion, Story } from '../types';
import { Sheet } from './Sheet';
import { Icon, Line1, Option, Options, Press, Row, tick, TopicTag, Txt } from './ui';

/** Looks through everything in the edition, the news as well as the editorials and magazines, and shows the way to all other news. */
export function Search({ open, onClose, onView }: { open: boolean; onClose: () => void; onView: (o: Opinion) => void }) {
  const { c, sz } = useTheme();
  const { edition, read, follows, set, follow } = useStore();
  const [q, setQ] = useState(''), word = q.trim(), field = useRef<React.ComponentRef<typeof TextInput>>(null);
  useEffect(() => { if (!open) return; const t = setTimeout(() => field.current?.focus(), 320); return () => clearTimeout(t); }, [open]);
  const stories = word.length > 1 ? allOf(edition).filter((s) => matches(s, [word])).slice(0, 40) : [], views = word.length > 1 ? (edition?.opinions ?? []).filter((o) => matches(o, [word])).slice(0, 15) : [];
  const leave = () => { onClose(); setQ(''); };
  const line = (x: Story | Opinion, by: string, go: () => void) => (
    <View key={x.id}>
      <Press label={x.headline} onPress={() => { tick(); leave(); setTimeout(go, 220); }} style={{ paddingVertical: 12, gap: 5 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><TopicTag topic={x.topic} size={12.5} /><Txt size={13.5} lh={18} color={c.soft} numberOfLines={1} style={{ flex: 1 }}>{by}</Txt></View>
        <Txt size={17} lh={23} font="semi" color={read[x.id] ? c.soft : c.ink}>{x.headline}</Txt>
      </Press>
      <Line1 />
    </View>
  );
  return (
    <Sheet open={open} onClose={leave} title="Search" tall>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 8, paddingHorizontal: 14, height: 50 }}>
        <Icon name="search" size={20} color={c.soft} />
        <TextInput ref={field} value={q} onChangeText={setQ} placeholder={tr('Search a place, person or topic')} placeholderTextColor={c.soft} returnKeyType="search" autoCorrect={false} accessibilityLabel={tr('Search')}
          style={{ flex: 1, minWidth: 0, height: 50, fontFamily: F.medium, fontSize: sz(17), color: c.ink, outlineStyle: 'none' } as object} />
        {q ? <Press label="Clear" onPress={() => setQ('')}><Icon name="x" size={20} color={c.soft} /></Press> : null}
      </View>
      {word.length < 2 ? (
        <>
          {follows.length ? <View style={{ paddingTop: 18, gap: 10 }}><Txt size={18} lh={24} font="extra" tight>Follow</Txt><Options>{follows.map((w) => <Option key={w} on={false} onPress={() => setQ(w)}>{w}</Option>)}</Options></View> : null}
          <View style={{ paddingTop: 22, gap: 10 }}><Txt size={18} lh={24} font="extra" tight>In the news</Txt><Options>{hotWords(edition).filter((w) => !follows.includes(w)).map((w) => <Option key={w} on={false} onPress={() => { field.current?.blur(); setQ(tr(w)); }}>{w}</Option>)}</Options></View>
        </>
      ) : (
        <View style={{ paddingTop: 8 }}>
          {stories.map((s) => line(s, s.place, () => set({ tab: 'today', visit: [], unread: false, jump: s.id })))}
          {views.map((o) => line(o, `${o.kind}, ${o.outlet}`, () => onView(o)))}
          {stories.length || views.length ? null : <Txt size={16} lh={23} color={c.soft} style={{ paddingVertical: 12 }}>{`Nothing about “${word}” in this edition. Look further:`}</Txt>}
          {follows.some((w) => w.toLowerCase() === word.toLowerCase()) ? null : <><Row icon="plus" title={`Follow “${word}”`} note="Stories about it come first" onPress={() => { tick(); follow(word); }} /><Line1 /></>}
          <Row icon="newspaper" title={`Search all news for “${word}”`} href={newsSearch(word)} />
          <Line1 />
          <Row icon="external-link" title={`See “${word}” on X`} href={xSearch(word)} />
        </View>
      )}
    </Sheet>
  );
}
