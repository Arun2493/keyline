import React, { useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { CityFinder, CityHead, useSuggestions } from '../components/Cities';
import { EventPage, LiveMaps } from '../components/EventPage';
import { Sheet } from '../components/Sheet';
import { iconOf } from '../components/SkyIcon';
import { useFindMe } from '../components/Where';
import { Drawing } from '../components/StoryArt';
import { ACROSS, Button, Icon, Line1, Marked, Option, Options, Press, tick, Txt } from '../components/ui';
import { PREVIEW } from '../config';
import { tr } from '../lib/lang';
import { earthNow, eventName, eventNote, eventPlace, KINDS, mixEarth } from '../lib/earth';
import { kmBetween, placeNote } from '../lib/places';
import { ago, dayMonth } from '../lib/time';
import { airName, clock, dayName, degrees, headsUp, localTime, nextDays, nextHours, outlook, skyName, speed, usesFahrenheit, useWeather, windName } from '../lib/weather';
import { flip, homeOf, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { EarthEvent, EarthKind, Scene, Place, Sky, Weather } from '../types';
import { StoryRow } from './Today';

/** The colours of the pins on the map. The list shows the same dot beside each event. */
export const PIN: Record<EarthKind, string> = {
  storm: '#1B3BD6', flood: '#00748A', fire: '#D8300F', drought: '#8A5A00', heat: '#B5174F', snow: '#4A6FA5', volcano: '#000000', quake: '#7A2BBF', dust: '#6B5B3E', slide: '#4E6B1F', ice: '#3A7CA5',
};
/** The same colours, lighter, behind the drawings in the list. */
const TINT: Record<EarthKind, string> = {
  storm: '#A9B8FF', flood: '#86DDEB', fire: '#FFA48C', drought: '#F2CE84', heat: '#FFA3C4', snow: '#C4D6F5', volcano: '#D3D3D8', quake: '#DDB8FF', dust: '#DCCBAA', slide: '#C9E29A', ice: '#B8E0F5',
};
const SCENE: Record<EarthKind, Scene> = { storm: 'storm', flood: 'flood', fire: 'fire', drought: 'heat', heat: 'heat', snow: 'snow', volcano: 'volcano', quake: 'quake', dust: 'storm', slide: 'flood', ice: 'sea' };

export function useEarth(on: boolean) {
  const edition = useStore((s) => s.edition);
  const [events, setEvents] = useState<EarthEvent[] | 'busy' | 'offline'>('busy');
  const load = () => { setEvents((e) => (Array.isArray(e) ? e : 'busy')); earthNow(edition).then(setEvents, () => setEvents((e) => (Array.isArray(e) ? e : 'offline'))); };
  useEffect(() => { if (on) load(); }, [on, edition?.generatedAt]);
  return { events, load };
}

/** The weather where the reader wants to know it, and what nature does around the world. */
export function Earth({ events, load }: { events: EarthEvent[] | 'busy' | 'offline'; load: () => void }) {
  return (
    <View style={{ paddingHorizontal: 22, paddingTop: 22 }}>
      <MyPlaces />
      <Maps />
      <Planet events={events} load={load} />
      <InTheNews />
      <Txt size={14} lh={20} color={useTheme().c.soft} style={{ paddingTop: 26 }}>For your own safety, follow your local authorities. This page is for information only.</Txt>
      <Txt size={14} lh={20} color={useTheme().c.soft} style={{ paddingTop: 8 }}>Weather: Open-Meteo.com and MET Norway. Warnings in the US: National Weather Service. Nature: GDACS of the UN and the EU, NASA and the US Geological Survey. Cities: GeoNames.</Txt>
    </View>
  );
}

/** Maps that move, for the first place of the reader. Without a place they show the Atlantic with land on both sides. */
function Maps() {
  const { places } = useStore(), home = useStore(homeOf), p = home ?? places[0] ?? { lat: 30, lng: -20 };
  return <View style={{ paddingTop: 30 }}><Head>Live weather maps</Head><LiveMaps lat={p.lat} lng={p.lng} /></View>;
}

const Head = ({ children, right }: { children: string; right?: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 12 }}>
    <Txt size={27} lh={31} font="extra" tight accessibilityRole="header" style={{ flex: 1 }}>{children}</Txt>
    {right}
  </View>
);

// ---- Weather ----
/** Sun is yellow, rain is blue, snow is lilac. Black text sits on all of them. */
const FIELD: Record<Sky, string> = { clear: MARKER.world, fair: '#CDF3FF', cloudy: '#DDE2EA', fog: '#DDE2EA', drizzle: MARKER.tech, rain: MARKER.tech, downpour: '#7FC4FF', sleet: MARKER.science, snow: MARKER.science, thunder: MARKER.culture };

/** Clear nights are blue with white text. */
const isNight = (w: Weather) => !w.day && (w.sky === 'clear' || w.sky === 'fair' || w.sky === 'cloudy' || w.sky === 'fog');

function MyPlaces() {
  const { c } = useTheme();
  const { places, weather, state, again } = useWeather();
  const { settings, setSettings } = useStore();
  const f = usesFahrenheit(settings.fahrenheit);
  const [open, setOpen] = useState<string | undefined>();
  const [picking, setPicking] = useState(false);
  const shown = open ?? places[0]?.id, me = useFindMe();
  const { start } = useSuggestions(!places.length), toggle = useStore((s) => s.togglePlace);
  const unit = (is: boolean, t: string) => (
    <Press role="radio" selected={f === is} label={is ? 'Fahrenheit' : 'Celsius'} onPress={() => { tick(); setSettings({ fahrenheit: is }); }} style={{ minWidth: 44, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 6, backgroundColor: f === is ? c.ink : c.surface }}>
      <Txt size={15.5} lh={20} font="bold" color={f === is ? c.bg : c.soft}>{t}</Txt>
    </Press>
  );
  return (
    <View style={{ paddingBottom: 34 }}>
      <Head right={places.length ? <View style={{ flexDirection: 'row', gap: 6 }}>{unit(false, '°C')}{unit(true, '°F')}</View> : null}>Your weather</Head>
      {places.length ? (
        <View style={{ gap: 12 }}>
          {places.map((p) => <WeatherCard key={p.id} place={p} w={weather[p.id]} f={f} open={shown === p.id} onOpen={() => { tick(); setOpen(shown === p.id ? 'none' : p.id); }} state={state} again={again} />)}
          <Button kind="quiet" icon="plus" onPress={() => { tick(); setPicking(true); }}>Add or remove places</Button>
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          <Txt size={17} lh={25}>Tap a city to see its weather now, the next hours and the week. You also hear about it when bad weather is coming.</Txt>
          {start.length ? <Options>{start.slice(0, 7).map((p) => <Option key={p.id} on={false} onPress={() => toggle(p)}>{p.name}</Option>)}</Options> : null}
          <Button icon="locate-fixed" onPress={() => void me.find()}>{me.label}</Button>
          {me.note ? <Txt size={15} lh={22} font="semi">{me.note}</Txt> : null}
          <Button kind="quiet" icon="search" onPress={() => { tick(); setPicking(true); }}>Find any other place</Button>
        </View>
      )}
      <Places open={picking} onClose={() => setPicking(false)} />
    </View>
  );
}

function WeatherCard({ place, w, f, open, onOpen, state, again }: { place: Place; w?: Weather; f: boolean; open: boolean; onOpen: () => void; state: 'busy' | 'ready' | 'offline'; again: () => void }) {
  const { c } = useTheme();
  const toggle = useStore((s) => s.togglePlace), here = useStore((s) => s.home === place.id);
  const remove = (
    <Press label={`Remove ${place.name}`} onPress={() => { tick(); toggle(place); }} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44, alignSelf: 'flex-start' }}>
      <Icon name="trash-2" size={18} color={c.soft} /><Txt size={15.5} lh={21} font="bold" color={c.soft}>{`Remove ${place.name}`}</Txt>
    </Press>
  );
  if (!w) {
    return (
      <View style={{ borderRadius: 12, backgroundColor: c.surface, padding: 18, gap: 8 }}>
        <Txt size={20} lh={25} font="bold">{place.name}</Txt>
        <Txt size={16} lh={23} color={c.soft}>{PREVIEW ? 'This preview only has the weather of some large cities. The phone app gets it live for every place.' : state === 'offline' ? 'No weather service answered. Check your internet.' : 'Looking at the sky'}</Txt>
        {!PREVIEW && state === 'offline' ? <Button onPress={again}>Try again</Button> : null}
        {PREVIEW || state === 'offline' ? remove : null}
      </View>
    );
  }
  const [today] = nextDays(w, 1);
  const line = outlook(w, f), hints = headsUp(w, f).filter((h) => !w.warnings.some((x) => x.title.toLowerCase().includes(h.title.split(' ').pop()!.toLowerCase())));
  const small = speed(w.wind, f);
  const night = isNight(w), ink = night ? '#FFFFFF' : '#000000';
  return (
    <View style={{ borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: c.line }}>
      <Press onPress={onOpen} label={`${place.name}: ${degrees(w.temp, f)}, ${skyName(w.sky, w.day)}. ${line} ${open ? 'Close' : 'Open'}`} style={{ backgroundColor: night ? '#1B3BD6' : FIELD[w.sky], padding: 18, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {here ? <Icon name="map-pin" size={19} color={ink} weight={2.4} /> : null}
              <Txt size={21} lh={26} font="extra" tight color={ink} style={{ flexShrink: 1 }}>{place.name}</Txt>
            </View>
            <Txt size={14.5} lh={20} color={ink}>{`${placeNote(place)}, ${clock(localTime(w.offset), true)}`}</Txt>
          </View>
          <Icon name={iconOf(w.sky, w.day)} size={46} color={ink} weight={1.8} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14 }}>
          <Txt size={62} lh={62} font="extra" tight color={ink}>{degrees(w.temp, f)}</Txt>
          <View style={{ flex: 1, paddingBottom: 5 }}>
            <Txt size={18} lh={24} font="bold" color={ink}>{skyName(w.sky, w.day)}</Txt>
            {today ? <Txt size={15.5} lh={21} color={ink}>{`${degrees(today.low, f)} to ${degrees(today.high, f)} today`}</Txt> : null}
          </View>
        </View>
        <Marked text={line.replace(/\.$/, '')} keyline={line.replace(/\.$/, '')} marker={night ? MARKER.world : '#FFFFFF'} size={17} lh={25} font="medium" color="#000000" />
      </Press>
      {w.warnings.map((x) => (
        <Press key={x.title} href={x.url} label={`Official warning: ${x.title}`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: 18, paddingVertical: 12, backgroundColor: x.severe ? MARKER.sport : MARKER.business }}>
          <Icon name="triangle-alert" size={21} color="#000000" weight={2.4} />
          <Txt size={16} lh={22} font="bold" color="#000000" style={{ flex: 1 }}>{`${x.title}${x.until ? `, until ${dayName(x.until.slice(0, 10), localTime(w.offset).slice(0, 10)).replace('Today', 'today')} ${clock(x.until)}` : ''}`}</Txt>
          <Icon name="external-link" size={17} color="#000000" />
        </Press>
      ))}
      {hints.map((h) => (
        <View key={h.key} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: 18, paddingVertical: 12, backgroundColor: MARKER.business }}>
          <Icon name="triangle-alert" size={21} color="#000000" weight={2.4} />
          <Txt size={16} lh={22} color="#000000" style={{ flex: 1 }}><Txt size={16} lh={22} font="bold" color="#000000">{`${h.title}. `}</Txt>{h.text}</Txt>
        </View>
      ))}
      {open ? (
        <View style={{ paddingVertical: 16, gap: 16 }}>
          <Hours w={w} f={f} />
          <Days w={w} f={f} />
          <View style={{ paddingHorizontal: 18, gap: 4 }}>
            <Txt size={16} lh={23}>{[w.feels !== undefined ? `Feels like ${degrees(w.feels, f)}` : '', `${windName(w.wind).toLowerCase()}, ${small}`].filter(Boolean).join(', ').replace(/^./, (x) => x.toUpperCase())}.</Txt>
            {w.humidity !== undefined || w.air !== undefined ? <Txt size={16} lh={23}>{[w.humidity !== undefined ? `Humidity ${Math.round(w.humidity)} percent.` : '', w.air !== undefined ? `Air quality ${w.air}: ${airName(w.air)}.` : ''].filter(Boolean).join(' ')}</Txt> : null}
            <Txt size={14} lh={20} color={c.soft}>{PREVIEW ? `${w.from}. Fixed in this preview, live in the phone app.` : `Updated ${ago(w.at)}. ${w.from}`}</Txt>
            {remove}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Hours({ w, f }: { w: Weather; f: boolean }) {
  const { c } = useTheme();
  const list = nextHours(w, 24);
  if (list.length < 3) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={ACROSS} contentContainerStyle={{ paddingHorizontal: 12 }}>
      {list.map((h, i) => (
        <View key={h.at} accessible accessibilityLabel={`${i ? clock(h.at) : tr('Now')}: ${degrees(h.temp, f)}, ${tr(skyName(h.sky, h.day))}`} style={{ width: 58, alignItems: 'center', gap: 5 }}>
          <Txt size={14} lh={19} color={c.soft}>{i ? clock(h.at) : 'Now'}</Txt>
          <Icon name={iconOf(h.sky, h.day)} size={24} />
          <Txt size={16.5} lh={22} font="bold">{degrees(h.temp, f)}</Txt>
          <Txt size={13} lh={17} font="medium" color={c.pen}>{(h.chance ?? 0) >= 15 ? `${Math.round(h.chance! / 5) * 5}%` : ' '}</Txt>
        </View>
      ))}
    </ScrollView>
  );
}

/** The week. The bar shows each day's range against the coldest and warmest of all days. */
function Days({ w, f }: { w: Weather; f: boolean }) {
  const { c } = useTheme();
  // A small phone gets short names of the days, so the bar keeps its room.
  const small = useWindowDimensions().width < 390;
  const list = nextDays(w, 7), name = (d: string) => { const n = dayName(d, localTime(w.offset).slice(0, 10)); return small && n !== 'Today' ? n.slice(0, 3) : n; };
  if (!list.length) return null;
  const low = Math.min(...list.map((d) => d.low)), high = Math.max(...list.map((d) => d.high)), all = Math.max(1, high - low);
  return (
    <View style={{ paddingHorizontal: 18 }}>
      {list.map((d) => (
        <View key={d.date} accessible accessibilityLabel={`${tr(dayName(d.date, localTime(w.offset).slice(0, 10)))}: ${tr(skyName(d.sky))}, ${tr(`${degrees(d.low, f)} to ${degrees(d.high, f)}`)}${(d.chance ?? 0) >= 15 ? `, ${tr(`${Math.round(d.chance!)} percent chance of rain or snow`)}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 42, borderTopWidth: 1, borderTopColor: c.line }}>
          <Txt size={16} lh={21} font="medium" numberOfLines={1} style={{ width: small ? 48 : 92 }}>{name(d.date)}</Txt>
          <Icon name={iconOf(d.sky, true)} size={22} />
          <Txt size={13.5} lh={18} font="medium" color={c.pen} style={{ width: 36 }}>{(d.chance ?? 0) >= 15 ? `${Math.round(d.chance! / 5) * 5}%` : ''}</Txt>
          <Txt size={16} lh={21} color={c.soft} style={{ width: 34, textAlign: 'right' }}>{degrees(d.low, f)}</Txt>
          <View style={{ flex: 1, height: 8, backgroundColor: c.surface }}>
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${((d.low - low) / all) * 100}%`, width: `${Math.max(6, ((d.high - d.low) / all) * 100)}%`, backgroundColor: MARKER.business }} />
          </View>
          <Txt size={16} lh={21} font="bold" style={{ width: 34, textAlign: 'right' }}>{degrees(d.high, f)}</Txt>
        </View>
      ))}
    </View>
  );
}

/** Finds a city and adds it. A second tap takes it away again. */
function Places({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { places, togglePlace } = useStore();
  const has = (p: Place) => places.some((x) => x.id === p.id);
  return (
    <Sheet open={open} onClose={onClose} title="Choose your places" tall footer={<Button onPress={onClose}>{places.length ? `Show the weather in ${places.length === 1 ? places[0].name : `${places.length} places`}` : 'Close'}</Button>}>
      <CityFinder on={open} has={has} onPick={togglePlace} note="Tap as many as you like. Tap again to undo. Your places stay on this phone.">
        {places.length ? <><CityHead>Your places</CityHead><Options>{places.map((p) => <Option key={p.id} on onPress={() => togglePlace(p)}>{p.name}</Option>)}</Options></> : null}
      </CityFinder>
    </Sheet>
  );
}

// ---- Nature around the world ----
/** "About 640 km from you", or miles where people use them. */
export const farAway = (km: number, miles: boolean) => { const n = miles ? km * 0.6214 : km, step = n < 100 ? 10 : n < 1000 ? 50 : 100; return `About ${Math.max(step, Math.round(n / step) * step).toLocaleString('en-US')} ${miles ? 'miles' : 'km'} from you`; };
/** One event with its drawing. When we know where the reader is and it is not too far, it says how far. */
export function EventRow({ event: e }: { event: EarthEvent }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const f = usesFahrenheit(useStore((s) => s.settings.fahrenheit)), home = useStore(homeOf), km = home ? kmBetween(home, e) : Infinity;
  return (
    <>
      <Press onPress={() => { tick(); setOpen(true); }} label={`${eventName(e)}, ${eventPlace(e)}`} style={{ paddingVertical: 14, flexDirection: 'row', gap: 14 }}>
        <View style={{ width: 68, height: 68 }}>
          <View style={{ borderRadius: 12, overflow: 'hidden' }}><Drawing art={SCENE[e.kind]} marker={TINT[e.kind]} width={68} height={68} /></View>
          <View style={{ position: 'absolute', right: -5, bottom: -5, width: 22, height: 22, borderRadius: 11, backgroundColor: PIN[e.kind], borderWidth: 3, borderColor: c.bg }} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={18} lh={25} font="bold">{eventName(e)}</Txt>
          <Txt size={16.5} lh={23}>{eventPlace(e)}</Txt>
          <Txt size={14.5} lh={20} color={c.soft}>{[e.since ? `Since ${dayMonth(Date.parse(`${e.since.slice(0, 10)}T12:00:00`))}.` : `${ago(e.at).replace(/^./, (x) => x.toUpperCase())}.`, eventNote(e, f)].filter(Boolean).join(' ')}</Txt>
          {km < 3000 ? <Txt size={14.5} lh={20} font="bold" color={c.pen}>{farAway(km, f)}</Txt> : null}
        </View>
        <Icon name="chevron-right" size={19} color={c.soft} />
      </Press>
      <Line1 />
      <EventPage event={open ? e : undefined} color={TINT[e.kind]} pin={PIN[e.kind]} onClose={() => setOpen(false)} />
    </>
  );
}

function Planet({ events, load }: { events: EarthEvent[] | 'busy' | 'offline'; load: () => void }) {
  const { c } = useTheme();
  const { kinds, set } = useStore();
  const [all, setAll] = useState(false);
  const list = Array.isArray(events) ? events : [];
  const there = KINDS.map((k) => ({ ...k, n: list.filter((e) => e.kind === k.key).length })).filter((k) => k.n);
  // A kind that is quiet today must not leave the page empty.
  const on = kinds.filter((k) => there.some((t) => t.key === k));
  const mixed = mixEarth(list, on);
  const shown = all ? mixed : mixed.slice(0, 9);
  return (
    <View style={{ paddingBottom: 30, paddingTop: 22 }}>
      <Head>Nature right now</Head>
      {events === 'busy' ? <Txt size={17} lh={25} color={c.soft} style={{ paddingVertical: 12 }}>Looking around the planet</Txt>
        : events === 'offline' ? <View style={{ gap: 14 }}><Txt size={17} lh={25} color={c.soft}>The nature services do not answer right now.</Txt><Button kind="quiet" onPress={load}>Try again</Button></View>
          : !list.length ? <Txt size={17} lh={25} color={c.soft}>A quiet planet: nothing large in the last days.</Txt> : (
            <>
              <Options>
                <Option on={!on.length} count={list.length} label="Everything" onPress={() => { set({ kinds: [] }); setAll(false); }}>All</Option>
                {there.map((k) => <Option key={k.key} on={on.includes(k.key)} count={k.n} label={`${k.name}, ${k.n}`} onPress={() => { set({ kinds: flip(on, k.key) }); setAll(false); }}>{k.name}</Option>)}
              </Options>
              <View style={{ paddingTop: 8 }}>
                {shown.map((e) => <EventRow key={e.id} event={e} />)}
              </View>
              {mixed.length > shown.length ? <Button kind="quiet" onPress={() => setAll(true)} style={{ marginTop: 14 }}>{`Show all ${mixed.length}`}</Button> : null}
            </>
          )}
    </View>
  );
}

/** The stories of this edition about weather, climate and nature. */
function InTheNews() {
  const { edition, read, set } = useStore();
  const list = (edition?.stories ?? []).filter((s) => s.topic === 'climate').slice(0, 7);
  if (!list.length) return null;
  return (
    <View>
      <Head>Weather and climate in the news</Head>
      <Line1 />
      {list.map((s) => <StoryRow key={s.id} story={s} faded={!!read[s.id]} onPress={() => { tick(); set({ tab: 'today', visit: ['climate'], unread: false, jump: s.id }); }} />)}
    </View>
  );
}
