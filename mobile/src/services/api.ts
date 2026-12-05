// Toutes les routes du backend
import { request } from './http';
import type { DriverStats, Place, Quote, Ride, Session, User } from '@/types';

export type AuthSession = { token: string; user: User };
/** Réponse de login / register : soit une session, soit "vérifiez votre e-mail" */
export type AuthResult = AuthSession | { needsVerification: true; email: string };
type Ok = { ok: boolean };

export const authApi = {
  // body login : { identifier, password }  (identifier = e-mail ou téléphone)
  login: (body: Record<string, string>) => request<AuthResult>('/auth/login', body),
  // body register : { firstName, lastName, email, phone, password, role, ...infos chauffeur }
  register: (body: Record<string, string>) => request<AuthResult>('/auth/register', body),
  me: () => request<Session>('/me'),

  // Le code OTP est géré par Clerk (hooks/useEmailOtp) ; on envoie ensuite le jeton Clerk au serveur
  verifyEmail: (clerkToken: string) => request<AuthSession>('/auth/verify-email', { clerkToken }),
  resetPassword: (clerkToken: string, password: string) =>
    request<AuthSession>('/auth/reset-password', { clerkToken, password }),

  // Modifier le mot de passe (connecté : le token est ajouté par request)
  changePassword: (currentPassword: string, newPassword: string) =>
    request<AuthSession>('/me/password', { currentPassword, newPassword }),
};

export const rideApi = {
  search: (q: string) => request<Place[]>(`/geocode?q=${encodeURIComponent(q)}`),
  quote: (pickup: Place, dropoff: Place) => request<Quote>('/quotes', { pickup, dropoff }),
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
};