import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Student } from '../types';

interface AuthUser extends User {
  studentDetails?: Student;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password?: string) => Promise<boolean>;
  quickSwitchUser: (email: string) => Promise<boolean>;
  logout: () => void;
  apiFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('hostel_jwt_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Custom fetch helper that automatically attaches JWT Authorization header
  const apiFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
    const headers = new Headers(options.headers || {});
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(url, { ...options, headers });
    if (response.status === 401 || response.status === 403) {
      // Token expired or invalid
      // logout();
    }
    return response;
  };

  const fetchCurrentUser = async (currentToken: string) => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        localStorage.removeItem('hostel_jwt_token');
        setToken(null);
        setUser(null);
      }
    } catch (err) {
      console.error('Failed to verify user token', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCurrentUser(token);
    } else {
      // Default to auto-login as Admin for instant interactive review if no token present
      quickSwitchUser('admin@hostel.edu');
    }
  }, []);

  const login = async (email: string, password: string = 'student123'): Promise<boolean> => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        alert(errorData.error || 'Login failed');
        return false;
      }

      const data = await res.json();
      setToken(data.token);
      localStorage.setItem('hostel_jwt_token', data.token);
      setUser(data.user);
      return true;
    } catch (err: any) {
      alert('Login request failed: ' + err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const quickSwitchUser = async (email: string): Promise<boolean> => {
    let pwd = 'student123';
    if (email.includes('admin')) pwd = 'admin123';
    if (email.includes('warden')) pwd = 'warden123';
    return login(email, pwd);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('hostel_jwt_token');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        quickSwitchUser,
        logout,
        apiFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
