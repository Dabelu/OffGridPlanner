import Svg, { Path } from 'react-native-svg';

export type IconName = 'loads' | 'sun' | 'gear' | 'wiring' | 'plans' | 'build';
const D: Record<IconName, string> = {
  loads: 'M9 3v5M15 3v5M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0zM12 17v4',
  sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8',
  gear: 'M3 8h15v9H3zM18 11h3v3h-3M7 10.5v4M5 12.5h4M12 12.5h3.5',
  wiring: 'M3 6h5c5 0 3 12 8 12h5M3 12h3.5M17.5 12H21M3 18h3.5M17.5 6H21',
  plans: 'M4 3.5h16v17H4zM4 15.5h16M13 15.5v5M7.5 7v5M7.5 9.5h4M11.5 7.5h4.5v4h-4.5z',
  build: 'M4 6.5l1.7 1.7L9 5M4 12.5l1.7 1.7L9 11M4 18.5l1.7 1.7L9 17M12.5 7H20M12.5 13H20M12.5 19H20',
};
export const Icon = ({ name, size = 24, color }: { name: IconName; size?: number; color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d={D[name]} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
