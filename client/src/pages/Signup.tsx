import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, Check, GraduationCap, Lock, Mail, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Signup() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', password: '', confirm: '',
    organization_name: '', organization_type: 'school',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) { setError('Les deux mots de passe ne correspondent pas.'); return; }
    setBusy(true);
    try {
      const { confirm, ...payload } = form;
      const spaces = await register(payload);
      navigate(spaces.length > 1 ? '/choisir-espace' : '/');
    } catch (err: any) {
      setError(err.message || 'Inscription impossible');
    } finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-[42%] flex-col justify-between overflow-hidden bg-[#11162b] p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-brand-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -right-24 h-[460px] w-[460px] rounded-full bg-violet-600/20 blur-3xl" />
        <Link to="/accueil" className="relative flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-indigo-400 to-violet-600 text-2xl shadow-xl">🎓</div>
          <div><div className="font-display text-2xl font-extrabold tracking-tight">EduSchool</div><div className="text-[10px] font-bold uppercase tracking-[.22em] text-indigo-300">Espace numérique de travail</div></div>
        </Link>
        <div className="relative max-w-md">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-indigo-200"><Sparkles size={14} /> Votre première session en 1 minute</div>
          <h1 className="font-display text-4xl font-extrabold leading-[1.15] tracking-tight">Créez votre espace<br /><span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-sky-300 bg-clip-text text-transparent">et invitez vos équipes.</span></h1>
          <p className="mt-5 text-sm leading-relaxed text-slate-300">Un compte personnel pour piloter votre établissement scolaire ou votre entreprise, avec des permissions précises pour chaque personne.</p>
          <ul className="mt-8 space-y-3 text-sm text-slate-300">
            {['Compte personnel unique, plusieurs espaces', 'Attribution des rôles et permissions', 'Données isolées par établissement'].map((t) => <li key={t} className="flex items-center gap-2"><Check size={16} className="text-emerald-300" /> {t}</li>)}
          </ul>
        </div>
        <div className="relative flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={14} /> Inscription sécurisée · © 2026 EduSchool</div>
      </div>

      <div className="flex flex-1 items-center justify-center bg-white px-5 py-10 sm:px-10">
        <div className="w-full max-w-[480px]">
          <div className="mb-6 flex items-center justify-between text-xs font-semibold">
            <Link to="/accueil" className="flex items-center gap-1 text-slate-500 hover:text-brand-600"><ArrowLeft size={14} /> Retour à l’accueil</Link>
            <Link to="/login" className="text-brand-600 hover:underline">Déjà un compte ? Se connecter</Link>
          </div>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">Créer ma session</h2>
          <p className="mt-2 text-sm text-slate-500">Votre compte personnel et votre premier espace de travail.</p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Prénom</label><div className="relative"><UserRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-10" required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} placeholder="Camille" /></div></div>
              <div><label className="label">Nom</label><input className="input" required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} placeholder="Dupont" /></div>
            </div>
            <div><label className="label">Adresse e-mail</label><div className="relative"><Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-11" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="vous@etablissement.fr" /></div></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Mot de passe</label><div className="relative"><Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-10" type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="6 caractères min." /></div></div>
              <div><label className="label">Confirmation</label><input className="input" type="password" required value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} placeholder="••••••••" /></div>
            </div>

            <div>
              <label className="label">Type de mon premier espace</label>
              <div className="grid gap-3 sm:grid-cols-2">
                {[{ id: 'school', label: 'École', icon: GraduationCap }, { id: 'company', label: 'Entreprise', icon: Building2 }].map((t) => { const Icon = t.icon; return (
                  <button type="button" key={t.id} onClick={() => setForm({ ...form, organization_type: t.id })}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm font-semibold transition ${form.organization_type === t.id ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                    <Icon size={18} /> {t.label}{form.organization_type === t.id && <Check size={15} className="ml-auto" />}
                  </button>
                ); })}
              </div>
            </div>
            <div><label className="label">Nom de l’{form.organization_type === 'school' ? 'établissement' : 'entreprise'}</label><input className="input" required value={form.organization_name} onChange={(e) => setForm({ ...form, organization_name: e.target.value })} placeholder={form.organization_type === 'school' ? 'Ex. Collège Victor Hugo' : 'Ex. Ma société'} /></div>

            {error && <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>}
            <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Création…' : 'Créer ma session'} {!busy && <ArrowRight size={17} />}</button>
            <p className="text-center text-[11px] text-slate-400">En continuant, vous acceptez les conditions d’utilisation d’EduSchool.</p>
          </form>
        </div>
      </div>
    </div>
  );
}
