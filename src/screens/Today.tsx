import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, hasNews } from '../components/Bell';
import { BreakSheet } from '../components/Break';
import { Choose } from '../components/Choose';
import { Deck, DeckHandle } from '../components/Deck';
import { LanguageButton, useTongues } from '../components/Language';
import { Mark, Word, wordWide } from '../components/Mark';
import { Me, Shade } from '../components/Me';
import { Mosaic } from '../components/Reel';
import { DailyCard } from '../components/DailyPage';
import { QuizCard } from '../components/Quiz';
import { MarketsCard } from '../components/Markets';
import { ScoresCard } from '../components/Scores';
import { Search } from '../components/Search';
import { EditSections, Tabs } from '../components/Sections';
import { MAX_WIDTH, Sheet, useLow } from '../components/Sheet';
import { iconOf } from '../components/SkyIcon';
import { StoryThumb } from '../components/StoryPicture';
import { Pop } from '../components/Rise';
import { Safe } from '../components/Safe';
import { StoryCard } from '../components/StoryCard';
import { Button, Icon, Line1, Press, tick, Toggle, Txt } from '../components/ui';
import { StoryTag } from '../components/StoryTag';
import { APP_NAME, PREVIEW } from '../config';
import { allOf } from '../lib/all';
import { isCountry } from '../lib/geo';
import { refresh } from '../lib/edition';
import { finished } from '../lib/game';
import { fit, textWidth } from '../lib/fit';
import { turnOnRecaps } from '../lib/reminders';
import { TimeSheet } from '../components/Minutes';
import { homeFor, said, tongue } from '../lib/lang';
import { openLand, openOwn } from '../lib/land';
import { listen, pause, resume, usePlayer } from '../lib/listen';
import { Breaks, resting, restName } from '../lib/rest';
import { ago, dayMonth, now, weekday } from '../lib/time';
import { dailyOf } from '../lib/daily';
import { sectionName, sectionsOf } from '../lib/sections';
import { degrees, skyName, usesFahrenheit } from '../lib/weather';
import { Choice, choiceList, deckFor, hiddenIn, homeOf, likes, Look, lookName, markOf, moreOf, restsNow, useStore, phoneLand } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Edition, Story } from '../types';

/** Another language brings other news, so it is another deck. */
const keyOf = ({ picks, visit, unread, breaks, minutes, fond }: Look & { breaks?: Breaks; minutes?: number; fond?: string[] }) => `${visit ? `visit ${visit.join()}` : picks.join() || `top ${minutes ?? ''} ${fond?.join() ?? ''}`} ${!!unread} ${tongue()} ${restsNow({ breaks })}`;
/** Besides the stories a section can have pages of its own: the scores in front of the sport, the markets in front of the business, and something good to know among the top stories. */
type Extra = { page: 'scores' | 'tables' | 'markets' | 'daily' | 'quiz'; at: number };
type Card = { id: string; story?: Story; page?: Extra['page'] };
const extrasFor = ({ visit, picks, unread }: Look, e: Edition | undefined, n: number): Extra[] => {
  if (unread) return [];
  const only = visit?.length === 1 ? visit[0] : !visit && picks.length === 1 ? picks[0] : undefined;
  if (only === 'sport') return [...((e?.scores?.length ?? 0) > 2 ? [{ page: 'scores' as const, at: 0 }] : []), ...(e?.tables?.length ? [{ page: 'tables' as const, at: 0 }] : [])];
  if (only === 'business') return (e?.markets?.filter((q) => q.kind === 'index').length ?? 0) > 1 ? [{ page: 'markets', at: 0 }] : [];
  if (visit || picks.length) return [];
  return [...(n > 12 && dailyOf(e) ? [{ page: 'daily' as const, at: 8 }] : []), ...(n > 18 && e?.quiz?.length ? [{ page: 'quiz' as const, at: 15 }] : [])];
};

