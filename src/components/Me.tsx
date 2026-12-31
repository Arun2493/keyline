import React from 'react';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { Icon, Press, tick } from './ui';

/** White or dark with one tap. Under You there is also "Same as phone". */
export function Shade({ color, back }: { color?: string; back?: string }) {
  const { c, dark } = useTheme();
  return (
    <Press label={dark ? 'Change to white' : 'Change to dark'} onPress={() => { tick(); useStore.getState().setSettings({ theme: dark ? 'light' : 'dark' }); }}
      style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: back }}>
      <Icon name={dark ? 'sun' : 'moon'} size={23} color={color ?? c.ink} />
    </Press>
  );
}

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
