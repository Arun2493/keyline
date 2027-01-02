import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { loadAsync, useFonts } from 'expo-font';
import { SchibstedGrotesk_400Regular } from '@expo-google-fonts/schibsted-grotesk/400Regular';
import { SchibstedGrotesk_500Medium } from '@expo-google-fonts/schibsted-grotesk/500Medium';
import { SchibstedGrotesk_600SemiBold } from '@expo-google-fonts/schibsted-grotesk/600SemiBold';
import { SchibstedGrotesk_700Bold } from '@expo-google-fonts/schibsted-grotesk/700Bold';
import { SchibstedGrotesk_800ExtraBold } from '@expo-google-fonts/schibsted-grotesk/800ExtraBold';
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium';
import { Edge } from './src/components/Edge';
import { First } from './src/components/First';
import { Reel } from './src/components/Reel';
import { Pop, Rise } from './src/components/Rise';
import { RadioBar } from './src/components/Radio';
import { Root } from './src/components/Root';
import { PhotoView } from './src/components/PhotoView';
import { Safe } from './src/components/Safe';
import { MAX_WIDTH, useLow } from './src/components/Sheet';
import { Mark, Word, wordWide } from './src/components/Mark';
import { StorySheet } from './src/components/StorySheet';
import { Icon, IconName, Press, tick, Txt } from './src/components/ui';
import { APP_NAME, CHECK_EVERY_MIN } from './src/config';
import { startHourly } from './src/lib/background';
import { allOf, storyOf } from './src/lib/all';
import { onBack, onceOnline, useQuiet } from './src/lib/back';
import { withToday } from './src/lib/days';
import { flush } from './src/lib/disk';
import { isCountry } from './src/lib/geo';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from './src/lib/move';
import { refresh } from './src/lib/edition';
import { textWidth } from './src/lib/fit';
import { sharedGame, sharedStory } from './src/lib/entry';
import { hello } from './src/lib/hello';
import { newest } from './src/lib/newest';
import { hold } from './src/lib/pure';
import { Game } from './src/components/Game';
import { refreshNear } from './src/lib/near';
import { pause, usePlayer } from './src/lib/listen';
import { bigNews, listenForTaps, plan, trackNews } from './src/lib/reminders';
import { tongue, tongueOf } from './src/lib/lang';
import { speakUp, wanted } from './src/lib/tongue';
import { refreshWeather } from './src/lib/weather';
import { followMe } from './src/lib/where';
import { Recap } from './src/screens/Recap';
import { Today } from './src/screens/Today';
import { Views } from './src/screens/Views';
import { World } from './src/screens/World';
import { You } from './src/screens/You';
import { Tab, useStore } from './src/store';
import { MARKER, useTheme } from './src/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});

const TABS: { key: Tab; name: string; icon: IconName }[] = [
  { key: 'today', name: 'Today', icon: 'newspaper' },
  { key: 'views', name: 'Editorials', icon: 'feather' },
  { key: 'world', name: 'World', icon: 'globe' },
  { key: 'recap', name: 'Recap', icon: 'history' },
];

export default function App() {
  const [fonts, failed] = useFonts({
    SchibstedGrotesk_400Regular, SchibstedGrotesk_500Medium, SchibstedGrotesk_600SemiBold, SchibstedGrotesk_700Bold, SchibstedGrotesk_800ExtraBold,
  });
  const ready = fonts || !!failed;
  // Only the editorials have letters with feet. They come a moment later, so the news is there sooner.
  useEffect(() => { if (!ready) return; void SplashScreen.hideAsync().catch(() => {}); void loadAsync({ Newsreader_400Regular, Newsreader_500Medium }).catch(() => {}); }, [ready]);
  if (!ready) return null;
  return (
    <Root>
      <SafeAreaProvider>
        <Safe what="app"><Shell /></Safe>
      </SafeAreaProvider>
    </Root>
  );
}

