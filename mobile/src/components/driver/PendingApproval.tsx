import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';

export function PendingApproval() {
  const { refresh } = useAuth();
  return (
    <View className="flex-1 justify-center gap-4 bg-white p-8">
      <View className="h-24 w-24 items-center justify-center self-center rounded-full bg-warning-soft">
        <Ionicons name="hourglass-outline" size={44} color={colors.warning} />
      </View>
      <Text className="text-center text-2xl font-extrabold text-ink">Dossier en cours de validation</Text>
      <Text className="text-center text-muted">L’administrateur vérifie votre CIN, votre permis et votre moto.</Text>
      <Button title="Actualiser" icon="refresh" onPress={refresh} />
    </View>
  );
}
