import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, setToken } from '../api';
import type { Tenant, User } from '../types';

type AuthValue = {
  user: User | null;
  tenant: Tenant | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
  switchTenant: (id: number) => Promise<void>;
  tenants: Tenant[];
};

const Ctx = createContext<AuthValue>(null as any);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!getToken()) { setLoading(false); return; }
    try {
      const [me, settings] = await Promise.all([api.get<any>('/auth/me'), api.get<any>('/settings')]);
      setUser(me);
      setTenant(settings);
      if (me.role === 'super_admin') {
        api.get<any>('/auth/tenants').then(setTenants).catch(() => {});
      }
    } catch {
      clearToken();
      setUser(null);
      setTenant(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const login = async (email: string, password: string) => {
    const data = await api.post<any>('/auth/login', { email, password });
    setToken(data.token);
    setUser(data.user);
    setTenant(data.tenant);
  };

  const logout = () => {
    clearToken();
    setUser(null);
    setTenant(null);
    setTenants([]);
  };

  const switchTenant = async (id: number) => {
    const data = await api.post<any>(`/auth/switch-tenant/${id}`);
    setToken(data.token);
    setTenant(data.tenant);
  };

  return <Ctx.Provider value={{ user, tenant, loading, login, logout, refresh: load, switchTenant, tenants }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
