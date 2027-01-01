import React, { useEffect, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { MAX_WIDTH } from '../components/Sheet';
import { iconOf } from '../components/SkyIcon';
import { Drawing } from '../components/StoryArt';
import { Button, Icon, Line1, Marked, Option, Options, Press, tick, Txt } from '../components/ui';
import { useSuggestions } from '../components/Cities';
import { useFindMe, Where } from '../components/Where';
import { PREVIEW } from '../config';
import { allOf } from '../lib/all';
import { inCountry } from '../lib/geo';
import { oneByOne, refreshNear } from '../lib/near';
import { kmBetween, placeNote } from '../lib/places';
import { guessScene } from '../lib/scenes';
import { ago } from '../lib/time';
import { degrees, outlook, skyName, usesFahrenheit, useWeather } from '../lib/weather';
import { isSoft } from '../lib/topics';
import { homeOf, moreOf, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { EarthEvent, Headline, Scene, Story, Topic } from '../types';
import { EventRow } from './Earth';
import { StoryRow } from './Today';

/** The colour that goes with a drawing. */
const TOPIC: [Topic, Scene[]][] = [
  ['climate', ['flood', 'storm', 'heat', 'fire', 'quake', 'volcano', 'snow', 'weather', 'forest', 'sea', 'animal', 'wind', 'farm']], ['business', ['ship', 'oil', 'power', 'factory', 'mine', 'money', 'market', 'food', 'shop', 'house']],
  ['tech', ['chip', 'phone', 'robot', 'lock', 'car', 'bus', 'plane', 'train', 'nuclear']], ['science', ['space', 'lab', 'school', 'book']], ['health', ['virus', 'health', 'hospital', 'medicine']], ['sport', ['football', 'cricket', 'race', 'trophy']], ['culture', ['paper', 'museum', 'faith', 'people', 'protest']],
];
const colorOf = (s: Scene) => MARKER[TOPIC.find(([, l]) => l.includes(s))?.[0] ?? 'world'];

/** The coloured top: where the reader is, and the weather there. Or the question. */
export function NearTop() {
  const s = useStore(), home = homeOf(s), { weather } = useWeather();
  const [open, setOpen] = useState(false);
  const me = useFindMe(), w = home && weather[home.id], f = usesFahrenheit(s.settings.fahrenheit);
  const line = w ? outlook(w, f).replace(/\.$/, '') : '';
  return (
    <View style={{ gap: 14, paddingTop: 6 }}>
      {home ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt size={home.name.length > 13 ? 30 : 38} lh={home.name.length > 13 ? 34 : 41} font="extra" tight color="#000000" accessibilityRole="header">{home.name}</Txt>
              <Txt size={16} lh={22} font="medium" color="#000000">{placeNote(home)}</Txt>
            </View>
            {w ? (
              <Press label={`${degrees(w.temp, f)}, ${skyName(w.sky, w.day)}. See the week`} onPress={() => { tick(); s.set({ world: 'earth' }); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                <Icon name={iconOf(w.sky, w.day)} size={38} color="#000000" weight={1.9} />
                <Txt size={44} lh={46} font="extra" tight color="#000000">{degrees(w.temp, f)}</Txt>
              </Press>
            ) : null}
          </View>
          {line ? <Marked text={line} keyline={line} marker="#FFFFFF" size={18} lh={27} font="medium" color="#000000" /> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button kind="ink" icon="map-pin" onPress={() => { tick(); setOpen(true); }} style={{ flex: 1 }} label="Change your place">Change</Button>
            {w ? <Button kind="line" onPress={() => { tick(); s.set({ world: 'earth' }); }} style={{ flex: 1 }}>Weather</Button> : null}
          </View>
        </>
      ) : (
        <>
          <Txt size={38} lh={41} font="extra" tight color="#000000" accessibilityRole="header">What is new where you live?</Txt>
          <Txt size={18} lh={26} font="medium" color="#000000">{me.note ?? 'Set your place. You get its news, its weather, and how far away storms, fires and earthquakes are.'}</Txt>
          <View style={{ gap: 10 }}>
            <Button kind="ink" icon="locate-fixed" onPress={() => void me.find()}>{me.label}</Button>
            <Button kind="line" icon="search" onPress={() => { tick(); setOpen(true); }}>Type my city</Button>
          </View>
        </>
      )}
      <Where open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

const Head = ({ children }: { children: string }) => <Txt size={27} lh={31} font="extra" tight accessibilityRole="header" style={{ paddingTop: 30, paddingBottom: 10 }}>{children}</Txt>;

/** Some large cities to tap, so nobody has to type. */
function Start() {
  const { start } = useSuggestions(true);
  return start.length ? (
    <View style={{ paddingHorizontal: 22, paddingBottom: 34 }}>
      <Head>Large cities</Head>
      <Options>{start.slice(0, 12).map((p) => <Option key={p.id} on={false} onPress={() => useStore.getState().setHome(p)}>{p.name}</Option>)}</Options>
    </View>
  ) : null;
}

/** News sites of the city, stories about the country, and nature within reach. */
export function NearYou({ events }: { events: EarthEvent[] | 'busy' | 'offline' }) {
  const { c } = useTheme();
  const s = useStore(), home = homeOf(s), { edition, read, near, set } = s;
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - 44;
  const [all, setAll] = useState(false);
  const [tried, setTried] = useState(false);
  useEffect(() => { setTried(false); setAll(false); void refreshNear().finally(() => setTried(true)); }, [home?.id, edition?.generatedAt]);
  if (!home) return <Start />;
  const land = inCountry(home.country), list = near?.place === home.id ? near.list : [];
  const town = list.filter((h) => h.local), wide = list.filter((h) => !h.local);
  const stories = allOf(edition).filter((x) => !isSoft(x.topic) && x.countries.includes(home.country));
  // What the papers of the country write, collected by the newsroom. Every paper has its turn.
  const more = moreOf(s, home.country).filter((x) => !isSoft(x.topic) && x.sources[0] && !stories.some((y) => y.id === x.id)), papers = more.filter((x) => x.sources[0].country === home.country);
  const own = oneByOne(papers.length > 4 ? papers : more, (x) => x.sources[0].outlet);
  const close = (Array.isArray(events) ? events : []).map((e) => ({ e, km: kmBetween(home, e) })).filter((x) => x.km < 1500).sort((a, b) => a.km - b.km).slice(0, 5);
  const open = (id?: string) => { tick(); set({ tab: 'today', visit: [`in:${home.country}`], unread: false, ...(id ? { jump: id } : {}) }); };
  return (
    <View style={{ paddingHorizontal: 22 }}>
      {town.length ? (
        <>
          <Head>{`Around ${home.name.replace(/^Near /, '')}`}</Head>
          <First item={town[0]} width={width} />
          {town.slice(1, all ? 16 : 7).map((h) => <Row1 key={h.id} item={h} />)}
          {town.length > 7 && !all ? <Button kind="quiet" onPress={() => { tick(); setAll(true); }} style={{ marginTop: 14 }}>Show more</Button> : null}
        </>
      ) : null}
      {!list.length && !own.length ? <Txt size={17} lh={25} color={c.soft} style={{ paddingTop: 24 }}>{tried ? `No news site from ${land} answered. Try again later.` : 'Reading the news sites near you'}</Txt> : null}
      {PREVIEW && !town.length ? <Txt size={16} lh={23} color={c.soft} style={{ paddingTop: 22 }}>This preview has local news for some US cities only. The phone app reads the news sites of your own area.</Txt> : null}
      {own.length > 2 ? (
        <>
          <Head>{`From ${land}`}</Head>
          {!town.length ? <First item={headlineOf(own[0])} width={width} onPress={() => open(own[0].id)} /> : null}
          {own.slice(town.length ? 0 : 1, 8).map((x) => <Row1 key={x.id} item={headlineOf(x)} faded={!!read[x.id]} onPress={() => open(x.id)} />)}
          {own.length > 8 ? <Button kind="quiet" onPress={() => open()} style={{ marginTop: 14 }}>{`Swipe through all ${own.length + stories.length}`}</Button> : null}
        </>
      ) : wide.length ? <><Head>{`From ${land}`}</Head>{!town.length ? <First item={wide[0]} width={width} /> : null}{wide.slice(town.length ? 0 : 1, town.length ? 5 : 9).map((h) => <Row1 key={h.id} item={h} />)}</> : null}
      {stories.length ? (
        <>
          <Head>{`${land.replace(/^the /, 'The ')} in the world’s news`}</Head>
          {stories.slice(0, 5).map((x) => <StoryRow key={x.id} story={x} faded={!!read[x.id]} onPress={() => open(x.id)} />)}
          {own.length <= 8 && stories.length > 1 ? <Button kind="quiet" onPress={() => open()} style={{ marginTop: 14 }}>{`Swipe through all ${own.length + stories.length}`}</Button> : null}
        </>
      ) : null}
      {close.length ? <><Head>Nature near you</Head>{close.map(({ e }) => <EventRow key={e.id} event={e} />)}</> : null}
      <Txt size={14} lh={20} color={c.soft} style={{ paddingTop: 22 }}>{'The headlines belong to the papers named beside them. An arrow means that a tap opens the page of the paper.'}</Txt>
    </View>
  );
}

const sceneOf = (h: Headline) => guessScene(h.title, '', 'world');
const label = (h: Headline) => `${h.title}. ${h.outlet}`;
const headlineOf = (x: Story): Headline => ({ id: x.id, title: x.headline, outlet: x.sources[0].outlet, url: x.sources[0].url, at: x.updatedAt ?? x.publishedAt });
/** The first headline is large, on a drawing of what it is about. */
function First({ item: h, width, onPress }: { item: Headline; width: number; onPress?: () => void }) {
  const { c } = useTheme();
  const scene = sceneOf(h);
  return (
    <Press {...(onPress ? { onPress } : { href: h.url })} label={label(h)} style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: c.surface, marginBottom: 8 }}>
      <Drawing art={scene} marker={colorOf(scene)} width={width} height={Math.round(width * 0.42)} />
      <View style={{ padding: 16, gap: 7 }}>
        <Txt size={23} lh={29} font="extra" tight>{h.title}</Txt>
        <Source item={h} inside={!!onPress} />
      </View>
    </Press>
  );
}
function Row1({ item: h, onPress, faded }: { item: Headline; onPress?: () => void; faded?: boolean }) {
  const { c } = useTheme();
  const scene = sceneOf(h);
  return (
    <>
      <Press {...(onPress ? { onPress } : { href: h.url })} label={label(h)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 }}>
        <View style={{ borderRadius: 10, overflow: 'hidden' }}><Drawing art={scene} marker={colorOf(scene)} width={72} height={66} /></View>
        <View style={{ flex: 1, gap: 4 }}><Txt size={17} lh={23} font="semi" color={faded ? c.soft : c.ink}>{h.title}</Txt><Source item={h} inside={!!onPress} /></View>
      </Press>
      <Line1 />
    </>
  );
}
function Source({ item: h, inside }: { item: Headline; inside?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <Txt size={14} lh={19} font="bold" numberOfLines={1} style={{ flexShrink: 1 }}>{h.outlet}</Txt>
      <Txt size={14} lh={19} color={c.soft}>{ago(h.at)}</Txt>
      {inside ? null : <Icon name="external-link" size={14} color={c.soft} />}
    </View>
  );
}
