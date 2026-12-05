import { useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

/** 6 cases pour le code OTP ; un seul TextInput caché gère la saisie (et le collage / autofill SMS) */
export function OtpInput({ value, onChange, length = 6, error }: { value: string; onChange: (v: string) => void; length?: number; error?: boolean }) {
  const ref = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  return (
    <Pressable onPress={() => ref.current?.focus()} className="flex-row justify-between">
      {Array.from({ length }).map((_, i) => {
        const char = value[i] ?? '';
        const active = focused && i === Math.min(value.length, length - 1);
        const cls = error ? 'border-brand bg-brand-soft' : active ? 'border-ink bg-white' : char ? 'border-ink/30 bg-white' : 'border-line bg-surface';
        return (
          <View key={i} className={`h-14 w-12 items-center justify-center rounded-2xl border-2 ${cls}`}>
            <Text className="text-2xl font-extrabold text-ink">{char}</Text>
          </View>
        );
      })}
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={length}
        autoFocus
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
      />
    </Pressable>
  );
}