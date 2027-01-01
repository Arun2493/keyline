import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBack } from '../lib/back';
import { tr } from '../lib/lang';
import { useTheme } from '../theme';
import { along, Icon, Press, Txt } from './ui';

export const MAX_WIDTH = 460;
/** A phone that lies on its side, or a very low window. Then the pages stand in a list at the side, and the news gets their room. */
export function useLow() { const { width, height } = useWindowDimensions(); return height < 480 && width > height + 120; }

/** The width inside a sheet. The scroll bar of a computer takes some of it, so the real width is measured. */
export function useRoom(): [number, (e: LayoutChangeEvent) => void] {
  const [real, setReal] = useState(0);
  const full = Math.min(useWindowDimensions().width, MAX_WIDTH) - 40;
  return [real ? Math.min(real, full) : full, (e) => setReal(Math.floor(e.nativeEvent.layout.width))];
}

/** A panel that slides up. Drag the top down, tap outside or press back to close it. */
export function Sheet({ open, onClose, title, children, tall, footer }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; tall?: boolean; footer?: React.ReactNode }) {
  const { c } = useTheme();
  const { height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const [shown, setShown] = useState(open);
  const y = useRef(new Animated.Value(height)).current;
  const close = useRef(onClose);
  close.current = onClose;
  useBack(open, onClose);
  useEffect(() => {
    if (open) {
      setShown(true);
      y.setValue(height);
      Animated.timing(y, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
    } else if (shown) {
      Animated.timing(y, { toValue: height, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start(() => setShown(false));
    }
  }, [open]);
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 90 || g.vy > 0.8) close.current();
        else Animated.spring(y, { toValue: 0, useNativeDriver: Platform.OS !== 'web', bounciness: 0 }).start();
      },
    }),
  ).current;
  // In a browser the window itself needs the name, so that a screen reader can say where it is now.
  const box = useRef<React.ComponentRef<typeof Animated.View>>(null);
  useEffect(() => { if (shown && Platform.OS === 'web') (box.current as unknown as HTMLElement | null)?.closest?.('[aria-modal]')?.setAttribute('aria-label', tr(title)); }, [shown, title]);
  if (!shown) return null;
  return (
    <Modal transparent visible onRequestClose={onClose} statusBarTranslucent animationType="none">
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim, opacity: y.interpolate({ inputRange: [0, height], outputRange: [1, 0] }) }]}>
          <Pressable accessible={false} focusable={false} importantForAccessibility="no" style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View
          ref={box}
          accessibilityViewIsModal
          style={{ width: '100%', maxWidth: MAX_WIDTH, maxHeight: height * 0.9, height: tall ? height * 0.9 : undefined, backgroundColor: c.bg, borderTopLeftRadius: 18, borderTopRightRadius: 18, transform: [{ translateY: y }], overflow: 'hidden' }}
        >
          <View {...pan.panHandlers} style={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Txt size={22} lh={27} font="extra" tight style={{ flex: 1 }} accessibilityRole="header">{title}</Txt>
            <Press label="Close" onPress={onClose} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="x" size={20} />
            </Press>
          </View>
          <ScrollView contentContainerStyle={[{ paddingHorizontal: 20, paddingBottom: footer ? 20 : inset.bottom + 28 }, along()]} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: inset.bottom + 14, borderTopWidth: 1, borderTopColor: c.line }}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}
