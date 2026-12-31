import React from 'react';
import { View } from 'react-native';
import { storyOf } from '../lib/all';
import { fit, lines, textWidth } from '../lib/fit';
import { isPaid } from '../lib/paid';
import { useStore } from '../store';
import { useTheme } from '../theme';
import type { Opinion, SourceRef } from '../types';
import { Icon, IconName, Press, Swatch, tick, Txt } from './ui';

const SIDE = 22;
export const hasBehind = (o: Opinion) => !!(o.known?.context?.length || o.reads?.length || o.same || o.story);

interface Part { key: string; /** The parts with the highest number go first when there is not enough room. */ last: number; height: (b: number) => number; view: (b: number) => React.ReactElement }

/**
 * What stands behind a view, for readers who cannot open the article: what it is about, what free news sites report on the
 * subject, and where to read on without paying. The text is as large as the screen allows, and the least important part gives way first.
 */
export function Behind({ item: o, width, height, bg, chip }: { item: Opinion; width: number; height: number; bg: string; chip: string }) {
  const { c, k } = useTheme();
  const mag = o.kind === 'Magazine', ink = mag ? '#000000' : c.ink, soft = mag ? '#2B2B2B' : c.softView, room = width - 2 * SIDE;
  const story = useStore((s) => (o.story ? storyOf(s.edition, o.story) : undefined));
  const head = (t: string, b: number) => <Swatch color={chip} size={b * 1.08} font="extra">{t}</Swatch>, HEAD = (b: number) => b * 1.08 * 1.35 * k + 4 + 7;
  const link = (url: string, label: string, name: string, icon: IconName = 'external-link') => (
    <Press href={url} label={label} hit={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start' }}>
      <Txt size={14} lh={20} font="semi" color={soft} numberOfLines={1} style={{ flexShrink: 1 }}>{name}</Txt><Icon name={icon} size={13} color={soft} />
    </Press>
  );
  const said = (key: string, last: number, title: string | undefined, x: { text: string; by: string; url: string }): Part => ({
    key, last,
    height: (b) => (title ? HEAD(b) : 0) + lines(x.text, b * k, room, 'medium') * b * 1.4 * k + 3 + 20 * k,
    view: (b) => <View key={key} style={{ gap: title ? 7 : 0 }}>{title ? head(title, b) : null}<View style={{ gap: 3 }}><Txt size={b} lh={b * 1.4} font="medium" color={ink}>{x.text}</Txt>{link(x.url, `Read it at ${x.by}`, x.by)}</View></View>,
  });
  const reads = o.reads ?? [], context = o.known?.context?.[0];
  const TITLE = (r: { title: string }, b: number) => Math.min(2.3, lines(r.title, b * 1.06 * k, room, 'bold')) * b * 1.36 * k;
  const report = (r: SourceRef, i: number): Part => ({
    key: r.url, last: i ? 2 + i * 2 : 0,
    height: (b) => (i ? 0 : HEAD(b)) + 20 * k + 1 + TITLE(r, b) + (r.text ? 2 + lines(r.text, b * k, room, 'regular') * b * 1.4 * k : 0),
    view: (b) => (
      <View key={r.url} style={{ gap: i ? 0 : 7 }}>
        {i ? null : head('What free news sites report', b)}
        <Press href={r.url} label={`Read it at ${r.outlet}`} hit={2} style={{ gap: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Txt size={14} lh={20} font="semi" color={soft} numberOfLines={1} style={{ flexShrink: 1 }}>{r.outlet}</Txt><Icon name="external-link" size={13} color={soft} /></View>
          <Txt size={b * 1.06} lh={b * 1.36} font="bold" color={ink} numberOfLines={2}>{r.title}</Txt>
          {r.text ? <Txt size={b} lh={b * 1.4} color={ink} style={{ paddingTop: 2 }}>{r.text}</Txt> : null}
        </Press>
      </View>
    ),
  });
  let parts: Part[] = [
    ...(o.same ? [{ key: 'same', last: 1, height: (b: number) => HEAD(b) + 22 * k, view: (b: number) => <View key="same" style={{ gap: 7 }}>{head('The same article in another paper', b)}{link(o.same!.url, `Read it at ${o.same!.outlet}`, isPaid(o.same!.outlet) ? `${o.same!.outlet}, may ask for a subscription` : o.same!.outlet)}</View> }] : []),
    ...(context ? [said('about', 1, 'What it is about', context)] : []),
    ...reads.map(report),
    ...(story ? [{ key: 'story', last: 5, height: (b: number) => HEAD(b) + lines(story.headline, b * 1.08 * k, room - 30, 'bold') * b * 1.42 * k + 4, view: (b: number) => (
      <View key="story" style={{ gap: 7 }}>{head('The story in Keyline', b)}
        <Press label={story.headline} onPress={() => { tick(); useStore.getState().set({ tab: 'today', visit: undefined, unread: false, jump: story.id }); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Txt size={b * 1.08} lh={b * 1.42} font="bold" color={ink} style={{ flex: 1 }}>{story.headline}</Txt><Icon name="chevron-right" size={20} color={ink} />
        </Press>
      </View>) }] : []),
  ];
  // As large as fits. When it does not, the reports further down give way first.
  const GAP = 17, note = isPaid(o.outlet), foot = 48 + (note ? 20 * k * Math.ceil(textWidth(`${o.outlet} may ask you for a subscription.`, 14 * k, 'regular') / room) + 6 : 0), free = height - 18 - 12 - foot - 14;
  const total = (p: Part[], b: number) => p.reduce((h, x) => h + x.height(b), 0) + GAP * Math.max(0, p.length - 1);
  let size = 0;
  for (;;) {
    size = fit([20, 19, 18, 17, 16.2, 15.5], (b) => total(parts, b), free);
    if (total(parts, size) <= free) break;
    const drop = [...parts].sort((a, b) => b.last - a.last)[0];
    if (parts.length > 1 && drop.last) { parts = parts.filter((x) => x !== drop); continue; }
    size = fit([15.5, 14.5, 13.5, 12.5, 11.5], (b) => total(parts, b), free);
    break;
  }
  return (
    <View style={{ flex: 1, backgroundColor: bg, paddingHorizontal: SIDE, paddingTop: 18, paddingBottom: 12, justifyContent: 'space-between' }}>
      <View style={{ gap: GAP }}>{parts.map((p) => p.view(size))}</View>
      <View style={{ gap: 6 }}>
        {note ? <Txt size={14} lh={20} color={soft}>{`${o.outlet} may ask you for a subscription.`}</Txt> : null}
        <Press href={o.url} onPress={() => useStore.getState().markRead(o.id)} label={`Read it at ${o.outlet}`} style={{ height: 48, borderRadius: 8, borderWidth: 2, borderColor: ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
          <Icon name={note ? 'lock' : 'external-link'} size={17} color={ink} />
          <Txt size={15.5} lh={21} font="bold" color={ink} numberOfLines={1} style={{ flexShrink: 1 }}>The whole article</Txt>
        </Press>
      </View>
    </View>
  );
}
