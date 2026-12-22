import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Linking, Platform, Pressable, RefreshControl, ScrollView, StatusBar as NativeStatusBar, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { ConfirmDialog, type ConfirmOptions } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/context/AuthContext';
import { adminApi, type AdminRide, type AdminStats, type AdminUser } from '@/services/api';
import { createSocket } from '@/services/socket';
import { colors } from '@/constants/colors';
import { errorMessage } from '@/utils/format';

type Icon = ComponentProps<typeof Ionicons>['name'];
type Tab = 'home' | 'drivers' | 'clients' | 'rides';

const TABS: { key: Tab; label: string; icon: Icon; active: Icon }[] = [
  { key: 'home', label: 'Accueil', icon: 'grid-outline', active: 'grid' },
  { key: 'drivers', label: 'Chauffeurs', icon: 'bicycle-outline', active: 'bicycle' },
  { key: 'clients', label: 'Clients', icon: 'people-outline', active: 'people' },
  { key: 'rides', label: 'Courses', icon: 'map-outline', active: 'map' },
];

const FILTERS: Record<Tab, { label: string; value: string }[]> = {
  home: [],
  drivers: [
    { label: 'Tous', value: '' }, { label: 'En ligne', value: 'online' },
    { label: 'À approuver', value: 'pending' }, { label: 'Bloqués', value: 'blocked' },
  ],
  clients: [{ label: 'Tous', value: '' }, { label: 'Bloqués', value: 'blocked' }],
  rides: [
    { label: 'Toutes', value: '' }, { label: 'En recherche', value: 'searching' },
    { label: 'Litiges', value: 'disputed' }, { label: 'Annulées', value: 'cancelled' },
  ],
};

const STATUS: Record<string, { label: string; box: string; text: string }> = {
  searching: { label: 'En recherche', box: 'bg-amber-100', text: 'text-amber-700' },
  accepted: { label: 'Acceptée', box: 'bg-sky-100', text: 'text-sky-700' },
  arrived: { label: 'Au départ', box: 'bg-sky-100', text: 'text-sky-700' },
  started: { label: 'En cours', box: 'bg-sky-100', text: 'text-sky-700' },
  confirmed: { label: 'Confirmée', box: 'bg-emerald-100', text: 'text-emerald-700' },
  no_driver: { label: 'Aucun chauffeur', box: 'bg-slate-100', text: 'text-slate-600' },
  completed: { label: 'Terminée', box: 'bg-emerald-100', text: 'text-emerald-700' },
  disputed: { label: 'Litige', box: 'bg-red-100', text: 'text-red-700' },
  cancelled: { label: 'Annulée', box: 'bg-slate-100', text: 'text-slate-600' },
};

const PAGE_SIZE = 10;

const money = (m: number) => `${(m / 1000).toFixed(3)} DT`;
const initials = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
const shadow = { elevation: 2, shadowColor: '#0f172a', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } };

