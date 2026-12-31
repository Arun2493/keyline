import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Choose } from '../components/Choose';
import { Deck, DeckHandle } from '../components/Deck';
import { Me, Shade } from '../components/Me';
import { Mosaic } from '../components/Reel';
import { MAX_WIDTH, Sheet } from '../components/Sheet';
import { iconOf } from '../components/SkyIcon';
import { StoryThumb } from '../components/StoryPicture';
import { Safe } from '../components/Safe';
import { StoryCard } from '../components/StoryCard';
import { Button, Icon, Line1, Press, tick, TopicTag, Txt } from '../components/ui';
import { PREVIEW } from '../config';
import { allOf } from '../lib/all';
import { refresh } from '../lib/edition';
import { fit, textWidth } from '../lib/fit';
import { turnOnRecaps } from '../lib/reminders';
import { listen, stopListening, usePlayer } from '../lib/listen';
import { ago, dayMonth, now } from '../lib/time';
import { degrees, skyName, usesFahrenheit } from '../lib/weather';
import { choiceList, deckFor, homeOf, likes, Look, lookName, markOf, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Story } from '../types';

const keyOf = ({ picks, visit, unread }: Look) => `${visit ? `visit ${visit.join()}` : picks.join()} ${!!unread}`;
type Card = { id: string; story?: Story };

