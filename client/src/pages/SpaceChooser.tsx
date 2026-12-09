import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Check, LogOut, Plus, School, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { roleLabel } from '../utils/meta';
import { Avatar } from '../components/UI';

export default function SpaceChooser() {
  const { account, spaces, tenant, switchTenant, logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<number | null>(null);

  const open = async (id: number) => {
    setBusy(id);
    try {
      await switchTenant(id);
      navigate('/');
    } finally { setBusy(null); }
  };

  const fullName = account ? `${account.first_name} ${account.last_name}` : '';
  const schools = spaces.filter((s) => s.type === 'school');
  const companies = spaces.filter((s) => s.type === 'company');

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f7fb]">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
        <div className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-lg">🎓</span><span className="font-display text-lg font-extrabold">EduSchool</span></div>
        <button className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100" onClick={() => { logout(); navigate('/login'); }}><LogOut size={16} /> Se déconnecter</button>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-12">
        <div className="flex items-center gap-4">
          <Avatar name={fullName} size="lg" />
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">Où souhaitez-vous vous connecter ?</h1>
            <p className="mt-1 text-sm text-slate-500">{fullName} · {account?.email} · {spaces.length} espace{spaces.length > 1 ? 's' : ''} accessible{spaces.length > 1 ? 's' : ''}</p>
          </div>
        </div>

        {[{ title: 'Établissements scolaires', icon: School, list: schools, tone: 'bg-brand-50 text-brand-600' },
          { title: 'Entreprises', icon: Building2, list: companies, tone: 'bg-sky-50 text-sky-600' }].map((group) => group.list.length > 0 && (
          <div key={group.title} className="mt-8">
            <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400"><group.icon size={14} /> {group.title}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {group.list.map((s) => (
                <button key={s.tenant_id} onClick={() => open(s.tenant_id)} disabled={busy !== null}
                  className={`group rounded-2xl border bg-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 ${tenant?.id === s.tenant_id ? 'border-brand-400 ring-4 ring-brand-500/10' : 'border-slate-200'}`}>
                  <div className="flex items-start justify-between">
                    <span className={`grid h-12 w-12 place-items-center rounded-xl text-2xl ${group.tone}`}>{s.logo}</span>
                    {tenant?.id === s.tenant_id
                      ? <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold text-brand-700"><Check size={11} /> Espace actuel</span>
                      : <ArrowRight size={18} className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-brand-500" />}
                  </div>
                  <p className="mt-4 font-display text-base font-bold text-slate-900">{s.name}</p>
                  <p className="text-xs text-slate-400">{s.subtitle}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600"><ShieldCheck size={11} /> {roleLabel(s.role)}</span>
                    {!!s.is_owner && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">Propriétaire</span>}
                    {!!s.members && <span className="text-[11px] text-slate-400">{s.members} membre{s.members > 1 ? 's' : ''}</span>}
                  </div>
                  {busy === s.tenant_id && <p className="mt-3 text-xs font-semibold text-brand-600">Connexion…</p>}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5">
          <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-500"><Plus size={18} /></div><div><p className="text-sm font-bold text-slate-800">Créer un nouvel espace</p><p className="text-xs text-slate-500">Une école ou une entreprise, depuis votre compte personnel.</p></div></div>
          <button className="btn-primary" onClick={() => navigate('/mon-compte')}><Plus size={16} /> Gérer mes espaces</button>
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400"><UserRound size={13} /> Votre compte personnel regroupe tous vos espaces : vous gardez le même email et le même mot de passe.</p>
      </main>
    </div>
  );
}
