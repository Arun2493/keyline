import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hash, plain } from '../../src/lib/text';
import type { Picture, Story } from '../../src/types';
import { checkCaption, tidy } from './check';
import { Claude, inParallel, StopWriting } from './claude';
import { PHOTO } from './prompts';
import { settings } from './settings';
import { bodyOf } from './net';
import type { Own } from './state';
import { polite, wikimedia } from './wikimedia';

const HOUR = 3.6e6;
/** Licences that let anyone reuse a photo, also in an app, when the photographer is named. */
const FREE = /^(cc0|public domain|pdm?\b|cc[ -]by(-sa)?[ -]\d)/i;
const NOT_FREE = /\b(nc|nd|noncommercial|noderivs|fair use)\b/i;
/** File names of things that are not photos of the world. Claude looks at the rest. */
const NO_PHOTO = /\b(maps?|locator|flag of|logo|coat of arms|diagram|charts?|graph|stamp|signature|banknote|icon|blank|scan(ned)?|poster|book ?cover|screenshot)\b/i;

/** A photo that may be used, with what its page says about it. */
export interface Photo { title: string; about: string; taken?: number; look: string; picture: Picture }

export function photoFrom(p: any): Photo | null {
  const i = p?.imageinfo?.[0];
  if (!i?.thumburl || i.mime !== 'image/jpeg' || !(i.width >= 1000)) return null;
  const meta = (k: string) => plain(String(i.extmetadata?.[k]?.value ?? ''));
  const license = meta('LicenseShortName'), shape = i.width / i.height;
  if (!FREE.test(license) || NOT_FREE.test(license) || shape < 0.72 || shape > 2.8) return null;
  const title = String(p.title ?? '').replace(/^File:/, '').replace(/\.jpe?g$/i, '').replace(/_/g, ' ');
  if (NO_PHOTO.test(title)) return null;
  let credit = (meta('Attribution') || meta('Artist')).replace(/^(photo(graph)?( by)?:?|by|author:?)\s+/i, '').replace(/\s*\(talk.*$/i, '').trim();
  if (!credit || /^unknown/i.test(credit)) credit = 'Unknown photographer';
  if (credit.length > 48) credit = `${credit.slice(0, 46).replace(/\s+\S*$/, '')}…`;
  const taken = +(/\b(1[89]\d\d|20\d\d)\b/.exec(meta('DateTimeOriginal'))?.[1] ?? NaN);
  const url = String(i.thumburl).replace(/\?.*$/, '');
  return {
    title, about: meta('ImageDescription').slice(0, 260), ...(taken ? { taken } : {}),
    look: url.replace(/\/\d+px-/, '/500px-'),
    picture: { url, credit, license: license.replace(/^cc[ -]by/i, 'CC BY').replace(/^public domain$/i, 'public domain'), link: i.descriptionurl, focusY: shape < 1 ? 0.3 : 0.45 },
  };
}

/** Free photos whose page has all of these words. With no result, the last word is left out once. */
async function search(words: string, again = true): Promise<Photo[]> {
  const j = await wikimedia(settings.commons, {
    generator: 'search', gsrnamespace: '6', gsrlimit: '12', gsrsearch: `${words} filemime:image/jpeg`,
    prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiextmetadatafilter: 'LicenseShortName|Artist|Attribution|ImageDescription|DateTimeOriginal', iiextmetadatalanguage: 'en', iiurlwidth: '960',
  });
  const list = ((j.query?.pages ?? []) as any[]).sort((a, b) => a.index - b.index).map(photoFrom).filter((p): p is Photo => !!p);
  const w = words.split(' ');
  return list.length || !again || w.length < 3 ? list : search(w.slice(0, -1).join(' '), false);
}

/** The first few photos of every search, each photo once. */
async function candidates(searches: string[], used: Set<string>): Promise<Photo[]> {
  const out = new Map<string, Photo>();
  for (const [i, words] of searches.entries()) {
    let n = 0;
    for (const p of await search(words)) {
      if (n >= (i ? 3 : 4)) break;
      if (out.has(p.picture.link!) || used.has(p.picture.link!)) continue;
      out.set(p.picture.link!, p); n++;
    }
  }
  return [...out.values()];
}

async function download(url: string): Promise<Buffer | null> {
  const res = await polite(url);
  if (!res.ok || !/^image\/jpeg/.test(res.headers.get('content-type') ?? '')) return null;
  const data = await bodyOf(res, 3e6);
  // A photo starts with these three signs, whatever its name says.
  return data.length > 100 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff ? data : null;
}

/** Claude looks at the photos and picks the one that shows what the story is about, or none. */
async function choose(s: Story, photos: Photo[], claude: Claude, at: number): Promise<Picture | null> {
  const seen: { photo: Photo; data: Buffer }[] = [];
  for (const photo of photos) { const data = await download(photo.look).catch(() => null); if (data) seen.push({ photo, data }); }
  if (!seen.length) return null;
  const safe = (t: string) => t.replace(/</g, '‹').replace(/>/g, '›');
  const { data: a } = await claude.ask<{ choice: number; focus: number; caption: string }>(PHOTO, [{
    role: 'user',
    content: [
      { type: 'text', text: `Today is ${new Date(at).toISOString().slice(0, 10)}.\n<story place="${safe(s.place)}">\n${safe(s.headline)}. ${safe(s.summary)}\n</story>` },
      ...seen.flatMap(({ photo: p, data }, n) => [
        { type: 'text' as const, text: `<photo n="${n}" taken="${p.taken ?? 'unknown'}">\n<title>${safe(p.title)}</title>\n<page>${safe(p.about)}</page>\n</photo>` },
        { type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data: data.toString('base64') } },
      ]),
    ],
  }]);
  const p = seen[a.choice]?.photo;
  if (!p) return null;
  const focusY = Number.isFinite(a.focus) ? Math.min(0.92, Math.max(0.08, a.focus / 100)) : p.picture.focusY;
  const caption = checkCaption(tidy(a.caption), `${p.title} ${p.about}`, p.taken, at);
  return { ...p.picture, focusY, ...(caption ? { caption } : {}) };
}