function Shell() {
  const { c, dark } = useTheme();
  const { width } = useWindowDimensions();
  const tab = useStore((s) => s.tab);
  const reel = useStore((s) => s.reel), playing = useStore((s) => !!s.playing);
  const wide = width > MAX_WIDTH, low = useLow();
  // Somebody new answers three questions first. A story or a game that a friend sent opens at once, and the questions wait for the next time.
  const asks = useStore((s) => !s.begun && !s.greets && !!s.edition) && !sharedStory() && !sharedGame();

  // New edition when the app opens, when it comes back, and while it stays open.
  useEffect(() => {
    const update = async () => { useStore.getState().wake(); await followMe(); await Promise.allSettled([refresh().then(async () => { await speakUp(); await bigNews(useStore.getState().edition?.big); await trackNews(); }), refreshWeather(), refreshNear()]); await plan(); };
    const shared = sharedStory();
    // A story that somebody sent opens in any language.
    if (shared) hold(shared);
    void speakUp();
    void update();
    if (sharedGame()) void refresh().then(() => useStore.getState().set({ playing: true }));
    if (shared) void refresh().then(() => {
      const s = useStore.getState();
      if (storyOf(s.edition, shared)) s.set({ tab: 'today', visit: undefined, unread: false, jump: shared });
      else s.say('That story is not in the news of today any more.');
    });
    void startHourly();
    const stopTaps = listenForTaps();
    const timer = setInterval(update, CHECK_EVERY_MIN * 60000);
    // When the internet was gone, the news comes by itself as soon as it is back.
    let wait = 4, next = 0;
    const again = setInterval(() => {
      const { load } = useStore.getState(), at = Date.now();
      if (load !== 'empty' && load !== 'offline') { wait = 4; next = 0; return; }
      if (!next) { next = at + wait * 1000; return; }
      if (at < next || AppState.currentState === 'background') return;
      wait = Math.min(60, wait * 2);
      next = at + wait * 1000;
      void refresh();
    }, 1000);
    const unplug = onceOnline(() => { const { load } = useStore.getState(); if (load === 'empty' || load === 'offline') void update(); });
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') void update(); else if (st === 'background') { void flush(); void plan(); } });
    return () => { clearInterval(timer); clearInterval(again); unplug(); sub.remove(); stopTaps(); };
  }, []);
  // The back button goes one step back: out of the film or the game, to the first page, to the top stories.
  useEffect(() => onBack({
    open: () => { const s = useStore.getState(); return !!(s.photo || s.reel || s.playing || s.tab !== 'today' || s.visit || s.unread); },
    back: () => {
      const s = useStore.getState();
      if (s.photo) s.set({ photo: undefined });
      else if (s.reel) s.set({ reel: undefined, reelAt: undefined });
      else if (s.playing) s.set({ playing: false });
      else if (s.tab !== 'today') s.set({ tab: s.tab === 'you' ? s.from ?? 'today' : 'today' });
      else s.set({ visit: undefined, unread: false });
    },
  }, (tell) => useStore.subscribe(tell)), []);
  const covered = !!reel || playing || asks, below = useQuiet(covered), bar = useQuiet(covered);
  // Two voices at once help nobody: a film tells its story in words as well.
  useEffect(() => { if (reel) pause(); }, [!!reel]);

  return (
    <View style={{ flex: 1, backgroundColor: wide ? c.surface : c.bg, alignItems: 'center' }}>
      <StatusBar style={dark || reel ? 'light' : 'dark'} />
      <View style={{ flex: 1, width: '100%', maxWidth: MAX_WIDTH + (low ? RAIL : 0), flexDirection: low ? 'row-reverse' : 'column' }}>
      <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
        <View ref={below} role="main" style={{ flex: 1 }} aria-hidden={covered || undefined}>
          <View style={{ flex: 1 }}>
            {/* Today stays alive so you come back to the same story. */}
            <View style={[StyleSheet.absoluteFill, tab !== 'today' && { display: 'none' }]}><Safe what="page"><Today visible={tab === 'today' && !asks} /></Safe></View>
            {tab === 'today' ? null : <Safe key={tab} what="page">{tab === 'views' ? <Views visible /> : tab === 'world' ? <World /> : tab === 'recap' ? <Recap /> : <You />}</Safe>}
            {tab === 'world' || tab === 'recap' || tab === 'you' ? <Edge page /> : null}
          </View>
          <Safe what="extra"><RadioBar /></Safe>
        </View>
        {low ? null : <View ref={bar} role="navigation" aria-hidden={covered || undefined}><TabBar /></View>}
        <Safe what="extra"><Game /></Safe>
        {reel ? <Safe key={reel} what="extra"><Reel kind={reel} /></Safe> : null}
        {asks ? <Safe what="extra"><First /></Safe> : null}
        <Alert />
        <Toast />
      </View>
        {low ? <View ref={bar} role="navigation" aria-hidden={covered || undefined} style={{ width: RAIL }}><TabBar side /></View> : null}
      </View>
      <Safe what="extra"><StorySheet /></Safe>
      <Safe what="extra"><PhotoView /></Safe>
      <Start />
    </View>
  );
}

