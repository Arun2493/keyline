import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Me } from '../components/Me';
import { useLength } from '../components/Reel';
import { MAX_WIDTH } from '../components/Sheet';
import { Drawing, StoryArt } from '../components/StoryArt';
import { focus, from, StoryThumb } from '../components/StoryPicture';
import { Button, Icon, Line1, Marked, Press, Swatch, tick, TopicTag, Txt } from '../components/ui';
import { fit, textWidth } from '../lib/fit';
import { countryName, regionName } from '../lib/geo';
import { dayKey } from '../lib/recap';
import { plan, turnOnRecaps } from '../lib/reminders';
import { dayMonth, lastWeek, now, shortDay, weekday } from '../lib/time';
import { likes, markOf, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Fact, Question, Story } from '../types';
import { StoryRow } from './Today';
import { Switch2 } from './Views';

export function Recap() {
  const { c } = useTheme();
  const inset = useSafeAreaInsets();
  const { recap, set } = useStore();
  const field = recap === 'day' ? MARKER.health : recap === 'week' ? MARKER.tech : MARKER.climate;
  return (
    <View style={{ flex: 1, backgroundColor: field, paddingTop: inset.top }}>
    <StatusBar style="dark" />
    <ScrollView key={recap} style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ backgroundColor: field, paddingTop: 6, paddingHorizontal: 22, paddingBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: -11 }}>
          <View style={{ flex: 1 }}><Switch2 value={recap} fg="#000000" bg="transparent" onPick={(r) => set({ recap: r })} options={[{ key: 'day', name: 'Today' }, { key: 'week', name: 'This week' }, { key: 'next', name: 'Coming up' }]} /></View>
          <Me color="#000000" />
        </View>
        {recap === 'day' ? <DayTop /> : recap === 'week' ? <WeekTop /> : <NextTop />}
      </View>
      <View style={{ paddingHorizontal: 22 }}>{recap === 'day' ? <DayBody /> : recap === 'week' ? <WeekBody /> : <NextBody />}</View>
    </ScrollView>
    </View>
  );
}

/** What is on in the days to come. The next date stands on top, with a picture. */
function useDates() {
  const { edition, picks } = useStore();
  const today = dayKey(now()), storyOf = (id?: string) => edition?.stories.find((s) => s.id === id);
  const all = (edition?.coming ?? []).filter((x) => x.date >= today && likes(x.topic ?? storyOf(x.storyId)?.topic, picks));
  const soon = all.filter((x) => !x.when && x.date === all[0]?.date), next = soon.find((x) => storyOf(x.storyId)?.picture) ?? soon[0];
  return { all, next, today, storyOf };
}
const daysTo = (date: string, today: string) => Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 864e5);

