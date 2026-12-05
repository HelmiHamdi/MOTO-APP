import { io } from 'socket.io-client';
import { API_URL, getAuthToken } from './http';

export const createSocket = () => io(API_URL, { auth: { token: getAuthToken() }, transports: ['websocket'] });
