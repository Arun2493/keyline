import React, { memo, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { fit, lines, textWidth } from '../lib/fit';
import { tokens } from '../lib/cluster';
import { countryName } from '../lib/geo';
import { guessOf } from '../lib/guess';
import { speaks, tongue, tr } from '../lib/lang';
import { byState, ownerOf } from '../lib/owners';
import { shareItem } from '../lib/links';
import { Calm } from '../lib/calm';
import { isGrave } from '../lib/rest';
import { ago, now } from '../lib/time';
import { showName, topicName } from '../lib/topics';
import { toggleTrack } from '../lib/reminders';
import { grewOf, Mark, markOf, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { SourceRef, Story } from '../types';
import { AidPanel } from './AidPanel';
import { DotMap, MAP_SHAPE } from './DotMap';
import { Facts, othersFit, Why } from './Known';
import { Out, outLabel, ownerLine } from './Out';
import { Numbers, People, peopleFit, Reason } from './Reason';
import { Sides, sidesFor } from './Sides';
import { StoryPicture, useAddress } from './StoryPicture';
import { CoverPhoto } from './CoverPhoto';
import { Trail } from './Trail';
import { Band, bandTall } from './Page';
import { MAX_WIDTH } from './Sheet';
import { Shrink } from './Shrink';
import { hasWhys, hasWs, whysFit, Ws, wsFit, wsTitle } from './Ws';
import { Alive, Pop, Pulse } from './Rise';
import { kindOf, SWAYS } from './StoryArt';
import { ACROSS, along, Button, Icon, type IconName, Marked, Press, Swatch, tick, Txt } from './ui';
import { StoryTag } from './StoryTag';

export function ReadMark({ id, mark, on }: { id: string; mark: Mark; on?: string }) {
  const { c } = useTheme();
  // The tick springs in when the story has just been read, and not when it was read before.
  const [first] = useState(mark);
  const { markRead, markUnread } = useStore.getState();
  const label = mark === 'read' ? 'Read' : mark === 'updated' ? 'Updated' : 'To read';
  const color = on ?? (mark === 'read' ? c.soft : c.pen);
  return (
    <Press label={`${label}. Tap to change.`} hit={12} onPress={() => { tick(); if (mark === 'read') markUnread(id); else markRead(id); }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {mark === 'read' ? <Pop from={first === 'read' ? 1 : 0.1}><Icon name="check" size={16} color={color} weight={2.6} /></Pop> : <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} />}
      <Txt size={14} lh={19} font="semi" color={color}>{label}</Txt>
    </Press>
  );
}

const SHORT: Record<string, string> = { 'Why it matters': 'Why', 'How it unfolded': 'Timeline', 'What others add': 'Others', '5 Ws and 1 H': '5 Ws', 'The five whys': '5 whys', 'Country by country': 'Countries', 'And why that?': 'Why', 'Hard words': 'Words', 'Who reports it': 'Sources', 'Next story': 'Next', 'Start again': 'Again' };
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const coverage = (s: Story) => {
  const n = s.nations > 1 ? ` in ${s.nations} countries` : '';
  // Only one paper tells it. Then the reader should know at once when a government owns that one.
  const one = s.sources[0], owner = s.outlets === 1 && one && byState(ownerOf(one.outlet, one.url)) ? `, ${ownerLine(one.outlet, one.url, one.country)}` : '';
  return s.outlets === 1 ? `Reported by ${one?.outlet}${owner}` : `Reported by ${plural(s.outlets, 'outlet', 'outlets')}${n}`;
};

/** One story as a few panels, side by side. Swipe left to understand it better. */
type CardProps = { story: Story; active: boolean; height: number; onNext?: () => void };
export const StoryCard = memo(function StoryCard(p: CardProps) {
  return <Calm.Provider value={isGrave(p.story)}><Card {...p} /></Calm.Provider>;
});
function Card({ story, active, height, onNext }: CardProps) {
  const { c, k } = useTheme();
  const win = useWindowDimensions();
  const W = Math.min(win.width, MAX_WIDTH);
  const mark = useStore((s) => markOf(story, s.read));
  const saved = useStore((s) => s.saved.some((x) => x.id === story.id));
  const { markRead, toggleSaved, set } = useStore.getState();
  const pager = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [panel, setPanel] = useState(0);

  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => markRead(story.id), 3000);
    return () => clearTimeout(t);
  }, [active, story.id]);

  const panels: { key: string; next: string; view: React.ReactNode; /** The sign on the band above the page. */ sign?: IconName }[] = [
    { key: 'what', next: '', view: <Cover story={story} width={W} height={height - FOOT} mark={mark} active={active && panel === 0} /> },
  ];
  const room = { story, width: W, height: height - FOOT }, band = bandTall(height - FOOT, k), under = { ...room, height: height - FOOT - band };
  if (story.why) panels.push({ key: 'why', next: 'Why it matters', view: <Reason {...room} on={active && panel === 1} /> });
  else if (story.known?.why || story.known?.context?.length) panels.push({ key: 'why', next: story.known.why ? 'Why it matters' : 'Context', view: <Why {...room} on={active && panels.length === panel} /> });
  if ((story.trail?.length ?? 0) > 1) panels.push({ key: 'trail', next: 'How it unfolded', view: <Trail {...under} on={active && panels.length === panel} />, sign: 'history' });
  const sides = sidesFor(story, W, under.height, k);
  if (sides.length) panels.push({ key: 'sides', next: 'Country by country', view: <Sides {...under} list={sides} />, sign: 'globe' });
  // On a small phone, or with large text, the two parts get a panel each.
  if (story.who?.length || story.background) {
    const both = !!story.who?.length && !!story.background;
    if (both && !peopleFit(story, W, height - FOOT, k)) panels.push({ key: 'who', next: 'Who feels it', view: <People {...room} only="who" /> }, { key: 'root', next: 'How it began', view: <People {...room} only="root" /> });
    else panels.push({ key: 'who', next: story.who?.length ? 'Who feels it' : 'How it began', view: <People {...room} only={both ? undefined : story.who?.length ? 'who' : 'root'} /> });
  }
  const together = othersFit(story, W, under.height, k);
  if (story.known?.facts?.length || (story.why && story.points.length)) panels.push({ key: 'facts', next: 'The facts', view: <Facts {...under} others={together} on={active && panels.length === panel} />, sign: 'chart-line' });
  if (story.number || story.next) panels.push({ key: 'number', next: guessOf(story) ? 'Take a guess' : story.number ? 'In one number' : 'What to watch', view: <Numbers {...room} on={active && panels.length === panel} /> });
  if (story.aid) panels.push({ key: 'aid', next: story.aid.title, view: <AidPanel aid={story.aid} marker={MARKER[story.topic]} width={W} height={height - FOOT} on={active && panels.length === panel} /> });
  const beside = !story.why && !!story.points.length && !together && !story.words.length && pointsTall(story.points, 16, W, k) + underTall(W, k) + 58 <= height - FOOT;
  if (!story.why && story.points.length && !together && !beside) panels.push({ key: 'more', next: 'What others add', view: <Points points={story.points} marker={MARKER[story.topic]} width={W} height={under.height} />, sign: 'quote' });
  if (wsFit(story, W, height - FOOT, k)) panels.push({ key: 'ws', next: wsTitle(story), view: <Ws {...room} part="all" /> });
  else {
    if (hasWs(story)) panels.push({ key: 'ws', next: wsTitle(story), view: <Ws {...room} part="ws" /> });
    if (hasWhys(story) && whysFit(story, W, height - FOOT, k)) panels.push({ key: 'whys', next: 'The five whys', view: <Ws {...room} part="whys" /> });
    else if (hasWhys(story)) panels.push({ key: 'whys', next: 'The five whys', view: <Ws {...room} part="first" /> }, { key: 'whys2', next: 'And why that?', view: <Ws {...room} part="last" /> });
  }
  panels.push({ key: 'words', next: story.words.length ? 'Hard words' : beside ? 'What others add' : 'Who reports it', view: <WordsAndWorld story={story} width={W} height={story.words.length ? under.height : height - FOOT} others={beside} told={sides.length > 0} on={active && panels.length === panel} />, ...(story.words.length ? { sign: 'book-open' as const } : {}) });

  const go = (i: number) => {
    pager.current?.scrollTo({ x: i * W, animated: true });
    if (Platform.OS === 'web') setPanel(i);
    if (i > 0) markRead(story.id);
  };
  const next = panels[panel + 1];
  // The buttons share the row with the dots, also on the narrowest phones.
  const side = W < 380 ? 13 : 17, iconW = W < 380 ? 37 : 42;
  const small = W < 380 || panels.length > 5, dot = small ? 5 : 6, apart = W < 380 ? 2.5 : small ? 3 : 4, dots = panels.length * (dot + apart) + 13;
  // The label is as large as its button allows, also when the reader chose very large text.
  const wide = W - 2 * side - 3 * iconW - dots, pad = W < 380 ? 50 : 56, full = next ? next.next : onNext ? 'Next story' : 'Start again';
  // Some languages need long words for this. Then a short one stands on the button, and the page itself has the whole title.
  const label = SHORT[full] && textWidth(full, 12.5 * k, 'bold') > wide - pad ? SHORT[full] : full;
  const labelSize = fit([15, 14, 13, 12, 11, 10.5], (x) => textWidth(label, x * k, 'bold'), wide - pad);
  const icon = { width: iconW, height: 46, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={{ height, backgroundColor: c.bg }}>
      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / W);
          if (i !== panel && i >= 0 && i < panels.length) { setPanel(i); if (i > 0) markRead(story.id); }
        }}
        style={[{ flex: 1 }, SIDEWAYS]}
      >
        {panels.map((p, i) => <View key={p.key} style={[{ width: W, height: height - FOOT }, along()]}>{p.sign ? <Band title={p.next} icon={p.sign} color={MARKER[story.topic]} width={W} tall={band} on={active && i === panel} /> : null}{p.key === 'what' ? p.view : <Shrink height={p.sign ? under.height : height - FOOT}>{p.view}</Shrink>}</View>)}
      </ScrollView>
      <View style={{ height: FOOT, flexDirection: 'row', alignItems: 'center', paddingHorizontal: side, borderTopWidth: 1, borderTopColor: c.line }}>
        <Press label={next ? `Next: ${next.next}` : onNext ? 'Next story' : 'Back to the start'} onPress={() => { tick(); if (next || !onNext) go(next ? panel + 1 : 0); else onNext(); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.ink, borderRadius: 8, height: 42, paddingLeft: W < 380 ? 13 : 16, paddingRight: W < 380 ? 8 : 11, maxWidth: wide }}>
          <Txt size={labelSize} lh={20} font="bold" color={c.bg} numberOfLines={1} style={{ flexShrink: 1 }}>{label}</Txt>
          <Icon name={next ? 'chevron-right' : onNext ? 'chevron-down' : 'rotate-ccw'} size={next || onNext ? 19 : 16} color={c.bg} weight={2.4} />
        </Press>
        <View style={{ flex: 1, flexDirection: 'row', gap: apart, paddingLeft: 9 }} role="group" accessibilityLabel={tr(`Panel ${panel + 1} of ${panels.length}`)}>
          {panels.map((p, i) => <View key={p.key} style={{ width: dot, height: dot, borderRadius: 4, backgroundColor: i === panel ? c.ink : c.tick }} />)}
        </View>
        <Press label={saved ? 'Remove from saved' : 'Save'} selected={saved} onPress={() => { tick(); toggleSaved(story); }} style={icon}><Icon name="bookmark" fill={saved ? c.ink : 'none'} /></Press>
        <Press label="Share" onPress={() => void shareItem(story)} style={icon}><Icon name="share-2" size={21} /></Press>
        <Press label="Sources, X posts and more" onPress={() => { tick(); set({ explain: { id: story.id } }); }} style={icon}><Icon name="list" /></Press>
      </View>
    </View>
  );
}
const FOOT = 62;
/** On the web, up and down belongs to the deck and only sideways to the panels. */
const SIDEWAYS = Platform.OS === 'web' ? ({ ...ACROSS, touchAction: 'pan-x', overscrollBehaviorX: 'contain' } as object) : ACROSS;

