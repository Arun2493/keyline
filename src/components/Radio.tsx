import React, { useEffect, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { SCREEN_OFF } from '../config';
import { tongue } from '../lib/lang';
import { back, hear, next, pause, resume, setSleep, Sleep, stopListening, tune, usePlayer, voiceChanged } from '../lib/listen';
import { VOICES } from '../lib/voices';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { MAX_WIDTH, Sheet } from './Sheet';
import { StoryThumb } from './StoryPicture';
import { StoryTag } from './StoryTag';
import { Chip, Icon, IconName, Line1, Options, Press, tick, Txt } from './ui';

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

/** How fast the radio reads. Also in the settings. */
export function Speeds() {
  const { settings, setSettings } = useStore();
  return <Options>{([[0.85, 'Slow'], [1, 'Normal'], [1.2, 'Fast'], [1.5, 'Very fast']] as const).map(([v, name]) => <Chip key={v} on={settings.speech === v} onPress={() => { setSettings({ speech: v }); tune(); }}>{name}</Chip>)}</Options>;
}
/** The four voices speak English only. In another language the phone reads. */
export function Readers() {
  const { settings, setSettings } = useStore();
  return <Options>{VOICES.map((v) => <Chip key={v.key} on={settings.voice === v.key} onPress={() => { setSettings({ voice: v.key }); voiceChanged(); }}>{v.name}</Chip>)}</Options>;
}

/** Stands above the tabs while the radio is on, on every page. A tap on the headline opens the radio. */
export function RadioBar() {
  const { c } = useTheme();
  const { on, playing, list, at, sec, of } = usePlayer(), lang = useStore((s) => s.tongue);
  const [open, setOpen] = useState(false), win = useWindowDimensions(), width = Math.min(win.width, MAX_WIDTH);
  // On a small phone the story needs the room.
  const tall = win.height < 620 ? 46 : 58;
  // A show is in one language. Another one starts with the next tap.
  useEffect(() => stopListening, [lang.split(' ')[0]]);
  const s = list[at];
  return (
    <>
      {on && s ? (
        <View style={{ backgroundColor: c.surface }}>
          <View style={{ height: 3, backgroundColor: c.tick }}><View style={{ height: 3, width: `${of ? Math.min(100, (sec / of) * 100) : 0}%`, backgroundColor: c.pen }} /></View>
          <View style={{ height: tall, flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 6, gap: 4 }}>
            <Press label="Open the radio" onPress={() => { tick(); setOpen(true); }} hit={0} style={{ flex: 1, height: tall, flexDirection: 'row', alignItems: 'center', gap: 11 }}>
              <StoryThumb story={s} width={tall - 14} height={tall - 14} />
              <View style={{ flex: 1 }}>
                <Txt size={15} lh={20} font="bold" numberOfLines={1} maxFontSizeMultiplier={1.15}>{s.headline}</Txt>
                <Txt size={13} lh={17} color={c.soft} numberOfLines={1} maxFontSizeMultiplier={1.15}>{`Story ${at + 1} of ${list.length}`}</Txt>
              </View>
            </Press>
            <Round name={playing ? 'pause' : 'play'} label={playing ? 'Pause' : 'Listen'} size={Math.min(42, tall - 8)} onPress={playing ? pause : resume} />
            {width < 340 ? null : <Small name="skip-forward" label="Next story" onPress={next} />}
            <Small name="x" label="Close the radio" onPress={stopListening} />
          </View>
        </View>
      ) : null}
      <RadioSheet open={open && on} onClose={() => setOpen(false)} />
    </>
  );
}
function Small({ name, label, onPress, size = 40, icon = 22 }: { name: IconName; label: string; onPress: () => void; size?: number; icon?: number }) {
  const { c } = useTheme();
  return <Press label={label} onPress={() => { tick(); onPress(); }} hit={2} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={icon} weight={2.2} fill={name === 'x' ? 'none' : c.ink} /></Press>;
}
function Round({ name, label, onPress, size }: { name: IconName; label: string; onPress: () => void; size: number }) {
  const { c } = useTheme();
  return <Press label={label} onPress={() => { tick(); onPress(); }} hit={2} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={size * 0.43} color={c.bg} fill={c.bg} /></Press>;
}

const ENDS: [Sleep | undefined, string][] = [[undefined, 'Never'], ['story', 'After this story'], [15, 'After 15 minutes'], [30, 'After 30 minutes'], [60, 'After one hour']];
/** The radio on a page of its own: what it reads, what comes next, how fast, and when it stops. */
function RadioSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const { playing, list, at, sec, of, phone, sleep } = usePlayer();
  const [all, setAll] = useState(false), speed = useStore((x) => x.settings.speech);
  useEffect(() => { if (open) setAll(false); }, [open]);
  // Only where every story has a recording is it known how long the rest takes.
  const s = list[at], rest = list.slice(at), minutes = phone || rest.some((x) => !x.voice?.sec) ? 0 : Math.round((rest.reduce((n, x) => n + x.voice!.sec! + 1.2, 0) - sec) / 60 / speed);
  const h = (t: string) => <Txt size={17} lh={23} font="bold" style={{ paddingTop: 22, paddingBottom: 9 }}>{t}</Txt>;
  if (!s) return null;
  return (
    <Sheet open={open} onClose={onClose} title="Your news on the radio" tall>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 7 }}>
          <StoryTag story={s} size={13} />
          <Txt size={21} lh={27} font="extra" tight numberOfLines={5}>{s.headline}</Txt>
        </View>
        <StoryThumb story={s} width={104} height={92} />
      </View>
      {of ? (
        <View style={{ paddingTop: 18, gap: 5 }}>
          <View style={{ height: 5, borderRadius: 3, overflow: 'hidden', backgroundColor: c.tick }}><View style={{ height: 5, width: `${Math.min(100, (sec / of) * 100)}%`, backgroundColor: c.pen }} /></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', direction: 'ltr' }}><Txt size={13} lh={17} color={c.soft}>{clock(sec)}</Txt><Txt size={13} lh={17} color={c.soft}>{clock(of)}</Txt></View>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 26, paddingTop: 14, direction: 'ltr' }}>
        <Small name="skip-back" label="Previous story" onPress={back} size={54} icon={28} />
        <Round name={playing ? 'pause' : 'play'} label={playing ? 'Pause' : 'Listen'} size={68} onPress={playing ? pause : resume} />
        <Small name="skip-forward" label="Next story" onPress={next} size={54} icon={28} />
      </View>
      {at < list.length - 1 ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>{h('Next stories')}{minutes > 1 ? <Txt size={14.5} lh={20} color={c.soft} style={{ paddingBottom: 10 }}>{`${minutes} minutes left`}</Txt> : null}</View>
          {list.slice(at + 1, all ? undefined : at + 4).map((x, i) => (
            <View key={x.id}>
              <Line1 />
              <Press label={x.headline} onPress={() => { tick(); hear(at + 1 + i); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 11 }}>
                <StoryThumb story={x} width={54} height={46} />
                <Txt size={16} lh={22} font="semi" numberOfLines={3} style={{ flex: 1 }}>{x.headline}</Txt>
                {x.voice?.sec && !phone ? <Txt size={13} lh={18} color={c.soft}>{clock(x.voice.sec)}</Txt> : null}
              </Press>
            </View>
          ))}
          <Line1 />
          {all || list.length - at < 5 ? null : <Press label="See all" onPress={() => { tick(); setAll(true); }} hit={2} style={{ minHeight: 46, justifyContent: 'center', alignSelf: 'flex-start' }}><Txt size={16} lh={22} font="bold" color={c.pen}>See all</Txt></Press>}
        </>
      ) : null}
      {h('How fast')}
      <Speeds />
      {h('Stop by itself')}
      <Options>{ENDS.map(([v, name]) => <Chip key={name} on={sleep === v} onPress={() => setSleep(v)}>{name}</Chip>)}</Options>
      {Platform.OS === 'web' || SCREEN_OFF ? null : <Txt size={15} lh={22} color={c.soft} style={{ paddingTop: 10 }}>The radio stops when your screen goes dark, and goes on when you come back.</Txt>}
      {tongue() === 'en' && !phone ? <>{h('Who reads aloud')}<Readers /></> : null}
    </Sheet>
  );
}