/** Finds a photo for every story that has none yet. A story keeps its photo for as long as it lives. */
export async function addPictures(stories: (Story & Own)[], claude: Claude, at: number, log: (s: string) => void): Promise<void> {
  const used = new Set(stories.map((s) => s.picture?.link).filter((l): l is string => !!l));
  // A second look after eight hours: new photos of an event often arrive late.
  const need = stories.filter((s) => !s.picture && s.photos?.length && (!s.looked || (at - s.looked > 8 * HOUR && at - Date.parse(s.publishedAt) < 30 * HOUR)));
  if (!need.length) return;
  const stop = Date.now() + 9 * 60000;
  let found = 0, none = 0, trouble = '';
  await inParallel(need, 4, async (s) => {
    if (trouble || Date.now() > stop) return;
    try {
      const photos = await candidates(s.photos!, used);
      const picture = photos.length ? await choose(s, photos, claude, at) : null;
      s.looked = at;
      // Two stories can choose the same photo in the same minute. Then the second one gets a drawing.
      if (picture && !used.has(picture.link!)) { s.picture = picture; used.add(picture.link!); found++; } else none++;
    } catch (e) {
      if (e instanceof StopWriting) trouble = e.message;
      else log(`Photo for "${s.headline}": ${(e as Error).message}`);
    }
  });
  log(`Photos: found ${found} for ${need.length} stories, ${none} get a drawing${trouble ? `. Stopped: ${trouble}` : ''}`);
}

/**
 * Puts a copy of every photo next to the edition, in two sizes. Phones then load it from the same place as the news.
 * Where a copy fails, the phone gets the address at Wikimedia.
 */
export async function copyPictures(stories: Story[], log: (s: string) => void): Promise<{ files: Map<string, Buffer>; stories: Story[] }> {
  const dir = join(settings.cache, 'pictures'), files = new Map<string, Buffer>();
  mkdirSync(dir, { recursive: true });
  const own = !/YOURNAME/i.test(settings.site);
  const get = async (name: string, url: string): Promise<boolean> => {
    let data: Buffer | null = null;
    try { data = readFileSync(join(dir, name)); } catch { /* Not copied yet. */ }
    if (!data) { data = await download(url).catch(() => null); if (data) writeFileSync(join(dir, name), data); }
    if (data) files.set(name, data);
    return !!data;
  };
  const out = [...stories];
  if (own) await inParallel(stories, 4, async (s, i) => {
    const p = s.picture;
    if (!p?.link || !/wikimedia\.org/.test(p.link)) return;
    const id = hash(p.link), big = `${id}.jpg`, small = `${id}-s.jpg`;
    const [a, b] = [await get(big, p.url), await get(small, p.url.replace(/\/\d+px-/, '/330px-'))];
    if (a) out[i] = { ...s, picture: { ...p, url: `${settings.site}/pictures/${big}`, back: p.url, ...(b ? { small: `${settings.site}/pictures/${small}` } : {}) } };
  });
  for (const f of readdirSync(dir)) if (!files.has(f)) rmSync(join(dir, f), { force: true });
  if (files.size) log(`Copied photos: ${files.size} files, ${Math.round([...files.values()].reduce((n, f) => n + f.length, 0) / 1e5) / 10} MB`);
  return { files, stories: out };
}
