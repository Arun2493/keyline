import React from 'react';
import { View } from 'react-native';
import { deckFor, type Minutes, useStore } from '../store';
import { useTheme } from '../theme';
import { Sheet } from './Sheet';
import { Icon, Press, tick, Txt } from './ui';

const TIMES: [Minutes | undefined, string][] = [[2, '2 minutes'], [5, '5 minutes'], [10, '10 minutes'], [undefined, 'All top stories']];

/** How long the news may take. `ink` is for a coloured page, which looks the same by day and by night. */
export function Times({ onPick, ink }: { onPick?: () => void; ink?: boolean }) {
  const { c } = useTheme(), s = useStore();
  return (
    <View role="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {TIMES.map(([m, name]) => {
        const on = s.minutes === m, n = s.edition ? deckFor({ picks: [] }, s.edition, { ...s, minutes: m }).length : 0, back = on ? (ink ? '#000000' : c.ink) : ink ? 'rgba(255,255,255,0.6)' : c.surface, fore = on ? (ink ? '#FFFFFF' : c.bg) : ink ? '#000000' : c.ink;
        return (
          <Press key={name} role="radio" selected={on} label={`${name}, ${n} stories`} hit={3} onPress={() => { tick(); s.set({ minutes: m, picks: [], visit: undefined, unread: false }); onPick?.(); }}
            style={{ width: '48%', flexGrow: 1, minHeight: 62, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: back }}>
            <View style={{ flex: 1 }}>
              <Txt size={17} lh={22} font="extra" tight color={fore}>{name}</Txt>
              {n ? <Txt size={13.5} lh={18} font="medium" color={fore}>{`${n} stories`}</Txt> : null}
            </View>
            {on ? <Icon name="check" size={18} weight={3} color={fore} /> : null}
          </Press>
        );
      })}
    </View>
  );
}

/** How much time do you have? The top stories then end when that time is over. */
export function TimeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c } = useTheme();
  return (
    <Sheet open={open} onClose={onClose} title="How much time do you have?">
      <Txt size={16} lh={23} color={c.soft} style={{ paddingBottom: 14 }}>The most important stories that you have not read come first.</Txt>
      {open ? <Times onPick={onClose} /> : null}
    </Sheet>
  );
}
