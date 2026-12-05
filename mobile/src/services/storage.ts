import * as SecureStore from 'expo-secure-store';

export const storage = {
  getToken: () => SecureStore.getItemAsync('token'),
  setToken: (token: string) => SecureStore.setItemAsync('token', token),
  clear: () => SecureStore.deleteItemAsync('token'),
};
