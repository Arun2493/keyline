import { Linking, Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import { APP_NAME, PREVIEW, SITE_URL, SUPPORT_EMAIL } from '../config';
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

const STOP = /^(the|a|an|and|or|of|in|on|at|to|for|from|with|its|his|her|their|new|says?|will|most|how|why|what|two|first|as|by|is|are|be|up|out|into|after|over|it|not|no)$/i;
/** The few words that find a story anywhere else. */
export const searchWords = (x: Story | Opinion) => {
  const names = x.headline.replace(/[’']s\b/g, '').replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.test(w));
  const place = isStory(x) && x.countries[0] ? countryName(x.countries[0]).split(' ') : [];
  return [...new Set([...names.slice(0, 4), ...place])].slice(0, 5).join(' ');
};
export const xSearch = (q: string) => `https://x.com/search?q=${encodeURIComponent(q)}&f=live`;
export const newsSearch = (q: string) => `https://news.google.com/search?q=${encodeURIComponent(q)}`;
export const factSearch = (q: string) => `https://toolbox.google.com/factcheck/explorer/search/${encodeURIComponent(q)}`;

/** The page that says how to reach us. No address stands in the app itself. */
export const CONTACT = `${SITE_URL}/support.html`;
export async function reportMistake(x?: Story | Opinion) {
  const subject = encodeURIComponent(`${APP_NAME}: a mistake${x ? ` in "${x.headline}"` : ''}`);
  const body = encodeURIComponent(x ? `Story: ${x.id}\n\nWhat is wrong:\n` : '');
  if (PREVIEW) return useStore.getState().say('In the phone app this opens an email to you, the publisher.');
  // A browser may have no mail program, so there the page with the address opens.
  if (Platform.OS === 'web') { globalThis.open?.(CONTACT, '_blank', 'noopener'); return; }
  await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`).catch(() => openLink(CONTACT));
}
