import { AppTabs } from '@/components/shared/AppTabs';

export default function DriverLayout() {
  return <AppTabs tabs={[
    { name: 'dashboard', title: 'Courses', icon: 'speedometer' },
    { name: 'trips', title: 'Historique', icon: 'time' },
    { name: 'account', title: 'Profil', icon: 'person' },
  ]} />;
}
