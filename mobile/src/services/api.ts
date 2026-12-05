// Toutes les routes du backend
import { request } from './http';
import type { DriverStats, Place, Quote, Ride, Session, User } from '@/types';

type AuthResult = { token: string; user: User };

export const authApi = {
  login: (body: Record<string, string>) => request<AuthResult>('/auth/login', body),
  register: (body: Record<string, string>) => request<AuthResult>('/auth/register', body),
  me: () => request<Session>('/me'),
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
  refuse: (id: string) => request<{ ok: boolean }>(`/driver/rides/${id}/refuse`, {}),
  setStatus: (id: string, status: string) => request<Ride>(`/driver/rides/${id}/status`, { status }),
  stats: () => request<DriverStats>('/driver/stats'),
};
