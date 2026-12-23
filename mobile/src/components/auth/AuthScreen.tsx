import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';

/** Mise en page commune : flèche retour + titre sur la même ligne, illustration, sous-titre */
export function AuthScreen({ title, subtitle, icon, children }: {
  title: string; subtitle?: ReactNode; icon?: keyof typeof Ionicons.glyphMap; children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-white">
      <ScrollView keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, gap: 16 }}>
        {/* En-tête : flèche et titre au même niveau */}
        <View className="flex-row items-center gap-3">
          <Pressable accessibilityLabel="Retour" onPress={() => router.back()} className="h-11 w-11 items-center justify-center rounded-full bg-surface">
            <Ionicons name="arrow-back" size={22} color={colors.ink} />
          </Pressable>
          <Text className="flex-1 text-center text-2xl font-extrabold text-ink">{title}</Text>
          {/* Espace de même largeur que la flèche : le titre reste centré sur l'écran */}
          <View className="w-11" />
        </View>

        {icon ? (
          <>
            {/* Illustration centrée avec halo, entre le titre et le texte */}
            <View className="mt-6 items-center gap-5">
              <View className="h-28 w-28 items-center justify-center rounded-full bg-brand-soft">
                <View className="h-20 w-20 items-center justify-center rounded-full bg-white">
                  <Ionicons name={icon} size={38} color={colors.brand} />
                </View>
              </View>
              {!!subtitle && <Text className="px-2 text-center text-base leading-6 text-muted">{subtitle}</Text>}
            </View>
            <View className="mt-4 gap-4">{children}</View>
          </>
        ) : (
          <>
            {!!subtitle && <Text className="text-center leading-5 text-muted">{subtitle}</Text>}
            {children}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Message d'erreur en rouge */
export function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" className="flex-row items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3">
      <Ionicons name="alert-circle" size={20} color="#dc2626" />
      <Text className="flex-1 font-semibold text-red-600">{message}</Text>
    </View>
  );
}

/** Message de réussite en vert */
export function SuccessBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" className="flex-row items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3">
      <Ionicons name="checkmark-circle" size={20} color="#16a34a" />
      <Text className="flex-1 font-semibold text-green-700">{message}</Text>
    </View>
  );
}

/** Petite attente pour laisser lire le message vert avant de changer d'écran */
export const pause = (ms = 1200) => new Promise<void>((resolve) => setTimeout(resolve, ms));