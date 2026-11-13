/**
 * Status vocabulary shared by the chips, the donut and the headline.
 * Kept out of component files so React Fast Refresh stays happy and the words
 * have exactly one definition.
 */
import { STATUS_WORDS, type StatusLevel } from '../content/types';

/** Every chip state, including the NO DATA state. */
export type ChipKey = StatusLevel | 'none';

/** The four status words used across the UI. */
export const CHIP_WORDS: Record<ChipKey, string> = {
  0: STATUS_WORDS[0],
  1: STATUS_WORDS[1],
  2: STATUS_WORDS[2],
  none: 'NO DATA',
};

/** Long-form names, for the donut legend and screen readers. */
export const CHIP_NAMES: Record<ChipKey, string> = {
  0: 'Normal',
  1: 'Watch',
  2: 'Act',
  none: 'No data',
};

/** Map an engine indicator onto a chip key: missing means NO DATA. */
export function chipKey(measured: boolean, status: StatusLevel): ChipKey {
  return measured ? status : 'none';
}

/** Status colour variable for a chip key. */
export const CHIP_COLOR: Record<ChipKey, string> = {
  0: 'var(--ok)',
  1: 'var(--watch)',
  2: 'var(--act)',
  none: 'var(--nodata)',
};
