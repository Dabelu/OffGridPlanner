import { Platform } from 'react-native';

// Amarillo de sol y de señal eléctrica, tinta negra y papel blanco. El azul es de los paneles.
export const C = {
  sun: '#FFD02E',
  sunDeep: '#E9B400',
  sunSoft: '#FFF4CC',
  bg: '#FFFFFF',
  panel: '#F5F5F1',
  ink: '#17181A',
  muted: '#5D6066',
  faint: '#8E9197',
  line: '#DEDED7',
  pv: '#1F4E79',
  ok: '#1E7A36',
  okSoft: '#E4F3E7',
  warn: '#8A5A00',
  warnSoft: '#FFF0CC',
  bad: '#B3261E',
  badSoft: '#FBE4E1',
};
const web = Platform.OS === 'web';
export const FONT = web ? 'Barlow, system-ui, sans-serif' : undefined;
export const WIDE = 940;
