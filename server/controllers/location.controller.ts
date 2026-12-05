// Position du chauffeur en temps réel
import { User } from '../models/User.js';
import { Ride } from '../models/Ride.js';
import { inTunisia } from '../utils/geo.js';
import { emitTo, emitAdmins } from '../utils/emit.js';

export async function updateLocation(driverId: string, pos: any) {
  const lat = Number(pos?.lat), lng = Number(pos?.lng);
  if (!inTunisia({ lat, lng })) return;
  const d = await User.findOneAndUpdate(
    { _id: driverId, 'driver.online': true, blocked: false },
    { 'driver.location': { type: 'Point', coordinates: [lng, lat] }, 'driver.locationAt': new Date() },
    { returnDocument: 'after' },
  );
  if (!d) return;
  const payload = { driverId, name: d.name, lat, lng, busy: !!d.driver?.currentRide };
  emitAdmins('driver:location', payload);
  if (d.driver?.currentRide) {
    const ride = await Ride.findById(d.driver.currentRide).select('client');
    if (ride) emitTo(ride.client, 'driver:location', payload);
  }
}
