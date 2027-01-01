import React, { useMemo, useState } from 'react';
import { ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DotMap, MAP_SHAPE, QUIET, RegionMap } from '../components/DotMap';
import { GameDoor } from '../components/Game';
import { LeadCard } from '../components/LeadCard';
import { Me } from '../components/Me';
import { MAX_WIDTH } from '../components/Sheet';
import { ACROSS, along, Button, Icon, Line1, Option, Options, Press, Row, tick, Txt, typing } from '../components/ui';
import { allOf } from '../lib/all';
import { countryName, EVERYWHERE, landsOf, partOf, REGIONS, regionOf } from '../lib/geo';
import { fit, lines, textWidth } from '../lib/fit';
import { FOREIGN, said, tr } from '../lib/lang';
import { ago, now } from '../lib/time';
import { newsSearch, xSearch } from '../lib/links';
import { isSoft } from '../lib/topics';
import { Choice, editionKey, flip, homeOf, matches, useStore } from '../store';
import { MARKER, REGION_COLOR, useTheme } from '../theme';
import type { Region, Story } from '../types';
import { Earth, PIN, useEarth } from './Earth';
import { NearTop, NearYou } from './Near';
import { StoryRow } from './Today';
import { Switch2 } from './Views';

/** Stories that happen in a part of the world. Every story is in one part only, so none is on the page twice. */
export const storiesIn = (list: Story[], r: Region): Story[] => list.filter((s) => partOf(s) === r);

export function World() {
  const { c, sz } = useTheme();
  const inset = useSafeAreaInsets();
  const W = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const { edition, read, set, continents, world: part, kinds, places: mine } = useStore();
  const [q, setQ] = useState('');
  const { events, load } = useEarth(part !== 'news');
  const home = homeOf(useStore()), news = useStore(editionKey);
  // Films, music and games are for those who choose them.
  const stories = useMemo(() => allOf(edition).filter((s) => !isSoft(s.topic)), [news]);
  const parts = useMemo(() => REGIONS.map((r) => ({ ...r, list: storiesIn(stories, r.key) })), [news]);
  const chosen = continents.length > 0, one = part === 'news' && continents.length === 1 ? continents[0] : undefined;
  const field = part === 'earth' ? MARKER.tech : part === 'near' ? MARKER.entertainment : one ? REGION_COLOR[one] : MARKER.world;
  const shown = chosen ? parts.filter((r) => continents.includes(r.key)) : parts;
  const inside = new Set(shown.flatMap((r) => r.list.map((s) => s.id))).size;
  const places = continents.map((r): Choice => `at:${r}`);
  const toggle = (r?: Region) => { if (r) set({ continents: flip(continents, r) }); };
  const word = q.trim();
  const hits = word.length > 1 ? stories.filter((s) => matches(s, [word])) : [];

  const open = (id: string, r?: Region) => { tick(); set({ tab: 'today', visit: !r ? [] : continents.length > 1 ? places : [`at:${r}`], unread: false, jump: id }); };
  // A tap on a country opens its news. When there is none today, the search looks further.
  const visitLand = (iso: string) => {
    const all = stories.filter((s) => s.countries[0] === iso), s = all.find((x) => !read[x.id]) ?? all[0] ?? stories.find((x) => x.countries.includes(iso));
    if (s) open(s.id, partOf(s)); else { tick(); setQ(countryName(iso)); }
  };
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
          {part === 'near' ? <NearTop /> : part === 'earth' ? <Txt size={16} lh={22} color="#000000">The weather where you want to know it, and storms, floods, fires and more around the world.</Txt> : null}
        </View>
        {one ? <RegionMap region={one} lit={EVERYWHERE} width={W} height={W * MAP_SHAPE} middle onCountry={visitLand} /> : <DotMap lit={part === 'near' ? home ? [home.country] : [] : part !== 'news' ? [] : chosen ? EVERYWHERE.filter((x) => continents.includes(regionOf(x) as Region)) : EVERYWHERE} width={W} color="#000000" dim={QUIET} only={part === 'news' ? continents : undefined}
          pins={part === 'earth' ? [...[...list].reverse().map((e) => ({ lat: e.lat, lng: e.lng, color: PIN[e.kind], size: e.kind === 'quake' ? Math.max(1, (e.size! - 4) * 0.95) : e.level ? 2.3 : 1.6 })), ...mine.map((p) => ({ lat: p.lat, lng: p.lng, color: '#FFFFFF', size: 1.7 }))] : part === 'near' && home ? [{ lat: home.lat, lng: home.lng, color: '#FFFFFF', size: 2.3 }] : undefined}
          onCountry={part === 'news' ? (iso) => { tick(); toggle(regionOf(iso)); } : undefined} />}
      </View>

      {part === 'near' ? <View style={along()}><NearYou events={events} /></View> : part === 'earth' ? (
        <View style={along()}><Earth events={events} load={load} /></View>
      ) : (
        <View style={along()}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={ACROSS} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16, gap: 8 }}>
            <Option on={!chosen} onPress={() => set({ continents: [] })} label="All continents">All</Option>
            {parts.map((r) => <Option key={r.key} on={continents.includes(r.key)} count={r.list.length} onPress={() => toggle(r.key)}>{r.name}</Option>)}
          </ScrollView>
          <View style={{ paddingHorizontal: 22, paddingTop: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 8, paddingHorizontal: 14, height: 50 }}>
              <Icon name="search" size={20} color={c.soft} />
              <TextInput value={q} onChangeText={setQ} placeholder={tr('Search a place, person or topic')} placeholderTextColor={c.soft} returnKeyType="search" autoCorrect={false} accessibilityLabel={tr('Search')}
                style={{ flex: 1, minWidth: 0, height: 50, ...typing(), fontSize: sz(17), color: c.ink, outlineStyle: 'none' } as any} />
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
                {continents.length ? null : <GameDoor style={{ marginTop: 16 }} />}
                {shown.map((r) => <Continent key={r.key} region={r.key} name={r.name} list={r.list} many={!chosen} alone={!!one} width={W - 44} onOpen={(id) => open(id, r.key)} />)}
              </>
            )}
          </View>
        </View>
      )}
    </ScrollView>
    </View>
  );
}

