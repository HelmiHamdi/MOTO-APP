import { Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';

export default function Admin() {
  const { signOut } = useAuth();
  return (
    <View className="flex-1 justify-center gap-4 bg-white p-8">
      <Text className="text-center text-base text-ink">L’administration se fait sur l’interface web du serveur (/admin).</Text>
      <Button title="Se déconnecter" onPress={signOut} />
    </View>
  );
}
