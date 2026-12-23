import { Platform, Pressable, ScrollView, StatusBar as NativeStatusBar, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { ConfirmDialog, type ConfirmOptions } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/context/AuthContext';
import { errorMessage } from '@/utils/format';

type Icon = keyof typeof Ionicons.glyphMap;
type Row = [icon: Icon, label: string, value: string];

// Bleu, blanc et noir
const C = { page: '#ffffff', top: '#dbeafe', soft: '#e8f1ff', mid: '#0b5ed7', strong: '#0b5ed7', dark: '#0a0a0a', row: '#f3f8ff' };

const initials = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

function InfoRow({ icon, label, value }: { icon: Icon; label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.row, borderRadius: 18, padding: 14, gap: 12 }}>
      <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: C.soft }}>
        <Ionicons name={icon} size={20} color={C.strong} />
      </View>
      <View style={{ flex: 1 }}>
        <Text className="text-xs text-muted">{label}</Text>
        <Text numberOfLines={1} className="text-base font-semibold text-ink">{value}</Text>
      </View>
    </View>
  );
}

function ActionButton({ icon, label, onPress, filled }: { icon: Icon; label: string; onPress: () => void; filled?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: 30, backgroundColor: filled ? C.strong : C.soft }}>
      <Ionicons name={icon} size={20} color={filled ? '#fff' : C.strong} />
      <Text style={{ fontWeight: '700', fontSize: 15, color: filled ? '#fff' : C.strong }}>{label}</Text>
    </Pressable>
  );
}

export function Profile({ children }: { children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { session, signOut } = useAuth();
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'infos' | 'security'>('infos');
  if (!session) return null;
  const { user } = session;

  // Hauteur de la barre d’état (secours Android si insets.top vaut 0)
  const topSpace = Math.max(insets.top, Platform.OS === 'android' ? NativeStatusBar.currentHeight ?? 0 : 0);
  const isDriver = user.role === 'driver';

  const rows: Row[] = [
    ['person-outline', 'Prénom', user.firstName || user.name],
    ['people-outline', 'Nom', user.lastName || '—'],
    ...(user.email ? [['mail-outline', 'E-mail', user.email] as Row] : []),
    ['call-outline', 'Téléphone', `+216 ${user.phone}`],
    ...(user.driver ? [
      ['bicycle-outline', 'Moto', user.driver.motoModel || '—'] as Row,
      ['card-outline', 'Immatriculation', user.driver.plate || '—'] as Row,
    ] : []),
  ];

  const editProfile = () => router.push('/edit-profile');

  const askSignOut = () => {
    setError('');
    setDialog({
      title: 'Déconnexion',
      message: 'Voulez-vous vous déconnecter ?',
      icon: 'log-out-outline',
      cancelLabel: 'Annuler',
      confirmLabel: 'Déconnecter',
      onConfirm: signOut,
    });
  };

  const accept = async () => {
    if (!dialog || busy) return;
    setBusy(true);
    try { await dialog.onConfirm(); }
    catch (e) { setError(errorMessage(e)); }
    setBusy(false);
    setDialog(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.page }}>
      <StatusBar style="dark" />
      <View style={{ height: topSpace, backgroundColor: C.page }} />

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 36 }}>
        {/* Fond arrondi derrière l'avatar */}
        <View style={{ height: 150, overflow: 'hidden', alignItems: 'center' }}>
          <View style={{ position: 'absolute', bottom: 0, width: 640, height: 640, borderRadius: 320, backgroundColor: C.top }} />
          <Pressable onPress={() => router.push('/change-password')} accessibilityLabel="Modifier le mot de passe"
            style={{ position: 'absolute', top: 12, right: 20, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
            <Ionicons name="settings-outline" size={22} color={C.strong} />
          </Pressable>
        </View>

        {/* Avatar avec les initiales, à cheval sur le fond */}
        <View style={{ marginTop: -105, alignSelf: 'center', width: 144, height: 144, borderRadius: 72, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 5 }}>
          <View style={{ width: 130, height: 130, borderRadius: 65, backgroundColor: C.mid, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 46, fontWeight: '800', letterSpacing: 1 }}>{initials(user.name)}</Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: 22, paddingTop: 14, gap: 18 }}>
          <View style={{ alignItems: 'center' }}>
            <Text numberOfLines={2} style={{ fontSize: 28, fontWeight: '800', color: C.dark, textAlign: 'center' }}>Salut, {user.firstName || user.name}</Text>
            <Text className="mt-1 text-muted">{user.name}</Text>
          </View>

          {/* Carte du compte */}
          <View style={{ backgroundColor: C.soft, borderRadius: 22, padding: 20, alignItems: 'center', gap: 6 }}>
            <Ionicons name={user.emailVerified ? 'shield-checkmark' : 'shield-outline'} size={32} color={C.strong} />
            <Text style={{ fontSize: 17, fontWeight: '700', color: C.dark }}>{user.emailVerified ? 'Compte vérifié' : 'Mon compte'}</Text>
            <Text numberOfLines={1} className="text-center text-muted">{user.email || `+216 ${user.phone}`}</Text>
          </View>

          {/* Bandeau du rôle */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.strong, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 16, gap: 12 }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{isDriver ? 'CHAUFFEUR MOTO' : 'CLIENT MOTO TN'}</Text>
            {user.driver?.plate
              ? <Text numberOfLines={1} style={{ flex: 1, textAlign: 'right', color: '#fff', fontWeight: '600' }}>{user.driver.plate}</Text>
              : <Ionicons name={isDriver ? 'bicycle' : 'person'} size={22} color="#fff" />}
          </View>

          {children}

          {/* Onglets */}
          <View style={{ flexDirection: 'row', backgroundColor: C.soft, borderRadius: 30, padding: 5 }}>
            {([['infos', 'INFOS'], ['security', 'SÉCURITÉ']] as const).map(([key, label]) => (
              <Pressable key={key} onPress={() => setTab(key)} accessibilityRole="tab" accessibilityState={{ selected: tab === key }}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 26, backgroundColor: tab === key ? C.strong : 'transparent' }}>
                <Text style={{ fontWeight: '800', fontSize: 13, color: tab === key ? '#fff' : C.strong }}>{label}</Text>
              </Pressable>
            ))}
          </View>

          {tab === 'infos' ? (
            <View style={{ gap: 10 }}>
              {rows.map(([icon, label, value]) => <InfoRow key={label} icon={icon} label={label} value={value} />)}
              <ActionButton icon="create-outline" label="Modifier mes informations" filled onPress={editProfile} />
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              <ActionButton icon="key-outline" label="Modifier le mot de passe" onPress={() => router.push('/change-password')} />
              <ActionButton icon="log-out-outline" label="Se déconnecter" filled onPress={askSignOut} />
            </View>
          )}

          {!!error && <Text style={{ textAlign: 'center', color: C.dark }}>{error}</Text>}
        </View>
      </ScrollView>

      <ConfirmDialog options={dialog} loading={busy} onConfirm={accept} onCancel={() => setDialog(null)} />
    </View>
  );
}