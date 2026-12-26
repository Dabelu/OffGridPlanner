import type { Project } from '../../calc/model';
import type { Check, CheckCode, Plan } from '../../calc/plan';
import type { Dict } from '../../i18n';
import type { IconName } from '../icons';

export type Update = (f: (p: Project) => Project) => void;
export type ScreenProps = { p: Project; r: Plan; d: Dict; update: Update; checks: Check[]; runName: (c: Check) => string };
export type Tab = IconName;
export const TABS: Tab[] = ['loads', 'sun', 'gear', 'wiring', 'plans', 'build'];

export const WHERE: Record<CheckCode, Tab> = {
  noLoads: 'loads', noSun: 'sun', invPower: 'gear', invMargin: 'gear', invSurge: 'gear', idleShare: 'gear',
  strNone: 'gear', vocCold: 'gear', vmpHot: 'gear', pvImax: 'gear', pvPower: 'gear', pvShort: 'gear', hvdc: 'wiring',
  battVoltage: 'gear', battShort: 'gear', battDischarge: 'gear', battCharge: 'gear', battFuse: 'wiring',
  cableNone: 'wiring', dropHigh: 'wiring', neutralUnknown: 'wiring', roofFit: 'plans', wallFit: 'plans',
};
