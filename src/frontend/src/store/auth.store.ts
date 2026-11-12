// frontend/src/store/auth.store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '@/types/user';

interface AuthState {
  accessToken: string | null; 
  refreshToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  
  // Actions
  setAuth: (accessToken: string, refreshToken: string, user: User) => void;
  updateTokens: (accessToken: string, refreshToken: string) => void; 
  updateUser: (user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,

      setAuth: (accessToken, refreshToken, user) => 
        set({ 
          accessToken, 
          refreshToken, 
          user, 
          isAuthenticated: true 
        }),

      // Called by Axios interceptor when backend returns rotated tokens
      updateTokens: (accessToken, refreshToken) => 
        set({ accessToken, refreshToken }),

      updateUser: (user) =>
        set({ user }),

      logout: () => 
        set({ 
          accessToken: null, 
          refreshToken: null, 
          user: null, 
          isAuthenticated: false 
        }),
    }),
    {
      name: 'hms-auth-storage', 
    }
  )
);