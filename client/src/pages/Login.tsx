import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, BriefcaseBusiness, CheckCircle2, Eye, EyeOff, GraduationCap, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const demos = [
  { label: 'Proviseur', email: 'martine.dufour@lycee.fr', icon: ShieldCheck, color: 'text-brand-600 bg-brand-50' },
  { label: 'Censeur', email: 'bernard.lemaire@lycee.fr', icon: ShieldCheck, color: 'text-indigo-600 bg-indigo-50' },
  { label: 'Prof. principal', email: 'isabelle.colombo@lycee.fr', icon: GraduationCap, color: 'text-violet-600 bg-violet-50' },
  { label: 'Enseignant', email: 'marc.dubois@lycee.fr', icon: GraduationCap, color: 'text-emerald-600 bg-emerald-50' },
  { label: 'Surveillant / CPE', email: 'patrick.nogaro@lycee.fr', icon: ShieldCheck, color: 'text-rose-600 bg-rose-50' },
  { label: 'Secrétaire', email: 'sylvie.bruel@lycee.fr', icon: CheckCircle2, color: 'text-amber-600 bg-amber-50' },
  { label: 'Élève', email: 'lea.martin@lycee.fr', icon: BookOpen, color: 'text-sky-600 bg-sky-50' },
  { label: 'Parent', email: 'pascale.martin@lycee.fr', icon: CheckCircle2, color: 'text-teal-600 bg-teal-50' },
  { label: 'Entreprise', email: 'alexandre.lefevre@novatech.fr', icon: BriefcaseBusiness, color: 'text-violet-600 bg-violet-50' },
  { label: 'Employé', email: 'camille.renard@novatech.fr', icon: Sparkles, color: 'text-rose-600 bg-rose-50' },
  { label: 'École + Entreprise', email: 'camille.dual@eduschool.fr', icon: Sparkles, color: 'text-fuchsia-600 bg-fuchsia-50' },
];

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('lea.martin@lycee.fr');
  const [password, setPassword] = useState('password123');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try { await login(email, password); }
    catch (err: any) { setError(err.message || 'Connexion impossible'); }
    finally { setBusy(false); }
  };

  const quick = (mail: string) => { setEmail(mail); setPassword('password123'); setError(''); };

  return (
    <div className="flex min-h-screen">
      {/* Branding panel */}
      <div className="relative hidden w-[48%] flex-col justify-between overflow-hidden bg-[#11162b] p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-brand-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -right-24 h-[460px] w-[460px] rounded-full bg-violet-600/20 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[.04]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '26px 26px' }} />

        <div className="relative flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-indigo-400 to-violet-600 text-2xl shadow-xl">🎓</div>
          <div>
            <div className="font-display text-2xl font-extrabold tracking-tight">EduSchool</div>
            <div className="text-[10px] font-bold uppercase tracking-[.22em] text-indigo-300">Espace numérique de travail</div>
          </div>
        </div>

        <div className="relative max-w-lg">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-indigo-200">
            <Sparkles size={14} /> Une plateforme, tous vos espaces
          </div>
          <h1 className="font-display text-[44px] font-extrabold leading-[1.12] tracking-tight xl:text-[52px]">
            L’école et l’entreprise,<br />
            <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-sky-300 bg-clip-text text-transparent">réunies en un espace.</span>
          </h1>
          <p className="mt-6 text-base leading-relaxed text-slate-300">
            Notes, devoirs, emploi du temps, vie scolaire, messagerie, projets et congés :
            tout votre quotidien numérique, sécurisé et accessible partout.
          </p>
          <div className="mt-9 grid grid-cols-2 gap-3">
            {[
              { icon: GraduationCap, title: 'Espace scolaire', text: 'Élèves, parents, enseignants' },
              { icon: BriefcaseBusiness, title: 'Espace entreprise', text: 'Équipes, projets, congés' },
              { icon: ShieldCheck, title: 'Accès sécurisé', text: 'Rôles et permissions clairs' },
              { icon: Sparkles, title: 'Temps réel', text: 'Toutes vos données à jour' },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-2xl border border-white/10 bg-white/[.05] p-4 backdrop-blur-sm">
                  <Icon size={19} className="text-indigo-300" />
                  <p className="mt-3 text-sm font-bold">{f.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{f.text}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative flex items-center gap-6 text-xs text-slate-500">
          <span>© 2026 EduSchool</span><span>Confidentialité</span><span>Assistance</span>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center bg-white px-5 py-10 sm:px-10">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 flex items-center justify-between text-xs font-semibold">
            <Link to="/accueil" className="flex items-center gap-1 text-slate-500 hover:text-brand-600"><ArrowLeft size={14} /> Retour à l’accueil</Link>
            <Link to="/inscription" className="text-brand-600 hover:underline">Créer une session</Link>
          </div>
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-lg">🎓</div>
            <span className="font-display text-xl font-extrabold">EduSchool</span>
          </div>

          <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">Bon retour 👋</h2>
          <p className="mt-2 text-sm text-slate-500">Connectez-vous à votre espace de travail.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <label className="label">Adresse e-mail</label>
              <div className="relative">
                <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className="input pl-11" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@etablissement.fr" required />
              </div>
            </div>
            <div>
              <label className="label">Mot de passe</label>
              <div className="relative">
                <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className="input pl-11 pr-11" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            {error && <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>}
            <button type="submit" disabled={busy} className="btn-primary w-full py-3">
              {busy ? 'Connexion…' : 'Se connecter'} {!busy && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="my-7 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            <span className="h-px flex-1 bg-slate-100" /> Comptes de démonstration <span className="h-px flex-1 bg-slate-100" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {demos.map((d) => {
              const Icon = d.icon;
              return (
                <button key={d.email} onClick={() => quick(d.email)} title={d.email}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-semibold text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700">
                  <span className={`grid h-7 w-7 place-items-center rounded-lg ${d.color}`}><Icon size={14} /></span>
                  <span className="truncate">{d.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-center text-[11px] text-slate-400">Mot de passe commun : <span className="font-semibold text-slate-600">password123</span></p>
        </div>
      </div>
    </div>
  );
}
