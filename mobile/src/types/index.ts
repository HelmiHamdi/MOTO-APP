export type Role = 'client' | 'driver' | 'admin';
export type RideStatus =
  | 'searching' | 'accepted' | 'arrived' | 'started' | 'completed'
  | 'confirmed' | 'disputed' | 'cancelled' | 'no_driver';

export interface User {
  id: string;
  role: Role;
  name: string;
  firstName: string;
  lastName: string;
  email?: string;
  emailVerified: boolean;
  phone: string;
  driver?: {
    approved: boolean;
    online: boolean;
    plate: string;
    motoModel: string;
    vehicleType?: 'moto' | 'car';   // nouveau
    docsComplete?: boolean;         // nouveau
  };
}
export interface Place { lat: number; lng: number; address: string }
export interface Coordinate { latitude: number; longitude: number }
export interface Person {
  _id: string;
  name: string;
  phone: string;
  driver?: { motoModel: string; plate: string; location?: { coordinates: [number, number] } };
}
export interface Trip {
  _id: string;
  pickup: Place;
  dropoff: Place;
  distanceKm: number;
  durationMin: number;
  priceMillimes: number;
  path?: Coordinate[];
}
export interface Quote extends Trip { estimated: boolean }
export interface Ride extends Trip {
  status: RideStatus;
  client: Person;
  driver?: Person;
  createdAt: string;
  pickupDistanceKm?: number;
  feedback?: { ok: boolean; rating?: number; comment?: string };
}
export interface Session { user: User; activeRide: Ride | null; offer: Ride | null }
export interface DriverStats { rides: number; totalMillimes: number; km: number }
export interface DriverPosition { lat: number; lng: number }
