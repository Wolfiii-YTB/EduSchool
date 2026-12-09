import { useState } from 'react';
import { KeyRound, Lock, LogOut, Mail, Phone, Save, ShieldCheck, UserRound } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { roleLabel } from '../components/Layout';
import { Avatar, Badge, Card, CardTitle, PageHeader } from '../components/UI';

export default function Profile() {
  const { user, tenant, refresh, logout } = useAuth();
  const [form, setForm] = useState({ first_name: user?.first_name || '', last_name: user?.last_name || '', phone: user?.phone || '', avatar: user?.avatar || '' });
  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(''); setError('');
    try { await api.patch(`/users/${user?.id}`, form); await refresh(); setMsg('Profil mis à jour avec succès.'); }
    catch (err: any) { setError(err.message); }
    finally { setBusy(false); }
  };
  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(''); setError('');
    if (pwd.next !== pwd.confirm) { setError('Les nouveaux mots de passe ne correspondent pas.'); setBusy(false); return; }
    try { await api.put('/auth/password', { current: pwd.current, next: pwd.next }); setPwd({ current: '', next: '', confirm: '' }); setMsg('Mot de passe modifié.'); }
    catch (err: any) { setError(err.message); }
    finally { setBusy(false); }
  };

  const fullName = `${user?.first_name} ${user?.last_name}`;

  return (
    <div>
      <PageHeader title="Mon profil" subtitle="Gérez vos informations personnelles et votre sécurité" />

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="h-24 bg-gradient-to-br from-brand-600 to-violet-700" />
            <div className="-mt-12 flex flex-col items-center px-5 pb-6 text-center">
              <Avatar name={fullName} size="xl" color={tenant?.primary_color || '#6366f1'} />
              <h2 className="mt-3 font-display text-xl font-extrabold text-slate-900">{fullName}</h2>
              <div className="mt-2"><Badge tone="indigo">{roleLabel(user?.role)}</Badge></div>
              <p className="mt-3 text-xs text-slate-400">{tenant?.name}</p>
              <p className="text-[11px] text-slate-400">{tenant?.subtitle}</p>
              <div className="mt-5 w-full space-y-2 border-t border-slate-100 pt-4 text-left text-xs">
                <p className="flex items-center gap-2 text-slate-600"><Mail size={14} className="text-brand-500" /> <span className="truncate">{user?.email}</span></p>
                <p className="flex items-center gap-2 text-slate-600"><Phone size={14} className="text-brand-500" /> {user?.phone || 'Non renseigné'}</p>
                <p className="flex items-center gap-2 text-slate-600"><ShieldCheck size={14} className="text-brand-500" /> Compte {user?.status === 'active' ? 'actif' : 'inactif'}</p>
              </div>
            </div>
          </Card>
          <button className="btn-ghost w-full text-rose-600 hover:bg-rose-50" onClick={() => { logout(); window.location.href = '/login'; }}><LogOut size={16} /> Se déconnecter</button>
        </div>

        <div className="space-y-5">
          {msg && <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{msg}</div>}
          {error && <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>}

          <Card>
            <CardTitle title="Informations personnelles" subtitle="Modifiez vos coordonnées" icon={UserRound} />
            <form onSubmit={saveProfile} className="grid gap-4 p-5 sm:grid-cols-2">
              <div><label className="label">Prénom</label><input className="input" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} /></div>
              <div><label className="label">Nom</label><input className="input" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></div>
              <div><label className="label">Téléphone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="06 00 00 00 00" /></div>
              <div><label className="label">Initiales (avatar)</label><input className="input" maxLength={3} value={form.avatar} onChange={(e) => setForm({ ...form, avatar: e.target.value })} placeholder="ML" /></div>
              <div className="sm:col-span-2 flex justify-end"><button className="btn-primary" disabled={busy}><Save size={16} /> Enregistrer</button></div>
            </form>
          </Card>

          <Card>
            <CardTitle title="Sécurité" subtitle="Modifiez votre mot de passe" icon={Lock} />
            <form onSubmit={savePassword} className="grid gap-4 p-5 sm:grid-cols-2">
              <div className="sm:col-span-2"><label className="label">Mot de passe actuel</label><input className="input" type="password" required value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} /></div>
              <div><label className="label">Nouveau mot de passe</label><input className="input" type="password" required minLength={6} value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} /></div>
              <div><label className="label">Confirmer</label><input className="input" type="password" required value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} /></div>
              <div className="sm:col-span-2 flex justify-end"><button className="btn-primary" disabled={busy}><KeyRound size={16} /> Changer le mot de passe</button></div>
            </form>
          </Card>

          <Card className="p-5">
            <div className="flex items-start gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><ShieldCheck size={19} /></div><div><p className="font-display text-sm font-bold">Espace sécurisé</p><p className="mt-1 text-xs leading-relaxed text-slate-500">Vos données sont protégées et accessibles uniquement aux membres autorisés de votre établissement ou de votre entreprise. Les permissions sont définies par votre rôle.</p></div></div>
          </Card>
        </div>
      </div>
    </div>
  );
}
