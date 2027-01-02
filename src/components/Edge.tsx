import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

/** A line goes around every card and every page: red in dark mode, and the blue of the logo in light mode. A card has round corners on top, and a page begins below the clock of the phone. */
export function Edge({ page }: { page?: boolean }) {
  const { dark } = useTheme(), { top } = useSafeAreaInsets(), round = page ? 0 : 16;
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: page ? top : 0, bottom: 0, borderWidth: 3, borderColor: dark ? '#F0353B' : '#1B3BD6', borderTopLeftRadius: round, borderTopRightRadius: round }} />;
}
