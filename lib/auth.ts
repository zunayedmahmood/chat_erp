// lib/auth.ts
import apiClient from './apiClient';

export interface UserSessionData {
  id: string | null;
  name: string | null;
  email: string | null;
  role: string | null;
  storeId: string | null;
}

export const authHelper = {
  isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false;
    return !!localStorage.getItem('authToken');
  },

  getUserData(): UserSessionData {
    if (typeof window === 'undefined') {
      return { id: null, name: null, email: null, role: null, storeId: null };
    }
    return {
      id: localStorage.getItem('userId'),
      name: localStorage.getItem('userName'),
      email: localStorage.getItem('userEmail'),
      role: localStorage.getItem('userRole'),
      storeId: localStorage.getItem('storeId'),
    };
  },

  setSession(token: string, user: { id: number; name: string; email: string; role_id?: any; store_id?: any }) {
    if (typeof window === 'undefined') return;
    localStorage.setItem('authToken', token);
    localStorage.setItem('userId', String(user.id));
    localStorage.setItem('userName', user.name);
    localStorage.setItem('userEmail', user.email);
    if (user.role_id) {
      localStorage.setItem('userRole', String(user.role_id));
    }
    if (user.store_id) {
      localStorage.setItem('storeId', String(user.store_id));
    }
  },

  clearSession() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('authToken');
    localStorage.removeItem('userId');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userRole');
    localStorage.removeItem('storeId');
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/logout');
    } catch (e) {
      console.error('Logout request failed:', e);
    } finally {
      this.clearSession();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
  }
};
