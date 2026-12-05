import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { errorMessage } from '@/utils/format';

// Exécute une action avec indicateur de chargement et message d'erreur
export function useAction() {
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (action: () => Promise<unknown>) => {
    setBusy(true);
    try { await action(); } catch (e) { Alert.alert('Oups', errorMessage(e)); } finally { setBusy(false); }
  }, []);
  return { busy, run };
}
