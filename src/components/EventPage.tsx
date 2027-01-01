import React from 'react';
import { View } from 'react-native';
import { allOf } from '../lib/all';
import { eventName, eventNote, eventPlace } from '../lib/earth';
import { countryName } from '../lib/geo';
import { mapsFor } from '../lib/livemaps';
import { newsSearch } from '../lib/links';
import { kmBetween } from '../lib/places';
import { ago, dayMonth } from '../lib/time';
import { usesFahrenheit } from '../lib/weather';
import { homeOf, useStore } from '../store';
import { useTheme } from '../theme';
import type { EarthEvent, EarthKind, Story } from '../types';
import { DotMap, QUIET } from './DotMap';
import { Sheet, useRoom } from './Sheet';
import { StoryThumb } from './StoryPicture';
import { Icon, IconName, Line1, Press, tick, Txt } from './ui';

/** What such an event can do, and what helps. General advice, the same that rescue services give everywhere. */
const HELP: Record<EarthKind, { can: string; todo: string[] }> = {
  quake: { can: 'The ground shakes for seconds up to a few minutes. Weaker shocks can follow for days.', todo: ['While it shakes: get down, get under a table, hold on.', 'Afterwards: stay away from damaged buildings and from the coast.'] },
  storm: { can: 'Strong wind, very heavy rain and high waves. Streets can flood far from the coast.', todo: ['Stay inside and away from windows.', 'Charge your phone, and leave early when the authorities say so.'] },
  flood: { can: 'Water can rise within minutes, also where it does not rain.', todo: ['Go to higher ground.', 'Never walk or drive through moving water.'] },
  fire: { can: 'Fire moves fast with the wind. Smoke is harmful far away.', todo: ['Leave early when the authorities say so.', 'Keep windows closed when there is smoke.'] },
  drought: { can: 'Fields and wells dry out. Food can become scarce and more expensive.', todo: ['Save water where you can.', 'Follow the local rules for water and open fire.'] },
  heat: { can: 'Great heat is dangerous for older people, small children and the sick.', todo: ['Drink often, stay in the shade, rest at noon.', 'Look after older neighbours.'] },
  snow: { can: 'Roads, trains and power lines can fail.', todo: ['Stay off the roads if you can.', 'Keep warm clothes, water and light ready.'] },
  volcano: { can: 'Ash, gas and hot flows. Ash can stop planes far away.', todo: ['Keep out of the closed zones.', 'Cover nose and mouth when ash falls.'] },
  dust: { can: 'You may see only a few metres. The dust is hard on the lungs.', todo: ['Stay inside and close the windows.', 'If you drive, leave the road and wait.'] },
  slide: { can: 'Earth and rocks can come down again, above all after rain.', todo: ['Stay away from steep slopes.', 'Leave if you hear cracking or see new gaps in the ground.'] },
  ice: { can: 'Large pieces of ice drift with wind and current. Ships keep away from them.', todo: [] },
};
const WORDS: Record<EarthKind, RegExp> = {
  quake: /\b(earthquakes?|quakes?|tremors?|magnitude|seismic)\b/i, storm: /\b(storms?|cyclones?|hurricanes?|typhoons?|tornado\w*|winds?)\b/i, flood: /\b(floods?|flooding|flooded|heavy rain|rains|dam|landslides?|mudslides?)\b/i, fire: /\b(wild ?fires?|bush ?fires?|forest fires?|blazes?)\b/i,
  drought: /\b(droughts?|dry|harvests?|water shortage)\b/i, heat: /\b(heat|heatwaves?|hot)\b/i, snow: /\b(snow\w*|blizzards?|avalanches?|cold)\b/i, volcano: /\b(volcano\w*|eruptions?|erupts?|lava|ash)\b/i, dust: /\b(dust|sandstorms?)\b/i, slide: /\b(landslides?|mudslides?)\b/i, ice: /\b(icebergs?)\b/i,
};
/** Stories of today about this very event: the same country and the right words. */
export function newsAbout(e: EarthEvent, stories: Story[]): Story[] {
  const name = e.kind === 'storm' ? e.title.split(' ').pop()! : '', lands = e.countries?.length ? e.countries : [];
  const place = eventPlace(e).toLowerCase();
  return stories.filter((s) => { const t = `${s.headline} ${s.summary}`; return (name.length > 3 && t.includes(name)) || (WORDS[e.kind].test(s.headline) && (s.countries.some((c) => lands.includes(c)) || s.countries.some((c) => place.includes(countryName(c).toLowerCase())))); }).slice(0, 3);
}
const SOURCE = (url: string) => (/usgs/.test(url) ? 'US Geological Survey' : /nasa|eonet|firms/.test(url) ? 'NASA' : /gdacs/.test(url) ? 'GDACS, the disaster service of the UN and the EU' : 'the service that reports it');