/** One part of the world: its biggest story with a picture, then the other major ones, and then the news of every other country there. */
function Continent({ region, name, list, width, many, alone, onOpen }: { region: Region; name: string; list: Story[]; width: number; many: boolean; alone: boolean; onOpen: (id: string) => void }) {
  const { c, k } = useTheme();
  const { read, set } = useStore();
  // No word of the name may break in two, also with very large letters.
  const field = width - 165, over = /[\u0400-\u06ff]/.test(tr(name)) ? 1.16 : FOREIGN.test(tr(name)) ? 0.9 : 1;
  const big = fit([30, 27, 25, 23, 21, 19, 17, 15, 13], (x) => (Math.max(...tr(name).split(' ').map((w) => textWidth(w, x * k, 'extra', true))) * over > field ? 999 : lines(name, x * k * over, field, 'extra', true) * x * 1.08 * k + 20 * k + 12), 98);
  const lead = list.slice(0, 3).find((s) => s.picture) ?? list[0];
  const rows = list.filter((s) => s !== lead).slice(0, many ? 3 : 7);
  const left = list.filter((s) => !read[s.id]).length;
  return (
    <View style={{ paddingTop: alone ? 26 : 36 }}>
      {alone ? (
        // The map of this part of the world stands at the top of the page already.
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, paddingBottom: 12 }}>
          <Txt size={name.length > 14 ? 25 : 32} lh={name.length > 14 ? 30 : 36} font="extra" tight accessibilityRole="header" style={{ flexShrink: 1 }}>{name}</Txt>
          {list.length ? <Txt size={14.5} lh={20} font="bold" color={c.soft}>{left ? `${left} to read` : 'All read'}</Txt> : null}
        </View>
      ) : (
        <View style={{ minHeight: 104, borderRadius: 14, backgroundColor: REGION_COLOR[region], overflow: 'hidden', marginBottom: 12 }}>
          <View style={{ position: 'absolute', right: 10, top: 6, bottom: 6 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><RegionMap region={region} lit={EVERYWHERE} width={168} height={92} /></View>
          <View style={{ flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 15, paddingTop: 8, paddingBottom: 12, paddingRight: 150 }}>
            <Txt size={big} lh={big * 1.08} font="extra" tight color="#000000" accessibilityRole="header">{name}</Txt>
            {list.length ? <Txt size={14.5} lh={20} font="bold" color="#000000">{left ? `${left} to read` : 'All read'}</Txt> : null}
          </View>
        </View>
      )}
      {lead ? (
        <>
          <LeadCard story={lead} width={width} onOpen={() => onOpen(lead.id)} />
          <Line1 />
          {rows.map((s) => <StoryRow key={s.id} story={s} faded={!!read[s.id]} onPress={() => onOpen(s.id)} />)}
          {list.length > 1 ? <Button kind="quiet" onPress={() => { tick(); set({ tab: 'today', visit: [`at:${region}`], unread: false }); }} style={{ marginTop: 14 }}>{`Swipe through all ${list.length}`}</Button> : null}
        </>
      ) : null}
      {many ? <Row icon="map-pin" title="Country by country" onPress={() => { tick(); set({ continents: [region] }); }} /> : <Lands region={region} list={list} above={lead ? [lead, ...rows] : []} onOpen={onOpen} />}
    </View>
  );
}

