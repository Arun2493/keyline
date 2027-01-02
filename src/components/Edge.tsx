import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

/** A line goes around every card and every page: in the colour of the theme. The classic one is red by night, and by day it is the blue of the logo. A card has round corners on top, and a page begins below the clock of the phone. */
export function Edge({ page }: { page?: boolean }) {
  const { c } = useTheme(), { top } = useSafeAreaInsets(), round = page ? 0 : 16;
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: page ? top : 0, bottom: 0, borderWidth: 3, borderColor: c.edge, borderTopLeftRadius: round, borderTopRightRadius: round }} />;
}
