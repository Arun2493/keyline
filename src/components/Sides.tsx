import React from 'react';
import { View } from 'react-native';
import { fit, lines } from '../lib/fit';
import { countryName } from '../lib/geo';
import { tongue } from '../lib/lang';
import { byState, ownerOf } from '../lib/owners';
import { flag } from '../lib/sections';
import { Side, sidesOf } from '../lib/sides';
import { MARKER, useTheme } from '../theme';
import type { Story } from '../types';
import { Out, outLabel, ownerLine } from './Out';
import { Marked, Press, Txt } from './ui';

const SIDE = 22, FLAG = 52, HEAD = 20, LEAST = 3;
const SIZES = [20, 19, 18, 17, 16.2, 15.4, 14.6, 13.8];
/** Only a government behind a paper stands here. Who pays for the others is in the list with all sources. */
const owned = (x: Side) => byState(ownerOf(x.ref.outlet, x.ref.url));
const rowTall = (x: Side, b: number, width: number, k: number) => 23 + HEAD * k + (owned(x) ? 19 * k : 0) + 2 + lines(x.ref.title, b * k, width - 2 * SIDE - FLAG, 'semi') * b * 1.32 * k;
const noteOf = (list: Side[]) => tongue() === 'en' && list.some((x) => x.strong);
const top = (list: Side[], k: number) => 20 * k + (noteOf(list) ? 20 * k : 0) + 8 + 24;
const tall = (list: Side[], b: number, width: number, k: number) => top(list, k) + list.reduce((h, x) => h + rowTall(x, b, width, k), 0);
/** As many countries as can be read well on this phone, and none when those are fewer than three. */
export function sidesFor(s: Story, width: number, height: number, k: number): Side[] {
  const all = sidesOf(s, LEAST);
  for (let n = all.length; n >= LEAST; n--) { const l = all.slice(0, n); if (tall(l, n > LEAST ? 15.4 : 13.8, width, k) <= height) return l; }
  return [];
}

/** The same news in the headlines of papers from different countries, one beside the other. */
export function Sides({ story: s, width, height, list }: { story: Story; width: number; height: number; list: Side[] }) {
  const { c, k } = useTheme(), marker = MARKER[s.topic], b = fit(SIZES, (x) => tall(list, x, width, k), height);
  return (
    <View style={{ flex: 1, paddingHorizontal: SIDE, paddingVertical: 12, justifyContent: 'center' }}>
      <View style={{ paddingBottom: 8 }}>
        <Txt size={14} lh={20} color={c.soft}>The same news in the headlines of their papers.</Txt>
        {noteOf(list) ? <Txt size={14} lh={20} color={c.soft}>Marked: a word that no other paper here uses.</Txt> : null}
      </View>
      {list.map((x, i) => {
        const { ref } = x, owner = owned(x) ? ownerLine(ref.outlet, ref.url, ref.country) : '';
        return (
          <Press key={ref.url} href={ref.url} label={outLabel(ref.outlet)} hit={0} style={{ flexDirection: 'row', borderTopWidth: i ? 1 : 0, borderTopColor: c.line, paddingVertical: 11 }}>
            <View style={{ width: FLAG }}><View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Txt asIs size={24} lh={31} maxFontSizeMultiplier={1}>{flag(ref.country)}</Txt></View></View>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                <Txt size={15} lh={HEAD} font="extra" numberOfLines={1} style={{ flexShrink: 1 }}>{countryName(ref.country)}</Txt>
                <Txt asIs size={13.5} lh={HEAD} color={c.soft} numberOfLines={1} style={{ flexShrink: 1 }}>{ref.outlet}</Txt>
                <View style={{ flex: 1 }} />
                <Out outlet={ref.outlet} size={13.5} color={c.soft} />
              </View>
              {owner ? <Txt size={13} lh={19} font="bold" color={c.pen} numberOfLines={1}>{owner}</Txt> : null}
              <Marked text={ref.title} keyline={x.strong} marker={marker} size={b} lh={b * 1.32} font="semi" />
            </View>
          </Press>
        );
      })}
    </View>
  );
}
