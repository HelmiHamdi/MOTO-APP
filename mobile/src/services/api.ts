// Toutes les routes du backend
import { request } from './http';
import type { DriverStats, Place, Quote, Ride, Session, User } from '@/types';

export type AuthSession = { token: string; user: User };
/** Réponse de login / register : soit une session, soit "vérifiez votre e-mail" */
export type AuthResult = AuthSession | { needsVerification: true; email: string };
type Ok = { ok: boolean };

export type Money = { millimes: number; rides: number };
export type DriverEarnings = {
  today: Money; week: Money; month: Money;
  total: Money & { km: number };
  days: (Money & { date: string })[];
};
export type DriverVehicle = {
  vehicleType: 'moto' | 'car'; model?: string; plate?: string; color?: string; year?: number;
  docs: Record<'cin' | 'license' | 'registration' | 'insurance', boolean>;
  docsComplete: boolean; approved: boolean;
};

export const authApi = {
  // body login : { identifier, password }  (identifier = e-mail ou téléphone)
  login: (body: Record<string, string>) => request<AuthResult>('/auth/login', body),
  // body register : { firstName, lastName, email, phone, password, role, vehicleType, ...infos chauffeur }
  register: (body: Record<string, string>) => request<AuthResult>('/auth/register', body),
  me: () => request<Session>('/me'),

  // Le code OTP est géré par Clerk (hooks/useEmailOtp) ; on envoie ensuite le jeton Clerk au serveur
  verifyEmail: (clerkToken: string) => request<AuthSession>('/auth/verify-email', { clerkToken }),
  resetPassword: (clerkToken: string, password: string) =>
    request<AuthSession>('/auth/reset-password', { clerkToken, password }),

  // Modifier le mot de passe (connecté : le token est ajouté par request)
  changePassword: (currentPassword: string, newPassword: string) =>
    request<AuthSession>('/me/password', { currentPassword, newPassword }),

  // Notifications push
  savePushToken: (token: string) => request<Ok>('/me/push-token', { token }),

  // Mettre à jour le profil (connecté : le token est ajouté par request)
  updateProfile: (body: { firstName: string; lastName: string; phone: string; motoModel?: string; plate?: string }) =>
    request<AuthSession>('/me', body, 'PATCH'),
};

export const rideApi = {
  search: (q: string) => request<Place[]>(`/geocode?q=${encodeURIComponent(q)}`),
  quote: (pickup: Place, dropoff: Place, vehicleType: 'moto' | 'car' = 'moto') =>
    request<Quote>('/quotes', { pickup, dropoff, vehicleType }),
  create: (quoteId: string) => request<Ride>('/rides', { quoteId }),
  cancel: (id: string) => request<Ride>(`/rides/${id}/cancel`, {}),
  feedback: (id: string, ok: boolean, rating: number, comment: string) =>
    request<Ride>(`/rides/${id}/feedback`, { ok, rating, comment }),
  history: () => request<Ride[]>('/rides'),
};

export const driverApi = {
  setOnline: (online: boolean) => request<{ online: boolean }>('/driver/online', { online }),
  accept: (id: string) => request<Ride>(`/driver/rides/${id}/accept`, {}),
  refuse: (id: string) => request<Ok>(`/driver/rides/${id}/refuse`, {}),
  setStatus: (id: string, status: string) => request<Ride>(`/driver/rides/${id}/status`, { status }),
  stats: () => request<DriverStats>('/driver/stats'),
  earnings: () => request<DriverEarnings>('/driver/earnings'),
  vehicle: () => request<DriverVehicle>('/driver/vehicle'),
};

export type AdminStats = {
  clients: number; drivers: number; online: number; active: number;
  disputes: number; completed: number; totalMillimes: number;
};
export type AdminUser = {
  _id: string; name: string; email?: string; phone: string; blocked?: boolean;
  driver?: { approved?: boolean; online?: boolean; plate?: string; motoModel?: string; cin?: string; license?: string; vehicleType?: 'moto' | 'car' };
  stats?: { total: number; completed: number; disputed: number; totalMillimes: number; rating?: number | null };
};
export type AdminRide = {
  _id: string; status: string; priceMillimes: number; createdAt: string; adminNote?: string | null;
  client?: { name: string; phone: string } | null;
  driver?: { name: string; phone: string } | null;
  feedback?: { rating?: number; comment?: string };
};

export const adminApi = {
  stats: () => request<AdminStats>('/admin/stats'),
  users: (role: 'client' | 'driver') => request<AdminUser[]>(`/admin/users?role=${role}`),
  updateUser: (id: string, changes: { approved?: boolean; blocked?: boolean }) =>
    request<Ok>(`/admin/users/${id}`, changes, 'PATCH'),
  rides: (status?: string) => request<AdminRide[]>(`/admin/rides${status ? `?status=${status}` : ''}`),
  cancelRide: (id: string) => request<unknown>(`/admin/rides/${id}/cancel`, {}),
  addNote: (id: string, note: string) => request<Ok>(`/admin/rides/${id}/note`, { note }),
  liveDrivers: () => request<AdminUser[]>('/admin/live'),
};