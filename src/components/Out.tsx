import React from 'react';
import { countryName } from '../lib/geo';
import { OWNER_LABEL, ownerOf } from '../lib/owners';
import { isPaid } from '../lib/paid';
import { Icon } from './ui';

/** The way to a paper. A lock stands there when the paper may ask for money, so nobody taps and meets a wall unprepared. */
export const Out = ({ outlet, size, color, weight }: { outlet: string; size: number; color: string; weight?: number }) => <Icon name={isPaid(outlet) ? 'lock' : 'external-link'} size={size} color={color} weight={weight} />;
/** What a screen reader says for it. */
export const outLabel = (outlet: string) => (isPaid(outlet) ? `Read it at ${outlet}. ${outlet} may ask you for a subscription.` : `Read it at ${outlet}`);

/** "state-owned", and by whom when the paper writes for another country: "government-funded, Poland". */
export function ownerLine(outlet: string, url: string | undefined, country: string | undefined): string {
  const o = ownerOf(outlet, url);
  return o ? [OWNER_LABEL[o.kind], o.land && country && o.land !== country ? countryName(o.land) : ''].filter(Boolean).join(', ') : '';
}
