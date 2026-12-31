import type { Sky } from '../types';
import type { IconName } from './ui';

const SKY_ICON: Record<Sky, IconName> = { clear: 'sun', fair: 'cloud-sun', cloudy: 'cloud', fog: 'cloud-fog', drizzle: 'cloud-drizzle', rain: 'cloud-rain', downpour: 'cloud-rain-wind', sleet: 'cloud-hail', snow: 'cloud-snow', thunder: 'cloud-lightning' };
/** The icon of a kind of weather. A clear sky has a moon at night. */
export const iconOf = (s: Sky, day: boolean): IconName => (day ? SKY_ICON[s] : s === 'clear' ? 'moon' : s === 'fair' ? 'cloud-moon' : SKY_ICON[s]);
