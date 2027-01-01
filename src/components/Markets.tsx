import React, { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { allOf } from '../lib/all';
import { said, tongue, tr } from '../lib/lang';
import { dayOf } from '../lib/scores';
import { flag } from '../lib/sections';
import { chartPage, findStocks, isSymbol, speaksOf, Stock, stockOf, stockPage } from '../lib/stocks';
import { homeOf, phoneLand, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Quote } from '../types';
import { PAGE_FOOT, PAGE_HEAD, PageFoot, PageHead } from './Page';
import { Sheet } from './Sheet';
import { FRAME_FOOT, FRAME_ROW, HAS_FRAME, StockFrame } from './StockFrame';
import { ACROSS, along, Icon, Line1, Press, Row, Swatch, tick, Txt, typing } from './ui';

const ROW = 46, HEAD = 40;
const TITLE: Record<Quote['kind'], string> = { index: 'Stock markets', goods: 'Oil, gold and Bitcoin', money: 'One US dollar in other money' };
const LIVE = [
  { name: 'Yahoo Finance', note: 'Prices and charts of the moment', url: 'https://finance.yahoo.com/markets/' },
  { name: 'Google Finance', note: 'Prices and charts of the moment', url: 'https://www.google.com/finance/' },
  { name: 'TradingView', note: 'Large charts for stocks and money', url: 'https://www.tradingview.com/markets/' },
];
/** Green and red never stand alone. The arrow and the sign say the same. */
const useWay = () => { const { dark } = useTheme(); return dark ? { up: '#74DE94', down: '#FF9A92' } : { up: '#1A7A38', down: '#C0241D' }; };

/** Numbers look as on the rest of the phone, and in another language as that language writes them. */
const locale = () => (tongue() === 'en' ? undefined : `${tongue()}-u-nu-latn`);
const digits = (n: number, kind: Quote['kind']) => (kind === 'money' ? (n >= 100 ? 1 : n >= 10 ? 2 : 3) : n >= 1000 ? 0 : 2);
const figure = (q: Quote) => { const n = q.value!, d = digits(n, q.kind); let t: string; try { t = n.toLocaleString(locale(), { minimumFractionDigits: d, maximumFractionDigits: d }); } catch { t = n.toFixed(d); } return `${q.unit === '$' ? '$' : ''}${t}`; };
const change = (n: number) => { const t = Math.abs(n).toFixed(Math.abs(n) < 10 ? 1 : 0); return `${+t === 0 ? '' : n > 0 ? '+' : '−'}${t}%`; };

function Change({ pct }: { pct?: number }) {
  const way = useWay(), { c, k } = useTheme();
  if (pct === undefined) return <View style={{ width: 84 * k }} />;
  const flat = Math.abs(pct) < 0.05, color = flat ? c.soft : pct > 0 ? way.up : way.down;
  return (
    <View style={{ width: 84 * k, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 5 }}>
      {flat ? null : <Icon name={pct > 0 ? 'trending-up' : 'trending-down'} size={16 * k} color={color} weight={2.6} />}
      <Txt asIs size={17} lh={22} font="bold" color={color}>{change(pct)}</Txt>
    </View>
  );
}
/** The last three months in one small line. */
function Spark({ line, color }: { line: number[]; color: string }) {
  const W = 56, H = 20, low = Math.min(...line), high = Math.max(...line), y = (n: number) => 2 + (H - 4) * (1 - (n - low) / (high - low || 1));
  return <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}><Path d={line.map((n, i) => `${i ? 'L' : 'M'}${((i / (line.length - 1)) * (W - 2) + 1).toFixed(1)} ${y(n).toFixed(1)}`).join('')} stroke={color} strokeWidth={1.8} fill="none" strokeLinejoin="round" strokeLinecap="round" /></Svg>;
}
function Line({ q, last }: { q: Quote; last?: boolean }) {
  const { c, k } = useTheme();
  return (
    <Press href={q.url} hit={0} label={said(`${tr(q.name)}${q.value === undefined ? '' : ` ${figure(q)}`}${q.pct === undefined ? '' : `, ${change(q.pct)}`}`, `Read it at ${q.by}`)} style={{ height: ROW * k, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      {q.land && q.land !== 'EU' ? <Txt asIs size={17} lh={22}>{flag(q.land)}</Txt> : null}
      <Txt size={17} lh={22} font="bold" numberOfLines={1} style={{ flex: 1 }}>{q.name}</Txt>
      {q.line && q.line.length > 8 ? <Spark line={q.line} color={c.soft} /> : null}
      {q.value === undefined ? null : <Txt asIs size={16} lh={22} color={c.soft}>{figure(q)}</Txt>}
      <Change pct={q.pct} />
    </Press>
  );
}
/** The markets of the reader's own country come first, and the same for its money. */
function useQuotes() {
  const all = useStore((s) => s.edition?.markets), land = useStore((s) => homeOf(s)?.country) ?? phoneLand();
  return useMemo(() => {
    const coin: Record<string, string> = { IN: 'inr', GB: 'gbp', JP: 'jpy', CN: 'cny', CA: 'cad', AU: 'aud', CH: 'chf', BR: 'brl', MX: 'mxn', KR: 'krw', SG: 'sgd', HK: 'hkd', ID: 'idr', MY: 'myr', PH: 'php', TH: 'thb', TR: 'try', ZA: 'zar', PL: 'pln', SE: 'sek', NO: 'nok', DK: 'dkk', NZ: 'nzd' };
    const own = (q: Quote) => (q.kind === 'index' ? q.land === land : q.key === coin[land ?? '']);
    const of = (kind: Quote['kind']) => (all ?? []).filter((q) => q.kind === kind && !(kind === 'money' && land === 'US' && q.key === 'usd')).sort((a, b) => Number(own(b)) - Number(own(a)));
    return { index: of('index'), goods: of('goods'), money: of('money') };
  }, [all, land]);
}
const Part = ({ kind, list, day }: { kind: Quote['kind']; list: Quote[]; day?: string }) => {
  const { c, k } = useTheme();
  return list.length ? (
    <View>
      <View style={{ height: HEAD * k, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, paddingBottom: 3 }}>
        <View style={{ flexShrink: 1 }}><Swatch color={MARKER.business} size={14}>{TITLE[kind]}</Swatch></View>
        {day ? <Txt size={13.5} lh={20} color={c.soft}>{day}</Txt> : null}
      </View>
      {list.map((q, i) => <Line key={q.key} q={q} last={i === list.length - 1} />)}
    </View>
  ) : null;
};
const newest = (list: Quote[]) => (list.length ? dayOf(new Date(Math.max(...list.map((q) => Date.parse(q.at)))).toISOString()) : undefined);

/** The reader's own companies. In the browser with the price of the moment, and everywhere a tap opens the chart. */
function MyPrices({ list }: { list: Stock[] }) {
  const { c } = useTheme();
  if (!HAS_FRAME) return (
    <View>
      {list.map((s, i) => (
        <Press key={s.symbol} href={stockPage(s.symbol)} hit={0} label={`${s.name}. Price and chart at Yahoo Finance`} style={{ height: FRAME_ROW, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: i < list.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
          <View style={{ flex: 1 }}>
            <Txt asIs size={17} lh={22} font="bold" numberOfLines={1}>{s.name}</Txt>
            {s.name === s.symbol ? null : <Txt asIs size={13.5} lh={18} color={c.soft}>{s.symbol}</Txt>}
          </View>
          <Txt size={15} lh={20} font="bold" color={c.pen}>Price and chart</Txt>
          <Icon name="external-link" size={17} color={c.pen} />
        </Press>
      ))}
    </View>
  );
  return (
    <View style={ACROSS}>
      <StockFrame list={list} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>{list.map((s) => <Press key={s.symbol} href={chartPage(s.symbol)} hit={0} label={`${s.name}. Price and chart`} style={{ height: FRAME_ROW }}><View /></Press>)}</View>
    </View>
  );
}
/** As high as the list above. */
const mineHeight = (n: number) => n * FRAME_ROW + (HAS_FRAME ? FRAME_FOOT : 0);

/** The first page of the Business section. What the reader added stands at the top, in front of the large markets. */
export function MarketsCard({ height, onNext }: { height: number; onNext: () => void }) {
  const { c, k } = useTheme(), q = useQuotes(), mine = useStore((s) => s.stocks), [open, setOpen] = useState(false);
  const show = () => { tick(); setOpen(true); }, room = height - PAGE_FOOT - PAGE_HEAD * k - 8, head = HEAD * k, row = ROW * k;
  const n = mine.length ? Math.max(1, Math.min(mine.length, Math.floor((room - head - mineHeight(0) - head - 2 * row) / FRAME_ROW))) : 0;
  const rest = room - (n ? head + mineHeight(n) : 56 * k), both = Math.floor((rest - 2 * head) / row);
  // Two thirds of the room for the stock markets, the rest for oil and gold.
  const goods = both > 5 ? q.goods.slice(0, Math.min(3, both - 4)) : [], index = q.index.slice(0, goods.length ? both - goods.length : Math.max(0, Math.floor((rest - head) / row)));
  const spare = Math.floor((rest - (1 + Number(goods.length > 0)) * head - (goods.length + index.length) * row - head) / row), money = spare > 0 ? q.money.slice(0, Math.min(3, spare)) : [];
  return (
    <View style={{ height, backgroundColor: c.bg }}>
      <PageHead title="Markets" note={n ? 'Your stocks first, then the large markets' : 'The last day of trading, from the reports'} color={MARKER.business} />
      <View style={[{ flex: 1, paddingHorizontal: 20, overflow: 'hidden' }, along()]}>
        {n ? (
          <View>
            <View style={{ height: head, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, paddingBottom: 3 }}>
              <View style={{ flexShrink: 1 }}><Swatch color={MARKER.business} size={14}>My stocks</Swatch></View>
              <Press label={n < mine.length ? `All ${mine.length}` : 'Add a company'} onPress={show} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Txt size={15} lh={20} font="bold" color={c.pen}>{n < mine.length ? `All ${mine.length}` : 'Add'}</Txt>
                <Icon name={n < mine.length ? 'chevron-right' : 'plus'} size={18} color={c.pen} weight={2.6} />
              </Press>
            </View>
            <MyPrices list={mine.slice(0, n).map(stockOf)} />
          </View>
        ) : (
          <Press label="My stocks" onPress={show} style={{ height: 56 * k, borderBottomWidth: 1, borderBottomColor: c.line, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name="chart-line" size={21} color={c.pen} />
            <Txt size={17} lh={22} font="bold" color={c.pen} style={{ flex: 1 }}>Add my stocks</Txt>
            <Icon name="plus" size={20} color={c.pen} weight={2.4} />
          </Press>
        )}
        <Part kind="index" list={index} day={newest(index)} />
        <Part kind="goods" list={goods} />
        <Part kind="money" list={money} />
      </View>
      <PageFoot more="All markets" onMore={() => setOpen(true)} onNext={onNext} />
      <Markets open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

/** The newest story here about each of the reader's own companies. */
function MyNews({ list }: { list: Stock[] }) {
  const { c } = useTheme(), st = useStore(), key = list.map((s) => s.symbol).join();
  const found = useMemo(() => { const all = allOf(st.edition), seen = new Set<string>(); return list.flatMap((s) => { const x = all.find((y) => !seen.has(y.id) && speaksOf(s, `${y.headline}. ${y.summary}`)); if (x) seen.add(x.id); return x ? [{ s, x }] : []; }); }, [st.edition, key]);
  if (!found.length) return null;
  return (
    <View style={{ paddingTop: 16 }}>
      <Txt size={19} lh={25} font="extra" tight accessibilityRole="header">News about your stocks</Txt>
      {found.map(({ s, x }) => (
        <Press key={s.symbol} label={x.headline} onPress={() => { tick(); st.set({ tab: 'today', visit: undefined, unread: false, jump: x.id }); }} style={{ borderBottomWidth: 1, borderBottomColor: c.line, paddingVertical: 10 }}>
          <Txt asIs size={14} lh={19} font="bold" color={c.pen}>{s.name}</Txt>
          <Txt size={17} lh={23} font="medium" numberOfLines={3}>{x.headline}</Txt>
        </Press>
      ))}
    </View>
  );
}

/** Every number there is, and the reader's own companies. */
export function Markets({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c, sz } = useTheme(), q = useQuotes(), s = useStore(), [word, setWord] = useState(''), [edit, setEdit] = useState(false), mine = s.stocks.map(stockOf);
  const found = findStocks(word), typed = word.trim().toUpperCase(), own = isSymbol(typed) && !found.some((x) => x.symbol === typed) && typed.length > 1;
  const add = (symbol: string) => { tick(); setWord(''); if (!s.stocks.includes(symbol)) s.set({ stocks: [...s.stocks, symbol].slice(0, 30) }); };
  return (
    <Sheet open={open} onClose={onClose} title="Markets" tall>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingBottom: 8 }}>
        <Txt size={22} lh={28} font="extra" tight accessibilityRole="header" style={{ flexShrink: 1 }}>My stocks</Txt>
        {mine.length ? <Press label={edit ? 'Done' : 'Edit'} onPress={() => { tick(); setEdit(!edit); }} style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 4 }}><Txt size={16} lh={21} font="bold" color={c.pen}>{edit ? 'Done' : 'Edit'}</Txt></Press> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 10, paddingHorizontal: 14, height: 52 }}>
        <Icon name="search" size={20} color={c.soft} />
        <TextInput value={word} onChangeText={setWord} onSubmitEditing={() => { const first = found[0]?.symbol ?? (own ? typed : undefined); if (first) add(first); }} placeholder={tr('Company or symbol')} placeholderTextColor={c.soft} autoCapitalize="none" autoCorrect={false} accessibilityLabel={tr('Company or symbol')}
          style={{ flex: 1, minWidth: 0, height: 52, ...typing(), fontSize: sz(17), color: c.ink, outlineStyle: 'none' } as object} />
        {word ? <Press label="Clear" onPress={() => setWord('')}><Icon name="x" size={20} color={c.soft} /></Press> : null}
      </View>
      {[...found, ...(own ? [stockOf(typed)] : [])].map((x) => {
        const has = s.stocks.includes(x.symbol);
        return (
          <Press key={x.symbol} label={`Add ${x.name}`} selected={has} onPress={() => add(x.symbol)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderBottomWidth: 1, borderBottomColor: c.line }}>
            <Txt asIs size={17} lh={22} font="medium" numberOfLines={1} style={{ flex: 1 }}>{x.also ? `${x.name}, ${x.also}` : x.name}</Txt>
            <Txt asIs size={14} lh={19} color={c.soft}>{x.symbol}</Txt>
            <Icon name={has ? 'check' : 'plus'} size={19} color={c.pen} weight={2.6} />
          </Press>
        );
      })}
      {edit && mine.length ? mine.map((x) => (
        <View key={x.symbol} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderBottomWidth: 1, borderBottomColor: c.line }}>
          <Txt asIs size={17} lh={22} font="bold" numberOfLines={1} style={{ flex: 1 }}>{x.name}</Txt>
          <Txt asIs size={14} lh={19} color={c.soft}>{x.symbol}</Txt>
          <Press label={`Remove ${x.name}`} onPress={() => { tick(); s.set({ stocks: s.stocks.filter((y) => y !== x.symbol) }); }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={20} color={c.ink} weight={2.4} /></Press>
        </View>
      )) : null}
      {!edit && mine.length && open ? <View style={{ paddingTop: 6 }}><MyPrices list={mine} /></View> : null}
      {mine.length || word ? null : <Txt size={15} lh={21} color={c.soft} style={{ paddingTop: 10 }}>Add the companies you follow. They stand at the top of this page with their prices, and you see the news about them.</Txt>}
      <MyNews list={mine} />
      {(['index', 'goods', 'money'] as const).map((kind) => <View key={kind} style={{ paddingTop: 12 }}><Part kind={kind} list={q[kind]} day={newest(q[kind])} /></View>)}
      <Txt size={22} lh={28} font="extra" tight accessibilityRole="header" style={{ paddingTop: 22, paddingBottom: 2 }}>Live prices</Txt>
      {LIVE.map((l, i) => <View key={l.name}>{i ? <Line1 /> : null}<Row icon="chart-line" title={l.name} note={l.note} href={l.url} /></View>)}
      <Txt size={14} lh={20} color={c.soft} style={{ paddingTop: 14 }}>These numbers are not live. Keyline takes them from market reports, and a tap opens the report. The exchange rates come from the European Central Bank, once a day. This is no advice to buy or sell.</Txt>
      {HAS_FRAME && mine.length ? <Txt size={14} lh={20} color={c.soft} style={{ paddingTop: 6 }}>The prices of your own stocks come from TradingView, some of them 15 minutes late.</Txt> : null}
    </Sheet>
  );
}