/** Live maps of others, as large buttons. */
export function LiveMaps({ lat, lng, kind }: { lat: number; lng: number; kind?: EarthKind }) {
  const { c } = useTheme();
  return (
    <View>
      {mapsFor(kind).map((m, i) => (
        <View key={m.name}>
          {i ? <Line1 /> : null}
          <Press href={m.url(lat, lng)} label={`${m.name}: ${m.note}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 60, paddingVertical: 8 }}>
            <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name={MAP_ICON[m.name] ?? 'globe'} size={20} /></View>
            <View style={{ flex: 1 }}>
              <Txt asIs size={17} lh={22} font="bold">{m.name}</Txt>
              <Txt size={14.5} lh={20} color={c.soft}>{m.note}</Txt>
            </View>
            <Icon name="external-link" size={17} color={c.soft} />
          </Press>
        </View>
      ))}
    </View>
  );
}
const MAP_ICON: Record<string, IconName> = { Windy: 'wind', 'Zoom Earth': 'globe', Ventusky: 'thermometer', RainViewer: 'cloud-rain', 'Earth Nullschool': 'waves', 'NASA fire map': 'flame', 'USGS earthquake map': 'activity' };

const Part = ({ children }: { children: string }) => <Txt size={20} lh={25} font="extra" tight accessibilityRole="header" style={{ paddingTop: 24, paddingBottom: 6 }}>{children}</Txt>;

/** A storm, a flood or an earthquake in our own words, instead of the page of a service that is made for experts. */
export function EventPage({ event: e, color, pin, onClose }: { event?: EarthEvent; color: string; pin: string; onClose: () => void }) {
  return <Sheet open={!!e} onClose={onClose} title={e ? eventName(e) : ''} tall>{e ? <Inside e={e} color={color} pin={pin} onClose={onClose} /> : null}</Sheet>;
}
function Inside({ e, color, pin, onClose }: { e: EarthEvent; color: string; pin: string; onClose: () => void }) {
  const { c } = useTheme(), { edition, settings, set } = useStore(), home = useStore(homeOf);
  const miles = usesFahrenheit(settings.fahrenheit), [W, measure] = useRoom();
  const km = home ? kmBetween(home, e) : undefined, n = km === undefined ? 0 : miles ? km * 0.6214 : km, step = n < 100 ? 10 : n < 1000 ? 50 : 100;
  const help = HELP[e.kind], news = newsAbout(e, allOf(edition));
  const since = e.since ? dayMonth(Date.parse(`${e.since.slice(0, 10)}T12:00:00`)) : undefined;
  const facts: [string, string][] = [['Where', eventPlace(e)], since ? ['Since', since] : ['When', ago(e.at).replace(/^./, (x) => x.toUpperCase())], ...(eventNote(e, miles) ? [['How strong', eventNote(e, miles)] as [string, string]] : []), ...(km !== undefined ? [['From you', `About ${Math.max(step, Math.round(n / step) * step).toLocaleString('en-US')} ${miles ? 'miles' : 'km'}`] as [string, string]] : [])];
  return (
    <View onLayout={measure}>
      <View style={{ borderRadius: 14, overflow: 'hidden', backgroundColor: color }}>
        <DotMap lit={e.countries ?? []} width={W} color="#000000" dim={QUIET} around={e} pins={[{ lat: e.lat, lng: e.lng, size: 1.15, color: pin }, ...(home && km! < 4000 ? [{ lat: home.lat, lng: home.lng, size: 0.75, color: '#FFFFFF' }] : [])]} />
      </View>
      <View style={{ paddingTop: 6 }}>
        {facts.map(([k, v], i) => (
          <View key={k}>
            {i ? <Line1 /> : null}
            <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 11 }}>
              <Txt size={15} lh={22} font="bold" color={c.soft} style={{ width: 96 }}>{k}</Txt>
              <Txt size={17} lh={23} font="medium" style={{ flex: 1 }}>{v}</Txt>
            </View>
          </View>
        ))}
      </View>
      <Part>What it can do</Part>
      <Txt size={17} lh={25}>{help.can}</Txt>
      {help.todo.length ? (
        <>
          <Part>What helps</Part>
          <View style={{ gap: 8 }}>{help.todo.map((t) => <View key={t} style={{ flexDirection: 'row', gap: 11 }}><View style={{ marginTop: 4 }}><Icon name="check" size={17} weight={3} color={c.pen} /></View><Txt size={17} lh={25} style={{ flex: 1 }}>{t}</Txt></View>)}</View>
          <Txt size={14.5} lh={20} color={c.soft} style={{ paddingTop: 8 }}>Your local authorities know best. Follow them first.</Txt>
        </>
      ) : null}
      <Part>In the news</Part>
      {news.map((s) => (
        <Press key={s.id} label={s.headline} onPress={() => { tick(); onClose(); set({ tab: 'today', visit: [], unread: false, jump: s.id }); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 }}>
          <StoryThumb story={s} width={74} height={62} />
          <Txt size={16.5} lh={22} font="semi" style={{ flex: 1 }}>{s.headline}</Txt>
        </Press>
      ))}
      <Press href={newsSearch(`${eventName(e).replace(/ of [\d.]+$/, '')} ${eventPlace(e)}`)} label="Look for more news about it" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
        <Icon name="search" size={19} /><Txt size={16.5} lh={22} font="medium" style={{ flex: 1 }}>Look for more news about it</Txt><Icon name="external-link" size={17} color={c.soft} />
      </Press>
      <Part>Live maps</Part>
      <LiveMaps lat={e.lat} lng={e.lng} kind={e.kind} />
      <Press href={e.url} label={`Measured by ${SOURCE(e.url)}`} style={{ paddingTop: 20, paddingBottom: 6 }}><Txt size={14} lh={20} color={c.soft}>{`Measured by ${SOURCE(e.url)}`}</Txt></Press>
    </View>
  );
}
