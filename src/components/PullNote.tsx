import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Icon, Txt } from './ui';

/** The line above the first story while you pull it down. */
export function PullNote({ state }: { state: 'idle' | 'pull' | 'go' | 'busy' }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={state === 'go' ? 'arrow-up' : 'rotate-ccw'} size={17} color={c.soft} weight={2.4} />
      <Txt size={15} lh={20} font="bold" color={c.soft}>{state === 'busy' ? 'Looking for new stories' : state === 'go' ? 'Let go for new stories' : 'Pull down for new stories'}</Txt>
    </View>
  );
}
