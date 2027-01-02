import React from 'react';
import { View } from 'react-native';
import { fit, lines } from '../lib/fit';
import { now, shortDay } from '../lib/time';
import { MARKER, useTheme } from '../theme';
import type { Story } from '../types';
import { Txt } from './ui';

const SIDE = 22, LINE = 34;
const dayOf = (t: number) => { const d = new Date(t); return `${d.getFullYear()} ${d.getMonth()} ${d.getDate()}`; };
/** How a story came to this point, one step a day. The newest stands at the end, with a black dot. */
export function Trail({ story: s, width, height }: { story: Story; width: number; height: number }) {
  const { c, k } = useTheme(), steps = s.trail ?? [], room = width - 2 * SIDE - LINE, color = MARKER[s.topic];
  const need = (b: number) => 44 + 50 * k + steps.reduce((h, x) => h + 23 * k + lines(x.text, b * k, room, 'bold') * b * 1.4 * k + 26, 0);
  const b = fit([22, 20.5, 19, 18, 17, 16, 15, 14, 13], need, height);
  return (
    <View style={{ flex: 1, padding: SIDE, justifyContent: 'center' }}>
      <Txt size={29} lh={34} font="extra" tight accessibilityRole="header" style={{ paddingBottom: 16 }}>How it unfolded</Txt>
      {steps.map((x, i) => {
        const last = i === steps.length - 1, at = Date.parse(x.date);
        return (
          <View key={x.date} style={{ flexDirection: 'row' }}>
            <View style={{ width: LINE }}>
              <View style={{ position: 'absolute', left: 5, width: 6, top: i ? 0 : 11, ...(last ? { height: 11 } : { bottom: 0 }), backgroundColor: color }} />
              <View style={{ width: 16, height: 16, borderRadius: 8, marginTop: 3, backgroundColor: last ? c.ink : color }} />
            </View>
            <View style={{ flex: 1, paddingBottom: last ? 0 : 24, gap: 2 }}>
              <Txt size={15} lh={21} font="bold" color={last ? c.pen : c.soft}>{dayOf(at) === dayOf(now()) ? 'Today' : shortDay(at)}</Txt>
              <Txt size={b} lh={b * 1.4} font={last ? 'bold' : 'medium'}>{x.text}</Txt>
            </View>
          </View>
        );
      })}
    </View>
  );
}
