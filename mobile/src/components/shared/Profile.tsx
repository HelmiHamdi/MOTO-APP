import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';

type Icon = keyof typeof Ionicons.glyphMap;
type Row = [Icon, string, string];

function Card({ children }: { children: ReactNode }) {
  return <View className="rounded-3xl border border-line bg-white px-4">{children}</View>;
}

export function Profile({ children }: { children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { session, signOut } = useAuth();
  if (!session) return null;
  const { user } = session;

  const rows: Row[] = [
    ['person-outline', 'Prénom', user.firstName || user.name],
    ['person-outline', 'Nom', user.lastName || '—'],
    ...(user.email ? [['mail-outline', 'E-mail', user.email] as Row] : []),
    ['call-outline', 'Téléphone', `+216 ${user.phone}`],
    ...(user.driver ? [
      ['bicycle-outline', 'Moto', user.driver.motoModel] as Row,
      ['card-outline', 'Immatriculation', user.driver.plate] as Row,
    ] : []),
  ];

  const confirm = () => Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Se déconnecter', style: 'destructive', onPress: signOut },
  ]);

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerStyle={{ padding: 16, paddingTop: insets.top + 24, paddingBottom: 32, gap: 16 }}>
      <View className="items-center gap-2">
        <Avatar name={user.name} large />
        <Text className="text-2xl font-extrabold text-ink">{user.name}</Text>
        <View className="flex-row items-center gap-2">
          <Text className="text-muted">{user.role === 'driver' ? 'Chauffeur moto' : 'Client'}</Text>
          {user.emailVerified && (
            <View className="flex-row items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5">
              <Ionicons name="checkmark-circle" size={14} color="#059669" />
              <Text className="text-xs font-semibold text-emerald-700">Vérifié</Text>
            </View>
          )}
        </View>
      </View>

      {children}

      <Text className="ml-2 text-xs font-semibold uppercase tracking-wider text-muted">Informations</Text>
      <Card>
        {rows.map(([icon, label, value], i) => (
          <View key={label} className={`flex-row items-center py-4 ${i ? 'border-t border-line' : ''}`}>
            <Ionicons name={icon} size={20} color={colors.muted} />
            <Text className="ml-3 text-muted">{label}</Text>
            <Text numberOfLines={1} className="ml-3 flex-1 text-right font-semibold text-ink">{value}</Text>
          </View>
        ))}
      </Card>

      <Text className="ml-2 text-xs font-semibold uppercase tracking-wider text-muted">Sécurité</Text>
      <Card>
        <Pressable onPress={() => router.push('/change-password')} className="flex-row items-center py-4 active:opacity-60">
          <View className="h-9 w-9 items-center justify-center rounded-full bg-brand-soft">
            <Ionicons name="lock-closed-outline" size={18} color={colors.brand} />
          </View>
          <Text className="ml-3 flex-1 font-semibold text-ink">Modifier le mot de passe</Text>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>
      </Card>

      <Button title="Se déconnecter" icon="log-out-outline" variant="danger" onPress={confirm} />
    </ScrollView>
  );
}