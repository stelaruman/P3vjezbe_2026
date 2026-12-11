import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'axios';

export const apiClient = create({
  timeout: 15_000,
});

apiClient.interceptors.request.use(async (config) => {
  const isPublicAuthRoute =
    config.url?.endsWith('/auth/login') || config.url?.endsWith('/auth/register');
  if (!isPublicAuthRoute) {
    const token = await AsyncStorage.getItem('jwtToken');
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
  }
  return config;
});
