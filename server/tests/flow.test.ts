import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { io } from 'socket.io-client';

process.env.JWT_SECRET = 'x'.repeat(40);
process.env.GOOGLE_SERVER_KEY = '';
const { createServer } = await import('../config/app.js');
const { User } = await import('../models/User.js');
const { Ride } = await import('../models/Ride.js');
const { inTunisia } = await import('../utils/geo.js');
const { tick } = await import('../controllers/dispatch.service.js');

test('villes tunisiennes acceptées, étranger refusé', () => {
  const ok = [[36.8065, 10.1815], [37.2744, 9.8739], [34.7406, 10.7603], [33.8815, 10.0982], [33.8075, 10.8451], [32.9297, 10.4518], [36.1742, 8.7049], [33.9197, 8.1335], [36.4561, 10.7376], [35.8256, 10.6411], [36.9544, 8.758], [33.5033, 11.1122], [35.5047, 11.0622], [34.7, 11.2]];
  for (const [lat, lng] of ok) assert.ok(inTunisia({ lat, lng }), `${lat},${lng}`);
  const no = [[36.9, 7.76], [32.8872, 13.1913], [48.85, 2.35], [35.4, 8.0], [33.37, 6.86]];
  for (const [lat, lng] of no) assert.ok(!inTunisia({ lat, lng }), `${lat},${lng}`);
});

test('parcours complet', async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await mongoose.syncIndexes();
  const { server, stop } = createServer();
  await new Promise((r) => server.listen(0, () => r(null)));
  const base = `http://localhost:${(server.address() as any).port}`;
  const sockets: any[] = [];
  t.after(async () => { sockets.forEach((s) => s.close()); await stop(); await mongoose.disconnect(); await mongo.stop(); });

  const call = async (method: string, path: string, body?: unknown, token?: string): Promise<{ status: number; data: any }> => {
    const r = await fetch(`${base}/api${path}`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json() };
  };
  const register = async (extra: object) => (await call('POST', '/auth/register', { password: 'secret123', ...extra })).data;

  const client = await register({ name: 'Ali', phone: '20111222' });
  const moto = { role: 'driver', cin: '01234567', license: 'A123', motoModel: 'Forza', plate: '123 TU 4567' };
  const near = await register({ ...moto, name: 'Proche', phone: '50111222' });
  const far = await register({ ...moto, name: 'Loin', phone: '50333444' });

  assert.equal((await call('POST', '/driver/online', { online: true }, near.token)).status, 403, 'non validé');
  await User.create({ role: 'admin', name: 'A', phone: '90000000', passwordHash: await (await import('bcryptjs')).default.hash('adminpass1', 4) });
  const adm = (await call('POST', '/auth/login', { phone: '90000000', password: 'adminpass1' })).data;
  assert.equal((await call('GET', '/admin/stats', null, client.token)).status, 403);

  for (const [d, lat] of [[near, 36.801], [far, 36.84]] as [any, number][]) {
    await call('PATCH', `/admin/users/${d.user.id}`, { approved: true }, adm.token);
    await call('POST', '/driver/online', { online: true }, d.token);
    const s = io(base, { auth: { token: d.token }, transports: ['websocket'] });
    sockets.push(s);
    await new Promise<void>((r) => s.on('connect', () => r()));
    s.emit('location', { lat, lng: 10.18 });
  }
  await new Promise((r) => setTimeout(r, 400));

  const pickup = { lat: 36.8, lng: 10.18 }, dropoff = { lat: 36.85, lng: 10.2 };
  assert.equal((await call('POST', '/quotes', { pickup, dropoff: { lat: 48.8, lng: 2.3 } }, client.token)).status, 400);
  const q = (await call('POST', '/quotes', { pickup, dropoff }, client.token)).data;
  assert.equal(q.priceMillimes, Math.round(q.distanceKm * 500));

  const ride = (await call('POST', '/rides', { quoteId: q._id }, client.token)).data;
  const offerOf = async (d: any) => (await call('GET', '/me', null, d.token)).data.offer;
  assert.ok(await offerOf(near), 'le plus proche reçoit la demande');
  assert.equal(await offerOf(far), null);

  // expiration de l'offre : passage au chauffeur suivant
  await Ride.updateOne({ _id: ride._id }, { offerExpiresAt: new Date(0) });
  await tick();
  assert.ok(await offerOf(far));
  assert.equal((await call('POST', `/driver/rides/${ride._id}/accept`, {}, near.token)).status, 409);
  assert.equal((await call('POST', `/driver/rides/${ride._id}/accept`, {}, far.token)).data.status, 'accepted');

  const q2 = (await call('POST', '/quotes', { pickup, dropoff }, client.token)).data;
  assert.equal((await call('POST', '/rides', { quoteId: q2._id }, client.token)).status, 409, 'une seule course active');

  assert.equal((await call('POST', `/driver/rides/${ride._id}/status`, { status: 'completed' }, far.token)).status, 409);
  for (const status of ['arrived', 'started', 'completed']) {
    assert.equal((await call('POST', `/driver/rides/${ride._id}/status`, { status }, far.token)).data.status, status);
  }
  const fb = (await call('POST', `/rides/${ride._id}/feedback`, { ok: false, comment: 'mauvaise place' }, client.token)).data;
  assert.equal(fb.status, 'disputed');
  assert.equal((await call('GET', '/rides', null, client.token)).data.length, 1);
  const drivers = (await call('GET', '/admin/users?role=driver', null, adm.token)).data;
  assert.equal(drivers.find((d: any) => d.name === 'Loin').stats.completed, 1);
  assert.equal(drivers[0].passwordHash, undefined);
  assert.equal((await call('GET', '/admin/stats', null, adm.token)).data.disputes, 1);

  // annulation : le chauffeur réservé est libéré
  const r3 = (await call('POST', '/rides', { quoteId: q2._id }, client.token)).data;
  assert.equal((await call('POST', `/rides/${r3._id}/cancel`, {}, client.token)).data.status, 'cancelled');
  assert.equal(await User.countDocuments({ 'driver.currentRide': { $ne: null } }), 0);
});
