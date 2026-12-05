export const money = (millimes: number) => `${(millimes / 1000).toFixed(3)} DT`;
export const km = (value: number) => `${value.toFixed(1)} km`;
export const date = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Une erreur est survenue');
