"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AdminUser {
  id: string;
  email: string | null;
  phone: string | null;
  full_name: string;
  roles: string[];
  status: string;
  two_factor_enabled: boolean;
  is_verified_seller: boolean;
  is_verified_business: boolean;
}

interface AdminAuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AdminUser | null;
  hydrated: boolean;
  setSession: (access: string, refresh: string, user: AdminUser) => void;
  clearSession: () => void;
  setHydrated: (v: boolean) => void;
}

export const useAdminAuth = create<AdminAuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      hydrated: false,
      setSession: (accessToken, refreshToken, user) =>
        set({ accessToken, refreshToken, user }),
      clearSession: () => set({ accessToken: null, refreshToken: null, user: null }),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "aponbazar-admin-auth",
      onRehydrateStorage: () => (s) => s?.setHydrated(true),
    }
  )
);
