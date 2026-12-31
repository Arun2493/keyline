import type { Packed } from './places.data';
/** On the web the list is a file of its own, next to the page. */
export const packed = async (): Promise<Packed> => (await (await fetch('./places.json')).json()) as Packed;
