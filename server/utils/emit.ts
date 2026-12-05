import type { Server } from 'socket.io';

let io: Server | undefined;
export const setIO = (server: Server) => { io = server; };
export const emitTo = (userId: unknown, event: string, data: unknown) => io?.to(`user:${userId}`).emit(event, data);
export const emitAdmins = (event: string, data: unknown) => io?.to('admins').emit(event, data);
export const disconnectUser = (userId: string) => io?.in(`user:${userId}`).disconnectSockets(true);
