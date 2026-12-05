import { Linking } from 'react-native';
import type { Place } from '@/types';

export const callPhone = (phone: string) => Linking.openURL(`tel:+216${phone}`);
export const openDirections = (p: Place) =>
  Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=driving`);
