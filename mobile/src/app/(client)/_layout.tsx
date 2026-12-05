import { AppTabs } from '@/components/shared/AppTabs';

export default function ClientLayout() {
  return <AppTabs tabs={[
    { name: 'home', title: 'Réserver', icon: 'map' },
    { name: 'history', title: 'Historique', icon: 'time' },
    { name: 'profile', title: 'Profil', icon: 'person' },
  ]} />;
}
