import { Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';

export function Profile({ children }: { children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { session, signOut } = useAuth();
  if (!session) return null;
  const { user } = session;
  const rows: [keyof typeof Ionicons.glyphMap, string, string][] = [
    ['call-outline', 'Téléphone', `+216 ${user.phone}`],
    ...(user.driver ? [
      ['bicycle-outline', 'Moto', user.driver.motoModel] as [keyof typeof Ionicons.glyphMap, string, string],
      ['card-outline', 'Immatriculation', user.driver.plate] as [keyof typeof Ionicons.glyphMap, string, string],
    ] : []),
  ];
  const confirm = () => Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Se déconnecter', style: 'destructive', onPress: signOut },
  ]);

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerStyle={{ padding: 16, paddingTop: insets.top + 24, gap: 16 }}>
      <View className="items-center gap-2">
        <Avatar name={user.name} large />
        <Text className="text-2xl font-extrabold text-ink">{user.name}</Text>
        <Text className="text-muted">{user.role === 'driver' ? 'Chauffeur moto' : 'Client'}</Text>
      </View>
      {children}
      <View className="rounded-3xl border border-line bg-white px-4">
        {rows.map(([icon, label, value], i) => (
          <View key={label} className={`flex-row items-center py-4 ${i ? 'border-t border-line' : ''}`}>
            <Ionicons name={icon} size={20} color={colors.muted} />
            <Text className="ml-3 flex-1 text-muted">{label}</Text>
            <Text className="font-semibold text-ink">{value}</Text>
          </View>
        ))}
      </View>
      <Button title="Se déconnecter" icon="log-out-outline" variant="danger" onPress={confirm} />
    </ScrollView>
  );
}
