import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EarningsView } from '@/components/driver/EarningsView';

export default function DriverEarnings() {
  const insets = useSafeAreaInsets();
  return <View className="flex-1 bg-surface" style={{ paddingTop: insets.top }}><EarningsView /></View>;
}