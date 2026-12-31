import React from 'react';
import { View } from 'react-native';
import { useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Story } from '../types';
import { StoryPicture } from './StoryPicture';
import { Icon, Press, TopicTag, Txt } from './ui';

/** The first story of a section: a large picture, the headline and the start of the text. */
export function LeadCard({ story: s, width, onOpen }: { story: Story; width: number; onOpen: () => void }) {
  const { c } = useTheme();
  const { read } = useStore();
  const h = Math.round(width * 0.5);
  return (
    <Press onPress={onOpen} label={`${s.headline}. ${read[s.id] ? 'Read' : 'To read'}`} style={{ gap: 9, paddingBottom: 14 }}>
      <View style={{ height: h, borderRadius: 12, overflow: 'hidden', backgroundColor: MARKER[s.topic] }}>
        <StoryPicture story={s} width={width} height={h} side={12} credits={false} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TopicTag topic={s.topic} show={s.show} size={13} />
        <Txt size={14} lh={19} color={c.soft} numberOfLines={1} style={{ flex: 1 }}>{s.place}</Txt>
        {read[s.id] ? <Icon name="check" size={16} color={c.soft} weight={2.6} /> : <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.pen }} />}
      </View>
      <Txt size={22} lh={27} font="bold" color={read[s.id] ? c.soft : c.ink}>{s.headline}</Txt>
      <Txt size={16} lh={23} color={c.soft} numberOfLines={3}>{s.summary}</Txt>
    </Press>
  );
}