export function Today({ visible }: { visible: boolean }) {
  const { c, k } = useTheme();
  const inset = useSafeAreaInsets();
  const s = useStore();
  const { edition, load, read, fresh, jump } = s;
  // The first page is the newspaper of the day, so it has the name of the paper for a title, and the date below it. The tab under it says "Top".
  const key = keyOf(s), first = !s.visit && !s.picks.length && !s.unread, name = lookName(s);
  const radio = usePlayer((p) => (p.on ? p.list[p.at]?.id : undefined)), sounds = usePlayer((p) => p.playing);
  const deck = useRef<DeckHandle>(null);
  const [at, setAt] = useState(0);
  const [turn, setTurn] = useState(0);
  const [pending, setPending] = useState(false);
  const [sheet, setSheet] = useState<'choose' | 'list' | 'sections' | 'search' | 'bell' | 'rest' | 'time' | null>(null);
  const [pulling, setPulling] = useState(false);
  const [room, setRoom] = useState(0);
  const wide = useWindowDimensions().width, narrow = wide < 350;

  // The order is fixed while you read. It changes with a new choice, or when you ask for the new stories.
  const [built, setBuilt] = useState<{ key: string; list: Story[]; extras: Extra[] }>({ key: '', list: [], extras: [] });
  const list = built.list, cards: Card[] = useMemo(() => [...list.flatMap((story, i) => [...built.extras.filter((x) => x.at === i).map((x) => ({ id: x.page, page: x.page })), { id: story.id, story }]), { id: 'end' }], [built]);
  /** Where a story stands among the cards. */
  const cardOf = (i: number) => i + built.extras.filter((x) => x.at <= i).length;
  const rebuild = useCallback(() => {
    const st = useStore.getState();
    const next = deckFor(st, st.edition, st);
    setBuilt({ key: keyOf(st), list: next, extras: extrasFor(st, st.edition, next.length) });
    setAt(0);
    setPending(false);
    setTurn((n) => n + 1);
  }, []);
  useEffect(rebuild, [key, s.follows.join(), s.mine.length, rebuild]);
  // A country as a section has more stories in a file of its own. They come after the first ones, so nobody who reads already is thrown back.
  const land = s.visit?.length === 1 && s.visit[0].startsWith('in:') ? s.visit[0].slice(3) : undefined, extra = land ? moreOf(s, land).length : 0;
  useEffect(() => { if (land) void openLand(land); }, [land, edition?.generatedAt]);
  useEffect(() => {
    if (!land || !extra || built.key !== key) return;
    const st = useStore.getState(), have = new Set(list.map((x) => x.id)), next = deckFor(st, st.edition, st).filter((x) => !have.has(x.id));
    if (next.length) setBuilt({ ...built, key, list: [...list, ...next] });
  }, [extra, built.key]);
  // Who reads in another language starts with the important news from where it is spoken.
  const code = tongue(), spoken = code === 'en' ? undefined : homeFor(code, phoneLand()), own = first && spoken ? `${moreOf(s, `~${code}`).length} ${moreOf(s, spoken).length}` : '';
  useEffect(() => { if (spoken) { void openOwn(code); void openLand(spoken); } }, [spoken, code, edition?.generatedAt]);
  useEffect(() => { if (!own || own === '0 0' || built.key !== key) return; if (at === 0) rebuild(); else setPending(true); }, [own]);
  const shown = useRef<string | undefined>(undefined);
  useEffect(() => {
    const name = edition && `${edition.generatedAt} ${edition.part ? 'part' : 'all'}`;
    if (!edition || !name || shown.current === name) return;
    const first = !shown.current, grows = shown.current === `${edition.generatedAt} part`;
    shown.current = name;
    // The first stories were there already. The others join them, and nothing moves for somebody who reads.
    if (grows && built.list.length && built.key === key) {
      const st = useStore.getState(), have = new Set(built.list.map((x) => x.id)), next = deckFor(st, st.edition, st).filter((x) => !have.has(x.id)), all = [...built.list, ...next];
      setBuilt({ key, list: all, extras: extrasFor(st, st.edition, all.length).filter((x) => x.at > at) });
    } else if (first || at === 0) rebuild();
    else if (fresh.length) setPending(true);
  }, [edition?.generatedAt, edition?.part]);
  useEffect(() => {
    if (!jump || !edition || built.key !== key) return;
    const i = list.findIndex((x) => x.id === jump);
    // Not in this deck: look through every story there is.
    if (i < 0 && (s.visit?.length !== 0 || s.unread)) { s.set({ visit: [], unread: false }); return; }
    if (i < 0) { s.set({ jump: undefined }); return; }
    // The list can still change in this moment, when the news of another language arrives. Then the story stands in another place.
    const t = setTimeout(() => { setAt(cardOf(i)); deck.current?.goTo(cardOf(i), false); s.set({ jump: undefined }); }, 60);
    return () => clearTimeout(t);
  }, [jump, built, key]);

  const done = list.filter((x) => markOf(x, read) === 'read').length;
  const low = useLow();
  const pull = useCallback(async () => { setPulling(true); await Promise.all([refresh(true), new Promise((r) => setTimeout(r, 700))]); setPulling(false); }, []);
  const goTo = (i: number) => deck.current?.goTo(cardOf(i)), here = cards[at]?.story?.id, now1 = Math.max(0, here ? list.findIndex((x) => x.id === here) : 0);
  // The cards go along with the radio. Who reads another story meanwhile is left alone, and a tap on the headphones reads that one aloud.
  const reads = !!radio && sounds && radio === here, before = useRef(radio);
  useEffect(() => {
    const i = radio ? list.findIndex((x) => x.id === radio) : -1, along = !before.current || before.current === here;
    before.current = radio;
    if (i >= 0 && along) goTo(i);
  }, [radio]);
  // How old the news is, in the longest words that fit next to the count.
  const count = list.length && !edition?.part ? `${done} of ${list.length} read` : '', age = ago(edition?.generatedAt);
  const words = pulling ? ['Looking for new stories', 'Looking'] : PREVIEW && edition ? [`Preview, ${dayMonth(now())}`, dayMonth(now()), dayMonth(now()).slice(0, 6)] : load === 'offline' ? [`No connection. From ${age}`, 'No connection', 'Offline'] : edition ? [`Updated ${age}`, age] : ['Getting the news'];
  const state = words.find((x) => (count ? textWidth(count, 13.5 * k, 'bold') + 9 : 0) + textWidth(x, 13.5 * k, 'regular') <= room) ?? '';

  // On a small phone, or with large letters, the name gets smaller before it is cut off.
  const nameSize = room ? fit([21, 20, 19, 18, 17, 16, 15, 14, 13], (x) => textWidth(name, x * k, 'extra', true) + 27, room) : 21;
  // The name of the app, with its logo where both fit, and below it the day and how much is read, in the longest words that fit.
  const logo = first && room > 128, word = room ? Math.min(21.5, (room - 24 - (logo ? 32 : 0)) / wordWide(1)) : 20;
  const today = dayMonth(now()), days = [`${weekday(now()).slice(0, 3)}, ${today}`, today, ...(tongue() === 'en' ? [today.replace(/^(\S+ \S{3}).*$/, '$1')] : [])], tiny = `${done}/${list.length}`;
  const calm = first && !PREVIEW && !pulling && load !== 'offline' && !!edition, both = (d: string, n: string) => textWidth(d, 13.5 * k, 'regular') + 9 + textWidth(n, 13.5 * k, 'bold') <= room;
  const [day, short] = (calm && count ? [...days.map((d) => [d, count]), ...days.map((d) => [d, tiny])].find(([d, n]) => both(d, n)) : undefined) ?? [calm && !count ? days[days.length - 1] : undefined, count];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: inset.top }}>
      <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: narrow ? 6 : 11, gap: narrow ? 0 : 4 }}>
        <View style={{ flex: 1 }} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
          <Press label={`Showing ${s.visit ? lookName(s) : choiceList(s.picks)}. Change`} onPress={() => { tick(); setSheet('choose'); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', maxWidth: '100%' }}>
            {first ? <View accessible accessibilityLabel={APP_NAME} style={{ height: 26, flexDirection: 'row', alignItems: 'center', gap: 7 }}>{logo ? <Mark size={25} radius={6} /> : null}<Word size={word} ink={c.ink} /></View>
              : <Txt size={nameSize} lh={26} font="extra" tight numberOfLines={1} style={{ flexShrink: 1 }}>{name}</Txt>}
            <Icon name="chevron-down" size={20} weight={2.6} />
          </Press>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            {day ? <Txt size={13.5} lh={18} color={c.soft} numberOfLines={1}>{day}</Txt> : null}
            {list.length ? (
              <Press label={`${done} of ${list.length} read. See the list`} hit={10} onPress={() => { tick(); setSheet('list'); }}>
                <Txt size={13.5} lh={18} font="bold" color={c.pen}>{short}</Txt>
              </Press>
            ) : null}
            {day ? null : <Txt size={13.5} lh={18} color={c.soft} numberOfLines={1} style={{ flex: 1 }}>{state}</Txt>}
          </View>
        </View>
        <Outside narrow={wide < 380} />
        <LanguageButton />
        <Press label={reads ? 'Pause' : 'Read aloud'} selected={reads} disabled={!list.length}
          onPress={() => { tick(); if (reads) pause(); else if (radio && radio === here) resume(); else listen(list, at >= cards.length - 1 ? list.length - 1 : now1, first ? edition?.good?.[0] : undefined); }}
          style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: reads ? c.pen : 'transparent' }}>
          <Icon name="headphones" size={23} color={reads ? c.bg : c.ink} />
        </Press>
        <Shade />
        <Me />
      </View>
      {low ? null : <Tabs onEdit={() => setSheet('sections')} onSearch={() => setSheet('search')} onBell={() => { setSheet('bell'); s.set({ bellAt: now() }); }} onTime={() => setSheet('time')} onRest={restsNow(s) ? () => setSheet('rest') : undefined} news={hasNews(edition?.big, s.bellAt, s.tracks)} />}
      <View style={{ flexDirection: 'row', gap: list.length > 40 ? 2 : 3, paddingHorizontal: 20, paddingTop: 4, height: 13 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {list.map((x, i) => (
          <View key={x.id} style={{ flex: 1, height: 5, backgroundColor: x.id === here ? c.pen : read[x.id] ? c.ink : c.tick }} />
        ))}
      </View>
      {!list.length ? <Empty onChoose={() => setSheet('choose')} /> : (
        <Deck
          key={`${built.key} ${turn}`}
          ref={deck}
          items={cards}
          onIndex={(i) => { setAt(i); if (i && !s.swiped) s.set({ swiped: true }); }}
          hint={!s.swiped && visible && !sheet}
          onRefresh={pull}
          refreshing={pulling}
          render={(x, i, active, h) => <Safe what="story" link={x.story?.sources[0]?.url}>{x.story ? <StoryCard story={x.story} active={active && visible} height={h} onNext={() => deck.current?.goTo(i + 1)} /> : x.page === 'scores' || x.page === 'tables' ? <ScoresCard height={h} tables={x.page === 'tables'} onNext={() => deck.current?.goTo(i + 1)} /> : x.page === 'markets' ? <MarketsCard height={h} onNext={() => deck.current?.goTo(i + 1)} /> : x.page === 'daily' ? <DailyCard height={h} width={Math.min(wide, MAX_WIDTH)} onNext={() => deck.current?.goTo(i + 1)} /> : x.page === 'quiz' ? <QuizCard height={h} onNext={() => deck.current?.goTo(i + 1)} /> : <EndCard height={h} active={active && visible} list={list} onAgain={() => goTo(0)} onMore={rebuild} />}</Safe>}
        />
      )}
      {pending ? (
        <View style={{ position: 'absolute', top: inset.top + 74, left: 0, right: 0, alignItems: 'center' }} pointerEvents="box-none">
          <Press onPress={rebuild} label={`${fresh.length} new stories`} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: c.pen, borderRadius: 22, height: 42, paddingHorizontal: 18 }}>
            <Icon name="arrow-up" size={17} color={c.bg} weight={2.6} />
            <Txt size={15} lh={20} font="bold" color={c.bg}>{fresh.length} new {fresh.length === 1 ? 'story' : 'stories'}</Txt>
          </Press>
        </View>
      ) : null}
      <Offer visible={visible && !sheet} />
      <Choose open={sheet === 'choose'} onClose={() => setSheet(null)} />
      <EditSections open={sheet === 'sections'} onClose={() => setSheet(null)} />
      <Search open={sheet === 'search'} onClose={() => setSheet(null)} onView={(o) => s.set({ tab: 'views', view: o.id })} />
      <Bell open={sheet === 'bell'} onClose={() => setSheet(null)} />
      <TimeSheet open={sheet === 'time'} onClose={() => setSheet(null)} />
      <BreakSheet open={sheet === 'rest'} onClose={() => setSheet(null)} />
      <Sheet open={sheet === 'list'} onClose={() => setSheet(null)} title={first ? 'Top stories' : name} tall>
        {(['unread', 'read'] as const).map((m) => {
          const rows = list.map((x, i) => ({ x, i })).filter(({ x }) => (markOf(x, read) === 'read') === (m === 'read'));
          if (!rows.length) return null;
          return (
            <View key={m} style={{ paddingBottom: 18 }}>
              <Txt size={17} lh={23} font="bold" color={m === 'unread' ? c.pen : c.soft}>{m === 'unread' ? `To read (${rows.length})` : `Read (${rows.length})`}</Txt>
              {rows.map(({ x, i }) => <StoryRow key={x.id} story={x} faded={m === 'read'} onPress={() => { setSheet(null); setTimeout(() => deck.current?.goTo(cardOf(i), false), 200); }} />)}
            </View>
          );
        })}
      </Sheet>
    </View>
  );
}

