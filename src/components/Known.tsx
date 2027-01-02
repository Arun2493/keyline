import React from 'react';
import { View } from 'react-native';
import { fit, lines, textWidth } from '../lib/fit';
import { tongue } from '../lib/lang';
import { MARKER, useTheme } from '../theme';
import type { Said, Story } from '../types';
import { kindOf, StoryArt, SWAYS } from './StoryArt';
import { Out, outLabel } from './Out';
import { Alive, partOf, useSteps } from './Rise';
import { Marked, Press, Swatch, Txt } from './ui';

type Panel = { story: Story; width: number; height: number };
const SIDE = 22, BY = 21;

/** Who says it, and the way to the whole text. */
function By({ said, color }: { said: Said; color: string }) {
  // Our own line stands on all the reports, and those are in the list.
  if (said.by === 'Keyline') return null;
  return (
    <Press href={said.url} label={outLabel(said.by)} hit={12} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start' }}>
      <Txt size={14} lh={BY} font="semi" color={color} numberOfLines={1} style={{ flexShrink: 1 }}>{said.by}</Txt>
      <Out outlet={said.by} size={13} color={color} />
    </Press>
  );
}

/** Why it matters and what came before, in the words of the outlets and of Wikipedia. */
export function Why({ story: s, width, height, on }: Panel & { on: boolean }) {
  const { c, k } = useTheme();
  const room = width - 2 * SIDE, marker = MARKER[s.topic], known = s.known!;
  const first = known.why ?? known.context![0], rest = known.why ? known.context ?? [] : known.context!.slice(1), big = known.why ? 1.36 : 1.16;
  const need = (b: number) => 14 + 21 * k + 4 + lines(first.text, b * big * k, room, 'extra', true) * b * big * 1.18 * k + 8 + BY * k + 16
    + (rest.length ? 18 + b * 1.2 * 1.35 * k + 4 + rest.reduce((h, x) => h + 9 + lines(x.text, b * k, room, 'medium') * b * 1.44 * k + 4 + BY * k + 8, 0) : 0) + 16;
  // The text comes first. The drawing takes the room that is left.
  const b = fit([19, 18, 17, 16.2, 15.4, 14.6, 13.8, 13, 12.2], (x) => need(x) + (x > 16 ? 120 : x > 14 ? 80 : 0), height), art = Math.floor(height - need(b));
  return (
    <View style={{ flex: 1 }}>
      <View style={{ backgroundColor: marker, flex: rest.length ? undefined : 1 }}>
        {art > 60 ? <View style={{ height: art, overflow: 'hidden' }}><Alive on={on} sway={SWAYS.has(kindOf(s))}><StoryArt story={s} width={width} height={art} /></Alive></View> : null}
        <View style={{ paddingHorizontal: SIDE, paddingTop: 14, paddingBottom: 16, gap: 4 }}>
          <Txt size={15} lh={21} font="bold" color="#000000" accessibilityRole="header">{known.why ? 'Why it matters' : 'Context'}</Txt>
          <Txt size={b * big} lh={b * big * 1.18} font="extra" tight color="#000000">{first.text}</Txt>
          <View style={{ paddingTop: 4 }}><By said={first} color="#000000" /></View>
        </View>
      </View>
      {rest.length ? (
        <View style={{ paddingHorizontal: SIDE, paddingTop: 18, gap: 9 }}>
          <Swatch color={marker} size={b * 1.2} font="extra">{known.why ? 'Context' : 'What came before'}</Swatch>
          {rest.map((x) => <View key={x.text} style={{ gap: 4 }}><Txt size={b} lh={b * 1.44} font="medium">{x.text}</Txt><By said={x} color={c.soft} /></View>)}
        </View>
      ) : null}
    </View>
  );
}

const MONTH = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?';
const FIGURE = /(?:(?:US|CA|AU|NZ|HK|A|C|S|R)\$|[$€£₹¥₦₩])\s?\d[\d,.]*(?:\s?(?:million|billion|trillion|crore|lakh|bn|m|k)\b)?|\d[\d,.]*(?:\s?%|[ -](?:per cent|percent|pc|million|billion|trillion|crore|lakh|km|kilomet(?:re|er)s?|miles?|years?|months?|weeks?|days?|hours?|minutes?|people|cases|deaths)\b)|\d{1,3}(?:,\d{3})+/i;
const DATE = new RegExp(`\\b\\d{1,2} ${MONTH}(?: \\d{4})?|\\b${MONTH} \\d{1,2}\\b(?:, \\d{4})?|\\b(?:19|20)\\d\\d\\b`, 'g');
/** The number in a fact is what people remember: how many first, then when. A "1" from "1 January" is neither. */
export function numberIn(text: string): string | undefined {
  const dates = text.match(DATE) ?? [], rest = text.replace(DATE, (x) => ' '.repeat(x.length));
  return (FIGURE.exec(rest)?.[0] ?? /(?:^|[^\d.,:/–-])(\d{2,})(?![\d:/–-]|\.\d|st\b|nd\b|rd\b|th\b)/.exec(rest)?.[1] ?? dates[0])?.replace(/[.,]$/, '');
}

