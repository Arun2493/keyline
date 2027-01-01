import type { Stock } from '../lib/stocks';

/** The app on a phone shows no pages of others inside its own. There each company is a line that opens its price. */
export const HAS_FRAME = false, FRAME_ROW = 60, FRAME_FOOT = 34;
export function StockFrame(_: { list: Stock[] }): null { return null; }
