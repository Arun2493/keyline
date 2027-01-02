import React from 'react';
import { View } from 'react-native';
import { fit, lines } from '../lib/fit';
import { now, shortDay } from '../lib/time';
import { MARKER, useTheme } from '../theme';
import type { Story } from '../types';
import { Pop, Rise, Run } from './Rise';
import { Txt } from './ui';

const SIDE = 22, LINE = 34;
const dayOf = (t: number) => { const d = new Date(t); return `${d.getFullYear()} ${d.getMonth()} ${d.getDate()}`; };
/** How a story came to this point, one step a day. The newest stands at the end, with a black dot. */
export function Trail({ story: s, width, height, on }: { story: Story; width: number; height: number; on: boolean }) {
  const { c, k } = useTheme(), steps = s.trail ?? [], room = width - 2 * SIDE - LINE - 30, color = MARKER[s.topic];
  const need = (b: number) => 36 + steps.reduce((h, x) => h + 23 * k + lines(x.text, b * k, room, 'bold') * b * 1.36 * k + 24 + 14, 0);
  const b = fit([22, 20.5, 19, 18, 17, 16, 15, 14, 13], need, height);
  // The line runs down and every step comes with it, all in about a second.
  const gap = Math.min(230, 800 / Math.max(1, steps.length));
  return (
    <View style={{ flex: 1, paddingHorizontal: SIDE, paddingVertical: 16, justifyContent: 'center' }}>
      {steps.map((x, i) => {
        const last = i === steps.length - 1, at = Date.parse(x.date);
        return (
          <View key={x.date} style={{ flexDirection: 'row' }}>
            <View style={{ width: LINE }}>
              <View style={{ position: 'absolute', left: 7, width: 6, top: i ? 0 : 22, ...(last ? { height: 22 } : { bottom: 0 }) }}><Run on={on} after={i * gap} ms={last ? 60 : gap} style={{ backgroundColor: color }} /></View>
              <Pop on={on} after={i * gap} from={0.3} style={{ width: 20, height: 20, borderRadius: 10, marginTop: 13, backgroundColor: last ? c.ink : color, borderWidth: last ? 5 : 0, borderColor: color }} />
            </View>
            <Rise on={on} after={i * gap} by={14} style={{ flex: 1, marginBottom: last ? 0 : 14, gap: 1, borderRadius: 14, paddingHorizontal: 15, paddingTop: 10, paddingBottom: 13, backgroundColor: last ? color : c.surface }}>
              <Txt size={15} lh={21} font="bold" color={last ? '#000000' : c.soft}>{dayOf(at) === dayOf(now()) ? 'Today' : shortDay(at)}</Txt>
              <Txt size={b} lh={b * 1.36} font={last ? 'bold' : 'medium'} color={last ? '#000000' : c.ink}>{x.text}</Txt>
            </Rise>
          </View>
        );
      })}
    </View>
  );
}