function NextTop() {
  const { next, today, storyOf } = useDates();
  const set = useStore((s) => s.set), pictures = useStore((x) => x.settings.pictures);
  const W = Math.min(useWindowDimensions().width, MAX_WIDTH) - 44, H = Math.round(W * 0.66);
  const s = storyOf(next?.storyId), n = next ? daysTo(next.date, today) : 0;
  return (
    <View style={{ gap: 14, paddingTop: 18 }}>
      <Txt size={38} lh={40} font="extra" tight color="#000000" accessibilityRole="header">What comes next</Txt>
      <Txt size={19} lh={27} font="medium" color="#000000">Dates from the news, so nothing takes you by surprise.</Txt>
      {next ? (
        <Press disabled={!s} onPress={() => { tick(); set({ tab: 'today', jump: next.storyId }); }} label={next.text} style={{ width: W, height: H, borderRadius: 14, overflow: 'hidden', backgroundColor: '#000000' }}>
          {s && pictures && s.picture ? <Image source={from(s.picture.url)} style={{ width: W, height: H }} contentFit="cover" contentPosition={focus(s.picture.focusY)} transition={160} /> : s ? <StoryArt story={s} width={W} height={H} /> : null}
          <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
            <Defs><LinearGradient id="next" x1="0" y1="0" x2="0" y2="1"><Stop offset="0.25" stopColor="#000000" stopOpacity={0} /><Stop offset="0.62" stopColor="#000000" stopOpacity={0.6} /><Stop offset="1" stopColor="#000000" stopOpacity={0.92} /></LinearGradient></Defs>
            <Rect width={W} height={H} fill="url(#next)" />
          </Svg>
          <View style={{ position: 'absolute', left: 16, right: 16, bottom: 15, gap: 7 }}>
            <Swatch color={MARKER.climate} size={18} font="extra">{n <= 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 7 ? `In ${n} days, on ${weekday(Date.parse(`${next.date}T12:00:00`))}` : `On ${dayMonth(Date.parse(`${next.date}T12:00:00`))}`}</Swatch>
            <Txt size={24} lh={29} font="extra" tight color="#FFFFFF">{next.text}</Txt>
          </View>
        </Press>
      ) : null}
    </View>
  );
}
function NextBody() {
  const { c } = useTheme();
  const { edition, set, picks } = useStore();
  const { all, next, today, storyOf } = useDates();
  const list = all.filter((x) => x !== next);
  const watch = (edition?.stories ?? []).filter((s) => s.next && likes(s.topic, picks) && !all.some((x) => x.storyId === s.id)).slice(0, 8);
  const open = (id?: string) => { if (id) { tick(); set({ tab: 'today', jump: id }); } };
  // Everything on one day stands beside one date.
  const days: { key: string; date: string; when?: string; color: string; items: typeof list }[] = [];
  for (const x of list) {
    const last = days[days.length - 1];
    if (last && !x.when && !last.when && last.date === x.date) last.items.push(x);
    else days.push({ key: `${x.date}${x.when ?? ''}${days.length}`, date: x.date, when: x.when, color: MARKER[storyOf(x.storyId)?.topic ?? 'climate'], items: [x] });
  }
  return (
    <>
      {days.length ? <H>In your diary</H> : null}
      {days.map((d) => (
        <View key={d.key} style={{ flexDirection: 'row', gap: 14, paddingVertical: 14, borderTopWidth: 1, borderTopColor: c.line }}>
          <DateTile date={d.date} when={d.when} color={d.color} today={d.date === today && !d.when} />
          <View style={{ flex: 1, gap: 14 }}>
            {d.items.map((x, i) => {
              const s = storyOf(x.storyId);
              return (
                <Press key={i} onPress={() => open(x.storyId)} disabled={!s} label={x.text} style={{ flexDirection: 'row', gap: 12, minHeight: d.items.length === 1 ? 62 : undefined, alignItems: 'center' }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt size={17} lh={23} font="semi">{x.text}</Txt>
                    {x.countries.length ? <Txt size={14} lh={19} color={c.soft}>{x.countries.map(countryName).join(', ')}</Txt> : null}
                  </View>
                  {s ? <StoryThumb story={s} width={64} height={62} /> : null}
                </Press>
              );
            })}
          </View>
        </View>
      ))}
      {watch.length ? <H>Also worth watching</H> : null}
      {watch.map((s) => (
        <View key={s.id}>
          <Press onPress={() => open(s.id)} label={s.headline} style={{ paddingVertical: 14, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <View style={{ flex: 1, gap: 5 }}>
              <TopicTag topic={s.topic} show={s.show} size={12.5} />
              <Txt size={17} lh={23} font="semi">{s.next}</Txt>
              <Txt size={14} lh={19} color={c.soft}>{s.headline}</Txt>
            </View>
            <StoryThumb story={s} width={84} height={84} />
          </Press>
          <Line1 />
        </View>
      ))}
      {!list.length && !watch.length ? <Txt size={17} lh={25} color={c.soft} style={{ paddingTop: 24 }}>No dates yet. They come from the stories of the day.</Txt> : null}
    </>
  );
}

/** A leaf from a calendar. */
function DateTile({ date, when, color, today }: { date: string; when?: string; color: string; today: boolean }) {
  const t = Date.parse(`${date}T12:00:00`), month = dayMonth(t).split(' ')[1].slice(0, 3);
  const rough = when ? /mid/i.test(when) ? 'Mid' : /late|end/i.test(when) ? 'Late' : 'In' : undefined;
  return (
    <View style={{ width: 62, height: 62, borderRadius: 10, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityLabel={when ?? dayMonth(t)}>
      <Txt size={rough ? 19 : 27} lh={rough ? 23 : 29} font="extra" tight color="#000000" maxFontSizeMultiplier={1.05}>{rough ?? new Date(t).getDate()}</Txt>
      <Txt size={13.5} lh={16} font="bold" color="#000000" maxFontSizeMultiplier={1.05}>{today ? 'Today' : month}</Txt>
    </View>
  );
}

const useSplit = () => {
  const { edition, read, picks } = useStore();
  const all = (edition?.stories ?? []).filter((s) => likes(s.topic, picks));
  return { all, done: all.filter((s) => markOf(s, read, edition?.mode) === 'read'), left: all.filter((s) => markOf(s, read, edition?.mode) !== 'read') };
};

/** Three pictures of the recap and a button that plays all of them. */
function Play({ kind, ids }: { kind: 'day' | 'week'; ids: (string | undefined)[] }) {
  const { edition, set, settings } = useStore();
  const W = Math.min(useWindowDimensions().width, MAX_WIDTH) - 44, H = Math.round(W * 0.62), big = Math.round(W * 0.64), side = W - big - 4;
  const minutes = useLength(kind);
  const list = [...new Set(ids)].flatMap((id) => edition?.stories.find((s) => s.id === id) ?? []);
  const show = [...list.filter((s) => s.picture), ...list.filter((s) => !s.picture)].slice(0, 3);
  if (!minutes || !show.length) return null;
  const one = (s: Story | undefined, width: number, height: number) => (!s ? null : settings.pictures && s.picture
    ? <Image key={s.id} source={from(s.picture.url)} style={{ width, height }} contentFit="cover" contentPosition={focus(s.picture.focusY)} transition={160} />
    : <StoryArt key={s.id} story={s} width={width} height={height} />);
  return (
    <Press onPress={() => { tick(); set({ reel: kind }); }} label={`Play the ${kind}`} style={{ width: W, height: H, borderRadius: 14, overflow: 'hidden', backgroundColor: '#000000' }}>
      <View style={{ flexDirection: 'row', gap: 4 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {one(show[0], show.length > 1 ? big : W, H)}
        {show.length > 1 ? <View style={{ gap: 4 }}>{one(show[1], side, show.length > 2 ? (H - 4) / 2 : H)}{one(show[2], side, (H - 4) / 2)}</View> : null}
      </View>
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs><LinearGradient id="play" x1="0" y1="0" x2="0" y2="1"><Stop offset="0.25" stopColor="#000000" stopOpacity={0} /><Stop offset="1" stopColor="#000000" stopOpacity={0.86} /></LinearGradient></Defs>
        <Rect width={W} height={H} fill="url(#play)" />
      </Svg>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 15, flexDirection: 'row', alignItems: 'center', gap: 13 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingLeft: 4 }}><Icon name="play" size={26} color="#000000" fill="#000000" /></View>
        <View style={{ flex: 1 }}>
          <Txt size={23} lh={27} font="extra" tight color="#FFFFFF">{kind === 'day' ? 'Play the day' : 'Play the week'}</Txt>
          <Txt size={15} lh={20} font="medium" color="#FFFFFF">{minutes < 1.4 ? 'About a minute' : `About ${Math.round(minutes)} minutes`}</Txt>
        </View>
      </View>
    </Press>
  );
}

function DayTop() {
  const { edition, set } = useStore();
  const { all, done, left } = useSplit();
  const day = edition?.day;
  return (
    <View style={{ gap: 16, paddingTop: 18 }}>
      <Txt size={38} lh={40} font="extra" tight color="#000000" accessibilityRole="header">{weekday(now())} around the world</Txt>
      {day ? <Marked text={day.lead} keyline={day.keyline} marker="#FFFFFF" size={19} lh={27} font="medium" color="#000000" /> : null}
      {day ? <Play kind="day" ids={day.lines.map((l) => l.storyId)} /> : null}
      <View style={{ gap: 10, paddingTop: 4 }}>
        <View style={{ flexDirection: 'row', gap: 3 }} accessibilityElementsHidden>
          {all.map((s, i) => <View key={s.id} style={{ flex: 1, height: 16, backgroundColor: i < done.length ? '#000000' : 'rgba(0,0,0,0.2)' }} />)}
        </View>
        <Txt size={16.5} lh={23} font="bold" color="#000000">
          {done.length ? `You read ${done.length} of ${all.length} stories. ${left.length ? `${left.length} to go.` : 'That is all of them.'}` : `${all.length} stories today. You have not read any yet.`}
        </Txt>
        {left.length ? <Button onPress={() => set(done.length ? { tab: 'today', visit: [], unread: true } : { tab: 'today', visit: undefined, unread: false })} kind="ink">{done.length ? 'Read what you missed' : 'Start reading'}</Button> : null}
      </View>
    </View>
  );
}

function DayBody() {
  const { c } = useTheme();
  const { edition, set } = useStore();
  const { done, left } = useSplit();
  const day = edition?.day;
  const open = (id?: string) => { if (id) { tick(); set({ tab: 'today', jump: id }); } };
  // What stands on the page as a picture or a number is not in the lists below it again.
  const shown = new Set([...(day?.lines ?? []), ...(day?.numbers ?? [])].map((x) => x.storyId));
  const had = done.filter((s) => !shown.has(s.id)), missed = left.filter((s) => !shown.has(s.id));
  if (!day) return <Txt size={18} lh={26} color={c.soft} style={{ paddingTop: 24 }}>Your recap fills up as the day goes on. Come back this evening.</Txt>;
  return (
    <>
      <H>Part by part</H>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingTop: 6 }}>
        {day.lines.map((l, i) => <PartTile key={l.region} name={regionName(l.region)} text={l.text} story={edition?.stories.find((s) => s.id === l.storyId)} wide={i === 0 || (day.lines.length % 2 === 0 && i === day.lines.length - 1)} onPress={() => open(l.storyId)} />)}
      </View>
      <Numbers title="Today in numbers" facts={day.numbers} open={open} />
      {had.length ? <><H>You also read</H>{had.map((s) => <StoryRow key={s.id} story={s} faded onPress={() => open(s.id)} />)}</> : null}
      {missed.length && done.length ? <><H>You missed</H>{missed.map((s) => <StoryRow key={s.id} story={s} onPress={() => open(s.id)} />)}</> : null}
      <Reminder kind="evening" />
    </>
  );
}

/** One part of the world: its picture and what happened there. */
function PartTile({ name, text, story: s, wide, onPress }: { name: string; text: string; story?: Story; wide: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const pictures = useStore((x) => x.settings.pictures), read = useStore((x) => !!s && !!x.read[s.id]);
  const all = Math.min(useWindowDimensions().width, MAX_WIDTH) - 44, W = wide ? all : (all - 12) / 2, H = Math.round(W * (wide ? 0.5 : 0.66));
  const color = MARKER[s?.topic ?? 'world'];
  return (
    <Press onPress={onPress} disabled={!s} label={`${name}: ${text}${read ? '. Read' : ''}`} style={{ width: W, borderRadius: 12, overflow: 'hidden', backgroundColor: c.surface }}>
      {s && pictures && s.picture ? <Image source={from(wide ? s.picture.url : s.picture.small ?? s.picture.url)} style={{ width: W, height: H }} contentFit="cover" contentPosition={focus(s.picture.focusY)} transition={160} />
        : s ? <View style={{ width: W, height: H }}><StoryArt story={s} width={W} height={H} /></View> : <Drawing art="world" marker={color} width={W} height={H} />}
      <View style={{ marginTop: -13, paddingHorizontal: wide ? 14 : 11, paddingBottom: 14, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Swatch color={color} size={wide ? 16 : 14} font="extra">{name}</Swatch>
          {read ? <Icon name="check" size={17} color={c.soft} /> : null}
        </View>
        <Txt size={wide ? 18 : 15.5} lh={wide ? 25 : 21} font="medium">{text}</Txt>
      </View>
    </Press>
  );
}

/** The week, without what this reader did not choose. */
function useWeek() {
  const week = useStore((s) => s.edition?.week), picks = useStore((s) => s.picks);
  return useMemo(() => week && { ...week, more: week.more.filter((m) => likes(m.topic, picks)) }, [week, picks]);
}

function WeekTop() {
  const read = useStore((s) => s.read), week = useWeek();
  const days = useMemo(() => {
    const t = new Date(now()); t.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, i) => {
      const from = t.getTime() - (6 - i) * 864e5;
      return { from, n: Object.values(read).filter((x) => x >= from && x < from + 864e5).length };
    });
  }, [read]);
  const total = days.reduce((n, d) => n + d.n, 0);
  const max = Math.max(4, ...days.map((d) => d.n));
  return (
    <View style={{ gap: 16, paddingTop: 18 }}>
      <Txt size={38} lh={40} font="extra" tight color="#000000" accessibilityRole="header">
        {lastWeek()}
      </Txt>
      {week ? <Marked text={week.lead} keyline={week.keyline} marker="#FFFFFF" size={19} lh={27} font="medium" color="#000000" /> : null}
      {week ? <Play kind="week" ids={[...week.threads.flatMap((t) => t.storyIds), ...week.more.map((m) => m.storyId)]} /> : null}
      {total ? <View style={{ gap: 8 }}>
        <Txt size={16.5} lh={23} font="bold" color="#000000">{`You read ${total} ${total === 1 ? 'piece' : 'pieces'} this week`}</Txt>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', height: 74 }} accessibilityLabel={days.map((d) => `${weekday(d.from)} ${d.n}`).join(', ')}>
          {days.map((d) => (
            <View key={d.from} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
              <View style={{ width: '100%', height: 4 + (d.n / max) * 44, backgroundColor: d.n ? '#000000' : 'rgba(0,0,0,0.2)' }} />
              <Txt size={13} lh={17} font="semi" color="#000000">{weekday(d.from).slice(0, 3)}</Txt>
            </View>
          ))}
        </View>
      </View> : null}
    </View>
  );
}

function WeekBody() {
  const { c } = useTheme();
  const { edition, set } = useStore(), week = useWeek();
  const has = (id?: string) => !!id && !!edition?.stories.some((s: Story) => s.id === id);
  const open = (id?: string) => { if (id && has(id)) { tick(); set({ tab: 'today', jump: id }); } };
  if (!week) return <Txt size={18} lh={26} color={c.soft} style={{ paddingTop: 24 }}>The week recap needs a few days of news. It grows every hour and is complete on Sunday.</Txt>;
  return (
    <>
      <H>How the big stories moved</H>
      {week.threads.map((t) => (
        <View key={t.title} style={{ paddingTop: 10, paddingBottom: 22, gap: 12 }}>
          <ThreadTop title={t.title} color={MARKER[t.topic]} story={edition?.stories.find((s) => s.id === t.storyIds[0])} onPress={() => open(t.storyIds[0])} />
          <View>
            {t.steps.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 14 }}>
                <View style={{ width: 12, alignItems: 'center' }}>
                  <View style={{ position: 'absolute', top: i ? 0 : 10, bottom: i === t.steps.length - 1 ? undefined : 0, height: i === t.steps.length - 1 ? 10 : undefined, width: 6, backgroundColor: MARKER[t.topic] }} />
                  <View style={{ width: 12, height: 12, borderRadius: 6, marginTop: 6, backgroundColor: i === t.steps.length - 1 ? c.ink : MARKER[t.topic] }} />
                </View>
                <View style={{ flex: 1, paddingBottom: 12 }}>
                  <Txt size={15} lh={21} font="bold">{shortDay(Date.parse(s.date))}</Txt>
                  <Txt size={16.5} lh={24}>{s.text}</Txt>
                </View>
              </View>
            ))}
          </View>
          {t.next ? (
            <View style={{ backgroundColor: c.surface, borderRadius: 10, padding: 14, gap: 2 }}>
              <Txt size={15} lh={21} font="bold" color={c.pen}>What to watch</Txt>
              <Txt size={16.5} lh={24}>{t.next}</Txt>
            </View>
          ) : null}
        </View>
      ))}
      {week.more.length ? <H>Also this week</H> : null}
      {week.more.map((m, i) => (
        <View key={i}>
          <Press onPress={() => open(m.storyId)} disabled={!has(m.storyId)} label={m.text} style={{ paddingVertical: 13, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <View style={{ flex: 1, gap: 6 }}>
              <TopicTag topic={m.topic} />
              <Txt size={17} lh={23} font="medium">{m.text}</Txt>
            </View>
            {(() => { const s = edition?.stories.find((x) => x.id === m.storyId); return s ? <StoryThumb story={s} /> : null; })()}
          </Press>
          <Line1 />
        </View>
      ))}
      <Numbers title="The week in numbers" facts={week.numbers} open={open} />
      {week.quiz?.length ? <Quiz list={week.quiz} /> : null}
      <Reminder kind="weekly" />
    </>
  );
}

/** A big story of the week: its picture with the title on it. */
function ThreadTop({ title, color, story: s, onPress }: { title: string; color: string; story?: Story; onPress: () => void }) {
  const pictures = useStore((x) => x.settings.pictures);
  const W = Math.min(useWindowDimensions().width, MAX_WIDTH) - 44, H = Math.round(W * 0.5);
  return (
    <Press onPress={onPress} disabled={!s} label={title} style={{ width: W, height: H, borderRadius: 12, overflow: 'hidden', backgroundColor: color }}>
      {s && pictures && s.picture ? <Image source={from(s.picture.url)} style={{ width: W, height: H }} contentFit="cover" contentPosition={focus(s.picture.focusY)} transition={160} /> : s ? <StoryArt story={s} width={W} height={H} /> : null}
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs><LinearGradient id="thread" x1="0" y1="0" x2="0" y2="1"><Stop offset="0.3" stopColor="#000000" stopOpacity={0} /><Stop offset="1" stopColor="#000000" stopOpacity={0.85} /></LinearGradient></Defs>
        <Rect width={W} height={H} fill="url(#thread)" />
      </Svg>
      <View style={{ position: 'absolute', left: 15, right: 15, bottom: 13, flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <Txt size={25} lh={29} font="extra" tight color="#FFFFFF" accessibilityRole="header" style={{ flex: 1 }}>{title}</Txt>
        {s ? <Icon name="chevron-right" size={24} color="#FFFFFF" weight={2.6} /> : null}
      </View>
    </Press>
  );
}

const H = ({ children }: { children: string }) => <Txt size={23} lh={28} font="extra" tight accessibilityRole="header" style={{ paddingTop: 30, paddingBottom: 6 }}>{children}</Txt>;

function Numbers({ title, facts, open }: { title: string; facts: Fact[]; open: (id?: string) => void }) {
  const { k } = useTheme();
  const stories = useStore((x) => x.edition?.stories) ?? [];
  // Without a writer the label is only a few words of the outlet, so the headline says what they are about.
  const direct = useStore((x) => x.edition?.mode === 'direct');
  const all = Math.min(useWindowDimensions().width, MAX_WIDTH) - 44;
  if (!facts.length) return null;
  return (
    <>
      <H>{title}</H>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingTop: 6 }}>
        {facts.map((f, i) => {
          const s = stories.find((x) => x.id === f.storyId), wide = facts.length % 2 === 1 && i === 0, W = wide ? all : (all - 12) / 2;
          const size = fit(wide ? [86, 76, 68, 60, 52, 44] : [52, 46, 40, 36, 32, 28], (x) => textWidth(f.value, x * k, 'extra', true), W - 28);
          return (
            <Press key={i} onPress={() => open(f.storyId)} disabled={!s} label={`${f.value} ${f.label}`} style={{ width: W, borderRadius: 12, overflow: 'hidden', backgroundColor: MARKER[s?.topic ?? 'world'], justifyContent: 'space-between' }}>
              {s ? <StoryArt story={s} width={W} height={wide ? 118 : 84} /> : <View />}
              <View style={{ padding: 14, paddingTop: 10 }}>
                <Txt size={size} lh={size * 1.2} font="extra" tight color="#000000" numberOfLines={1} style={{ marginVertical: -size * 0.07 }}>{f.value}</Txt>
                <Txt size={wide ? 18 : 15.5} lh={wide ? 25 : 21} font="medium" color="#000000">{f.label}</Txt>
                {s && direct && !s.headline.startsWith(f.label) ? <Txt size={wide ? 14.5 : 13.5} lh={wide ? 20 : 18} color="#000000" style={{ opacity: 0.72, paddingTop: 5 }}>{s.headline}</Txt> : null}
              </View>
            </Press>
          );
        })}
      </View>
    </>
  );
}

/** One question at a time, and a score at the end. */
function Quiz({ list }: { list: Question[] }) {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const right = list.filter((q, i) => picked[i] === q.answer).length, q = list[at], asked = picked[at] !== undefined, over = at >= list.length;
  return (
    <>
      <H>How well do you know the week?</H>
      <View style={{ backgroundColor: MARKER.world, borderRadius: 14, padding: 18, gap: 14, marginTop: 6 }}>
        <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={over ? 'Finished' : `Question ${at + 1} of ${list.length}`}>
          {list.map((x, i) => <View key={i} style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: picked[i] === undefined ? 'rgba(0,0,0,0.18)' : picked[i] === x.answer ? '#000000' : 'rgba(0,0,0,0.45)' }} />)}
        </View>
        {over ? (
          <>
            <Txt size={72} lh={74} font="extra" tight color="#000000">{right} of {list.length}</Txt>
            <Txt size={19} lh={27} font="medium" color="#000000">{right === list.length ? 'You know the week by heart.' : right >= list.length / 2 ? 'Well done. You followed the week.' : 'A new week starts tomorrow.'}</Txt>
            <Button onPress={() => { setPicked({}); setAt(0); }} kind="ink">Try again</Button>
          </>
        ) : (
          <>
            <Txt size={22} lh={28} font="extra" tight color="#000000">{q.q}</Txt>
            <View style={{ gap: 8 }}>
              {q.options.map((o, i) => {
                const best = asked && i === q.answer, mine = asked && picked[at] === i && !best;
                return (
                  <Press key={i} disabled={asked} selected={picked[at] === i} label={o} onPress={() => { tick(); setPicked({ ...picked, [at]: i }); }}
                    style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 15, paddingVertical: 11, borderRadius: 10, backgroundColor: best ? '#000000' : asked ? 'rgba(255,255,255,0.45)' : '#FFFFFF', opacity: asked && !best && !mine ? 0.7 : 1 }}>
                    <Txt size={17} lh={23} font="bold" color={best ? '#FFFFFF' : '#000000'} style={{ flex: 1 }}>{o}</Txt>
                    {best ? <Icon name="check" size={21} weight={3.2} color="#FFFFFF" /> : mine ? <Icon name="x" size={20} weight={3} color="#000000" /> : null}
                  </Press>
                );
              })}
            </View>
            {asked ? <Txt size={16.5} lh={24} font="medium" color="#000000">{q.why}</Txt> : null}
            {asked ? <Button onPress={() => { tick(); setAt(at + 1); }} kind="ink">{at + 1 < list.length ? 'Next question' : 'See how you did'}</Button> : null}
          </>
        )}
      </View>
    </>
  );
}

