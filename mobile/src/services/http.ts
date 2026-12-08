export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.156.136:4000';

let token: string | null = null;
export const setAuthToken = (value: string | null) => { token = value; };
export const getAuthToken = () => token;

export class ApiError extends Error {
  constructor(message: string, public status = 0) { super(message); }
}

export async function request<T>(path: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Serveur injoignable. Vérifiez votre connexion.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || 'Erreur du serveur', res.status);
  return data as T;
}