const factsOf = (s: Story): { text: string; said?: Said }[] => (s.known?.facts?.length ? s.known.facts.map((f) => ({ text: f.text, said: f })) : s.why ? s.points.map((text) => ({ text })) : []);
/** "The Guardian: Luca de Meo describes ..." */
const othersOf = (s: Story) => (s.why ? [] : s.points.map((p) => { const i = p.indexOf(': '); return { by: p.slice(0, i), text: p.slice(i + 2) }; }));
const SIZES = [20, 19, 18, 17, 16.2, 15.4, 14.6, 13.8, 13, 12.2];
/** The number of a fact, short enough to stand large beside it: "6%", "$90", "1,200" or "2.5M". A date or a longer one stays in the text. */
export function largeNumber(text: string): string | undefined {
  const n = numberIn(text), m = n && /^((?:US|CA|AU)?[$€£₹¥]?\s?\d[\d,.]*?)[.,]?(?=$|[^\d.,])\s?(%|per cent|percent|million|billion|trillion)?/.exec(n);
  if (!m || (!m[2] && /^(?:19|20)\d\d$/.test(m[1])) || new RegExp(MONTH).test(n)) return undefined;
  const big = /^[mbt]/.test(m[2] ?? '') ? m[2][0].toUpperCase() : '';
  const out = `${m[1].replace(/^(?:US|CA|AU)/, '').replace(/\s/g, '')}${/^(?:%|per)/.test(m[2] ?? '') ? '%' : big}`;
  return out.length > 7 || (big && tongue() !== 'en') ? undefined : out;
}
/** The width of the field with the number. */
const FIELD = 76;
const factTall = (text: string, said: boolean, b: number, width: number, k: number, field: boolean) => { const n = field && !!largeNumber(text); return Math.max(n ? 66 : 0, 30 + lines(text, b * k, width - 2 * SIDE - 32 - (n ? FIELD - 2 : 2), 'medium') * b * 1.42 * k + (said ? 5 + BY * k : 0)); };
const tall = (s: Story, b: number, width: number, k: number, others: boolean, field = true) => 28
  + factsOf(s).reduce((h, x) => h + factTall(x.text, !!x.said, b, width, k, field) + 12, 0)
  + (others ? 14 + 34 * k + othersOf(s).reduce((h, x) => h + 12 + 28 * k + lines(x.text, b * k, width - 2 * SIDE, 'regular') * b * 1.42 * k, 0) : 0);
/** The facts and what others add share a page when both can be read well there. That saves the reader a tap. */
export const othersFit = (s: Story, width: number, height: number, k: number) => factsOf(s).length > 0 && othersOf(s).length > 0 && tall(s, 16.2, width, k, true) <= height;

/** The number climbs from nothing when its page comes into sight. */
function Climb({ n, on, after }: { n: string; on: boolean; after: number }) {
  const { k } = useTheme(), step = useSteps(20, on, 620, after), t = step / 20;
  return <Txt asIs size={fit([34, 31, 28, 25, 22, 20, 18, 16], (z) => textWidth(n, z * k, 'extra', true), FIELD - 12)} lh={42} font="extra" tight color="#000000" numberOfLines={1}>{partOf(n, 1 - (1 - t) ** 3)}</Txt>;
}
/** The facts, one under the other. */
export function Facts({ story: s, width, height, others, on }: Panel & { others: boolean; on: boolean }) {
  const { c, k } = useTheme(), marker = MARKER[s.topic];
  // The large numbers take room from the text. Where that would make it small, they stay in the text under the marker.
  const size = (field: boolean) => fit(others ? SIZES.slice(2) : SIZES, (x) => tall(s, x, width, k, others, field), height), field = size(true) >= 13.8, b = size(field);
  return (
    <View style={{ flex: 1, paddingHorizontal: SIDE, paddingVertical: 14, justifyContent: 'center', gap: 12 }}>
      {factsOf(s).map((x, i) => {
        const n = field ? largeNumber(x.text) : undefined;
        return (
          <View key={x.text} style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: 14, overflow: 'hidden' }}>
            {n ? <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: FIELD, backgroundColor: marker, alignItems: 'center', justifyContent: 'center' }}><Climb n={n} on={on} after={i * 130} /></View> : null}
            <View style={{ flex: 1, paddingHorizontal: 15, paddingTop: 14, paddingBottom: 16, gap: 5, justifyContent: 'center' }}>
              <Marked text={x.text} keyline={n ? undefined : numberIn(x.text)} marker={marker} size={b} lh={b * 1.42} font="medium" />
              {x.said ? <By said={x.said} color={c.soft} /> : null}
            </View>
          </View>
        );
      })}
      {others ? <Txt size={29} lh={34} font="extra" tight accessibilityRole="header" style={{ paddingTop: 12 }}>What others add</Txt> : null}
      {others ? othersOf(s).map((x) => (
        <View key={x.text} style={{ gap: 5 }}>
          <Swatch color={marker} size={16}>{x.by}</Swatch>
          <Txt size={b} lh={b * 1.42}>{x.text}</Txt>
        </View>
      )) : null}
    </View>
  );
}
