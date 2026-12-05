import type { ReactNode } from 'react';
import { View } from 'react-native';

// Panneau arrondi placé sous la carte
export function Sheet({ children }: { children: ReactNode }) {
  return (
    <View className="-mt-6 gap-3 rounded-t-3xl bg-white px-5 pb-5 pt-3" style={{ elevation: 16, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: -4 } }}>
      <View className="h-1.5 w-12 self-center rounded-full bg-line" />
      {children}
    </View>
  );
}