function Reminder({ kind }: { kind: 'evening' | 'weekly' }) {
  const { c } = useTheme();
  const { settings, set, mayRemind } = useStore();
  const r = settings[kind];
  useEffect(() => { void plan(); }, [r.on, r.at]);
  // Never promise a reminder that the phone will not show.
  if (mayRemind === false) {
    return (
      <View style={{ marginTop: 30, backgroundColor: c.surface, borderRadius: 12, padding: 16, gap: 12 }}>
        <Txt size={16.5} lh={24}>Want this recap sent to your phone? The day comes every evening at {settings.evening.at}, the week every Sunday at {settings.weekly.at}.</Txt>
        <Button onPress={() => void turnOnRecaps()}>Send me the recaps</Button>
      </View>
    );
  }
  return (
    <View style={{ marginTop: 30, backgroundColor: c.surface, borderRadius: 12, padding: 16, gap: 10 }}>
      <Txt size={16.5} lh={24}>
        {r.on ? `This recap comes to your phone ${kind === 'evening' ? 'every evening' : 'every Sunday'} at ${r.at}.` : 'Want this recap sent to your phone?'}
      </Txt>
      <Press onPress={() => set({ tab: 'you', from: 'recap' })} label="Change reminders" hit={8}><Txt size={16} lh={22} font="bold" color={c.pen}>{r.on ? 'Change the time' : 'Turn it on'}</Txt></Press>
    </View>
  );
}
