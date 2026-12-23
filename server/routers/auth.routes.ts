import { Router } from 'express';
import { register, login, me, verifyEmail, resetPassword, changePassword, savePushToken } from '../controllers/auth.controller.js';
import { updateProfile } from '../controllers/profile.controller.js';
import { auth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';

export const authRouter = Router();
authRouter.post('/auth/register', authLimiter, register);
authRouter.post('/auth/login', authLimiter, login);
// Le code OTP est envoyé et vérifié par Clerk ; ces routes reçoivent le jeton Clerk
authRouter.post('/auth/verify-email', authLimiter, verifyEmail);
authRouter.post('/auth/reset-password', authLimiter, resetPassword);
authRouter.post('/me/password', auth(), authLimiter, changePassword);
authRouter.post('/me/push-token', auth(), savePushToken);
authRouter.get('/me', auth(), me);
authRouter.patch('/me', auth(), authLimiter, updateProfile);