import own from '../settings.json';

/**
 * What you fill in once is in settings.json, in the main folder. `npm run preflight` checks it before you build for the stores.
 */
export const APP_NAME = 'Keyline';

/** Both stores ask for a contact that works and a public privacy page. */
export const SUPPORT_EMAIL = own.supportEmail;
export const PUBLISHER_NAME = own.publisher;
/** Where your newsroom puts the edition online, for example https://yourname.github.io/keyline */
export const SITE_URL = own.site.replace(/\/+$/, '');

/** The edition your newsroom writes every hour. Until settings.json has your address, the app reads the outlets in src/lib/sources.ts by itself. */
export const EDITION_URL = process.env.EXPO_PUBLIC_EDITION_URL ?? (/YOURNAME/i.test(SITE_URL) ? '' : `${SITE_URL}/edition.json`);

/** Minutes between checks for a new edition while the app is open. */
export const CHECK_EVERY_MIN = 15;
/** Minutes after which the app reads the outlets again when there is no newsroom. */
export const DIRECT_EVERY_MIN = 60;

/** True only in the web preview, which shows one fixed edition. */
export const PREVIEW = process.env.EXPO_PUBLIC_PREVIEW === '1';
