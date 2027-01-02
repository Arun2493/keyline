import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { openOwn } from '../lib/land';
import { placeNote } from '../lib/places';
import { speakUp, wanted } from '../lib/tongue';
import { TOPICS } from '../lib/topics';
import { flip, homeOf, useStore } from '../store';
import { GOOD, MARKER } from '../theme';
import { ART, GAP, PIC, Tile } from './Choose';
import { useTongues } from './Language';
import { Times } from './Minutes';
import { useRoom } from './Sheet';
import { Drawing } from './StoryArt';
import { Where, useFindMe } from './Where';
import { along, Button, Icon, Press, tick, Txt } from './ui';

const LIKES = TOPICS.filter((t) => t.key !== 'world');
const INK = '#000000', PALE = 'rgba(255,255,255,0.6)';

/** Three short questions for somebody who is here for the first time: language, place, and what comes first. Each can be skipped, and everything can be changed later. */
export function First() {
  const s = useStore(), tongues = useTongues(), home = homeOf(s), top = useSafeAreaInsets();
  // Without languages in this edition there are only two questions. The list does not change any more once somebody reads it.
  const [steps] = useState<('lang' | 'place' | 'likes')[]>(() => (tongues.length > 1 ? ['lang', 'place', 'likes'] : ['place', 'likes']));
  const [at, setAt] = useState(0), [busy, setBusy] = useState<string>(), [where, setWhere] = useState(false), [room, measure] = useRoom(), third = Math.floor((room - 2 * GAP) / 3);
  const me = useFindMe(), step = steps[at], now = s.settings.lang ?? wanted(), last = at === steps.length - 1;
  const end = () => { tick(); s.set({ begun: true }); };
  const choose = async (code: string) => {
    tick();
    s.setSettings({ lang: code });
    setBusy(code);
    const there = await speakUp();
    setBusy(undefined);
    if (there) void openOwn(code); else s.say('This language is not here yet. Check your internet, then try again.');
  };
  const title = { lang: 'Which language do you read?', place: 'Where are you?', likes: 'What interests you most?' }[step];
  const text = { lang: 'The news comes in this language.', place: 'For local news and the weather. Only the nearest town is kept, on this phone.', likes: 'These topics come first. You still get all the important news.' }[step];
  return (
    <View role="main" accessibilityViewIsModal style={[StyleSheet.absoluteFill, { backgroundColor: { lang: MARKER.world, place: '#BFD3FF', likes: GOOD }[step], paddingTop: top.top, paddingBottom: Math.max(top.bottom, 12) }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 22, height: 56 }}>
        <View style={{ flex: 1, flexDirection: 'row', gap: 6 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{steps.map((x, i) => <View key={x} style={{ width: 34, height: 6, borderRadius: 3, backgroundColor: i <= at ? INK : 'rgba(0,0,0,0.18)' }} />)}</View>
        <Press label="Skip" onPress={end} hit={10}><Txt size={16} lh={22} font="bold" color={INK}>Skip</Txt></Press>
      </View>
      <ScrollView key={step} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: 24 }}>
        <View style={along()}>
        <Txt size={34} lh={39} font="extra" tight color={INK} accessibilityRole="header">{title}</Txt>
        <Txt size={17} lh={25} font="medium" color={INK} style={{ paddingTop: 8, paddingBottom: 20 }}>{text}</Txt>
        {step === 'lang' ? (
          <View role="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {tongues.map((t) => {
              const on = t.code === now;
              return (
                <Press key={t.code} role="radio" selected={on} label={t.name === t.own ? t.own : `${t.own}, ${t.name}`} hit={3} onPress={() => void choose(t.code)}
                  style={{ width: '48%', flexGrow: 1, maxWidth: '49.5%', minHeight: 54, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? INK : PALE }}>
                  <Txt asIs size={t.own.length > 12 ? 15 : 17} lh={t.own.length > 12 ? 19 : 23} font="bold" color={on ? '#FFFFFF' : INK} numberOfLines={2} style={{ flex: 1 }}>{busy === t.code ? '…' : t.own}</Txt>
                  {on ? <Icon name="check" size={18} weight={3} color="#FFFFFF" /> : null}
                </Press>
              );
            })}
          </View>
        ) : step === 'place' ? (
          <View style={{ gap: 12 }}>
            {home ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: INK, borderRadius: 12, padding: 16 }}>
                <Icon name="map-pin" size={26} color="#FFFFFF" />
                <View style={{ flex: 1 }}>
                  <Txt size={20} lh={26} font="extra" tight color="#FFFFFF">{home.name}</Txt>
                  <Txt size={14.5} lh={20} color="#FFFFFF">{placeNote(home)}</Txt>
                </View>
                <Icon name="check" size={21} weight={3} color="#FFFFFF" />
              </View>
            ) : <Button kind="ink" icon="locate-fixed" onPress={() => void me.find()}>{me.label}</Button>}
            <Button kind="line" icon="search" onPress={() => { tick(); setWhere(true); }}>Type your city</Button>
            {me.note ? <Txt size={15.5} lh={22} font="semi" color={INK}>{me.note}</Txt> : null}
          </View>
        ) : (
          <View>
            <View onLayout={measure} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
              {LIKES.map((t, i) => { const width = i === LIKES.length - 1 && i % 3 === 0 ? room : third; return <Tile key={t.key} name={t.name} bare on={s.fond.includes(t.key)} color={MARKER[t.key]} width={width} onPress={() => s.set({ fond: flip(s.fond, t.key) })}><Drawing art={ART[t.key]} marker={MARKER[t.key]} width={width} height={PIC} /></Tile>; })}
            </View>
            <Txt size={22} lh={28} font="extra" tight color={INK} accessibilityRole="header" style={{ paddingTop: 26, paddingBottom: 10 }}>How much time do you have?</Txt>
            <Times ink />
          </View>
        )}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 22, paddingTop: 10 }}>
        <Button kind="ink" onPress={() => { if (last) end(); else { tick(); setAt(at + 1); } }}>{last ? 'Start reading' : step === 'place' && !home ? 'Not now' : 'Next'}</Button>
      </View>
      <Where open={where} onClose={() => setWhere(false)} />
    </View>
  );
}
