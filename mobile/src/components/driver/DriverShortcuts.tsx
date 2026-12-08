import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';

/** À placer dans <Profile> du chauffeur : état du compte + accès documents et revenus */
export function DriverShortcuts() {
  const d = useAuth().session?.user.driver;
  if (!d) return null;
  const state = !d.docsComplete ? { t: 'Ajoutez vos documents', s: 'Obligatoire pour recevoir des courses', c: colors.brand }
    : !d.approved ? { t: 'Validation en cours', s: 'L’administrateur examine votre dossier', c: '#D97706' }
    : { t: 'Compte validé', s: 'Vous pouvez passer « Disponible »', c: '#059669' };

  const Row = ({ icon, title, sub, to, color }: { icon: keyof typeof Ionicons.glyphMap; title: string; sub: string; to: string; color: string }) => (
    <Pressable onPress={() => router.push(to as never)} className="flex-row items-center rounded-3xl border border-line bg-white p-4 active:opacity-70">
      <View className="h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: `${color}1A` }}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View className="ml-3 flex-1"><Text className="font-bold text-ink">{title}</Text><Text className="text-xs text-muted">{sub}</Text></View>
      <Ionicons name="chevron-forward" size={20} color={colors.muted} />
    </Pressable>
  );

  return (
    <View className="gap-3">
      <Row icon="document-text-outline" title={state.t} sub={state.s} to="/driver-documents" color={state.c} />
      <Row icon="cash-outline" title="Mes revenus" sub="Aujourd'hui, semaine, mois" to="/driver-earnings" color={colors.brand} />
    </View>
  );
}