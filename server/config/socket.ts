import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { userFromToken } from '../utils/jwt.js';
import { updateLocation } from '../controllers/location.controller.js';
import { setIO } from '../utils/emit.js';

export function initSocket(httpServer: HttpServer) {
  const io = new Server(httpServer, { cors: { origin: '*' } });
  io.use(async (socket, next) => {
    const user = await userFromToken(socket.handshake.auth?.token);
    if (!user) return next(new Error('unauthorized'));
    socket.data = { id: user.id, role: user.role };
    next();
  });
  io.on('connection', (socket) => {
    const { id, role } = socket.data;
    socket.join(`user:${id}`);
    if (role === 'admin') socket.join('admins');
    if (role === 'driver') socket.on('location', (pos) => updateLocation(id, pos).catch(console.error));
  });
  setIO(io);
  return io;
}
