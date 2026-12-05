import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-ink px-6" style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}>
      <View className="flex-1 items-center justify-center gap-4">
        <View className="h-32 w-32 items-center justify-center rounded-full bg-brand">
          <Ionicons name="bicycle" size={76} color="#fff" />
        </View>
        <Text className="text-5xl font-extrabold text-white">Moto TN</Text>
        <Text className="text-center text-lg text-slate-300">Votre course à moto en Tunisie, rapide et au tarif connu à l’avance.</Text>
      </View>
      <View className="gap-3">
        <Button title="Je suis client" icon="person" onPress={() => router.push('/register?role=client')} />
        <Button title="Je suis chauffeur moto" icon="bicycle" variant="soft" onPress={() => router.push('/register?role=driver')} />
        <Text onPress={() => router.push('/login')} className="py-3 text-center text-base text-slate-300">J’ai déjà un compte · <Text className="font-bold text-white">Se connecter</Text></Text>
      </View>
    </View>
  );
}