/** How long the greeting stays, after how long away it comes again, and after how long the web page looks for a newer app. */
const GREET = 1900, AWAY = 30 * 60000, BREAK = 5 * 60000;
/** "Welcome", when the app opens and when somebody comes back later. Who reads in another language sees this page until its words are there, and not a page in English first. */
function Start() {
  useStore((s) => s.settings.lang);
  const now = useStore((s) => s.tongue), [kept, setKept] = useState(useStore.persist.hasHydrated()), [over, setOver] = useState(false), [shown, setShown] = useState(!sharedStory() && !sharedGame());
  const want = kept ? wanted() : undefined, still = useReducedMotion(), see = useSharedValue(1), tall = useWindowDimensions().height + 40;
  useEffect(() => useStore.persist.onFinishHydration(() => setKept(true)), []);
  // Without a good connection English is better than waiting.
  useEffect(() => { const t = setTimeout(() => setOver(true), 7000); return () => clearTimeout(t); }, []);
  useEffect(() => { if (want) void speakUp().finally(() => setOver(true)); }, [want]);
  useEffect(() => {
    let left = 0;
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') { if (!left) { left = Date.now(); useStore.getState().set({ seenAt: left }); } }
      else {
        const away = left ? Date.now() - left : 0;
        left = 0;
        if (useStore.getState().reel || usePlayer.getState().on) return;
        if (away > AWAY) setShown(true);
        if (away > BREAK) void newest();
      }
    });
    return () => sub.remove();
  }, []);
  const ready = kept && (over || !want || now.split(' ')[0] === want);
  useEffect(() => {
    if (!shown || !ready) return;
    see.value = 1;
    if (useStore.getState().settings.hello && !usePlayer.getState().on) hello(tongue() === 'en');
    const fade = setTimeout(() => { if (!still) see.value = withTiming(0, { duration: 420, easing: Easing.inOut(Easing.quad) }); }, GREET), gone = setTimeout(() => setShown(false), GREET + (still ? 0 : 430));
    return () => { clearTimeout(fade); clearTimeout(gone); };
  }, [shown, ready, still]);
  // It goes up like a curtain.
  const look = useAnimatedStyle(() => ({ transform: [{ translateY: -(1 - see.value) * tall }] })), covers = shown || !ready;
  useEffect(() => { useStore.getState().set({ greets: covers }); }, [covers]);
  // Who was here before sees how much is new since then. Until the newest edition is there, that line waits a moment.
  const [last, setLast] = useState<number>(), [late, setLate] = useState(false);
  useEffect(() => {
    if (!kept || !shown) return;
    const s = useStore.getState(), at = Date.now();
    setLast(s.seenAt);
    setLate(false);
    s.set({ seenAt: at, days: withToday(s.days, at) });
    const t = setTimeout(() => setLate(true), 1000);
    return () => clearTimeout(t);
  }, [kept, shown]);
  const edition = useStore((s) => s.edition), today = useMemo(() => {
    const l = allOf(edition), fresh = last ? l.filter((x) => Date.parse(x.publishedAt) > last).length : 0;
    if (last && fresh > 2) return `${fresh} new stories since your last visit.`;
    if (last && !late && Date.parse(edition?.generatedAt ?? '') < Date.now() - 2 * 36e5) return ' ';
    return l.length > 20 ? `${l.length} stories from ${new Set(l.flatMap((x) => x.countries).filter(isCountry)).size} countries.` : ' ';
  }, [edition, now, last, late]);
  if (ready && !shown) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#1B3BD6' }, look]}>
      <Press hit={0} label={ready ? 'Welcome' : APP_NAME} onPress={() => { if (ready) setShown(false); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 24 }}>
        <Logo on={ready} />
        <Name on={ready} />
        <Rise key={ready ? 'hello' : 'wait'} on={ready} after={560} by={16} style={{ alignItems: 'center', gap: 6, minHeight: 84 }}>
          <Txt size={38} lh={46} font="extra" tight color="#FFFFFF" style={{ textAlign: 'center' }}>{ready ? 'Welcome' : ' '}</Txt>
          <Txt size={17} lh={25} font="medium" color="#D5DCFF" style={{ textAlign: 'center' }}>{ready ? today : ' '}</Txt>
        </Rise>
        {ready ? null : <Txt asIs size={19} lh={28} font="medium" color="#FFFFFF" style={{ position: 'absolute', bottom: '22%' }}>{(want && tongueOf(want)?.own) || ' '}</Txt>}
      </Press>
    </Animated.View>
  );
}
/** The logo comes forward, and the highlighter draws its line under the K. */
function Logo({ on }: { on: boolean }) {
  const size = 116, still = useReducedMotion(), to = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (on && !still) to.value = withDelay(160, withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) })); }, [on, still]);
  const swipe = useAnimatedStyle(() => ({ width: size * to.value }));
  return (
    <Pop from={0.8} style={{ width: size, height: size, direction: 'ltr' }}>
      <Mark size={size} bare />
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' }, swipe]}><View style={{ width: size }}><Mark size={size} /></View></Animated.View>
    </Pop>
  );
}
/** The name of the app. The highlighter goes over its second half while the notes play. */
function Name({ on }: { on: boolean }) {
  const size = 46, wide = wordWide(size), still = useReducedMotion(), to = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (on && !still) to.value = withDelay(420, withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) })); }, [on, still]);
  const swipe = useAnimatedStyle(() => ({ width: wide * (0.46 + 0.54 * to.value), opacity: to.value > 0 ? 1 : 0 }));
  return (
    <View style={{ width: wide, direction: 'ltr' }}>
      <Word size={size} ink="#FFFFFF" bare />
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' }, swipe]}><View style={{ width: wide }}><Word size={size} ink="#FFFFFF" /></View></Animated.View>
    </View>
  );
}

