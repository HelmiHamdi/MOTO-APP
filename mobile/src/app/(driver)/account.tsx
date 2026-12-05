import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { StatsRow } from '@/components/driver/OnlinePanel';
import { Profile } from '@/components/shared/Profile';
import { useDriverStats } from '@/hooks/useDriverStats';

export default function Account() {
  const { stats, reload } = useDriverStats();
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  return <Profile><StatsRow stats={stats} /></Profile>;
}
