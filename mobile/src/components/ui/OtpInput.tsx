import { useCallback, useEffect, useRef, useState } from 'react';
import { InteractionManager, Pressable, Text, TextInput, View } from 'react-native';

type Props = {
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  length?: number;
};

export function OtpInput({ value, onChange, error, length = 6 }: Props) {
  const input = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  // Sur Android, focus() ne fait rien si le champ est déjà focalisé
  // mais que le clavier est fermé : on fait donc blur() puis focus().
  const openKeyboard = useCallback(() => {
    input.current?.blur();
    setTimeout(() => input.current?.focus(), 50);
  }, []);

  // Ouverture automatique, une fois la transition d'écran terminée
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const task = InteractionManager.runAfterInteractions(() => {
      t = setTimeout(openKeyboard, 250);
    });
    return () => { task.cancel(); clearTimeout(t); };
  }, [openKeyboard]);

  const active = Math.min(value.length, length - 1);

  return (
    <Pressable onPress={openKeyboard}>
      <View className="flex-row justify-between" pointerEvents="none">
        {Array.from({ length }, (_, i) => (
          <View
            key={i}
            className={`h-14 w-12 items-center justify-center rounded-xl border-2 bg-white ${
              error ? 'border-red-500' : focused && i === active ? 'border-black' : 'border-slate-200'
            }`}
          >
            <Text className="text-2xl font-bold text-ink">{value[i] ?? ''}</Text>
          </View>
        ))}
      </View>

      {/* Champ réel, invisible mais avec une taille non nulle */}
      <TextInput
        ref={input}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, length))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        caretHidden
        style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0.01 }}
      />
    </Pressable>
  );
}