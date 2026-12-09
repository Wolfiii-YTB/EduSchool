import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, setToken } from '../api';
import type { Space, Tenant, User } from '../types';

type AuthValue = {
  user: User | null;
  tenant: Tenant | null;
  account: any | null;
  spaces: Space[];
  loading: boolean;
  login: (email: string, password: string) => Promise<Space[]>;
  register: (payload: Record<string, string>) => Promise<Space[]>;
  logout: () => void;
  refresh: () => Promise<void>;
  switchTenant: (id: number) => Promise<void>;
  tenants: Space[];
};

const Ctx = createContext<AuthValue>(null as any);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [account, setAccount] = useState<any | null>(null);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!getToken()) { setLoading(false); return; }
    try {
      const [me, settings] = await Promise.all([api.get<any>('/auth/me'), api.get<any>('/settings')]);
      setUser(me);
      setTenant(settings);
      setAccount(me.account || null);
      setSpaces(me.spaces || []);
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
    setAccount(data.account);
    setSpaces(data.spaces || []);
    return data.spaces || [];
  };

  const register = async (payload: Record<string, string>) => {
    const data = await api.post<any>('/auth/register', payload);
    setToken(data.token);
    setUser(data.user);
    setTenant(data.tenant);
    setAccount(data.account);
    setSpaces(data.spaces || []);
    return data.spaces || [];
  };

  const logout = () => {
    clearToken();
    setUser(null);
    setTenant(null);
    setAccount(null);
    setSpaces([]);
  };

  const switchTenant = async (id: number) => {
    const data = await api.post<any>(`/auth/switch-tenant/${id}`);
    setToken(data.token);
    setTenant(data.tenant);
    setUser(data.user);
    setSpaces(data.spaces || spaces);
  };

  return (
    <Ctx.Provider value={{ user, tenant, account, spaces, loading, login, register, logout, refresh: load, switchTenant, tenants: spaces }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
