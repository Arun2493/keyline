import React from 'react';
import { View } from 'react-native';
import { roomFor, tr } from '../lib/lang';
import { useTheme } from '../theme';
import { Icon, Press, tick, Txt } from './ui';

/** The height of the two bars around a page that is no story: the scores, the markets and what is good to know. */
export const PAGE_HEAD = 96, PAGE_FOOT = 62;

export const PageHead = ({ title, note, color }: { title: string; note: string; color: string }) => {
  const { k } = useTheme();
  return (
    <View style={{ height: PAGE_HEAD * k, backgroundColor: color, paddingHorizontal: 20, justifyContent: 'center' }}>
      {/* Indian scripts reach further down, and a single line is cut where its height ends. */}
      <Txt size={roomFor(tr(title)) > 1 ? 29 : 34} lh={38} font="extra" tight color="#000000" accessibilityRole="header" numberOfLines={1}>{title}</Txt>
      <Txt size={15} lh={21} font="medium" color="#000000" numberOfLines={1}>{note}</Txt>
    </View>
  );
};
/** One button with more of the same, and one that goes on with the stories. */
export const PageFoot = ({ more, onMore, onNext, note }: { more?: string; onMore?: () => void; onNext: () => void; note?: string }) => {
  const { c } = useTheme();
  return (
    <View style={{ height: PAGE_FOOT, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 17, borderTopWidth: 1, borderTopColor: c.line }}>
      <Press label="Next story" onPress={() => { tick(); onNext(); }} style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.ink, borderRadius: 8, height: 42, paddingLeft: 16, paddingRight: 11 }}>
        <Txt size={15} lh={20} font="bold" color={c.bg} numberOfLines={1} style={{ flexShrink: 1 }}>Next story</Txt>
        <Icon name="chevron-down" size={19} color={c.bg} weight={2.4} />
      </Press>
      {more && onMore ? (
        <Press label={more} onPress={() => { tick(); onMore(); }} style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, height: 46, paddingHorizontal: 6 }}>
          <Txt size={15} lh={20} font="bold" numberOfLines={1} style={{ flexShrink: 1 }}>{more}</Txt>
          <Icon name="chevron-right" size={19} weight={2.4} />
        </Press>
      ) : <Txt size={13.5} lh={18} color={c.soft} numberOfLines={2} style={{ flexShrink: 1, paddingRight: 3, textAlign: 'right' }}>{note ?? ''}</Txt>}
    </View>
  );
};
