import type { Ctx } from './frame';
import type { Drawing, DrawingId } from './sheet';
import { single } from './single';
import { wiring } from './wiring';
import { strings } from './strings';
import { mount } from './mount';
import { wall } from './wall';
import { battery } from './battery';

export type { Drawing, DrawingId, Ctx };
export const DRAWINGS: { id: DrawingId; build: (c: Ctx) => Drawing }[] = [
  { id: 'single', build: single },
  { id: 'wiring', build: wiring },
  { id: 'strings', build: strings },
  { id: 'mount', build: mount },
  { id: 'wall', build: wall },
  { id: 'battery', build: battery },
];
export const buildDrawings = (c: Ctx): Drawing[] => DRAWINGS.map((x) => x.build(c));
