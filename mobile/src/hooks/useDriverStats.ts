import { useCallback, useEffect, useState } from 'react';
import { driverApi } from '@/services/api';
import type { DriverStats } from '@/types';

export function useDriverStats() {
  const [stats, setStats] = useState<DriverStats | null>(null);
  const reload = useCallback(() => { driverApi.stats().then(setStats).catch(() => {}); }, []);
  useEffect(() => { reload(); }, [reload]);
  return { stats, reload };
}