/** The weather where the reader is. A tap opens the page about that place. */
function Outside({ narrow }: { narrow: boolean }) {
  const { set, settings } = useStore(), many = useTongues().length > 0, home = useStore(homeOf), w = useStore((s) => (s.home ? s.weather[s.home] : undefined));
  // "Near you" is also the second of the coloured tabs, so on a small screen the button for the language gets this space.
  if (many && (narrow || !home)) return null;
  if (!home) {
    return <Press label="Set your place, for its news and weather" onPress={() => { tick(); set({ tab: 'world', world: 'near' }); }} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}><Icon name="map-pin" size={23} /></Press>;
  }
  if (!w) return null;
  const t = degrees(w.temp, usesFahrenheit(settings.fahrenheit));
  return (
    <Press label={`${home.name}: ${t}, ${skyName(w.sky, w.day)}. Open the page about your place`} onPress={() => { tick(); set({ tab: 'world', world: 'near' }); }} style={{ minWidth: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={iconOf(w.sky, w.day)} size={22} />
      <Txt size={13} lh={16} font="bold" maxFontSizeMultiplier={1.05}>{t}</Txt>
    </Press>
  );
}

/** After a few stories: would you like the day in one page tonight? Asked once. */
function Offer({ visible }: { visible: boolean }) {
  const { c } = useTheme();
  const { read, offered, mayRemind, settings, set } = useStore();
  const [big, setBig] = useState(true);
  const show = visible && !offered && mayRemind === false && Object.keys(read).length >= 4;
  return (
    <Sheet open={show} onClose={() => set({ offered: true })} title="The day in one page?">
      <View style={{ gap: 14, paddingBottom: 6 }}>
        <Txt size={18} lh={26}>Every evening at {settings.evening.at} we can send you the day around the world: what happened, what you read and what you missed. On Sunday you get the whole week.</Txt>
        {Platform.OS === 'web' ? null : (
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Txt size={17} lh={23} font="bold">Big news</Txt>
              <Txt size={14.5} lh={20} color={c.soft}>Only when most of the world covers a story. Three a day at most.</Txt>
            </View>
            <Toggle on={big} onPress={() => setBig(!big)} label="Big news" />
          </View>
        )}
        <Button onPress={() => void turnOnRecaps(big)}>Yes, send it</Button>
        <Press onPress={() => set({ offered: true })} label="Not now" style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center' }}><Txt size={16.5} lh={22} font="bold" color={c.pen}>Not now</Txt></Press>
      </View>
    </Sheet>
  );
}

export function StoryRow({ story, onPress, faded }: { story: Story; onPress: () => void; faded?: boolean }) {
  const { c } = useTheme();
  return (
    <>
      <Press onPress={onPress} label={said(story.headline, faded ? 'Read' : 'To read')} style={{ paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <StoryTag story={story} size={12.5} />
            {faded ? <Icon name="check" size={16} color={c.soft} weight={2.6} /> : <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.pen }} />}
          </View>
          <Txt size={17} lh={23} font="semi" color={faded ? c.soft : c.ink}>{story.headline}</Txt>
        </View>
        <StoryThumb story={story} faded={faded} />
      </Press>
      <Line1 />
    </>
  );
}

function EndCard({ height: room, active, list, onAgain, onMore }: { height: number; active: boolean; list: Story[]; onAgain: () => void; onMore: () => void }) {
  const { k } = useTheme();
  // Larger text needs a taller phone, so both decide how much fits.
  const height = room / Math.max(1, k);
  const all = useStore(), { read, set, edition, picks, visit, unread } = all;
  const left = list.filter((x) => !read[x.id]).length, minutes = !visit && !picks.length && !unread ? edition && all.minutes : undefined;
  const places = new Set(list.flatMap((x) => x.countries).filter(isCountry)).size;
  const more = allOf(edition).filter((x) => likes(x.topic, picks) && !list.some((y) => y.id === x.id)).length;
  const part = !!visit?.length || (!visit && picks.length > 0);
  // The next section of the reader that has something to read.
  const mine = sectionsOf(all).filter((t): t is Choice => t !== 'local' && t !== 'top' && t !== 'near'), at = visit?.length === 1 ? mine.indexOf(visit[0]) : -1;
  const after = visit && visit.length !== 1 ? undefined : mine.slice(at + 1).find((t) => deckFor({ picks: [], visit: [t] }, edition, all).length);
  const rests = resting(all.breaks, now()), hidden = rests.length ? hiddenIn(all) : 0;
  const W = Math.min(useWindowDimensions().width, MAX_WIDTH);
  // Pictures of the stories you just saw, when there is room for them.
  const art = Math.min(room * 0.36, room - 520 * Math.max(1, k));
  return (
    <View style={{ height: room, backgroundColor: MARKER.world }}>
    {art > 90 ? <Mosaic list={list} width={W} height={art} rows={art > 210 ? 2 : 1} /> : null}
    <View style={{ flex: 1, padding: height < 500 ? 18 : 24, paddingBottom: 18, justifyContent: 'space-between' }}>
      <View style={{ gap: height < 500 ? 8 : 14, paddingTop: height < 500 ? 0 : 20 }}>
        {/* Who has read it all gets a tick. Confetti would be wrong here: the last story may have been a sad one. */}
        {!left && room - (art > 90 ? art : 0) > 560 * k ? <Pop on={active} from={0} style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={31} color={MARKER.world} weight={3} /></Pop> : null}
        <Txt size={height < 500 ? 32 : 46} lh={height < 500 ? 35 : 48} font="extra" tight color="#000000">{minutes ? `Your ${minutes} minutes are done.` : !left ? 'You are up to date.' : part ? 'That is all for now.' : 'That is the edition.'}</Txt>
        <Txt size={19} lh={27} font="medium" color="#000000">
          {list.length} {list.length === 1 ? 'story' : 'stories'} from {places} {places === 1 ? 'country' : 'countries'}. {left ? `You still have ${left} to read.` : 'You have read them all.'} {PREVIEW ? 'This preview stays the same. The real app updates every hour.' : 'New stories keep coming in.'}
        </Txt>
        {hidden ? <Txt size={16} lh={23} font="semi" color="#000000">{`${hidden} ${hidden === 1 ? 'story is' : 'stories are'} hidden while you take a break.`}</Txt> : null}
      </View>
      <View style={{ gap: 10 }}>
        {minutes ? <Button icon="timer" onPress={() => { tick(); onMore(); }} kind="ink">{`${minutes} more minutes`}</Button> : edition?.game && !finished(edition.game, all.played) ? <Button icon="globe" onPress={() => { tick(); set({ playing: true }); }} kind="ink">Play today’s game</Button> : edition?.day ? <Button icon="play" onPress={() => set({ reel: 'day' })} kind="ink">Play the day</Button> : null}
        {minutes ? <End onPress={() => set({ minutes: undefined })}>Show all top stories</End> : left && left < list.length ? <Button onPress={() => set({ unread: true })} kind="line">Show what is left</Button> : null}
        {after && !minutes ? <End onPress={() => set({ visit: [after], unread: false })}>{`Go on with ${sectionName(after)}`}</End> : null}
        {visit || unread ? <End onPress={() => set({ visit: undefined, unread: false })}>{picks.length ? 'Back to my choice' : 'Back to top stories'}</End>
          : part ? <End onPress={() => set({ visit: [] })}>{`See all ${allOf(edition).length} stories`}</End>
            : more > 0 && !minutes ? <End onPress={() => set({ tab: 'world', world: 'news' })}>{`${more} more stories by continent`}</End> : null}
        {hidden ? <End onPress={() => set({ breaks: {} })}>Show them again</End> : edition?.opinions.length ? <End onPress={() => set({ tab: 'views' })}>Read the editorials</End> : null}
        <End onPress={onAgain}>Back to the first story</End>
      </View>
    </View>
    </View>
  );
}
const End = ({ children, onPress }: { children: string; onPress: () => void }) => (
  <Press onPress={onPress} label={children} style={{ minHeight: 48, borderRadius: 8, borderWidth: 2, borderColor: '#000000', alignItems: 'center', justifyContent: 'center' }}>
    <Txt size={16} lh={21} font="bold" color="#000000">{children}</Txt>
  </Press>
);

function Empty({ onChoose }: { onChoose: () => void }) {
  const { c } = useTheme();
  const { load, progress, set, picks, visit, unread, breaks } = useStore(), rests = resting(breaks, now());
  const waiting = load === 'loading' || load === 'idle';
  let title = 'Nothing here yet', text = visit || !picks.length ? 'The next edition is on its way.' : `Nothing about ${choiceList(picks)} in this edition. The next one may have more.`;
  if (waiting) {
    title = 'Reading the world’s news';
    text = progress.total ? `${progress.done} of ${progress.total} news sites checked` : 'This takes a few seconds.';
  } else if (load === 'empty') {
    title = 'No connection';
    text = 'Check your internet, then try again.';
  } else if (unread) {
    title = 'All read';
    text = 'You have read every story here.';
  } else if (rests.length) {
    title = 'You take a break';
    text = `Hidden for now: ${rests.map(restName).join(', ')}.`;
  }
  return (
    <View style={{ flex: 1, padding: 28, justifyContent: 'center', gap: 14 }}>
      {waiting ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 10 }}><Mark size={42} /><Word size={38} ink={c.ink} /></View> : null}
      <Txt size={32} lh={36} font="extra" tight>{title}</Txt>
      <Txt size={18} lh={26} color={c.soft}>{text}</Txt>
      {progress.total && load === 'loading' ? <View style={{ height: 12, backgroundColor: c.surface }}><View style={{ height: 12, width: `${(progress.done / progress.total) * 100}%`, backgroundColor: MARKER.world }} /></View> : null}
      {load === 'empty' ? <Button onPress={() => void refresh(true)}>Try again</Button> : null}
      {waiting || load === 'empty' ? null : (
        <>
          {rests.length && !unread ? <Button onPress={() => set({ breaks: {} })}>End the break</Button> : null}
          {unread || visit ? <Button onPress={() => set({ visit: undefined, unread: false })}>{picks.length ? 'Back to my choice' : 'Back to top stories'}</Button>
            : picks.length ? <Button onPress={() => set({ visit: [] })}>See all stories</Button> : null}
          <Button kind="quiet" onPress={onChoose}>Choose what to read</Button>
        </>
      )}
    </View>
  );
}
