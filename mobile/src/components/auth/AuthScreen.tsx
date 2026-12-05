import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';

/** Mise en page commune : bouton retour, pastille icône, titre + sous-titre */
export function AuthScreen({ title, subtitle, icon, children }: {
  title: string; subtitle?: ReactNode; icon?: keyof typeof Ionicons.glyphMap; children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-white">
      <ScrollView keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, gap: 16 }}>
        <Pressable accessibilityLabel="Retour" onPress={() => router.back()} className="h-11 w-11 items-center justify-center rounded-full bg-surface">
          <Ionicons name="arrow-back" size={22} color={colors.ink} />
        </Pressable>
        {!!icon && (
          <View className="mt-2 h-16 w-16 items-center justify-center rounded-full bg-brand-soft">
            <Ionicons name={icon} size={30} color={colors.brand} />
          </View>
        )}
        <View>
          <Text className="text-3xl font-extrabold text-ink">{title}</Text>
          {!!subtitle && <Text className="mt-1 leading-5 text-muted">{subtitle}</Text>}
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <View className="flex-row items-center gap-2 rounded-xl bg-brand-soft p-3">
      <Ionicons name="alert-circle" size={18} color={colors.brand} />
      <Text className="flex-1 text-brand">{message}</Text>
    </View>
  );
}