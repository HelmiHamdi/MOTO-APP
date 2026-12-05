import { Text, View } from 'react-native';

/** Petite jauge de robustesse sous le champ « nouveau mot de passe » */
export function PasswordStrength({ value }: { value: string }) {
  if (!value) return null;
  let score = 0;
  if (value.length >= 6) score++;
  if (value.length >= 10) score++;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) score++;
  const levels = [
    { label: 'Trop court', color: 'bg-brand', text: 'text-brand' },
    { label: 'Faible', color: 'bg-brand', text: 'text-brand' },
    { label: 'Moyen', color: 'bg-amber-500', text: 'text-amber-600' },
    { label: 'Bon', color: 'bg-emerald-500', text: 'text-emerald-600' },
    { label: 'Excellent', color: 'bg-emerald-600', text: 'text-emerald-700' },
  ];
  const l = levels[score];
  return (
    <View className="-mt-1 gap-1.5">
      <View className="flex-row gap-1.5">
        {[0, 1, 2, 3].map((i) => <View key={i} className={`h-1.5 flex-1 rounded-full ${i < score ? l.color : 'bg-line'}`} />)}
      </View>
      <Text className={`text-xs font-medium ${l.text}`}>{l.label}</Text>
    </View>
  );
}