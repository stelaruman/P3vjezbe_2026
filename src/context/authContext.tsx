import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AuthService } from '@/services/authService';

interface AuthContextType {
  isAuthenticated: boolean | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  token: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    AuthService.isAuthenticated()
      .then(async (auth) => {
        const tkn = auth ? await AuthService.getToken() : null;
        if (active) {
          setIsAuthenticated(auth);
          setToken(tkn);
        }
      })
      .catch(() => {
        if (active) {
          setIsAuthenticated(false);
          setToken(null);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const login = async (username: string, password: string) => {
    const response = await AuthService.login({ korisnickoIme: username, lozinka: password });
    setIsAuthenticated(true);
    setToken(response.token);
  };

  const logout = async () => {
    await AuthService.logout();
    setIsAuthenticated(false);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout, token }}>
      {children}
    </AuthContext.Provider>
  );
};