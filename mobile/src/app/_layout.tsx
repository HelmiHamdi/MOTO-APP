import '../../global.css';
import '@/services/locationTask';
import { ActivityIndicator, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClerkProvider } from '@clerk/clerk-expo';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { usePushNotifications } from '@/hooks/usePushNotifications';

const CLERK_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

function Navigator() {
  const { session, loading, error, refresh } = useAuth();
  usePushNotifications(!!session);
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
      <Stack.Protected guard={role === 'driver'}>
        <Stack.Screen name="driver-documents" />
        <Stack.Screen name="driver-earnings" options={{ headerShown: true, title: 'Mes revenus' }} />
      </Stack.Protected>
        {/* Écrans accessibles à tout utilisateur connecté */}
      <Stack.Protected guard={!!role}>
        <Stack.Screen name="change-password" />
        <Stack.Screen name="edit-profile" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  if (!CLERK_KEY) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 32 }}>
        <Text style={{ textAlign: 'center' }}>
          EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY manquante dans mobile/.env{'\n'}Ajoutez-la puis relancez : npx expo start -c
        </Text>
      </View>
    );
  }

  return (
    <ClerkProvider publishableKey={CLERK_KEY}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <Navigator />
        </AuthProvider>
      </SafeAreaProvider>
    </ClerkProvider>
  );
}