function Cover({ story, width, height, mark, active }: { story: Story; width: number; height: number; mark: Mark; active: boolean }) {
  const { c, k } = useTheme();
  const photo = useStore((x) => x.settings.pictures) ? story.picture : undefined, [uri, failed] = useAddress([photo?.url, photo?.back]);
  const [box, setBox] = useState(0), moves = useStore((x) => !x.greets) && active;
  const marker = MARKER[story.topic], from = `${coverage(story)}, ${ago(story.updatedAt ?? story.publishedAt)}`;
  // Who read this story before sees under the highlighter what is new in it. It stays there until the card is made anew.
  const [grown] = useState(() => grewOf(story)), text = grown ? tr(story.summary) : story.summary, key = grown ?? story.keyline;
  // In long languages or with large text, this needs two lines.
  const foot = lines(from, 14 * k, width - 84, 'regular') + (grown ? 1.2 : 0);
  // The largest text that still leaves room for the picture.
  const need = (b: number) => lines(story.headline, b * 1.55 * k, width - 40, 'extra', true) * b * 1.78 * k + lines(story.summary, b * k, width - 40, 'medium') * b * 1.47 * k + 58 + 24 * k + foot * 19 * k;
  const easy = fit([18.5, 17.5, 16.5, 15.5, 14.5], need, height - Math.max(110, height * 0.27));
  // With very large text or on a very short phone, the picture gives way first, then the text gets smaller.
  const body = need(easy) <= height - Math.max(110, height * 0.27) ? easy : fit([14.5, 13.5, 12.5, 11.8], need, height - 74);
  const small = body < 16;
  // "Beverly Hills" when "Beverly Hills, United States" does not fit beside the topic and the mark.
  const room = width - 40 - 18 - 12 - 15 - textWidth(`${story.show ? showName(story.show) : topicName(story.topic)}To read`, 14 * k, 'bold');
  const place = textWidth(story.place, 14 * k, 'medium') <= room ? story.place : story.place.split(',')[0];
  const credit = photo ? [photo.caption ? tr(photo.caption) : '', photo.credit, photo.license].filter(Boolean).join(', ') : '';
  // With a photo the headline stands on it, like on the cover of a magazine. That needs a few lines more, so the text may be a little smaller.
  const top = 24 * k + 10, name = (b: number) => lines(story.headline, b * 1.6 * k, width - 40, 'extra', true) * b * 1.8 * k, below = (b: number) => lines(story.summary, b * k, width - 40, 'medium') * b * 1.47 * k + 42 + foot * 19 * k;
  const free = Math.max(128, height * 0.25), size = fit([18.5, 17.5, 16.5, 15.5, 14.5, 13.8], (b) => name(b) + below(b) + top + 34, height - free);
  if (photo && uri && name(size) + below(size) + top + 34 <= height - free) {
    // The text takes what it needs, and the photo all the rest.
    const tall = box || Math.floor(height - below(size));
    return (
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: '#101114' }} onLayout={(e) => setBox(Math.round(e.nativeEvent.layout.height))}><CoverPhoto picture={photo} uri={uri} onError={failed} width={width} height={tall} words={name(size) + top + 34} active={active} label={tr(photo.caption ?? (story.place ? `Picture: ${story.place}` : 'Picture'))}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, paddingBottom: 9 }}>
            <StoryTag story={story} place={place} strong on="#FFFFFF" />
            <ReadMark id={story.id} mark={mark} on="#FFFFFF" />
          </View>
          <Txt size={size * 1.6} lh={size * 1.8} font="extra" tight color="#FFFFFF" accessibilityRole="header">{story.headline}</Txt>
          {photo.link ? <Press href={photo.link} label={`Photo: ${credit}. Opens its page.`} hit={10} style={{ alignSelf: 'flex-start', maxWidth: '100%', paddingTop: 5 }}><Credit>{credit}</Credit></Press> : <View style={{ paddingTop: 5 }}><Credit>{credit}</Credit></View>}
        </CoverPhoto><BigTag story={story} on={moves} /></View>
        <View style={{ paddingHorizontal: 20, paddingTop: 15, paddingBottom: 15, gap: 9 }}>
          <Marked text={text} keyline={key} marker={marker} size={size} lh={size * 1.47} draw={active} words={story.words} />
          <Foot story={story} from={from} grown={!!grown} />
        </View>
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, minHeight: 70, backgroundColor: marker, overflow: 'hidden' }} onLayout={(e) => setBox(e.nativeEvent.layout.height)}>
        {photo && uri ? <StoryPicture story={story} width={width} height={box} /> : <Alive on={moves} sway={SWAYS.has(kindOf(story))}><StoryPicture story={story} width={width} height={box} /></Alive>}
        <BigTag story={story} on={moves} />
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: small ? 10 : 16, gap: small ? 7 : 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <StoryTag story={story} place={place} strong />
          <ReadMark id={story.id} mark={mark} />
        </View>
        <Txt size={body * 1.55} lh={body * 1.78} font="extra" tight accessibilityRole="header">{story.headline}</Txt>
        <Marked text={text} keyline={key} marker={marker} size={body} lh={body * 1.47} draw={active} words={story.words} />
        <Foot story={story} from={from} grown={!!grown} />
      </View>
    </View>
  );
}

