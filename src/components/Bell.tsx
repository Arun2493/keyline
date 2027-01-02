import React from 'react';
import { Platform, View } from 'react-native';
import { SITE_URL } from '../config';
import { storyOf } from '../lib/all';
import { tongue } from '../lib/lang';
import { openLink } from '../lib/links';
import { exampleBig, turnBig } from '../lib/reminders';
import { ago, dayMonth, weekday } from '../lib/time';
import { type Track, useStore } from '../store';
import { useTheme } from '../theme';
import type { BigNews } from '../types';
import { Sheet } from './Sheet';
import { Icon, Line1, Press, tick, Toggle, TopicTag, Txt } from './ui';

/** Whether there is big news that the reader has not seen here. */
export const hasNews = (list: BigNews[] | undefined, seen = 0, tracks: Track[] = []) => !!list?.some((b) => Date.parse(b.at) > seen) || tracks.some((t) => (t.newsAt ?? 0) > seen);

/** The big news of the last days, and whether the phone may tell about the next one. */
export function Bell({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const { edition, settings, mayRemind, read, tracks, set } = useStore();
  const list = edition?.big ?? [], on = settings.big && mayRemind !== false;
  const days = [...new Set(list.map((b) => new Date(b.at).toDateString()))];
  const show = (b: BigNews) => {
    tick();
    onClose();
    // An old story is not in the app any more, but its page is still there.
    if (storyOf(edition, b.id)) setTimeout(() => set({ tab: 'today', visit: undefined, unread: false, jump: b.id }), 220); else openLink(`${SITE_URL}/s/${b.id}.html`);
  };
  return (
    <Sheet open={open} onClose={onClose} title={tracks.length ? 'Your alerts' : 'Big news'} tall>
      {tracks.length ? (
        <View style={{ paddingBottom: 22 }}>
          <Txt size={19} lh={25} font="extra" tight accessibilityRole="header">Stories you follow</Txt>
          {[...tracks].sort((a, b) => (b.newsAt ?? b.at) - (a.newsAt ?? a.at)).map((t) => (
            <View key={t.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Press label={t.headline} onPress={() => { tick(); onClose(); if (storyOf(edition, t.id)) setTimeout(() => set({ tab: 'today', visit: undefined, unread: false, jump: t.id }), 220); else openLink(`${SITE_URL}/s/${t.id}.html`); }} style={{ flex: 1, paddingVertical: 12, gap: 4 }}>
                  <Txt size={17} lh={23} font="bold">{t.headline}</Txt>
                  {t.news && t.lang === tongue() ? <Txt asIs size={15} lh={21}>{t.news}</Txt> : null}
                  <Txt size={13.5} lh={18} color={c.soft}>{t.newsAt ? `Updated ${ago(new Date(t.newsAt).toISOString())}` : 'Nothing new yet'}</Txt>
                </Press>
                <Press label="Stop following this story" onPress={() => { tick(); set({ tracks: tracks.filter((x) => x.id !== t.id) }); }} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={19} color={c.soft} /></Press>
              </View>
              <Line1 />
            </View>
          ))}
          <Txt size={19} lh={25} font="extra" tight accessibilityRole="header" style={{ paddingTop: 24 }}>Big news</Txt>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 16 }}>
        <Txt size={16} lh={23} color={c.soft} style={{ flex: 1 }}>{Platform.OS === 'web' ? 'Only what most of the world covers. The phone app also tells you as soon as it happens, three times a day at most.' : 'Your phone tells you when most of the world covers a story. Three times a day at most, and not at night.'}</Txt>
        {Platform.OS === 'web' ? null : <Toggle on={on} label="Big news" onPress={() => void turnBig(!on)} />}
      </View>
      {on && list.length && Platform.OS !== 'web' ? <Press label="Show me one" onPress={() => void exampleBig()} hit={8} style={{ alignSelf: 'flex-start', paddingBottom: 16 }}><Txt size={15} lh={21} font="bold" color={c.pen}>Show me one</Txt></Press> : null}
      {days.map((d) => {
        const t = new Date(d).getTime(), today = d === new Date().toDateString();
        return (
          <View key={d} style={{ paddingBottom: 14 }}>
            <Txt size={17} lh={23} font="bold" color={c.pen}>{today ? 'Today' : `${weekday(t)}, ${dayMonth(t)}`}</Txt>
            {list.filter((b) => new Date(b.at).toDateString() === d).map((b) => (
              <View key={b.id}>
                <Press label={b.headline} onPress={() => show(b)} style={{ paddingVertical: 13, gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TopicTag topic={b.topic} size={12.5} /><Txt size={13.5} lh={18} color={c.soft} numberOfLines={1} style={{ flex: 1 }}>{b.place}</Txt>
                    <Txt size={13.5} lh={18} color={c.soft}>{ago(b.at)}</Txt>{read[b.id] ? <Icon name="check" size={15} color={c.soft} weight={2.6} /> : null}
                  </View>
                  <Txt size={18} lh={24} font="bold" color={read[b.id] ? c.soft : c.ink}>{b.headline}</Txt>
                  <Txt size={15.5} lh={22}>{b.text}</Txt>
                  <Txt size={13.5} lh={18} color={c.soft}>{`Reported by ${b.outlets} outlets in ${b.nations} countries`}</Txt>
                </Press>
                <Line1 />
              </View>
            ))}
          </View>
        );
      })}
      {list.length ? null : <Txt size={17} lh={25}>No big news in the last days.</Txt>}
    </Sheet>
  );
}
