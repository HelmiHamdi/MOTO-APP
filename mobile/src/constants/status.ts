import type { RideStatus } from '@/types';

type Tone = 'brand' | 'success' | 'warning' | 'muted';

export const STATUS: Record<RideStatus, { label: string; tone: Tone }> = {
  searching: { label: 'Recherche d’un chauffeur', tone: 'warning' },
  accepted: { label: 'Le chauffeur arrive', tone: 'warning' },
  arrived: { label: 'Chauffeur au départ', tone: 'success' },
  started: { label: 'Course en cours', tone: 'success' },
  completed: { label: 'À confirmer', tone: 'warning' },
  confirmed: { label: 'Arrivé : OK', tone: 'success' },
  disputed: { label: 'Arrivé : NON', tone: 'brand' },
  cancelled: { label: 'Annulée', tone: 'muted' },
  no_driver: { label: 'Aucun chauffeur', tone: 'muted' },
};
