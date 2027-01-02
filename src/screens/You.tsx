import React, { useEffect, useState } from 'react';
import { ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BreakRows, BreakSheet } from '../components/Break';
import { Choose } from '../components/Choose';
import { LanguageRow } from '../components/Language';
import { Where } from '../components/Where';
import { DotMap, QUIET } from '../components/DotMap';
import { Party } from '../components/Party';
import { Shade } from '../components/Me';
import { ViewThumb } from '../components/ViewArt';
import { ownerLine } from '../components/Out';
import { Readers, Speeds } from '../components/Radio';
import { MAX_WIDTH, Sheet } from '../components/Sheet';
import { HAS_FRAME } from '../components/StockFrame';
import { StoryThumb } from '../components/StoryPicture';
import { along, Button, Chip, Icon, Line1, Options, Press, Row, tick, Toggle, Txt, typing } from '../components/ui';
import { APP_NAME, EDITION_URL, PREVIEW, PUBLISHER_NAME, SITE_URL } from '../config';
import { timeText } from '../lib/weather';
import { allOf, storyOf } from '../lib/all';
import { AddSite, dropSite } from '../components/AddSite';
import { countryName, partOf, REGIONS, regionOf } from '../lib/geo';
import { tongue, tr } from '../lib/lang';
import { CONTACT } from '../lib/links';
import { placeNote } from '../lib/places';
import { allowed, example, exampleBig, plan, turnBig } from '../lib/reminders';
import { SOURCES } from '../lib/sources';
import { daysWith, inARow, lastWeek } from '../lib/days';
import { now, shortDay } from '../lib/time';
import { isSoft } from '../lib/topics';
import { choiceList, homeOf, isStory, useStore } from '../store';
import { MARKER, TEXT_STEPS, useTheme, LOOK_NAME, type LookName, LOOKS } from '../theme';
import type { Opinion, Story } from '../types';

type Page = 'where' | 'choose' | 'break' | 'add' | 'saved' | 'sites' | 'how' | 'privacy' | null;
const TIMES = { morning: ['06:30', '07:30', '08:30', '09:30'], evening: ['18:30', '19:30', '20:30', '21:30'], weekly: ['10:00', '16:00', '18:00', '20:00'] };
const KINDS = [
  { key: 'evening', name: 'Evening recap', note: 'The day around the world, what you read and what you missed' },
  { key: 'weekly', name: 'Sunday week recap', note: 'How each big story moved, with a short quiz' },
  { key: 'morning', name: 'Morning edition', note: 'The first stories of the day' },
] as const;