/** How wide the list of the pages is when it stands at the side. */
const RAIL = 86;
/** The mark behind the open page glides over from the page that was open before. */
function Pill({ x, y, color }: { x: number; y: number; color: string }) {
  const still = useReducedMotion(), [way] = useState({ x, y }), t = useSharedValue(still || (!x && !y) ? 1 : 0);
  useEffect(() => { if (!still) t.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) }); }, []);
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - t.value) * way.x }, { translateY: (1 - t.value) * way.y }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 14, backgroundColor: color }, look]} />;
}
function TabBar({ side }: { side?: boolean }) {
  const { c } = useTheme();
  const inset = useSafeAreaInsets();
  const width = side ? RAIL * 4 : Math.min(useWindowDimensions().width, MAX_WIDTH), size = width < 390 ? 11.5 : 12;
  const { tab, set, visit } = useStore();
  const high = (useWindowDimensions().height - inset.top - inset.bottom) / TABS.length, last = useRef(-1), here = TABS.findIndex((t) => t.key === tab);
  const far = here < 0 || last.current < 0 ? 0 : last.current - here;
  useEffect(() => { last.current = here; }, [here]);
  // Tamil and Malayalam have a long word for editorials, so a shorter one stands below the picture.
  const named = (name: string) => (name === 'Editorials' && textWidth(name, size, 'bold') > width / 4 - 6 ? 'Opinion' : name);
  return (
    <View accessibilityRole="tablist" style={side ? { flex: 1, backgroundColor: c.bg, borderEndWidth: 1, borderEndColor: c.line, paddingTop: inset.top, paddingBottom: inset.bottom } : { flexDirection: 'row', backgroundColor: c.bg, borderTopWidth: 1, borderTopColor: c.line, paddingBottom: Math.max(inset.bottom - 6, 4), paddingTop: 5 }}>
      {TABS.map((t) => {
        const on = t.key === tab;
        return (
          <Press key={t.key} role="tab" selected={on} label={t.name} hit={0} onPress={() => { if (!on) tick(); set(on && visit ? { visit: undefined, unread: false } : { tab: t.key }); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: side ? undefined : 48, gap: 2, zIndex: on ? 0 : 1 }}>
            {/* The first tab carries the logo, so the name of the app is in sight on every page. */}
            <View style={{ width: 54, height: 27, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>{on ? <Pill key={tab} x={side ? 0 : (far * width) / TABS.length} y={side ? far * high : 0} color={MARKER.world} /> : null}{t.key === 'today' ? <View style={{ opacity: on ? 1 : 0.82 }}><Mark size={21} radius={6} /></View> : <View><Icon name={t.icon} size={21} color={on ? '#000000' : c.soft} weight={on ? 2.5 : 1.9} /></View>}</View>
            <Txt size={size} lh={15} font={on ? 'bold' : 'medium'} color={on ? c.ink : c.soft} numberOfLines={1} maxFontSizeMultiplier={1.05}>{named(t.name)}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

function Toast() {
  const { c } = useTheme();
  const toast = useStore((s) => s.toast), radio = usePlayer((p) => p.on);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => useStore.getState().set({ toast: undefined }), Math.max(2600, toast.text.length * 62));
    return () => clearTimeout(t);
  }, [toast?.key]);
  if (!toast) return null;
  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 20, right: 20, bottom: (radio ? 139 : 78) + (toast.word ? 62 : 0), alignItems: toast.word ? undefined : 'center' }}>
      {toast.word ? <View style={{ backgroundColor: '#FFE84D', borderRadius: 12, paddingHorizontal: 17, paddingTop: 12, paddingBottom: 15, gap: 2, boxShadow: '0 6px 22px rgba(0,0,0,0.28)' }}><Txt asIs size={19} lh={25} font="extra" tight color="#000000">{toast.word}</Txt><Txt asIs size={16.5} lh={23} font="medium" color="#000000">{toast.text}</Txt></View> :
      <View style={{ backgroundColor: c.ink, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 11 }}><Txt size={15.5} lh={21} font="semi" color={c.bg}>{toast.text}</Txt></View>}
    </View>
  );
}

/** What a reminder looks like, for places that cannot send real ones. */
function Alert() {
  const { c } = useTheme();
  const inset = useSafeAreaInsets();
  const { alert, set } = useStore();
  useEffect(() => {
    if (!alert) return;
    const t = setTimeout(() => set({ alert: undefined }), 9000);
    return () => clearTimeout(t);
  }, [alert?.key]);
  if (!alert) return null;
  return (
    <View style={{ position: 'absolute', top: inset.top + 8, left: 10, right: 10 }}>
      <Press label={`${alert.title}. ${alert.body}`} onPress={() => set({ alert: undefined, ...(alert.period ? { tab: 'recap', recap: alert.period } : { tab: 'today', visit: undefined, unread: false, jump: alert.story }) })}
        style={{ backgroundColor: c.bg, borderRadius: 18, borderWidth: 1, borderColor: c.line, padding: 14, flexDirection: 'row', gap: 12 }}>
        <Mark size={38} />
        <View style={{ flex: 1 }}>
          <Txt size={13} lh={17} color={c.soft}>{APP_NAME}, now</Txt>
          <Txt size={16} lh={22} font="bold">{alert.title}</Txt>
          <Txt size={15} lh={21} numberOfLines={4}>{alert.body}</Txt>
        </View>
      </Press>
    </View>
  );
}
