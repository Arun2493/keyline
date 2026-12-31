import React, { useMemo, useState } from 'react';
import { ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DotMap, RegionMap } from '../components/DotMap';
import { LeadCard } from '../components/LeadCard';
import { Me } from '../components/Me';
import { MAX_WIDTH } from '../components/Sheet';
import { Button, Icon, Line1, Option, Press, Row, tick, Txt } from '../components/ui';
import { REGIONS, regionOf, regionsOf } from '../lib/geo';
import { newsSearch, xSearch } from '../lib/links';
import { Choice, choiceList, flip, homeOf, matches, useStore } from '../store';
import { F, MARKER, REGION_COLOR, useTheme } from '../theme';
import type { Region, Story } from '../types';
import { Earth, PIN, useEarth } from './Earth';
import { NearTop, NearYou } from './Near';
import { StoryRow } from './Today';
import { Switch2 } from './Views';

/** Stories that happen in a part of the world. Those that lead with it come first. */
export const storiesIn = (list: Story[], r: Region): Story[] => {
  const lead = (s: Story) => regionOf(s.countries[0]) === r;
  return [...list.filter(lead), ...list.filter((s) => !lead(s) && regionsOf(s.countries).includes(r))];
};

export function World() {
  const { c, sz } = useTheme();
  const inset = useSafeAreaInsets();
  const W = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const { edition, read, set, continents, world: part, kinds, places: mine } = useStore();
  const [q, setQ] = useState('');
  const { events, load } = useEarth(part !== 'news');
  const home = homeOf(useStore());
  // Films, music and games are for those who choose them.
  const stories = useMemo(() => (edition?.stories ?? []).filter((s) => s.topic !== 'entertainment'), [edition?.generatedAt]);
  const lit = useMemo(() => [...new Set(stories.flatMap((s) => s.countries))], [edition?.generatedAt]);
  const parts = useMemo(() => REGIONS.map((r) => ({ ...r, list: storiesIn(stories, r.key) })), [edition?.generatedAt]);
  const field = part === 'earth' ? MARKER.tech : part === 'near' ? MARKER.entertainment : MARKER.world;
  const chosen = continents.length > 0;
  const shown = chosen ? parts.filter((r) => continents.includes(r.key)) : parts;
  const inside = new Set(shown.flatMap((r) => r.list.map((s) => s.id))).size;
  const places = continents.map((r): Choice => `at:${r}`);
  const toggle = (r?: Region) => { if (r) set({ continents: flip(continents, r) }); };
  const word = q.trim();
  const hits = word.length > 1 ? stories.filter((s) => matches(s, [word])) : [];

  const open = (id: string, r?: Region) => { tick(); set({ tab: 'today', visit: !r ? [] : continents.length > 1 ? places : [`at:${r}`], unread: false, jump: id }); };
  const list = (Array.isArray(events) ? events : []).filter((e) => !kinds.length || kinds.includes(e.kind));

  return (
    <View style={{ flex: 1, backgroundColor: field, paddingTop: inset.top }}>
    <StatusBar style="dark" />
    <ScrollView key={part} style={{ flex: 1, backgroundColor: c.bg }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 34 }}>
      <View style={{ backgroundColor: field, paddingTop: 6, paddingBottom: 16 }}>
        <View style={{ paddingHorizontal: 22, paddingBottom: 12, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: -11 }}>
            <View style={{ flex: 1 }}><Switch2 value={part} fg="#000000" bg="transparent" onPick={(world) => set({ world })} options={[{ key: 'near', name: 'Near you' }, { key: 'news', name: 'Continents' }, { key: 'earth', name: 'Earth now' }]} /></View>
            <Me color="#000000" />
          </View>
          {part === 'near' ? <NearTop /> : <Txt size={16} lh={22} color="#000000">
            {part === 'news' ? chosen ? `${inside} ${inside === 1 ? 'story' : 'stories'} from ${choiceList(places)}. Tap again to undo.` : `${stories.length} stories from ${lit.length} countries. Tap one continent or more.` : 'The weather where you want to know it, and storms, floods, fires and more around the world.'}
          </Txt>}
        </View>
        <DotMap lit={part === 'near' ? home ? [home.country] : [] : part !== 'news' ? [] : chosen ? lit.filter((x) => continents.includes(regionOf(x) as Region)) : lit} width={W} color="#000000" dim={part === 'earth' ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.22)'}
          pins={part === 'earth' ? [...[...list].reverse().map((e) => ({ lat: e.lat, lng: e.lng, color: PIN[e.kind], size: e.kind === 'quake' ? Math.max(1, (e.size! - 4) * 0.95) : e.level ? 2.3 : 1.6 })), ...mine.map((p) => ({ lat: p.lat, lng: p.lng, color: '#FFFFFF', size: 1.7 }))] : part === 'near' && home ? [{ lat: home.lat, lng: home.lng, color: '#FFFFFF', size: 2.3 }] : undefined}
          onCountry={part === 'news' ? (iso) => { tick(); toggle(regionOf(iso)); } : undefined} />
      </View>

      {part === 'near' ? <NearYou events={events} /> : part === 'earth' ? (
        <Earth events={events} load={load} />
      ) : (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16, gap: 8 }}>
            <Option on={!chosen} onPress={() => set({ continents: [] })} label="All continents">All</Option>
            {parts.map((r) => <Option key={r.key} on={continents.includes(r.key)} count={r.list.length} onPress={() => toggle(r.key)}>{r.name}</Option>)}
          </ScrollView>
          <View style={{ paddingHorizontal: 22, paddingTop: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 8, paddingHorizontal: 14, height: 50 }}>
              <Icon name="search" size={20} color={c.soft} />
              <TextInput value={q} onChangeText={setQ} placeholder="Search a place, person or topic" placeholderTextColor={c.soft} returnKeyType="search" autoCorrect={false} accessibilityLabel="Search"
                style={{ flex: 1, minWidth: 0, height: 50, fontFamily: F.medium, fontSize: sz(17), color: c.ink, outlineStyle: 'none' } as any} />
              {q ? <Press label="Clear" onPress={() => setQ('')}><Icon name="x" size={20} color={c.soft} /></Press> : null}
            </View>
            {word.length > 1 ? (
              <View style={{ paddingTop: 10 }}>
                {hits.length ? hits.map((s) => <StoryRow key={s.id} story={s} faded={!!read[s.id]} onPress={() => open(s.id)} />)
                  : <Txt size={16} lh={23} color={c.soft} style={{ paddingVertical: 12 }}>Nothing about “{word}” in this edition. Look further:</Txt>}
                <Row icon="newspaper" title={`Search all news for “${word}”`} href={newsSearch(word)} />
                <Line1 />
                <Row icon="external-link" title={`See “${word}” on X`} href={xSearch(word)} />
              </View>
            ) : (
              <>
                {continents.length > 1 && inside ? <Button onPress={() => { tick(); set({ tab: 'today', visit: places, unread: false }); }} style={{ marginTop: 14 }}>{`Swipe through these ${inside}`}</Button> : null}
                {shown.map((r) => <Continent key={r.key} region={r.key} name={r.name} list={r.list} many={!chosen} width={W - 44} onOpen={(id) => open(id, r.key)} />)}
              </>
            )}
          </View>
        </View>
      )}
    </ScrollView>
    </View>
  );
}

