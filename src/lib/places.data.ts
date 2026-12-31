/** The list of cities. It is large, so it is only opened when somebody looks for one. */
export interface Packed { z: string[]; c: Record<string, string> }
export const packed = async (): Promise<Packed> => require('../data/places.json') as Packed;
