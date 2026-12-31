/** Names that lead to the phone itself or into a private network, and bare numbers in place of a name. */
const INSIDE = /(^|\.)(localhost|local|localdomain|internal|intranet|lan|home|corp|private|onion|arpa|\d+|0x[0-9a-f]*)$/i;

/**
 * The address of a public page on the web, or nothing. Only these are ever opened or read. So a text from outside can not start
 * another app, run code, reach into a private network, or hide where it leads ("https://bbc.com@somewhere.else").
 */
export function webLink(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || raw.length > 2000) return undefined;
  const url = raw.trim(), host = /^https?:\/\/([^\s/?#\\@:[\]"'<>%]+)(?::\d{1,5})?(?:[/?#]|$)/i.exec(url)?.[1].replace(/\.$/, '');
  return host && host.includes('.') && !INSIDE.test(host) && !/[\u0000-\u001f\u007f]/.test(url) ? url : undefined;
}