export function You() {
  const { c, sz } = useTheme();
  const inset = useSafeAreaInsets();
  const s = useStore();
  const { settings, setSettings } = s, home = homeOf(s);
  const [page, setPage] = useState<Page>(null);
  const [word, setWord] = useState('');
  const input = { flex: 1, minWidth: 0, height: 48, ...typing(), fontSize: sz(17), color: c.ink, outlineStyle: 'none' } as any;
  const addWord = () => { s.follow(word); setWord(''); };
  const turn = async (k: (typeof KINDS)[number]['key'], on: boolean) => {
    if (on && !PREVIEW && !(await allowed(true))) return s.say('Allow notifications for this app in your phone’s settings first.');
    setSettings({ [k]: { ...settings[k], on } });
    setTimeout(() => void plan(), 50);
  };
  return (
    <View style={{ flex: 1, backgroundColor: MARKER.science, paddingTop: inset.top }}>
    <StatusBar style="dark" />
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ backgroundColor: MARKER.science, paddingTop: 10, paddingHorizontal: 22, paddingBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Txt size={38} lh={44} font="extra" tight color="#000000" accessibilityRole="header" style={{ flex: 1 }}>You</Txt>
          <Shade color="#000000" back="rgba(255,255,255,0.55)" />
          <Press label="Close" onPress={() => { tick(); s.set({ tab: s.from && s.from !== 'you' ? s.from : 'today' }); }} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={21} weight={2.4} color="#000000" /></Press>
        </View>
        <YourWorld />
      </View>
      <View style={[{ paddingHorizontal: 22 }, along()]}>

      <H>Saved for later</H>
      {s.saved.length ? s.saved.slice(0, 3).map((x) => <SavedRow key={x.id} x={x} />) : <Note>Tap the bookmark on a story to keep it here. Saved stories work without internet.</Note>}
      {s.saved.length > 3 ? <Row title={`See all ${s.saved.length}`} onPress={() => setPage('saved')} /> : null}

      <H>Your place</H>
      <Row icon="map-pin" title={home ? `${home.name}, ${placeNote(home)}` : 'Set your place'} note={home ? 'Its weather and news are under World, Near you' : 'For local news, the weather and how far away things are'} onPress={() => setPage('where')} />

      <H>What you want to read</H>
      <Row title={choiceList(s.picks)} note="Choose as many topics and places as you like" onPress={() => setPage('choose')} />
      <LanguageRow />

      <H>A break from the news</H>
      <Note>Hide war, crime or anything else for a while. It comes back by itself.</Note>
      <BreakRows />
      <Button icon="coffee" kind="quiet" onPress={() => setPage('break')} style={{ marginTop: 8 }}>Take a break</Button>

      <H>My sites</H>
      <Note>Add any news site, magazine or blog. Its stories get a section of their own at the top of Today.</Note>
      {s.mySources.map((m) => (
        <Row key={`${m.url} ${m.file ?? ''}`} title={m.name} note={m.url.replace(/^https?:\/\//, '').replace(/\/$/, '')} right={<Press label={`Remove ${m.name}`} onPress={() => { tick(); dropSite(m); }} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}><Icon name="trash-2" size={19} color={c.soft} /></Press>} />
      ))}
      <Button icon="plus" kind="quiet" onPress={() => setPage('add')} style={{ marginTop: 8 }}>Add a news site</Button>

      <H>Follow</H>
      <Note>Stories about these come first. Add any word, person or place.</Note>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 8, paddingLeft: 14, paddingRight: 6, marginTop: 8 }}>
        <TextInput value={word} onChangeText={setWord} onSubmitEditing={addWord} placeholder={tr('For example: chips, Kenya, cricket')} placeholderTextColor={c.soft} returnKeyType="done" accessibilityLabel={tr('Add something to follow')} style={input} />
        <Press label="Follow" onPress={addWord} disabled={!word.trim()} style={{ width: 40, height: 40, borderRadius: 6, backgroundColor: word.trim() ? c.pen : c.tick, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" color="#FFFFFF" /></Press>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 10 }}>
        {s.follows.map((w) => (
          <Press key={w} label={`Stop following ${w}`} onPress={() => { tick(); s.unfollow(w); }} style={{ backgroundColor: MARKER.world, minHeight: 38, paddingHorizontal: 12, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Txt size={16} lh={21} font="bold" color="#000000">{w}</Txt><Icon name="x" size={16} color="#000000" weight={2.6} />
          </Press>
        ))}
      </View>

      <H>Reminders</H>
      {KINDS.map((k) => (
        <View key={k.key} style={{ paddingVertical: 12, gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Txt size={17} lh={23} font="bold">{k.name}</Txt>
              <Txt size={14.5} lh={20} color={c.soft}>{k.note}</Txt>
            </View>
            <Toggle on={settings[k.key].on && s.mayRemind !== false} onPress={() => void turn(k.key, !(settings[k.key].on && s.mayRemind !== false))} label={k.name} />
          </View>
          {settings[k.key].on && s.mayRemind !== false ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              {TIMES[k.key].map((t) => <Chip key={t} on={settings[k.key].at === t} onPress={() => { setSettings({ [k.key]: { on: true, at: t } }); setTimeout(() => void plan(), 50); }}>{timeText(t)}</Chip>)}
              <Press label={`Show an example of the ${k.name}`} onPress={() => void example(k.key)} hit={8} style={{ paddingHorizontal: 6 }}><Txt size={15} lh={21} font="bold" color={c.pen}>Show me one</Txt></Press>
            </View>
          ) : null}
          <Line1 style={{ marginTop: 4 }} />
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 8 }}>
        <View style={{ flex: 1 }}>
          <Txt size={17} lh={23} font="bold">Big news</Txt>
          <Txt size={14.5} lh={20} color={c.soft}>Only when most of the world covers a story. Three a day at most.</Txt>
        </View>
        <Toggle on={settings.big && s.mayRemind !== false} onPress={() => void turnBig(!(settings.big && s.mayRemind !== false))} label="Big news" />
      </View>
      {settings.big && s.mayRemind !== false ? <Press label="Show me one" onPress={() => void exampleBig()} hit={8} style={{ alignSelf: 'flex-start', paddingBottom: 8 }}><Txt size={15} lh={21} font="bold" color={c.pen}>Show me one</Txt></Press> : null}

      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingTop: 16 }}>
        <View style={{ flex: 1 }}>
          <Txt size={17} lh={23} font="bold">Bad weather</Txt>
          <Txt size={14.5} lh={20} color={c.soft}>{s.places.length ? `Storms, heavy rain, great heat or strong wind in ${s.places.length > 2 ? 'your places' : s.places.map((p) => p.name).join(' and ')}` : 'Storms, heavy rain, great heat or strong wind at your places. Choose them under World, Earth now.'}</Txt>
        </View>
        <Toggle on={settings.storms && s.mayRemind !== false} onPress={async () => { const on = settings.storms && s.mayRemind !== false; if (!on && !PREVIEW && !(await allowed(true))) return s.say('Allow notifications for this app in your phone’s settings first.'); setSettings({ storms: !on }); }} label="Bad weather" />
      </View>

      <H>Reading</H>
      <Label>Text size</Label>
      <Options>{TEXT_STEPS.map((_, i) => <Chip key={i} on={settings.textSize === i} onPress={() => setSettings({ textSize: i })}>{['Small', 'Normal', 'Large', 'Extra large'][i]}</Chip>)}</Options>
      <Label>Colours</Label>
      <Options>{(['system', 'light', 'dark'] as const).map((t) => <Chip key={t} on={settings.theme === t} onPress={() => setSettings({ theme: t })}>{{ system: 'Same as phone', light: 'White', dark: 'Dark' }[t]}</Chip>)}</Options>
      <Note>The moon at the top of Today changes this too.</Note>
      <Label>Theme</Label>
      <Looks />
      {/* These four speak English only. In another language the phone reads. */}
      {tongue() === 'en' ? <><Label>Who reads aloud</Label>
      <Readers /></> : null}
      <Label>How fast</Label>
      <Speeds />
      <Note>{tongue() === 'en' ? 'Tap the headphones on a story to listen. Without a connection, your phone reads with its own voice.' : 'Tap the headphones to listen. Your phone reads the news in your language, with its own voice.'}</Note>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 18 }}>
        <View style={{ flex: 1 }}><Txt size={17} lh={23} font="bold">Show photos</Txt><Txt size={14.5} lh={20} color={c.soft}>Off saves data. You get drawings instead.</Txt></View>
        <Toggle on={settings.pictures} onPress={() => setSettings({ pictures: !settings.pictures })} label="Show photos" />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 18 }}>
        <View style={{ flex: 1 }}><Txt size={17} lh={23} font="bold">Welcome sound</Txt></View>
        <Toggle on={settings.hello} onPress={() => setSettings({ hello: !settings.hello })} label="Welcome sound" />
      </View>

      <H>About</H>
      <Row icon="newspaper" title="News sites" note="See who we read, and switch off any you do not want" onPress={() => setPage('sites')} /><Line1 />
      <Row icon="info" title={`How ${APP_NAME} works`} onPress={() => setPage('how')} /><Line1 />
      <Row icon="user" title="Privacy" note="No account, no ads, no tracking" onPress={() => setPage('privacy')} /><Line1 />
      <Row icon="mail" title="Contact us" note="Help, questions and mistakes" href={CONTACT} />
      <Note>{`${APP_NAME} is published by ${PUBLISHER_NAME}.`}</Note>

      <Sheet open={page === 'saved'} onClose={() => setPage(null)} title="Saved for later" tall>{s.saved.map((x) => <SavedRow key={x.id} x={x} onOpen={() => setPage(null)} />)}</Sheet>
      <Where open={page === 'where'} onClose={() => setPage(null)} />
      <Choose open={page === 'choose'} onClose={() => setPage(null)} />
      <BreakSheet open={page === 'break'} onClose={() => setPage(null)} />
      <AddSite open={page === 'add'} onClose={() => setPage(null)} />
      <Sites open={page === 'sites'} onClose={() => setPage(null)} />
      <Sheet open={page === 'how'} onClose={() => setPage(null)} title={`How ${APP_NAME} works`} tall><How /></Sheet>
      <Sheet open={page === 'privacy'} onClose={() => setPage(null)} title="Privacy" tall><Privacy /></Sheet>
      </View>
    </ScrollView>
    </View>
  );
}