/** Very big news has a red sign on its picture for a few hours, with a soft pulse when the story comes into sight. */
function BigTag({ story, on }: { story: Story; on: boolean }) {
  const big = useStore((s) => (s.edition?.big ?? []).some((b) => b.id === story.id && now() - Date.parse(b.at) < 6 * 36e5));
  if (!big) return null;
  return (
    <View style={{ position: 'absolute', top: 14, start: 14, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#C8231B', borderRadius: 8, paddingStart: 12, paddingEnd: 11, paddingVertical: 5, pointerEvents: 'none' }}>
      <Pulse size={8} color="#FFFFFF" on={on} />
      <Txt size={14} lh={19} font="bold" color="#FFFFFF">Big news</Txt>
    </View>
  );
}

/** Who reports the story, what the yellow part means when something is new, and the bell to follow the story. */
function Foot({ story, from, grown }: { story: Story; from: string; grown: boolean }) {
  const { c } = useTheme(), on = useStore((s) => s.tracks.some((t) => t.id === story.id));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1, gap: 3 }}>
        {grown ? <Txt size={14} lh={19} font="bold" color={c.pen}>New since you read it: the marked part</Txt> : null}
        <Press onPress={() => useStore.getState().set({ explain: { id: story.id } })} hit={9} label={coverage(story)}><Txt size={14} lh={19} color={c.soft}>{from}</Txt></Press>
      </View>
      <Press label={on ? 'Stop following this story' : 'Follow this story'} selected={on} hit={8} onPress={() => { tick(); void toggleTrack(story); }} style={{ width: 36, height: 30, marginVertical: -6, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: on ? c.pen : 'transparent' }}>
        <Icon name="bell" size={19} color={on ? c.bg : c.soft} weight={2.2} />
      </Press>
    </View>
  );
}

