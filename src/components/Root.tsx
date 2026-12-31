import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

/** Everything that listens for swipes has to be inside this. */
export const Root = ({ children }: { children: React.ReactNode }) => <GestureHandlerRootView style={{ flex: 1 }}>{children}</GestureHandlerRootView>;
