import { User } from '../models/User.js';

/**
 * Notification push via le service gratuit d'Expo (aucune dépendance).
 * À appeler en plus du socket : le socket marche app ouverte, le push marche app en arrière-plan / fermée.
 */
export async function pushTo(userId: unknown, title: string, body: string, data: Record<string, unknown> = {}) {
  try {
    const u = await User.findById(userId).select('pushToken').lean();
    const to = u?.pushToken;
    if (!to || !to.startsWith('ExponentPushToken')) return;
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ to, title, body, data, sound: 'default', priority: 'high', channelId: 'rides' }),
    });
  } catch (e) {
    console.error('push:', e instanceof Error ? e.message : e); // ne doit jamais casser une course
  }
}