const Credit = ({ children }: { children: string }) => <Txt asIs size={11.5} lh={15} color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ opacity: 0.8 }}>{children}</Txt>;

const pointsTall = (points: string[], b: number, width: number, k: number) => 31 * k + points.reduce((h, p) => h + 20 + 27 * k + 5 + lines(p.split(': ').slice(1).join(': '), b * k, width - 44, 'regular') * b * 1.43 * k, 0);
/** The map with the countries, its title and its button. */
const underTall = (width: number, k: number) => (width - 44) * MAP_SHAPE + 24 * k + 40 * k + 48 + 36;
const Others = ({ points, marker, size, bare }: { points: string[]; marker: string; size: number; /** The name stands on a band above it. */ bare?: boolean }) => (
  <>
    {bare ? null : <Txt size={27} lh={31} font="extra" tight accessibilityRole="header">What others add</Txt>}
    {points.map((p, i) => {
      const [who, ...rest] = p.split(': ');
      return (
        <View key={i} style={{ gap: 5, alignItems: 'flex-start' }}>
          <Swatch color={marker} size={16}>{who}</Swatch>
          <Txt size={size} lh={size * 1.43} style={{ alignSelf: 'stretch' }}>{rest.join(': ')}</Txt>
        </View>
      );
    })}
  </>
);
function Points({ points, marker, width, height }: { points: string[]; marker: string; width: number; height: number }) {
  const { k } = useTheme(), size = fit([21, 20, 19, 18, 17.5, 17, 16, 15, 14], (b) => pointsTall(points, b, width, k) + 13 - 31 * k, height);
  return <View style={{ flex: 1, paddingHorizontal: 22, paddingVertical: 16, gap: 20, justifyContent: 'center' }}><Others points={points} marker={marker} size={size} bare /></View>;
}

