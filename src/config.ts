import own from '../site.json';

/**
 * What you fill in once is in site.json, in the main folder. `npm run preflight` checks it before you build for the stores.
 * The address for readers is not in the app. It stands only on the support page, and the newsroom takes it from settings.json.
 */
export const APP_NAME = 'Keyline';

export const PUBLISHER_NAME = own.publisher;
/** Where your newsroom puts the edition online, for example https://yourname.github.io/keyline */
export const SITE_URL = own.site.replace(/\/+$/, '');

/** The edition your newsroom writes every three hours. Until site.json has your address, the app reads the outlets in src/lib/sources.ts by itself. */
export const EDITION_URL = process.env.EXPO_PUBLIC_EDITION_URL ?? (/YOURNAME/i.test(SITE_URL) ? '' : `${SITE_URL}/edition.json`);

/**
 * The radio goes on with the screen off, with its buttons on the lock screen. Google Play asks about this, and wants a short film of it.
 * It goes together with `enableBackgroundPlayback` in app.json. A browser can do it in any case.
 */
export const SCREEN_OFF = own.screenOff === true;

/** Minutes between checks for a new edition while the app is open. */
export const CHECK_EVERY_MIN = 15;
/** Minutes after which the app reads the outlets again when there is no newsroom. */
export const DIRECT_EVERY_MIN = 60;

/** True only in the web preview, which shows one fixed edition. */
export const PREVIEW = process.env.EXPO_PUBLIC_PREVIEW === '1';
