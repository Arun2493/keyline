import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

/** In dark mode a red line goes around every card and every page. A card has round corners on top, and a page begins below the clock of the phone. */
export function Edge({ page }: { page?: boolean }) {
  const { dark } = useTheme(), { top } = useSafeAreaInsets(), round = page ? 0 : 16;
  return dark ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: page ? top : 0, bottom: 0, borderWidth: 3, borderColor: '#F0353B', borderTopLeftRadius: round, borderTopRightRadius: round }} /> : null;
}
