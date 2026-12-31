import React, { useState } from 'react';
import { View } from 'react-native';

/** Holds a panel to its height. Sizes are worked out before drawing, so this only steps in on very small phones with very large text. */
export function Shrink({ height, children }: { height: number; children: React.ReactNode }) {
  const [tall, setTall] = useState(0);
  const scale = tall > height + 1 ? height / tall : 1;
  return (
    <View style={{ height, overflow: 'hidden' }}>
      <View onLayout={(e) => setTall(e.nativeEvent.layout.height)} style={{ minHeight: height, transformOrigin: 'top', transform: scale < 1 ? [{ scale }] : undefined }}>{children}</View>
    </View>
  );
}
