import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAxiosError } from 'axios';
import { API_URL } from '@/constants';
import { apiClient } from './apiClient';

export interface LoginCredentials {
  korisnickoIme: string;
  lozinka: string;
}

export interface AuthResponse {
  token: string;
}

export interface RegisterCredentials {
  korisnickoIme: string;
  lozinka: string;
  ime: string;
  prezime: string;
}

export class RegistrationError extends Error {
  constructor(
    message: string,
    readonly fieldErrors: Record<string, string> = {}
  ) {
    super(message);
    this.name = 'RegistrationError';
  }
}

const AUTH_URL = API_URL.replace(/\/student$/, '/auth');

export class AuthService {
  static async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await apiClient.post<AuthResponse>(`${AUTH_URL}/login`, credentials, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      await AsyncStorage.setItem('jwtToken', response.data.token);
      return response.data;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) {
        throw new Error('Pogrešno korisničko ime ili lozinka');
      }
      throw new Error('Prijava trenutačno nije dostupna.');
    }
  }

  static async logout(): Promise<void> {
    await AsyncStorage.removeItem('jwtToken');
  }

  static async register(credentials: RegisterCredentials): Promise<void> {
    try {
      const response = await apiClient.post(`${AUTH_URL}/register`, credentials, {
        headers: {
          'Content-Type': 'application/json',
        },
        validateStatus: (status) => status < 500,
      });

      if (response.status === 201) {
        return;
      }

      if (response.status === 400) {
        const data: unknown = response.data;
        if (typeof data === 'string') {
          throw new RegistrationError(data);
        }

        if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
          const fieldErrors = Object.fromEntries(
            Object.entries(data).filter(
              (entry): entry is [string, string] => typeof entry[1] === 'string'
            )
          );
          const message = Object.values(fieldErrors).join('\n');
          throw new RegistrationError(message || 'Provjerite unesene podatke.', fieldErrors);
        }

        throw new RegistrationError('Provjerite unesene podatke.');
      }

      throw new RegistrationError(`Neočekivani odgovor poslužitelja (${response.status}).`);
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw error;
      }
      if (isAxiosError(error)) {
        throw new RegistrationError('Registracija trenutačno nije dostupna.');
      }
      throw error;
    }
  }

  static async getToken(): Promise<string | null> {
    return AsyncStorage.getItem('jwtToken');
  }

  static async isAuthenticated(): Promise<boolean> {
    const token = await this.getToken();
    if (!token) {
      return false;
    }

    try {
      await apiClient.get(`${AUTH_URL}/validate`);
      return true;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) {
        await AsyncStorage.removeItem('jwtToken');
        return false;
      }
      throw error;
    }
  }
}