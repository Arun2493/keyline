/** Whether an address is on a list of sites to leave out. The list has hosts, such as "example.com", and full addresses. */
export const leftOut = (url: string, skip: string[] = []): boolean => {
  const host = /^https?:\/\/([^/:?#]+)/i.exec(url)?.[1].toLowerCase() ?? '';
  return skip.some((s) => (s.includes('/') ? s === url : host === s || host.endsWith(`.${s}`)));
};
