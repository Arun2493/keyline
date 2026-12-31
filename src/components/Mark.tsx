import React from 'react';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

const K = 'M61 0V-703.1H261.2V-445.8L508.3 -703.1H746.6L494.1 -443.8L774.9 0H548.3L360.8 -311L261.2 -207.5V0Z';
const LINE = 'M-205 528H1229V693H-205Z';
/** The app's own icon, drawn at any size. */
export function Mark({ size, radius = size * 0.22 }: { size: number; radius?: number }) {
  const place = 'translate(119.5 842) scale(0.93870)';
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessible={false}>
      <Defs>
        <ClipPath id="tile"><Rect width={1024} height={1024} rx={(radius / size) * 1024} /></ClipPath>
        <ClipPath id="line"><Path d={LINE} transform="rotate(-4 512 512)" /></ClipPath>
      </Defs>
      <G clipPath="url(#tile)">
        <Rect width={1024} height={1024} fill="#1B3BD6" />
        <Path d={LINE} transform="rotate(-4 512 512)" fill="#FFE84D" />
        <Path d={K} transform={place} fill="#FFFFFF" />
        <G clipPath="url(#line)"><Path d={K} transform={place} fill="#000000" /></G>
      </G>
    </Svg>
  );
}