/** The same news in the words of other papers: first the headlines that differ most from ours and from each other, each from another country. */
function headlinesOf(s: Story): SourceRef[] {
  // Translated pages keep to one language. News that a language's own papers write has its headlines in that language anyway.
  if (tongue() !== 'en' && speaks(s.headline) && /[A-Za-z]{3}/.test(s.headline)) return [];
  const left = s.sources.slice(s.ours ? 0 : 1).filter((x) => x.title && !x.lang && x.title.length <= 120 && x.title.split(' ').length > 3), out: SourceRef[] = [], told = [new Set(tokens(s.headline))], lands = new Set([s.sources[0]?.country]);
  const again = (x: SourceRef) => { const t = [...new Set(tokens(x.title))]; return Math.max(...told.map((y) => t.filter((w) => y.has(w)).length / Math.max(1, Math.min(t.length, y.size)))) + (lands.has(x.country) ? 0.25 : 0); };
  while (left.length && out.length < 5) {
    const best = left.map((x, i) => ({ i, n: again(x) })).sort((a, b) => a.n - b.n || a.i - b.i)[0];
    const [x] = left.splice(best.i, 1);
    if (best.n > 0.95) break;
    out.push(x);
    told.push(new Set(tokens(x.title)));
    lands.add(x.country);
  }
  return out;
}
const VOICE = 15.5, voiceTall = (x: SourceRef, width: number, k: number) => 19 + 19 * k + Math.min(3, lines(x.title, VOICE * k, width, 'semi')) * VOICE * 1.36 * k;

