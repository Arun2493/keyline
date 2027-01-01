import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { tongue } from '../lib/lang';
import { chartSymbol, Stock } from '../lib/stocks';
import { useTheme } from '../theme';
import { Txt } from './ui';

/** One row of the list, and the line under it that says who makes it. */
export const FRAME_ROW = 60, FRAME_FOOT = 34;
/** Without a connection the browser would show an error in the middle of the page. */
export const HAS_FRAME = typeof navigator === 'undefined' || navigator.onLine !== false;
const LOCALE: Record<string, string> = { zh: 'zh_CN', es: 'es', ar: 'ar_AE', fr: 'fr', pt: 'br', ru: 'ru', id: 'id', de: 'de_DE', ja: 'ja' };

/**
 * The prices of the moment from TradingView, which lets everybody show them like this. Its page stands in a closed frame:
 * it cannot see or change anything of Keyline, and learns only which companies the list has.
 */
export function StockFrame({ list }: { list: Stock[] }) {
  const { c, dark } = useTheme(), [ready, setReady] = useState(false), key = list.map((s) => s.symbol).join();
  const set = { colorTheme: dark ? 'dark' : 'light', dateRange: '1D', showChart: false, width: '100%', height: '100%', isTransparent: true, showSymbolLogo: true, tabs: [{ title: 'My stocks', symbols: list.map((s) => ({ s: chartSymbol(s.symbol), d: s.name })) }] };
  useEffect(() => setReady(false), [key, dark]);
  return (
    <View style={{ height: list.length * FRAME_ROW + FRAME_FOOT, marginHorizontal: -16 }}>
      {ready ? null : <View style={{ position: 'absolute', left: 16, right: 16, top: 0 }}>{list.map((s) => <View key={s.symbol} style={{ height: FRAME_ROW, justifyContent: 'center' }}><Txt asIs size={16} lh={22} font="bold" color={c.soft} numberOfLines={1}>{s.name}</Txt></View>)}</View>}
      <iframe key={`${key} ${dark}`} title="Live prices by TradingView" sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" loading="lazy" onLoad={() => setTimeout(() => setReady(true), 500)} tabIndex={-1}
        src={`https://www.tradingview-widget.com/embed-widget/market-overview/?locale=${LOCALE[tongue()] ?? 'en'}#${encodeURIComponent(JSON.stringify(set))}`}
        style={{ border: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none', colorScheme: 'light', opacity: ready ? 1 : 0 }} />
    </View>
  );
}