/** Every country that is not on the page yet, from A to Z, with its top story. Those without one today lead to a search. */
function Lands({ region, list, above, onOpen }: { region: Region; list: Story[]; above: Story[]; onOpen: (id: string) => void }) {
  const { c } = useTheme();
  const { read } = useStore();
  const { countries, places } = landsOf(region), told = new Set(above.map((s) => s.countries[0]));
  const of = (iso: string) => list.find((s) => s.countries[0] === iso && !above.includes(s));
  const quiet = [...countries, ...places].filter((iso) => !told.has(iso) && !of(iso));
  const row = (iso: string) => {
    const s = told.has(iso) ? undefined : of(iso);
    if (!s) return null;
    const old = !!read[s.id];
    return (
      <React.Fragment key={iso}>
        <Press onPress={() => onOpen(s.id)} label={said(countryName(iso), s.headline, old ? 'Read' : 'To read')} style={{ paddingVertical: 12, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt size={15} lh={20} font="extra" color={old ? c.soft : c.ink}>{countryName(iso)}</Txt>
            {/* Where little is reported, the last news can be some days old. */}
            <Txt size={14} lh={20} color={c.soft} style={{ flex: 1 }}>{now() - Date.parse(s.updatedAt ?? s.publishedAt) > 2.5 * 864e5 ? ago(s.updatedAt ?? s.publishedAt) : ''}</Txt>
            {old ? <Icon name="check" size={16} color={c.soft} weight={2.6} /> : <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.pen }} />}
          </View>
          <Txt size={16.5} lh={23} color={old ? c.soft : c.ink}>{s.headline}</Txt>
        </Press>
        <Line1 />
      </React.Fragment>
    );
  };
  const head = (t: string) => <Txt size={21} lh={26} font="extra" tight accessibilityRole="header" style={{ paddingTop: 30, paddingBottom: 6 }}>{t}</Txt>;
  const rows = countries.map(row).filter(Boolean), more = places.map(row).filter(Boolean);
  return (
    <>
      {rows.length ? <>{head('Country by country')}{rows}</> : null}
      {more.length ? <>{head('Also on the map')}{more}</> : null}
      {quiet.length ? <>{head('Look up the news from')}<Options>{quiet.map((iso) => (
        <Press key={iso} href={newsSearch(countryName(iso))} label={`Search the news from ${countryName(iso)}`} style={{ minHeight: 44, paddingHorizontal: 13, gap: 7, flexDirection: 'row', alignItems: 'center', borderRadius: 6, backgroundColor: c.surface }}>
          <Icon name="search" size={15} color={c.soft} />
          <Txt size={15.5} lh={21} font="bold">{countryName(iso)}</Txt>
        </Press>
      ))}</Options></> : null}
    </>
  );
}
