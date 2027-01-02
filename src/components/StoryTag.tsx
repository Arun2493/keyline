import React from 'react';
import { View } from 'react-native';
import { countryName } from '../lib/geo';
import { homeFor, tongue } from '../lib/lang';
import { homeOf, phoneLand, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Story } from '../types';
import { Swatch, TopicTag, Txt } from './ui';

/** The topic and the place of a story. News from the reader's own country is not "World", so there the name of the country stands instead. */
export function StoryTag({ story: s, size, place = s.place, strong, on }: { story: Story; size?: number; place?: string; strong?: boolean; /** The colour of the place, on a photo. */ on?: string }) {
  const { c } = useTheme(), home = useStore((x) => homeOf(x)?.country) ?? phoneLand(), land = s.countries[0], far = strong ? 14 : (size ?? 13) + 1;
  const near = s.topic === 'world' && !s.show && s.countries.length === 1 && (land === home || land === homeFor(tongue(), phoneLand())), name = near ? countryName(land) : '';
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: strong ? 9 : 8 }}>
      {near ? <Swatch color={MARKER.world} size={size}>{name}</Swatch> : <TopicTag topic={s.topic} show={s.show} size={size} />}
      <Txt size={far} lh={Math.round(far * 1.35)} font={strong ? 'medium' : 'regular'} color={on ?? c.soft} numberOfLines={1} style={{ flex: 1 }}>{near && place === name ? '' : place}</Txt>
    </View>
  );
}