export default function Admin() {
  const { signOut } = useAuth();
  const insets = useSafeAreaInsets();
  // Hauteur de la barre d’état (secours Android si insets.top vaut 0)
  const topSpace = Math.max(insets.top, Platform.OS === 'android' ? NativeStatusBar.currentHeight ?? 0 : 0);
  const [tab, setTab] = useState<Tab>('home');
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [rides, setRides] = useState<AdminRide[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const [acting, setActing] = useState(false);
  const pending = useRef(false); // évite un double appui
  const rideFilter = tab === 'rides' ? filter : '';
  const [page, setPage] = useState(0);
  const list = useRef<ScrollView>(null);

  // Retour à la première page quand l'onglet, le filtre ou la recherche change
  useEffect(() => { setPage(0); }, [tab, filter, query]);

  const load = useCallback(async (silent = false) => {
    const id = ++latest.current; // ignore les réponses d'un ancien onglet
    const fresh = () => id === latest.current;
    if (!silent) setLoading(true);
    setError('');
    try {
      if (tab === 'home') { const d = await adminApi.stats(); if (fresh()) setStats(d); }
      else if (tab === 'rides') { const d = await adminApi.rides(rideFilter); if (fresh()) setRides(d); }
      else { const d = await adminApi.users(tab === 'drivers' ? 'driver' : 'client'); if (fresh()) setUsers(d); }
    } catch (e) { if (fresh()) setError(errorMessage(e)); }
    if (fresh()) setLoading(false);
  }, [tab, rideFilter]);

  useEffect(() => { load(); }, [load]);

  // Temps réel : le serveur envoie 'ride:update' aux administrateurs
  const reload = useRef(load);
  reload.current = load;
  useEffect(() => {
    const socket = createSocket();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer); // regroupe les événements rapprochés
      timer = setTimeout(() => reload.current(true), 500);
    };
    socket.on('ride:update', refresh);
    socket.on('connect', refresh); // rattrape ce qui a été manqué pendant une coupure
    return () => { clearTimeout(timer); socket.disconnect(); };
  }, []);

  const open = (t: Tab, f = '') => {
    if (t !== tab) { setUsers([]); setRides([]); setQuery(''); setTab(t); }
    setFilter(f);
  };

  const run = async (action: () => Promise<unknown>) => {
    try { await action(); await load(); }
    catch (e) { setError(errorMessage(e)); }
  };

  const accept = async () => {
    if (!dialog || pending.current) return;
    pending.current = true; setActing(true);
    try { await dialog.onConfirm(); }
    catch (e) { setError(errorMessage(e)); }
    pending.current = false; setActing(false); setDialog(null);
  };

  const q = query.trim().toLowerCase();
  const shownUsers = users.filter((u) =>
    (!q || `${u.name} ${u.phone} ${u.email ?? ''}`.toLowerCase().includes(q)) &&
    (filter === 'online' ? u.driver?.online : filter === 'pending' ? !u.driver?.approved : filter === 'blocked' ? u.blocked : true));
  const count = tab === 'rides' ? rides.length : shownUsers.length;
  const isList = tab !== 'home';
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const start = current * PAGE_SIZE;

  const goTo = (p: number) => {
    setPage(p);
    list.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <View className="flex-1 bg-slate-50">
      <StatusBar style="dark" />
      {/* Zone de la barre d’état : blanche, le bleu commence en dessous */}
      <View style={{ height: topSpace, backgroundColor: '#fff' }} />
      <View style={{ backgroundColor: colors.brand, marginHorizontal: 12, marginTop: 8, borderRadius: 28 }}>
        <View className="gap-4 px-5 py-5">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-sm text-white/80">Moto TN · Administration</Text>
              <Text className="text-3xl font-bold text-white">{TABS.find((t) => t.key === tab)!.label}</Text>
            </View>
            <Pressable onPress={() => setDialog({ title: 'Déconnexion', message: 'Voulez-vous vous déconnecter ?', icon: 'log-out-outline', onConfirm: signOut })}
              className="h-11 w-11 items-center justify-center rounded-full bg-white/20">
              <Ionicons name="log-out-outline" size={22} color="#fff" />
            </Pressable>
          </View>
          {(tab === 'drivers' || tab === 'clients') && (
            <View className="flex-row items-center gap-2 rounded-2xl bg-white px-4">
              <Ionicons name="search" size={18} color="#94a3b8" />
              <TextInput value={query} onChangeText={setQuery} placeholder="Nom, téléphone, e-mail" placeholderTextColor="#94a3b8"
                className="flex-1 py-3 text-ink" autoCapitalize="none" />
              {!!query && <Pressable onPress={() => setQuery('')} hitSlop={8}><Ionicons name="close-circle" size={18} color="#94a3b8" /></Pressable>}
            </View>
          )}
        </View>
      </View>

      {isList && (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, gap: 8 }}>
            {FILTERS[tab].map((f) => (
              <Pressable key={f.value} onPress={() => setFilter(f.value)}
                className={`rounded-full border px-4 py-2 ${filter === f.value ? 'border-brand bg-brand' : 'border-line bg-white'}`}>
                <Text className={`font-medium ${filter === f.value ? 'text-white' : 'text-ink'}`}>{f.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView
        ref={list}
        className="flex-1"
        contentContainerStyle={{ padding: 20, gap: 14 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => load()} colors={[colors.brand]} tintColor={colors.brand} />}
      >
        {!!error && (
          <View className="flex-row items-center gap-2 rounded-2xl bg-brand-soft p-4">
            <Ionicons name="alert-circle" size={20} color={colors.brand} />
            <Text className="flex-1 text-brand">{error}</Text>
          </View>
        )}

        {tab === 'home' && stats && (
          <>
            <View className="gap-1 rounded-3xl bg-slate-900 p-6" style={shadow}>
              <Text className="text-white/70">Total des courses terminées</Text>
              <Text className="text-4xl font-bold text-white">{money(stats.totalMillimes)}</Text>
              <Text className="text-white/70">{stats.completed} courses</Text>
            </View>
            <View className="flex-row flex-wrap justify-between gap-y-3">
              <Stat icon="people" label="Clients" value={stats.clients} onPress={() => open('clients')} />
              <Stat icon="bicycle" label="Chauffeurs" value={stats.drivers} onPress={() => open('drivers')} />
              <Stat icon="radio" label="En ligne" value={stats.online} onPress={() => open('drivers', 'online')} />
              <Stat icon="navigate" label="Courses actives" value={stats.active} onPress={() => open('rides')} />
            </View>
            <Pressable onPress={() => open('rides', 'disputed')} className="flex-row items-center gap-3 rounded-3xl bg-white p-5" style={shadow}>
              <IconCircle icon="warning" />
              <View className="flex-1">
                <Text className="text-base font-semibold text-ink">Litiges à traiter</Text>
                <Text className="text-muted">{stats.disputes} sans note</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
            </Pressable>
          </>
        )}

        {isList && !loading && !error && (
          <Text className="text-sm text-muted">{count} résultat{count > 1 ? 's' : ''}</Text>
        )}

        {(tab === 'drivers' || tab === 'clients') && shownUsers.slice(start, start + PAGE_SIZE).map((u) => (
          <UserCard key={u._id} user={u} isDriver={tab === 'drivers'}
            onApprove={() => setDialog({
              title: u.name,
              message: u.driver?.approved ? 'Retirer l’approbation de ce chauffeur ?' : 'Approuver ce chauffeur ?',
              icon: u.driver?.approved ? 'close-circle' : 'checkmark-circle',
              tone: u.driver?.approved ? 'danger' : 'success',
              onConfirm: () => run(() => adminApi.updateUser(u._id, { approved: !u.driver?.approved })),
            })}
            onBlock={() => setDialog({
              title: u.name,
              message: u.blocked ? 'Débloquer ce compte ?' : 'Bloquer ce compte ?',
              icon: u.blocked ? 'lock-open' : 'ban',
              tone: u.blocked ? 'success' : 'danger',
              onConfirm: () => run(() => adminApi.updateUser(u._id, { blocked: !u.blocked })),
            })} />
        ))}

        {tab === 'rides' && rides.slice(start, start + PAGE_SIZE).map((r) => (
          <RideCard key={r._id} ride={r}
            onCancel={() => setDialog({
              title: 'Annuler la course', message: 'Confirmer l’annulation de cette course ?', icon: 'close-circle',
              onConfirm: () => run(() => adminApi.cancelRide(r._id)),
            })}
            onNote={(note) => run(() => adminApi.addNote(r._id, note))} />
        ))}

        {isList && count > PAGE_SIZE && (
          <View className="flex-row items-center gap-3">
            <PageButton icon="chevron-back" label="Précédent" disabled={current === 0} onPress={() => goTo(current - 1)} />
            <Text className="font-semibold text-ink">{current + 1} / {pages}</Text>
            <PageButton icon="chevron-forward" label="Suivant" disabled={current === pages - 1} onPress={() => goTo(current + 1)} />
          </View>
        )}

        {isList && !loading && !error && count === 0 && (
          <View className="items-center gap-3 py-12">
            <IconCircle icon="file-tray-outline" />
            <Text className="text-muted">Aucun résultat</Text>
          </View>
        )}
      </ScrollView>

      <SafeAreaView edges={['bottom']} className="border-t border-line bg-white">
        <View className="flex-row px-2 py-2">
          {TABS.map((t) => {
            const on = t.key === tab;
            return (
              <Pressable key={t.key} onPress={() => open(t.key)} className="flex-1 items-center gap-1">
                <View className={`rounded-full px-5 py-1 ${on ? 'bg-brand-soft' : ''}`}>
                  <Ionicons name={on ? t.active : t.icon} size={22} color={on ? colors.brand : '#94a3b8'} />
                </View>
                <Text className={`text-xs font-semibold ${on ? 'text-brand' : 'text-muted'}`}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>

      <ConfirmDialog options={dialog} loading={acting} onConfirm={accept} onCancel={() => setDialog(null)} />
    </View>
  );
}

function PageButton({ icon, label, disabled, onPress }: { icon: Icon; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
      className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-brand py-3" style={{ opacity: disabled ? 0.4 : 1 }}>
      <Ionicons name={icon} size={18} color="#fff" />
      <Text className="font-semibold text-white">{label}</Text>
    </Pressable>
  );
}

function IconCircle({ icon }: { icon: Icon }) {
  return (
    <View className="h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft">
      <Ionicons name={icon} size={24} color={colors.brand} />
    </View>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <View className="gap-3 rounded-3xl bg-white p-4" style={shadow}>{children}</View>;
}

function Stat({ icon, label, value, onPress }: { icon: Icon; label: string; value: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className="w-[48%] gap-2 rounded-3xl bg-white p-4" style={shadow}>
      <IconCircle icon={icon} />
      <Text className="text-3xl font-bold text-ink">{value}</Text>
      <Text className="text-muted">{label}</Text>
    </Pressable>
  );
}

function Badge({ label, box, text }: { label: string; box: string; text: string }) {
  return <View className={`rounded-full px-3 py-1 ${box}`}><Text className={`text-xs font-semibold ${text}`}>{label}</Text></View>;
}

function Line({ icon, children }: { icon: Icon; children: ReactNode }) {
  return (
    <View className="flex-row items-center gap-2">
      <Ionicons name={icon} size={16} color="#94a3b8" />
      <Text className="flex-1 text-muted">{children}</Text>
    </View>
  );
}

function Action({ icon, label, onPress, outline }: { icon: Icon; label: string; onPress: () => void; outline?: boolean }) {
  return (
    <Pressable onPress={onPress}
      className={`flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-brand py-3 ${outline ? 'bg-white' : 'bg-brand'}`}>
      <Ionicons name={icon} size={18} color={outline ? colors.brand : '#fff'} />
      <Text className={`font-semibold ${outline ? 'text-brand' : 'text-white'}`}>{label}</Text>
    </Pressable>
  );
}

function UserCard({ user: u, isDriver, onApprove, onBlock }: { user: AdminUser; isDriver: boolean; onApprove: () => void; onBlock: () => void }) {
  return (
    <Card>
      <View className="flex-row items-center gap-3">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-brand-soft">
          <Text className="text-base font-bold text-brand">{initials(u.name)}</Text>
          {isDriver && u.driver?.online && <View className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />}
        </View>
        <View className="flex-1">
          <Text className="text-base font-semibold text-ink">{u.name}</Text>
          <Text className="text-muted">{u.phone}</Text>
        </View>
        <Pressable onPress={() => Linking.openURL(`tel:${u.phone}`)} className="h-10 w-10 items-center justify-center rounded-full bg-emerald-50">
          <Ionicons name="call" size={18} color="#059669" />
        </Pressable>
      </View>

      <View className="flex-row flex-wrap gap-2">
        {u.blocked && <Badge label="Bloqué" box="bg-red-100" text="text-red-700" />}
        {isDriver && (u.driver?.approved
          ? <Badge label="Approuvé" box="bg-emerald-100" text="text-emerald-700" />
          : <Badge label="À approuver" box="bg-amber-100" text="text-amber-700" />)}
        {isDriver && u.driver?.online && <Badge label="En ligne" box="bg-sky-100" text="text-sky-700" />}
      </View>

      <View className="gap-1.5">
        {!!u.email && <Line icon="mail-outline">{u.email}</Line>}
        {isDriver && !!u.driver?.plate && <Line icon="bicycle-outline">{u.driver.motoModel} · {u.driver.plate}</Line>}
        {isDriver && !!u.driver?.cin && <Line icon="card-outline">CIN {u.driver.cin} · Permis {u.driver.license}</Line>}
        {u.stats && <Line icon="stats-chart-outline">{u.stats.completed}/{u.stats.total} courses · {money(u.stats.totalMillimes)}</Line>}
        {isDriver && !!u.stats?.rating && <Line icon="star">{u.stats.rating.toFixed(1)} / 5</Line>}
      </View>

      <View className="flex-row gap-2">
        {isDriver && <Action icon={u.driver?.approved ? 'close-circle-outline' : 'checkmark-circle'} outline={u.driver?.approved}
          label={u.driver?.approved ? 'Retirer' : 'Approuver'} onPress={onApprove} />}
        <Action icon={u.blocked ? 'lock-open-outline' : 'ban-outline'} outline label={u.blocked ? 'Débloquer' : 'Bloquer'} onPress={onBlock} />
      </View>
    </Card>
  );
}

function RideCard({ ride, onCancel, onNote }: { ride: AdminRide; onCancel: () => void; onNote: (note: string) => void }) {
  const [note, setNote] = useState(ride.adminNote ?? '');
  const status = STATUS[ride.status] ?? { label: ride.status, box: 'bg-sky-100', text: 'text-sky-700' };
  const canCancel = ['searching', 'accepted', 'arrived', 'started'].includes(ride.status);
  return (
    <Card>
      <View className="flex-row items-center justify-between">
        <Text className="text-xl font-bold text-ink">{money(ride.priceMillimes)}</Text>
        <Badge {...status} />
      </View>
      <View className="gap-1.5">
        <Line icon="time-outline">{new Date(ride.createdAt).toLocaleString('fr-FR')}</Line>
        <Line icon="person-outline">Client : {ride.client ? `${ride.client.name} (${ride.client.phone})` : '—'}</Line>
        <Line icon="bicycle-outline">Chauffeur : {ride.driver ? `${ride.driver.name} (${ride.driver.phone})` : '—'}</Line>
        {!!ride.feedback?.comment && <Line icon="chatbubble-outline">{ride.feedback.comment}</Line>}
      </View>
      {ride.status === 'disputed' && (
        <View className="gap-2">
          <TextInput value={note} onChangeText={setNote} maxLength={500} multiline placeholder="Note de l’administrateur" placeholderTextColor="#94a3b8"
            className="rounded-2xl border border-line bg-slate-50 p-3 text-ink" />
          {!!note.trim() && <View className="flex-row"><Action icon="save-outline" label="Enregistrer la note" onPress={() => onNote(note.trim())} /></View>}
        </View>
      )}
      {canCancel && <View className="flex-row"><Action icon="close-circle-outline" outline label="Annuler la course" onPress={onCancel} /></View>}
    </Card>
  );
}