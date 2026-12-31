import React from 'react';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { Icon, Press, tick } from './ui';

/** The way to saved stories, reminders and settings. It sits at the top right of every page. */
export function Me({ color }: { color?: string }) {
  const { c } = useTheme();
  const open = () => { tick(); const s = useStore.getState(); s.set({ tab: 'you', from: s.tab }); };
  return (
    <Press label="You: saved stories, reminders and settings" onPress={open} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="circle-user" size={25} color={color ?? c.ink} />
    </Press>
  );
}
