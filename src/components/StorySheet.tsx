import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { storyOf } from '../lib/all';
import { countryName } from '../lib/geo';
import { speaks, tr } from '../lib/lang';
import { factSearch, newsSearch, reportMistake, searchWords, xSearch } from '../lib/links';
import { isPaid } from '../lib/paid';
import { toggleTrack } from '../lib/reminders';
import { relatedTo } from '../lib/related';
import { isStory, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Story } from '../types';
import { BreakSheet } from './Break';
import { Out, ownerLine } from './Out';
import { Sheet } from './Sheet';
import { StoryThumb } from './StoryPicture';
import { Button, Line1, Press, Row, Swatch, tick, Txt } from './ui';

/** The English text behind a translation. It only shows when somebody wants to compare, so a page in Hindi stays in Hindi. */
function Original({ s }: { s: Story }) {
  const { c } = useTheme(), [open, setOpen] = React.useState(false);
  return (
    <View style={{ gap: 7, paddingBottom: 24 }}>
      <Txt size={14} lh={20} color={c.soft}>Translated by a computer, so mistakes are possible.</Txt>
      <Press label={open ? 'Hide the original' : 'Show the original in English'} onPress={() => { tick(); setOpen(!open); }} style={{ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' }}>
        <Txt size={15} lh={21} font="bold" color={c.pen}>{open ? 'Hide the original' : 'Show the original in English'}</Txt>
      </Press>
      {open ? <Txt asIs size={17} lh={23} font="bold">{s.headline}</Txt> : null}
      {open ? <Txt asIs size={15.5} lh={23}>{s.summary}</Txt> : null}
    </View>
  );
}

function Follow({ s }: { s: Story }) {
  const { c } = useTheme(), on = useStore((x) => x.tracks.some((t) => t.id === s.id));
  return (
    <View style={{ gap: 8, paddingBottom: 24 }}>
      <Button kind={on ? 'quiet' : 'solid'} icon={on ? 'check' : 'bell'} onPress={() => { tick(); void toggleTrack(s); }}>{on ? 'Stop following this story' : 'Follow this story'}</Button>
      {on ? null : <Txt size={14} lh={20} color={c.soft}>We tell you when something new happens in it.</Txt>}
    </View>
  );
}

/** Everyone who reports a story, what people post about it on X, and ways to dig deeper. */
export function StorySheet() {
  const { c } = useTheme();
  const explain = useStore((s) => s.explain);
  const story = useStore((s) => {
    const id = s.explain?.id;
    return id ? (storyOf(s.edition, id) ?? s.mine.find((x) => x.id === id) ?? Object.values(s.more).flatMap((l) => l.stories).find((x) => x.id === id) ?? (s.saved.find((x) => x.id === id && isStory(x)) as Story | undefined)) : undefined;
  });
  const edition = useStore((x) => x.edition), close = () => useStore.getState().set({ explain: undefined });
  const last = React.useRef<Story | undefined>(undefined), [resting, setResting] = React.useState(false);
  if (story) last.current = story;
  const s = story ?? last.current;
  if (!s) return null;
  const q = searchWords(s), marker = MARKER[s.topic], near = explain ? relatedTo(s, edition) : [];
  return (
    <Sheet open={!!explain && !!story} onClose={close} title={s.headline} tall>
      {tr(s.headline) !== s.headline ? <Original key={s.id} s={s} /> : null}
      {(s.ours || s.known?.why?.by === 'Keyline') && s.sources[0] ? <Txt size={14} lh={20} color={c.soft} style={{ paddingBottom: 20 }}>{`AI tells this story in easy words, from the report of ${s.sources[0].outlet}. AI can make mistakes, so have a look at the reports as well.`}</Txt> : null}
      <Follow s={s} />
      {s.points.length ? (
        <View style={{ gap: 12, paddingBottom: 22 }}>
          <Txt size={18} lh={24} font="bold">More on this</Txt>
          {s.points.map((p, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.pen, marginTop: 9 }} />
              <Txt size={16.5} lh={24} style={{ flex: 1 }}>{p}</Txt>
            </View>
          ))}
        </View>
      ) : null}
      {near.length ? (
        <View style={{ paddingBottom: 24 }}>
          <Txt size={18} lh={24} font="bold" style={{ paddingBottom: 3 }}>Read next</Txt>
          {near.map((x) => (
            <View key={x.id}>
              <Press label={x.headline} onPress={() => { tick(); useStore.getState().set({ explain: undefined, tab: 'today', jump: x.id }); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 11 }}>
                <Txt size={16.5} lh={23} font="semi" numberOfLines={4} style={{ flex: 1 }}>{x.headline}</Txt>
                <StoryThumb story={x} width={84} height={64} />
              </Press>
              <Line1 />
            </View>
          ))}
        </View>
      ) : null}
      <Txt size={18} lh={24} font="bold">How the world reports it</Txt>
      <Txt size={14} lh={20} color={c.soft} style={{ paddingBottom: 12 }}>{`Tap one to read the full report.${s.sources.some((r) => isPaid(r.outlet)) ? ' A lock means that the paper may ask for money.' : ''}`}</Txt>
      <View style={{ gap: 9 }}>
      {s.sources.map((r, i) => {
        const owner = ownerLine(r.outlet, r.url, r.country);
        return (
          <Press key={i} href={r.url} label={speaks(r.title) && r.title ? `${r.outlet}: ${tr(r.title)}` : `Read it at ${r.outlet}`} style={{ backgroundColor: c.surface, borderRadius: 12 }}>
            <View style={{ paddingTop: 12, paddingBottom: 14, paddingHorizontal: 15, gap: 5 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Txt size={16.5} lh={22} font="extra" tight style={{ flex: 1 }}>{r.outlet}</Txt>
                <Out outlet={r.outlet} size={16} color={c.soft} />
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                {r.country ? <Swatch color={marker} size={13}>{countryName(r.country)}</Swatch> : null}
                <Txt size={13.5} lh={18} color={c.soft}>{[owner, r.lang && `in ${r.lang}`].filter(Boolean).join(', ')}</Txt>
              </View>
              {/* In another language an English headline helps nobody. Then the name of the paper stands alone. */}
              {speaks(r.title) ? <Txt size={19} lh={25} font="serif" style={{ paddingTop: 2 }}>{r.title || 'Open the report'}</Txt> : null}
            </View>
          </Press>
        );
      })}
      </View>
      {s.more?.some((m) => speaks(m.title)) ? (
        <View style={{ paddingTop: 24 }}>
          <Txt size={18} lh={24} font="bold">Learn more</Txt>
          {s.more.filter((m) => speaks(m.title)).map((m) => <View key={m.url}><Row icon="book-open" title={m.title} note="Wikipedia" href={m.url} /><Line1 /></View>)}
        </View>
      ) : null}
      <View style={{ paddingTop: 24, gap: 12 }}>
        <Txt size={18} lh={24} font="bold">On X</Txt>
        {s.posts?.length ? <Txt size={14} lh={20} color={c.soft}>What people in the story posted, in short. Posts are claims, not checked facts.</Txt> : null}
        {s.posts?.map((p, i) => {
          const left = i % 2 === 0, bg = left ? marker : c.ink, fg = left ? '#000000' : c.bg;
          return (
            <Press key={i} href={p.url} label={`${p.name} on X`} style={{ alignSelf: left ? 'flex-start' : 'flex-end', width: '92%' }}>
              <View style={{ backgroundColor: bg, borderRadius: 18, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 13, gap: 1 }}>
                <Txt size={16} lh={22} font="extra" tight color={fg}>{p.name}</Txt>
                <Txt size={13.5} lh={18} color={fg} style={{ opacity: 0.75 }}>{[p.role, p.handle && `@${p.handle}`].filter(Boolean).join(', ')}</Txt>
                <Txt size={16.5} lh={23} font="medium" color={fg} style={{ paddingTop: 4 }}>{p.text}</Txt>
              </View>
              <Svg width={24} height={13} viewBox="0 0 26 15" style={{ alignSelf: left ? 'flex-start' : 'flex-end', marginHorizontal: 20, marginTop: -1 }}><Path d={left ? 'M0 0H22L3 15Z' : 'M26 0H4L23 15Z'} fill={bg} /></Svg>
            </Press>
          );
        })}
        <Button kind="quiet" icon="external-link" href={xSearch(q)}>See live posts on X</Button>
      </View>
      <View style={{ paddingTop: 20 }}>
        <Row icon="newspaper" title="Search all news about this" href={newsSearch(q)} />
        <Line1 />
        <Row icon="search" title="Look for fact checks" href={factSearch(q)} />
        <Line1 />
        <Row icon="mail" title="Report a mistake" onPress={() => void reportMistake()} />
        <Line1 />
        <Row icon="coffee" title="Take a break from this" onPress={() => { tick(); setResting(true); }} />
      </View>
      <BreakSheet open={resting} onClose={() => setResting(false)} story={s} />
    </Sheet>
  );
}
