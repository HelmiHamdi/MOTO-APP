import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { money } from '@/utils/format';
import type { Ride } from '@/types';

export function ArrivalConfirm({ ride, onAnswer, busy }: { ride: Ride; onAnswer: (ok: boolean, rating: number, comment: string) => void; busy: boolean }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  return (
    <>
      <Text className="text-center text-xl font-extrabold text-ink">Êtes-vous arrivé à la bonne place ?</Text>
      <Text className="text-center text-muted">À payer en espèces : <Text className="font-bold text-ink">{money(ride.priceMillimes)}</Text></Text>
      <View className="flex-row justify-center gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} accessibilityLabel={`${n} étoiles`} onPress={() => setRating(n)}>
            <Ionicons name={n <= rating ? 'star' : 'star-outline'} size={34} color="#F59E0B" />
          </Pressable>
        ))}
      </View>
      <Input icon="chatbubble-outline" placeholder="Commentaire (surtout si NON)" value={comment} onChangeText={setComment} maxLength={500} />
      <Button title="OK, je suis arrivé" icon="thumbs-up" variant="success" onPress={() => onAnswer(true, rating, comment)} loading={busy} />
      <Button title="NON, il y a un problème" icon="alert-circle" variant="danger" onPress={() => onAnswer(false, rating, comment)} disabled={busy} />
    </>
  );
}
