import '../../global.css';
import { ActivityIndicator, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import { AuthProvider, useAuth } from '@/context/AuthContext';

function Navigator() {
  const { session, loading, error, refresh } = useAuth();
  if (loading) return <View className="flex-1 items-center justify-center bg-white"><ActivityIndicator size="large" color={colors.brand} /></View>;
  if (error) return (
    <View className="flex-1 justify-center gap-4 bg-white p-8">
      <Text className="text-center text-base text-ink">{error}</Text>
      <Button title="Réessayer" onPress={refresh} />
    </View>
  );
  const role = session?.user.role;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!role}><Stack.Screen name="(auth)" /></Stack.Protected>
      <Stack.Protected guard={role === 'client'}><Stack.Screen name="(client)" /></Stack.Protected>
      <Stack.Protected guard={role === 'driver'}><Stack.Screen name="(driver)" /></Stack.Protected>
      <Stack.Protected guard={role === 'admin'}><Stack.Screen name="admin" /></Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Navigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
