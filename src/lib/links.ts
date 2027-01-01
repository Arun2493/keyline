import { Linking, Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import { APP_NAME, PREVIEW, SITE_URL } from '../config';
import { isStory, useStore } from '../store';
import type { Opinion, Story } from '../types';
import { webLink } from './address';
import { storyOf } from './all';
import { countryName } from './geo';

/** Opens the outlet's own page, with its own ads and rules, in the phone's browser view. */
export function openLink(raw: string) {
  const url = webLink(raw);
  if (Platform.OS === 'web' || !url) return;
  WebBrowser.openBrowserAsync(url, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET }).catch(() => Linking.openURL(url).catch(() => {}));
}

/** A shared story opens in Keyline, and the link shows its picture and headline. What has no page there leads to the outlet. */
function linkTo(x: Story | Opinion): string {
  const e = useStore.getState().edition, here = isStory(x) ? !!storyOf(e, x.id) : !!e?.opinions.some((o) => o.id === x.id);
  return here && !PREVIEW && !/YOURNAME/i.test(SITE_URL) ? `${SITE_URL}/s/${x.id}.html` : (isStory(x) ? x.sources[0]?.url : x.url) ?? SITE_URL;
}
export const shareItem = (x: Story | Opinion) => shareText(x.headline, linkTo(x));
/** Any text with a link to it. */
export async function shareText(text: string, url: string) {
  const message = `${text}\n${url}`;
  if (Platform.OS !== 'web') return void (await Share.share({ message }).catch(() => {}));
  // A browser on a phone has the same share sheet as an app. On a computer the text is copied.
  const phone = globalThis.navigator as { share?: (d: { title: string; text: string; url: string }) => Promise<void> } | undefined;
  if (phone?.share) return void (await phone.share({ title: text.split('\n')[0], text, url }).catch(() => {}));
  await Clipboard.setStringAsync(message).catch(() => {});
  useStore.getState().say('Copied. Paste it anywhere to share.');
}

const STOP = /^(the|a|an|and|or|of|in|on|at|to|for|from|with|its|his|her|their|our|your|new|will|most|how|why|what|when|where|who|which|that|this|these|those|two|first|last|as|by|is|are|was|were|be|been|has|have|had|can|could|may|might|should|would|must|up|out|off|down|into|after|before|over|under|during|while|amid|against|between|through|without|across|around|near|about|least|more|less|than|nearly|almost|all|some|any|other|another|just|now|today|year|years|day|days|week|month|time|people|it|not|no|ready|set|back|says?|said|tells?|told|asks?|calls?|gets?|makes?|takes?|sees?|shows?|puts?|goes|comes|weighs?|faces?|vows?|urges?|warns?|eyes?)$/i;
/** The few words that find a story anywhere else: first its names, then the words that say most. "Iran war Trump strikes", and not "Iran ready renewed war". */
export const searchWords = (x: Story | Opinion) => {
  const all = x.headline.replace(/[’']s(?!\p{L})/gu, '').replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).map((w, i) => ({ w, i })).filter(({ w }) => w.length > 2 && !STOP.test(w));
  const weight = ({ w, i }: { w: string; i: number }) => (/^\p{Lu}/u.test(w) ? (i ? 3 : 2) : /^\d/.test(w) ? 0.1 : Math.min(w.length, 9) / 10 - (/(?:ing|ed|ly)$/.test(w) ? 0.6 : 0));
  const words = [...all].sort((a, b) => weight(b) - weight(a) || a.i - b.i).slice(0, 4).sort((a, b) => a.i - b.i).map(({ w }) => w);
  // Every further word leaves fewer results. So the country only helps where no name stands.
  const place = isStory(x) && x.countries[0] && !words.some((w) => /^\p{Lu}/u.test(w)) ? [countryName(x.countries[0])] : [];
  return [...new Set([...words.slice(0, 4 - place.length), ...place])].join(' ');
};
export const xSearch = (q: string) => `https://x.com/search?q=${encodeURIComponent(q)}&f=live`;
export const newsSearch = (q: string) => `https://news.google.com/search?q=${encodeURIComponent(q)}`;
export const factSearch = (q: string) => `https://toolbox.google.com/factcheck/explorer/search/${encodeURIComponent(q)}`;

/** The page that says how to reach us. No address stands in the app itself. */
export const CONTACT = `${SITE_URL}/support.html`;
/** Opens the page with the ways to reach us. */
export async function reportMistake() {
  if (Platform.OS === 'web') { globalThis.open?.(CONTACT, '_blank', 'noopener'); return; }
  await openLink(CONTACT);
}