export function Today({ visible }: { visible: boolean }) {
  const { c, k } = useTheme();
  const inset = useSafeAreaInsets();
  const s = useStore();
  const { edition, load, read, fresh, jump } = s;
  const key = keyOf(s), name = lookName(s);
  const player = usePlayer();
  const deck = useRef<DeckHandle>(null);
  const [at, setAt] = useState(0);
  const [turn, setTurn] = useState(0);
  const [pending, setPending] = useState(false);
  const [sheet, setSheet] = useState<'choose' | 'list' | null>(null);
  const [pulling, setPulling] = useState(false);
  const [room, setRoom] = useState(0);
  const narrow = useWindowDimensions().width < 350;

  // The order is fixed while you read. It changes with a new choice, or when you ask for the new stories.
  const [built, setBuilt] = useState<{ key: string; list: Story[] }>({ key: '', list: [] });
  const list = built.list;
  const rebuild = useCallback(() => {
    const st = useStore.getState();
    setBuilt({ key: keyOf(st), list: deckFor(st, st.edition, st) });
    setAt(0);
    setPending(false);
    setTurn((n) => n + 1);
  }, []);
  useEffect(rebuild, [key, s.follows.join(), s.mine.length, rebuild]);
  const shown = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!edition || shown.current === edition.generatedAt) return;
    const first = !shown.current;
    shown.current = edition.generatedAt;
    if (first || at === 0) rebuild();
    else if (fresh.length) setPending(true);
  }, [edition?.generatedAt]);
  useEffect(() => {
    if (!jump || !edition || built.key !== key) return;
    const i = list.findIndex((x) => x.id === jump);
    // Not in this deck: look through every story there is.
    if (i < 0 && (s.visit?.length !== 0 || s.unread)) { s.set({ visit: [], unread: false }); return; }
    s.set({ jump: undefined });
    if (i >= 0) setTimeout(() => deck.current?.goTo(i, false), 60);
  }, [jump, built, key]);
  useEffect(() => { if (!visible && player.on) stopListening(); }, [visible]);

  const done = list.filter((x) => markOf(x, read, edition?.mode) === 'read').length;
  const cards: Card[] = useMemo(() => [...list.map((story) => ({ id: story.id, story })), { id: 'end' }], [list]);
  const pull = useCallback(async () => { setPulling(true); await Promise.all([refresh(true), new Promise((r) => setTimeout(r, 700))]); setPulling(false); }, []);
  const goTo = (i: number) => deck.current?.goTo(i);
  // How old the news is, in the longest words that fit next to the count.
  const count = list.length ? `${done} of ${list.length} read` : '', age = ago(edition?.generatedAt);
  const words = pulling ? ['Looking for new stories', 'Looking'] : PREVIEW && edition ? [`Preview, ${dayMonth(now())}`, dayMonth(now()), dayMonth(now()).slice(0, 6)] : load === 'offline' ? [`No connection. From ${age}`, 'No connection', 'Offline'] : edition ? [`Updated ${age}`, age] : ['Getting the news'];
  const state = words.find((x) => (count ? textWidth(count, 13.5 * k, 'bold') + 9 : 0) + textWidth(x, 13.5 * k, 'regular') <= room) ?? '';

  // On a small phone, or with large letters, the name gets smaller before it is cut off.
  const nameSize = room ? fit([21, 20, 19, 18, 17, 16, 15, 14, 13], (x) => textWidth(name, x * k, 'extra', true) + 27, room) : 21;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: inset.top }}>
      <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: narrow ? 6 : 11, gap: narrow ? 0 : 4 }}>
        <View style={{ flex: 1 }} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
          <Press label={`Showing ${s.visit ? name : choiceList(s.picks)}. Change`} onPress={() => { tick(); setSheet('choose'); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', maxWidth: '100%' }}>
            <Txt size={nameSize} lh={26} font="extra" tight numberOfLines={1} style={{ flexShrink: 1 }}>{name}</Txt>
            <Icon name="chevron-down" size={20} weight={2.6} />
          </Press>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            {list.length ? (
              <Press label={`${done} of ${list.length} read. See the list`} hit={8} onPress={() => { tick(); setSheet('list'); }}>
                <Txt size={13.5} lh={18} font="bold" color={c.pen}>{count}</Txt>
              </Press>
            ) : null}
            <Txt size={13.5} lh={18} color={c.soft} numberOfLines={1} style={{ flex: 1 }}>
              {state}
            </Txt>
          </View>
        </View>
        <Outside />
        <Press label={player.on ? 'Stop reading aloud' : 'Read aloud'} selected={player.on} disabled={!list.length}
          onPress={() => { tick(); player.on ? stopListening() : listen(list, Math.min(at, list.length - 1), goTo); }}
          style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: player.on ? c.ink : 'transparent' }}>
          <Icon name={player.on ? 'pause' : 'headphones'} size={player.on ? 18 : 23} color={player.on ? c.bg : c.ink} fill={player.on ? c.bg : 'none'} />
        </Press>
        <Shade />
        <Me />
      </View>
      <View style={{ flexDirection: 'row', gap: list.length > 40 ? 2 : 3, paddingHorizontal: 20, height: 9 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {list.map((x, i) => (
          <View key={x.id} style={{ flex: 1, height: 5, backgroundColor: i === at ? c.pen : read[x.id] ? c.ink : c.tick }} />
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
          render={(x, i, active, h) => <Safe what="story" link={x.story?.sources[0]?.url}>{x.story ? <StoryCard story={x.story} active={active && visible} height={h} onNext={() => goTo(i + 1)} /> : <EndCard height={h} list={list} onAgain={() => goTo(0)} />}</Safe>}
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
      <Sheet open={sheet === 'list'} onClose={() => setSheet(null)} title={name} tall>
        {(['unread', 'read'] as const).map((m) => {
          const rows = list.map((x, i) => ({ x, i })).filter(({ x }) => (markOf(x, read, edition?.mode) === 'read') === (m === 'read'));
          if (!rows.length) return null;
          return (
            <View key={m} style={{ paddingBottom: 18 }}>
              <Txt size={17} lh={23} font="bold" color={m === 'unread' ? c.pen : c.soft}>{m === 'unread' ? `To read (${rows.length})` : `Read (${rows.length})`}</Txt>
              {rows.map(({ x, i }) => <StoryRow key={x.id} story={x} faded={m === 'read'} onPress={() => { setSheet(null); setTimeout(() => deck.current?.goTo(i, false), 200); }} />)}
            </View>
          );
        })}
      </Sheet>
    </View>
  );
}

/** The weather where the reader is. A tap opens the page about that place. */
function Outside() {
  const { set, settings } = useStore(), home = useStore(homeOf), w = useStore((s) => (s.home ? s.weather[s.home] : undefined));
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
  const show = visible && !offered && mayRemind === false && Object.keys(read).length >= 4;
  return (
    <Sheet open={show} onClose={() => set({ offered: true })} title="The day in one page?">
      <View style={{ gap: 14, paddingBottom: 6 }}>
        <Txt size={18} lh={26}>Every evening at {settings.evening.at} we can send you the day around the world: what happened, what you read and what you missed. On Sunday you get the whole week.</Txt>
        <Button onPress={() => void turnOnRecaps()}>Yes, send it</Button>
        <Press onPress={() => set({ offered: true })} label="Not now" style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center' }}><Txt size={16.5} lh={22} font="bold" color={c.pen}>Not now</Txt></Press>
      </View>
    </Sheet>
  );
}

export function StoryRow({ story, onPress, faded }: { story: Story; onPress: () => void; faded?: boolean }) {
  const { c } = useTheme();
  return (
    <>
      <Press onPress={onPress} label={`${story.headline}. ${faded ? 'Read' : 'To read'}`} style={{ paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TopicTag topic={story.topic} show={story.show} size={12.5} />
            <Txt size={13.5} lh={18} color={c.soft} numberOfLines={1} style={{ flex: 1 }}>{story.place}</Txt>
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

function EndCard({ height: room, list, onAgain }: { height: number; list: Story[]; onAgain: () => void }) {
  const { k } = useTheme();
  // Larger text needs a taller phone, so both decide how much fits.
  const height = room / Math.max(1, k);
  const { read, set, edition, picks, visit, unread } = useStore();
  const left = list.filter((x) => !read[x.id]).length;
  const places = new Set(list.flatMap((x) => x.countries)).size;
  const more = allOf(edition).filter((x) => likes(x.topic, picks) && !list.some((y) => y.id === x.id)).length;
  const part = !!visit?.length || (!visit && picks.length > 0);
  const W = Math.min(useWindowDimensions().width, MAX_WIDTH);
  // Pictures of the stories you just saw, when there is room for them.
  const art = Math.min(room * 0.36, room - 520 * Math.max(1, k));
  return (
    <View style={{ height: room, backgroundColor: MARKER.world }}>
    {art > 90 ? <Mosaic list={list} width={W} height={art} rows={art > 210 ? 2 : 1} /> : null}
    <View style={{ flex: 1, padding: height < 500 ? 18 : 24, paddingBottom: 18, justifyContent: 'space-between' }}>
      <View style={{ gap: height < 500 ? 8 : 14, paddingTop: height < 500 ? 0 : 20 }}>
        <Txt size={height < 500 ? 32 : 46} lh={height < 500 ? 35 : 48} font="extra" tight color="#000000">{!left ? 'You are up to date.' : part ? 'That is all for now.' : 'That is the edition.'}</Txt>
        <Txt size={19} lh={27} font="medium" color="#000000">
          {list.length} {list.length === 1 ? 'story' : 'stories'} from {places} {places === 1 ? 'country' : 'countries'}. {left ? `You still have ${left} to read.` : 'You have read them all.'} {PREVIEW ? 'This preview stays the same. The real app updates every hour.' : 'The next update comes within the hour.'}
        </Txt>
      </View>
      <View style={{ gap: 10 }}>
        {edition?.day ? <Button icon="play" onPress={() => set({ reel: 'day' })} kind="ink">Play the day</Button> : null}
        {left && left < list.length ? <Button onPress={() => set({ unread: true })} kind="line">Show what is left</Button> : null}
        {visit || unread ? <End onPress={() => set({ visit: undefined, unread: false })}>{picks.length ? 'Back to my choice' : 'Back to top stories'}</End>
          : part ? <End onPress={() => set({ visit: [] })}>{`See all ${allOf(edition).length} stories`}</End>
            : more > 0 ? <End onPress={() => set({ tab: 'world', world: 'news' })}>{`${more} more stories by continent`}</End> : null}
        {edition?.opinions.length ? <End onPress={() => set({ tab: 'views' })}>Read the editorials</End> : null}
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
  const { load, progress, set, picks, visit, unread } = useStore();
  const waiting = load === 'loading' || load === 'idle';
  let title = 'Nothing here yet', text = visit || !picks.length ? 'The next edition comes within the hour.' : `Nothing about ${choiceList(picks)} in this edition. The next one comes within the hour.`;
  if (waiting) {
    title = 'Reading the world’s news';
    text = progress.total ? `${progress.done} of ${progress.total} news sites checked` : 'This takes a few seconds.';
  } else if (load === 'empty') {
    title = 'No connection';
    text = 'Check your internet, then try again.';
  } else if (unread) {
    title = 'All read';
    text = 'You have read every story here.';
  }
  return (
    <View style={{ flex: 1, padding: 28, justifyContent: 'center', gap: 14 }}>
      <Txt size={32} lh={36} font="extra" tight>{title}</Txt>
      <Txt size={18} lh={26} color={c.soft}>{text}</Txt>
      {progress.total && load === 'loading' ? <View style={{ height: 12, backgroundColor: c.surface }}><View style={{ height: 12, width: `${(progress.done / progress.total) * 100}%`, backgroundColor: MARKER.world }} /></View> : null}
      {load === 'empty' ? <Button onPress={() => void refresh(true)}>Try again</Button> : null}
      {waiting || load === 'empty' ? null : (
        <>
          {unread || visit ? <Button onPress={() => set({ visit: undefined, unread: false })}>{picks.length ? 'Back to my choice' : 'Back to top stories'}</Button>
            : picks.length ? <Button onPress={() => set({ visit: [] })}>See all stories</Button> : null}
          <Button kind="quiet" onPress={onChoose}>Choose what to read</Button>
        </>
      )}
    </View>
  );
}
