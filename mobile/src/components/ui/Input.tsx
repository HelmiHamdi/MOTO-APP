import { forwardRef, useState } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';

type Props = TextInputProps & {
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  error?: string;
};

const RED = '#dc2626';

/**
 * Champ de saisie. Si secureTextEntry est passé, une icône « œil »
 * permet d'afficher / masquer le mot de passe.
 * En cas d'erreur : bordure, icône et message en rouge.
 */
export const Input = forwardRef<TextInput, Props>(function Input({ label, icon, error, secureTextEntry, style, ...rest }, ref) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const isPassword = !!secureTextEntry;

  const border = error ? 'border-red-600' : focused ? 'border-ink' : 'border-line';

  return (
    <View className="gap-2">
      {!!label && <Text className="text-sm font-semibold text-ink">{label}</Text>}
      <View className={`h-14 flex-row items-center rounded-2xl border bg-surface px-4 ${border}`}>
        {!!icon && <Ionicons name={icon} size={20} color={error ? RED : focused ? colors.ink : colors.muted} />}
        <TextInput
          ref={ref}
          {...rest}
          secureTextEntry={isPassword && !visible}
          autoCapitalize={isPassword || rest.keyboardType === 'email-address' ? 'none' : rest.autoCapitalize}
          autoCorrect={isPassword ? false : rest.autoCorrect}
          placeholderTextColor={colors.muted}
          onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
          className="ml-3 flex-1 text-base text-ink"
          style={[{ paddingVertical: 0 }, style]}
        />
        {isPassword && (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            className="ml-2 h-9 w-9 items-center justify-center rounded-full"
          >
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={21} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {!!error && <Text className="text-xs font-semibold text-red-600">{error}</Text>}
    </View>
  );
});