/** The countries you have read about light up. The parts that stay dark are one tap away. */
function YourWorld() {
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH) - 44;
  const { been, read, edition, set } = useStore();
  const month = now() - 31 * 864e5, lit = Object.keys(been).filter((iso) => been[iso] > month && countryName(iso));
  const seen = new Set(lit.map(regionOf));
  const has = (key: string) => allOf(edition).some((x) => !isSoft(x.topic) && !read[x.id] && partOf(x) === key);
  const dark = REGIONS.filter((r) => !seen.has(r.key)), next = dark.find((r) => has(r.key));
  return (
    <View style={{ gap: 12, paddingTop: 6 }}>
      <DotMap lit={lit} width={width} color="#000000" dim={QUIET} on />
      <Txt size={24} lh={29} font="extra" tight color="#000000">{lit.length ? `You have read about ${lit.length} ${lit.length === 1 ? 'country' : 'countries'} in the last 30 days.` : 'Every story you read lights up its country here.'}</Txt>
      {lit.length ? <Txt size={17} lh={24} font="medium" color="#000000">{`${dark.length ? `Nothing yet from ${names(dark.slice(0, 3).map(inText))}.` : 'You have read news from every part of the world.'}`}</Txt> : null}
      <Days />
      {next && lit.length ? <Button kind="ink" onPress={() => { tick(); set({ tab: 'today', visit: [`at:${next.key}`], unread: false }); }}>{`Read about ${inText(next)}`}</Button>
        : lit.length ? null : <Button kind="ink" onPress={() => { tick(); set({ tab: 'today', visit: undefined, unread: false }); }}>Read the first one</Button>}
    </View>
  );
}
/** The week that was celebrated already, so that it happens once. */
let cheered = 0;
/** How many days in a row the reader was here, and how many articles were read: on each of the last seven days, today, and in the last 7 and 30 days. */
function Days() {
  const kept = useStore((s) => s.days), read = useStore((s) => s.read), at = now(), times = Object.values(read), days = daysWith(kept, times), n = inARow(days, at), week = lastWeek(days, at).map((d) => ({ ...d, n: times.filter((x) => dayOf(x) === dayOf(d.at)).length }));
  const [cheer] = useState(() => n > 0 && n % 7 === 0 && cheered !== n), [size, setSize] = useState([0, 0]);
  useEffect(() => { if (cheer) cheered = n; }, [cheer, n]);
  if (!n) return null;
  const sums: [string, number][] = [['Today', week[6].n], ['Last 7 days', week.reduce((m, d) => m + d.n, 0)], ['Last 30 days', times.filter((x) => at - x < 30 * 864e5).length]];
  return (
    <View onLayout={(e) => setSize([e.nativeEvent.layout.width, e.nativeEvent.layout.height])} style={{ backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 14, paddingHorizontal: 15, paddingTop: 13, paddingBottom: 15, gap: 13 }}>
      <Party on={cheer && size[0] > 0} width={size[0]} height={size[1]} />
      <Txt size={19} lh={25} font="extra" tight color="#000000">{n > 1 ? `${n} days in a row` : 'A new streak starts today'}</Txt>
      <View accessible accessibilityLabel={week.map((d) => `${shortDay(d.at)}: ${d.n}`).join(', ')} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {week.map((d) => {
          const on = d.on || d.n > 0;
          return (
            <View key={d.at} style={{ alignItems: 'center', gap: 4 }}>
              <View style={{ width: 35, height: 35, borderRadius: 18, backgroundColor: on ? '#000000' : 'rgba(0,0,0,0.1)', alignItems: 'center', justifyContent: 'center' }}>
                {d.n ? <Txt size={d.n > 99 ? 12 : 14.5} lh={19} font="bold" color="#FFFFFF" maxFontSizeMultiplier={1}>{d.n}</Txt> : on ? <Icon name="check" size={17} color="#FFFFFF" weight={3.2} /> : null}
              </View>
              <Txt size={12.5} lh={16} font={d === week[6] ? 'bold' : 'medium'} color="#000000" numberOfLines={1} maxFontSizeMultiplier={1}>{shortDay(d.at).split(' ')[0]}</Txt>
            </View>
          );
        })}
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.15)', paddingTop: 11, gap: 5 }}>
        <Txt size={15} lh={21} font="bold" color="#000000">Articles read</Txt>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {sums.map(([name, x]) => (
            <View key={name} style={{ flex: 1 }}>
              <Txt size={31} lh={37} font="extra" tight color="#000000" numberOfLines={1}>{x}</Txt>
              <Txt size={14} lh={19} font="medium" color="#000000">{name}</Txt>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
const dayOf = (x: number) => new Date(x).toDateString();
const inText = (r: { key: string; name: string }) => (r.key === 'middle-east' ? 'the Middle East' : r.name);
const names = (l: string[]) => (l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} or ${l[l.length - 1]}`);

const H = ({ children }: { children: string }) => <Txt size={22} lh={27} font="extra" tight accessibilityRole="header" style={{ paddingTop: 32, paddingBottom: 4 }}>{children}</Txt>;
const Label = ({ children }: { children: string }) => <Txt size={16} lh={22} font="bold" style={{ paddingTop: 14, paddingBottom: 8 }}>{children}</Txt>;
const Note = ({ children }: { children: string }) => { const { c } = useTheme(); return <Txt size={15} lh={22} color={c.soft} style={{ paddingTop: 6 }}>{children}</Txt>; };

function SavedRow({ x, onOpen }: { x: Story | Opinion; onOpen?: () => void }) {
  const { c } = useTheme();
  const { set, toggleSaved, edition } = useStore();
  const story = isStory(x);
  const inDeck = story && !!storyOf(edition, x.id);
  const open = () => {
    onOpen?.();
    if (inDeck) set({ tab: 'today', jump: x.id });
    else if (story) setTimeout(() => set({ explain: { id: x.id } }), onOpen ? 260 : 0);
  };
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Press onPress={story ? open : undefined} href={story ? undefined : (x as Opinion).url} label={x.headline} style={{ flex: 1, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          {story ? <StoryThumb story={x} width={74} height={66} /> : <View style={{ borderRadius: 8, overflow: 'hidden' }}><ViewThumb item={x as Opinion} width={74} height={66} /></View>}
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size={17} lh={23} font="semi">{x.headline}</Txt>
            <Txt size={14} lh={19} color={c.soft}>{story ? x.place : `${(x as Opinion).kind}, ${(x as Opinion).outlet}`}</Txt>
          </View>
        </Press>
        <Press label="Remove from saved" onPress={() => toggleSaved(x)} style={{ width: 42, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="trash-2" size={19} color={c.soft} /></Press>
      </View>
      <Line1 />
    </View>
  );
}

function Sites({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c, sz } = useTheme();
  const s = useStore();
  const list = PREVIEW || s.edition?.mode === 'newsroom'
    ? [...new Map((s.edition ? [...allOf(s.edition).flatMap((x) => x.sources), ...s.edition.opinions] : []).map((r) => [r.outlet, { outlet: r.outlet, country: r.country, url: r.url }])).values()].sort((a, b) => a.outlet.localeCompare(b.outlet))
    : [...new Map(SOURCES.map((r) => [r.outlet, r])).values()];
  return (
    <Sheet open={open} onClose={onClose} title="News sites" tall>
      <Txt size={15} lh={21} color={c.soft} style={{ paddingBottom: 6 }}>{list.length} outlets in this edition. Switch off any you do not want.</Txt>
      {list.map((r) => {
        const owner = ownerLine(r.outlet, r.url, r.country);
        return (
          <View key={r.outlet}>
            <Row title={r.outlet} note={[countryName(r.country), owner].filter(Boolean).join(', ')} right={<Toggle on={!s.outletsOff.includes(r.outlet)} onPress={() => s.toggleOutlet(r.outlet)} label={r.outlet} />} />
            <Line1 />
          </View>
        );
      })}
    </Sheet>
  );
}

const P = ({ children }: { children: React.ReactNode }) => <Txt size={17} lh={26} style={{ paddingBottom: 14 }}>{children}</Txt>;
function How() {
  // Without a writer the stories are in the words of the outlets. What stands here has to fit the edition on this phone.
  const mode = useStore((x) => x.edition?.mode), told = useStore((x) => !!x.edition?.stories.some((s) => s.ours)), many = useStore((x) => !!x.edition?.tongues?.length), ai = PREVIEW || mode === 'newsroom', voices = PREVIEW || !!EDITION_URL;
  return (
    <>
      <P>All through the day we read news sites around the world. We group reports about the same event and rank each story by how many outlets and countries cover it.</P>
      <P>No outlet speaks alone for the world. Among the big stories, at most one in five may come from a single outlet, and no outlet may be the only source of more than two. Exceptions are quiet parts of the world where only one outlet reports.</P>
      <P>Every country also gets a story of its own, as long as a paper there writes in English or others report from it. In quiet countries that is often one paper. Its name stands on the story.</P>
      {ai || told ? <P>AI then writes each story in plain words, using only what the listed outlets report. AI can make mistakes. Tap the list button on any story to read the original reports.</P> : null}
      {told ? <P>When the AI is not sure enough, you read the words of the paper itself.</P> : null}
      {told && !ai ? <P>The other pages of a story have sentences from the papers that are named there. Under “Context” you often see the first lines of a Wikipedia article, sometimes shortened (CC BY-SA 4.0).</P> : null}
      {ai || told ? null : <P>The words on each story come from the outlets named on it. Under “Context” you often see the first lines of a Wikipedia article, sometimes shortened (CC BY-SA 4.0). Tap the list button to read the full reports on the outlets’ own sites.</P>}
      {PREVIEW ? <P>This preview is one fixed edition, written by Claude on 30 December 2026 from the outlets listed on each story.</P> : null}
      <P>Editorials and magazine pieces are opinions. They have their own pages and colours so you can always tell them from news. Where we can, we show the other side.</P>
      {many ? <P>Other languages are translated by a computer with the free models of Firefox. Mistakes are possible, so the list button on a story shows the original.</P> : null}
      {voices ? <P>The voices that read the stories are made by a computer. They are from Kokoro, which everybody may use.</P> : null}
      <P>We name who pays for an outlet when we are sure: a government, a public broadcaster, a non-profit or a private owner.</P>
      {ai ? <P>Photos come from Wikimedia Commons under free licences, with the photographer’s name on each. A line on every photo says what it shows, because many come from an archive and not from the event itself. When no photo fits a story, you see a drawing.</P>
        : <P>Photos come from the outlet named on them. When there is no photo, you see a drawing.</P>}
      <P>See a mistake? Use “Report a mistake” on the story. It goes straight to the publisher.</P>
      <P>Weather: Open-Meteo, MET Norway and the US National Weather Service. Nature: USGS, NASA and GDACS. Towns: GeoNames, CC BY 4.0. Maps: Natural Earth. Icons: Lucide, Twemoji (CC BY 4.0). Typefaces: Schibsted Grotesk and Newsreader.</P>
      <Row icon="newspaper" title="AllAfrica" note="Collects the news of many African papers. Some of our stories from Africa come from there" href="https://allafrica.com" />
    </>
  );
}
function Privacy() {
  return (
    <>
      <P>{APP_NAME} has no accounts, no ads and no tracking. Nothing about you comes to us.</P>
      <P>What you read, save and follow, and the places you choose, stay on this phone. Delete the app and it is gone.</P>
      <P>To show the news and read it aloud, your phone downloads text, photos and sound from the internet. Like any website, those servers can see your IP address. For the weather, it asks a weather service about the places you chose.</P>
      {HAS_FRAME ? <P>When you add companies of your own to the markets, their prices come from TradingView, which then knows which companies the list has.</P> : null}
      <P>If you let the app find your place, the phone tells it roughly where you are. The app looks for the nearest town on the phone, keeps only that town, and never sends your position to anyone. A weather service is asked for the weather of the town. The news of that area comes from our website, and on a phone sometimes directly from a few news sites there. You can forget your place at any time under You. When you open an article, X or a search, you are on that company’s site and its own rules apply.</P>
      <P>Reminders are made on your phone. No message leaves it.</P>
      {PREVIEW ? null : <P>{`Questions? Tap “Contact us” under You. The full policy is at ${SITE_URL}/privacy.html`}</P>}
    </>
  );
}

/** Every theme as a small page of its own: the paper, the line around it, the pen and a marker. */
function Looks() {
  const { c, dark } = useTheme(), { settings, setSettings } = useStore(), now = settings.look ?? 'classic';
  return (
    <View role="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 14 }}>
      {(Object.keys(LOOKS) as LookName[]).map((l) => {
        const p = LOOKS[l][dark ? 1 : 0], on = l === now;
        return (
          <Press key={l} role="radio" selected={on} label={LOOK_NAME[l]} hit={3} onPress={() => { tick(); setSettings({ look: l }); }} style={{ width: '30%', flexGrow: 1, maxWidth: '48%', gap: 5 }}>
            <View style={{ height: 74, borderRadius: 12, borderWidth: 3, borderColor: p.edge, backgroundColor: p.bg, padding: 10, gap: 6, justifyContent: 'center' }}>
              <View style={{ width: '78%', height: 8, borderRadius: 4, backgroundColor: p.ink }} />
              <View style={{ width: '56%', height: 8, borderRadius: 4, backgroundColor: p.pen }} />
              <View style={{ width: '92%', height: 12, borderRadius: 4, backgroundColor: p.surface }} />
              {on ? <View style={{ position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: p.edge, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={15} weight={3.4} color={p.bg} /></View> : null}
            </View>
            <Txt size={14.5} lh={19} font={on ? 'extra' : 'semi'} color={on ? c.ink : c.soft} center>{LOOK_NAME[l]}</Txt>
          </Press>
        );
      })}
    </View>
  );
}