function WordsAndWorld({ story, width, height, others, told, on }: { on: boolean; story: Story; width: number; height: number; others?: boolean; /** Their headlines stand on a page of their own. */ told?: boolean }) {
  const { c } = useTheme();
  const marker = MARKER[story.topic];
  const { k } = useTheme();
  const nations = [...new Set(story.sources.map((s) => s.country).filter(Boolean))];
  const map = (width - 44) * MAP_SHAPE;
  // The words take the room that the map leaves, as large as that allows.
  const under = underTall(width, k), room = width - 44;
  const tall = (n: number, x: number) => story.words.slice(0, n).reduce((h, w) => h + x * 1.95 * k + lines(w.meaning, x * k, room - 34, 'medium') * x * 1.38 * k + 44, 0);
  const free = height - 44 + (story.words.length ? 6 : 0), showMap = !story.words.length || tall(1, 15) + under <= free;
  const left = free - (showMap ? under : under - map);
  const n = [3, 2, 1].find((i) => i <= story.words.length && tall(i, 15) <= left) ?? 1;
  const b = fit([21, 20, 19, 18, 17, 16, 15, 14, 13], (x) => tall(n, x), left);
  // A page with nothing but the map has room for how others put it.
  const voices: SourceRef[] = [];
  if (!story.words.length && !others && !told) { let h = under + 8; for (const x of headlinesOf(story)) { h += voiceTall(x, room, k); if (h > free) break; voices.push(x); } }
  return (
    <View style={{ flex: 1, padding: 22, paddingTop: story.words.length ? 16 : 22, justifyContent: 'space-between', gap: 14 }}>
      {story.words.length ? (
        <View style={{ gap: 12 }}>
          {story.words.slice(0, n).map((w) => (
            <View key={w.term} style={{ backgroundColor: c.surface, borderRadius: 14, paddingHorizontal: 17, paddingTop: 13, paddingBottom: 15, gap: 5 }}>
              <Swatch color={marker} size={b * 1.24} font="extra">{w.term}</Swatch>
              <Txt size={b} lh={b * 1.38} font="medium">{w.meaning}</Txt>
            </View>
          ))}
        </View>
      ) : others ? (
        <View style={{ gap: 20 }}><Others points={story.points} marker={marker} size={fit([21, 20, 19, 18, 17, 16], (x) => pointsTall(story.points, x, width, k) + under + 58, height)} /></View>
      ) : null}
      <View style={{ gap: 11 }}>
        <Txt size={19} lh={24} font="extra" tight>{coverage(story)}</Txt>
        {showMap ? <DotMap lit={nations} width={width - 44} color={c.pen} dim={c.tick} on={on} /> : null}
        <Txt size={14} lh={20} color={c.soft} numberOfLines={2}>{nations.map(countryName).filter(Boolean).slice(0, 9).join(', ')}</Txt>
        {voices.length ? (
          <View>
            {voices.map((x) => (
              <Press key={x.url} href={x.url} label={outLabel(x.outlet)} hit={0} style={{ borderTopWidth: 1, borderTopColor: c.line, paddingVertical: 9 }}>
                <Txt size={14} lh={19} color={c.soft} numberOfLines={1}><Txt size={14} lh={19} font="bold" color={c.pen}>{x.outlet}</Txt>{countryName(x.country) ? `  ${countryName(x.country)}` : ''}</Txt>
                <Txt asIs size={VOICE} lh={VOICE * 1.36} font="semi" numberOfLines={3}>{x.title}</Txt>
              </Press>
            ))}
          </View>
        ) : null}
        <Button kind="quiet" icon="list" onPress={() => useStore.getState().set({ explain: { id: story.id } })}>See their headlines and X posts</Button>
      </View>
    </View>
  );
}
