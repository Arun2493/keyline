import React from 'react';
import { View } from 'react-native';
import { fit, lines } from '../lib/fit';
import { MARKER, useTheme } from '../theme';
import type { Line, Story } from '../types';
import { Icon, Press, Swatch, Txt } from './ui';

type Panel = { story: Story; width: number; height: number };
const SIDE = 22, TAG = 76, BY = 20, NUM = 30, TITLE = 34;
const NAMES = [['who', 'Who'], ['what', 'What'], ['when', 'When'], ['where', 'Where'], ['how', 'How'], ['why', 'Why']] as const;
/** Without the reasons, which have a list of their own as soon as there are two of them. */
const rowsOf = (s: Story) => NAMES.flatMap(([key, name]) => { const x = s.ws?.[key]; return x && !(key === 'why' && (s.whys?.length ?? 0) > 1) ? [{ key, name, ...x }] : []; });
const stepsOf = (s: Story) => ((s.whys?.length ?? 0) > 1 ? s.whys! : []);
export const hasWs = (s: Story) => rowsOf(s).length > 2;
export const hasWhys = (s: Story) => stepsOf(s).length > 0;
/** The first steps, or those after them, when a phone is too small for all of them at a size that can be read. */
type Part = 'all' | 'ws' | 'whys' | 'first' | 'last';
const pick = (s: Story, part: Part) => { const all = stepsOf(s), half = Math.ceil(all.length / 2); return part === 'ws' ? [] : part === 'first' ? all.slice(0, half) : part === 'last' ? all.slice(half) : all; };

const by = (x: Line, k: number) => (x.by && x.url ? 3 + BY * k : 0);
const rowsTall = (s: Story, b: number, width: number, k: number) => TITLE * k + 8 + rowsOf(s).reduce((h, x) => h + 21 + Math.max(27 * k, lines(x.text, b * k, width - 2 * SIDE - TAG, 'medium') * b * 1.36 * k + by(x, k)), 0);
const stepsTall = (s: Story, b: number, width: number, k: number, part: Part = 'all') => TITLE * k + 12 + (stepsOf(s).length < 5 && part !== 'last' ? 20 * k + 4 : 0) + pick(s, part).reduce((h, x) => h + 15 + b * 1.4 * k + 1 + lines(x.text, b * k, width - 2 * SIDE - NUM - 13, 'medium') * b * 1.36 * k, 0);
/** Both share a page when they can be read well there. That saves the reader a tap. */
export const wsFit = (s: Story, width: number, height: number, k: number) => hasWs(s) && hasWhys(s) && 36 + 16 + rowsTall(s, 14.6, width, k) + stepsTall(s, 14.6, width, k) <= height;
export const whysFit = (s: Story, width: number, height: number, k: number) => 36 + stepsTall(s, 14.2, width, k) <= height;

function By({ line, tight }: { line: Line; tight?: boolean }) {
  const { c } = useTheme();
  if (!line.by || !line.url) return null;
  return (
    <Press href={line.url} label={`Read it at ${line.by}`} hit={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%', alignSelf: tight ? 'flex-end' : 'flex-start', paddingTop: tight ? 0 : 3 }}>
      <Txt size={13.5} lh={BY} font="semi" color={c.soft} numberOfLines={1} style={{ flexShrink: 1 }}>{line.by}</Txt>
      <Icon name="external-link" size={12.5} color={c.soft} />
    </Press>
  );
}

const ASK = ['Why?', 'And why that?', 'What is behind it?', 'And behind that?', 'At the root'];
/** Who, what, when, where and how, and then why, step by step towards the root. */
export function Ws({ story: s, width, height, part }: Panel & { part: Part }) {
  const { c, k } = useTheme(), marker = MARKER[s.topic], rows = part === 'all' || part === 'ws' ? rowsOf(s) : [], steps = pick(s, part), all = stepsOf(s).length, from = part === 'last' ? all - steps.length : 0;
  const b = fit([19, 18, 17, 16.2, 15.4, 14.6, 13.8, 13, 12.2], (x) => 36 + (rows.length ? rowsTall(s, x, width, k) : 0) + (steps.length ? stepsTall(s, x, width, k, part) : 0) + (rows.length && steps.length ? 16 : 0), height);
  return (
    <View style={{ flex: 1, paddingHorizontal: SIDE, paddingVertical: 18, justifyContent: 'center' }}>
      {rows.length ? (
        <>
          <Txt size={28} lh={TITLE} font="extra" tight accessibilityRole="header" style={{ paddingBottom: 8 }}>5 Ws and 1 H</Txt>
          {rows.map((x, i) => (
            <View key={x.key} style={{ flexDirection: 'row', paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
              <View style={{ width: TAG, alignItems: 'flex-start' }}><Swatch color={marker} size={Math.min(b, 16)} font="extra">{x.name}</Swatch></View>
              <View style={{ flex: 1 }}><Txt size={b} lh={b * 1.36} font="medium">{x.text}</Txt><By line={x} /></View>
            </View>
          ))}
        </>
      ) : null}
      {steps.length ? (
        <View style={{ paddingTop: rows.length ? 16 : 0 }}>
          <Txt size={28} lh={TITLE} font="extra" tight accessibilityRole="header">The five whys</Txt>
          {all < 5 && part !== 'last' ? <Txt size={14} lh={20} color={c.soft} style={{ paddingTop: 4 }}>{`The reports give ${all} so far.`}</Txt> : null}
          <View style={{ paddingTop: 12 }}>
            {steps.map((x, i) => (
              <View key={x.text} style={{ flexDirection: 'row', gap: 13 }}>
                <View style={{ width: NUM, alignItems: 'center' }}>
                  <View style={{ width: NUM, height: NUM, borderRadius: NUM / 2, backgroundColor: marker, alignItems: 'center', justifyContent: 'center' }}><Txt size={15} lh={20} font="extra" color="#000000">{String(from + i + 1)}</Txt></View>
                  {i < steps.length - 1 ? <View style={{ width: 3, flex: 1, backgroundColor: marker }} /> : null}
                </View>
                <View style={{ flex: 1, paddingTop: 3, paddingBottom: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Txt size={b} lh={b * 1.4} font="extra" style={{ flexShrink: 1 }}>{x.ask ?? (x.old ? 'What came before?' : ASK[from + i])}</Txt>
                    <View style={{ flex: 1, alignItems: 'flex-end' }}><By line={x} tight /></View>
                  </View>
                  <Txt size={b} lh={b * 1.36} font="medium" style={{ paddingTop: 1 }}>{x.text}</Txt>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
