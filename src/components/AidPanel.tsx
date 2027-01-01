import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { tr } from '../lib/lang';
import { fit, lines } from '../lib/fit';
import { useTheme } from '../theme';
import type { Aid } from '../types';
import { Grow, Rise } from './Rise';
import { paler } from './StoryArt';
import { Txt } from './ui';

const SIDE = 22;
/** The facts as a picture, bright on black: a conversation, a line through time, or bars. */
export function AidPanel({ aid, marker, width, height, on }: { aid: Aid; marker: string; width: number; height: number; on: boolean }) {
  const { k } = useTheme();
  const room = width - 2 * SIDE;
  const title = fit([31, 28, 25, 22], (x) => lines(aid.title, x * k, room, 'extra', true), 2);
  const head = lines(aid.title, title * k, room, 'extra', true) * title * 1.12 * k + 18;
  return (
    <View style={{ flex: 1, backgroundColor: '#000000', paddingHorizontal: SIDE, paddingTop: 26, paddingBottom: 20 }}>
      <Txt size={title} lh={title * 1.12} font="extra" tight color="#FFFFFF" accessibilityRole="header" style={{ paddingBottom: 18 }}>{aid.title}</Txt>
      {aid.kind === 'sides' ? <Sides aid={aid} marker={marker} room={room} height={height - head - 46} on={on} />
        : aid.kind === 'steps' ? <Steps aid={aid} marker={marker} room={room} height={height - head - 46} on={on} />
          : <Bars aid={aid} marker={marker} height={height - head - 46} on={on} />}
    </View>
  );
}

/** Everybody gets a speech bubble. They stand left and right in turn, like people who talk to each other. */
function Sides({ aid, marker, room, height, on }: { aid: Extract<Aid, { kind: 'sides' }>; marker: string; room: number; height: number; on: boolean }) {
  const { k } = useTheme();
  const wide = room * 0.88, look = [[marker, '#000000'], ['#FFFFFF', '#000000'], [paler(marker), '#000000'], ['#3A3D47', '#FFFFFF']];
  const b = fit([22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12], (x) => aid.items.reduce((n, s) => n + x * 1.3 * k + lines(s.text, x * k, wide - 34, 'semi') * x * 1.32 * k + 24 + 26, 0), height);
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: 26 }}>
      {aid.items.map((s, i) => {
        const [bg, fg] = look[i % look.length], left = i % 2 === 0;
        return (
          <Rise key={i} on={on} after={120 + i * 170} style={{ alignSelf: left ? 'flex-start' : 'flex-end', maxWidth: wide, minWidth: room * 0.56 }}>
            <View style={{ backgroundColor: bg, borderRadius: 18, paddingHorizontal: 17, paddingVertical: 12 }}>
              <Txt size={b * 0.86} lh={b * 1.3} font="extra" color={fg} style={{ opacity: 0.72 }}>{s.who}</Txt>
              <Txt size={b} lh={b * 1.32} font="semi" color={fg}>{s.text}</Txt>
            </View>
            <Svg width={26} height={15} viewBox="0 0 26 15" style={{ alignSelf: left ? 'flex-start' : 'flex-end', marginHorizontal: 20, marginTop: -1 }}><Path d={left ? 'M0 0H22L3 15Z' : 'M26 0H4L23 15Z'} fill={bg} /></Svg>
          </Rise>
        );
      })}
    </View>
  );
}

/** A line through time that fills the panel. The last point is where things stand now or what comes next. */
function Steps({ aid, marker, room, height, on }: { aid: Extract<Aid, { kind: 'steps' }>; marker: string; room: number; height: number; on: boolean }) {
  const { k } = useTheme();
  const b = fit([22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12], (x) => aid.items.reduce((n, s) => n + x * 1.4 * k + lines(s.text, x * k, room - 44, 'medium') * x * 1.34 * k + 16, 0), height);
  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      {aid.items.map((s, i) => {
        const last = i === aid.items.length - 1;
        return (
          <View key={i} style={{ flexDirection: 'row', gap: 20, flexGrow: last ? 0 : 1, maxHeight: last ? undefined : b * 9 * k }}>
            <View style={{ width: 24, alignItems: 'center' }}>
              {last ? null : <View style={{ position: 'absolute', top: 14, bottom: -14, width: 6, backgroundColor: marker }} />}
              <View style={{ width: 24, height: 24, borderRadius: 12, marginTop: b * 0.7 * k - 12, backgroundColor: last ? '#FFFFFF' : marker, borderWidth: 6, borderColor: last ? '#FFFFFF' : marker }} />
            </View>
            <Rise on={on} after={120 + i * 150} style={{ flex: 1, paddingBottom: last ? 0 : 16 }}>
              <Txt size={b} lh={b * 1.4} font="extra" color={last ? '#FFFFFF' : marker}>{s.when}</Txt>
              <Txt size={b} lh={b * 1.34} font="medium" color="#FFFFFF">{s.text}</Txt>
            </Rise>
          </View>
        );
      })}
    </View>
  );
}

function Bars({ aid, marker, height, on }: { aid: Extract<Aid, { kind: 'bars' }>; marker: string; height: number; on: boolean }) {
  const { k } = useTheme();
  const max = Math.max(...aid.items.map((b) => b.value)), n = aid.items.length;
  // The bars share the room, so two are thick and five are slim.
  const each = Math.min(150, (height - (aid.note ? 40 : 0)) / n), thick = Math.max(18, Math.min(76, each - 62 * k));
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: Math.max(12, each - thick - 44 * k) }}>
      {aid.items.map((b, i) => (
        <View key={i} style={{ gap: 6 }} accessible accessibilityLabel={`${tr(b.label)}: ${tr(b.shown)}`}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
            <Txt size={18} lh={24} font="semi" color="#FFFFFF" style={{ flex: 1 }}>{b.label}</Txt>
            <Txt size={n > 4 ? 21 : 26} lh={30} font="extra" tight color={marker}>{b.shown}</Txt>
          </View>
          <View style={{ height: thick, backgroundColor: '#2A2C33', borderRadius: 5, overflow: 'hidden' }}>
            <Grow on={on} after={120 + i * 120} to={Math.max(0.01, b.value / max)} style={{ height: '100%', backgroundColor: marker }} />
          </View>
        </View>
      ))}
      {aid.note ? <Txt size={15} lh={21} color="#B9BAC0">{aid.note}</Txt> : null}
    </View>
  );
}
