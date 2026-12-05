import { type ComponentProps } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/colors';

export type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  tone?: 'danger' | 'success';
  onConfirm: () => unknown | Promise<unknown>;
};

type Props = {
  /** null = alerte fermée */
  options: ConfirmOptions | null;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Alerte moderne « Confirmer / Refuser » */
export function ConfirmDialog({ options, loading, onConfirm, onCancel }: Props) {
  const color = options?.tone === 'success' ? '#059669' : colors.brand;
  const cancel = () => { if (!loading) onCancel(); };

  return (
    <Modal visible={!!options} transparent animationType="fade" statusBarTranslucent onRequestClose={cancel}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 28, backgroundColor: 'rgba(15,23,42,0.6)' }}>
        <Pressable onPress={cancel} accessibilityLabel="Fermer" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
        {options && (
          <View style={{ backgroundColor: '#fff', borderRadius: 28, padding: 24, alignItems: 'center', elevation: 12 }}>
            <View style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: `${color}1A` }}>
              <Ionicons name={options.icon ?? 'help-circle'} size={38} color={color} />
            </View>
            <Text className="mt-4 text-center text-xl font-bold text-ink">{options.title}</Text>
            <Text className="mt-2 text-center text-base text-muted">{options.message}</Text>
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
              <Pressable onPress={cancel} disabled={loading}
                style={{ flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center', backgroundColor: '#f1f5f9', opacity: loading ? 0.5 : 1 }}>
                <Text className="font-semibold text-ink">{options.cancelLabel ?? 'Refuser'}</Text>
              </Pressable>
              <Pressable onPress={onConfirm} disabled={loading}
                style={{ flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center', backgroundColor: color }}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text className="font-semibold text-white">{options.confirmLabel ?? 'Confirmer'}</Text>}
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}