/** One part of the world: its biggest story with a picture, then the other major ones. */
function Continent({ region, name, list, width, many, onOpen }: { region: Region; name: string; list: Story[]; width: number; many: boolean; onOpen: (id: string) => void }) {
  const { c } = useTheme();
  const { read, set } = useStore();
  const lead = list.slice(0, 3).find((s) => s.picture) ?? list[0];
  const rest = list.filter((s) => s !== lead);
  const left = list.filter((s) => !read[s.id]).length;
  const lit = [...new Set(list.flatMap((s) => s.countries))];
  return (
    <View style={{ paddingTop: 36 }}>
      <View style={{ height: 104, borderRadius: 14, backgroundColor: REGION_COLOR[region], overflow: 'hidden', marginBottom: 12 }}>
        <View style={{ position: 'absolute', right: 10, top: 6, bottom: 6 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><RegionMap region={region} lit={lit} width={168} height={92} /></View>
        <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 15, paddingBottom: 12, paddingRight: 150 }}>
          <Txt size={name.length > 14 ? 23 : 30} lh={name.length > 14 ? 25 : 32} font="extra" tight color="#000000" accessibilityRole="header">{name}</Txt>
          {list.length ? <Txt size={14.5} lh={20} font="bold" color="#000000">{left ? `${left} to read` : 'All read'}</Txt> : null}
        </View>
      </View>
      {!lead ? (
        <>
          <Txt size={16} lh={23} color={c.soft}>No big story from here in this edition.</Txt>
          <Row icon="search" title={`Search the news from ${name}`} href={newsSearch(name)} />
        </>
      ) : (
        <>
          <LeadCard story={lead} width={width} onOpen={() => onOpen(lead.id)} />
          <Line1 />
          {rest.slice(0, many ? 3 : 7).map((s) => <StoryRow key={s.id} story={s} faded={!!read[s.id]} onPress={() => onOpen(s.id)} />)}
          {list.length > 1 ? <Button kind="quiet" onPress={() => { tick(); set({ tab: 'today', visit: [`at:${region}`], unread: false }); }} style={{ marginTop: 14 }}>{`Swipe through all ${list.length}`}</Button> : null}
        </>
      )}
    </View>
  );
}
