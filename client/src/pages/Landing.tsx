import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CalendarDays, CheckCircle2, ClipboardList, FileText, GraduationCap,
  HeartPulse, Library, MessageSquare, Play, ShieldCheck, Sparkles, Users, Wallet, BriefcaseBusiness,
  ClipboardCheck, Compass, Laptop, Cloud,
} from 'lucide-react';

const features = [
  { icon: GraduationCap, title: 'Notes & bulletins', text: 'Évaluations, moyennes, coefficients et bulletins imprimables en un clic.' },
  { icon: BookOpen, title: 'Devoirs & cahier', text: 'Publiez, rendez et suivez les travaux avec les échéances.' },
  { icon: CalendarDays, title: 'Emploi du temps', text: 'Planning hebdomadaire clair, vue Aujourd’hui / Demain.' },
  { icon: ClipboardList, title: 'Vie scolaire', text: 'Appels, absences, retards, sanctions, récompenses et surveillances.' },
  { icon: MessageSquare, title: 'Messagerie', text: 'Échangez en toute sécurité entre élèves, parents et personnels.' },
  { icon: HeartPulse, title: 'Santé & orientation', text: 'Infirmerie, dossiers médicaux et entretiens d’orientation.' },
  { icon: Library, title: 'Bibliothèque & ressources', text: 'Catalogue, emprunts, manuels et documents partagés.' },
  { icon: Wallet, title: 'Frais & services', text: 'Scolarité, équipements, tickets d’assistance et espaces de travail.' },
];

const roles = ['Proviseur', 'Censeur', 'Professeur principal', 'Enseignant', 'CPE', 'Secrétaire', 'Conseiller', 'Infirmière', 'Bibliothécaire', 'Comptable', 'Informatique', 'Élève', 'Parent'];

export default function Landing() {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="overflow-hidden">
      {/* HERO */}
      <section className="relative bg-gradient-to-br from-[#11162b] via-[#1e2550] to-[#4f46e5] px-5 pb-24 pt-20 text-white lg:px-8">
        <div className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-[420px] w-[420px] rounded-full bg-violet-500/20 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[.04]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-100"><Sparkles size={14} /> L’ENT qui réunit l’école et l’entreprise</div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl xl:text-6xl">
              Tout votre quotidien,<br /><span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-sky-300 bg-clip-text text-transparent">au même endroit.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-indigo-100/80">Notes, devoirs, vie scolaire, santé, orientation, projets et congés : une plateforme sécurisée pour les établissements et les entreprises.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/inscription" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-700 shadow-xl transition hover:bg-indigo-50">Créer ma session <ArrowRight size={16} /></Link>
              <Link to="/login" className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold backdrop-blur transition hover:bg-white/20">Essayer la démo</Link>
              <a href="#video" className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold backdrop-blur transition hover:bg-white/20"><Play size={16} /> Voir la présentation</a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-indigo-100/70">
              <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-300" /> 16 types de comptes</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-300" /> Données hébergées en France</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-300" /> Accès sécurisé par rôle</span>
            </div>
          </div>
          {/* Aperçu produit */}
          <div className="relative">
            <div className="absolute -inset-4 rounded-3xl bg-white/5 blur-2xl" />
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl">
              <div className="flex h-9 items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4"><span className="h-2.5 w-2.5 rounded-full bg-rose-300" /><span className="h-2.5 w-2.5 rounded-full bg-amber-300" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-300" /><span className="ml-3 text-[10px] font-semibold text-slate-400">eduschool.fr/mon-espace</span></div>
              <div className="grid grid-cols-[110px_1fr] bg-slate-50">
                <div className="space-y-2 border-r border-slate-100 bg-[#11162b] p-3 pt-5">
                  <div className="mx-1 mb-4 h-3 w-16 rounded bg-white/30" />
                  {['Accueil', 'Notes', 'Devoirs', 'Vie scolaire', 'Messagerie', 'Emploi du temps'].map((x, i) => <div key={x} className={`rounded-md px-2 py-1.5 text-[9px] font-semibold ${i === 0 ? 'bg-brand-600 text-white' : 'text-slate-400'}`}>{x}</div>)}
                </div>
                <div className="space-y-3 p-5">
                  <div className="h-4 w-40 rounded bg-slate-200" /><div className="h-2 w-56 rounded bg-slate-100" />
                  <div className="grid grid-cols-3 gap-2 pt-2">{[0, 1, 2].map((i) => <div key={i} className="rounded-lg border border-slate-100 bg-white p-2"><div className="h-2 w-10 rounded bg-slate-100" /><div className="mt-2 h-4 w-8 rounded bg-brand-100" /></div>)}</div>
                  <div className="rounded-lg border border-slate-100 bg-white p-3"><div className="h-2 w-24 rounded bg-slate-200" /><div className="mt-3 flex h-16 items-end gap-2">{[55, 78, 42, 88, 64, 72].map((h, i) => <div key={i} className="flex-1 rounded-t bg-gradient-to-t from-brand-500 to-indigo-300" style={{ height: `${h}%` }} />)}</div></div>
                  <div className="grid grid-cols-2 gap-2">{[0, 1].map((i) => <div key={i} className="h-12 rounded-lg border border-slate-100 bg-white" />)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VIDÉO INTÉGRÉE */}
      <section id="video" className="bg-slate-950 px-5 py-20 text-white lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-9 text-center"><p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-300">Présentation</p><h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Découvrez l’espace numérique en vidéo</h2><p className="mx-auto mt-3 max-w-2xl text-slate-400">Une démonstration directe, intégrée au site — pas besoin de quitter EduSchool.</p></div>
          <div className="mx-auto aspect-video max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1e2550] via-[#312e81] to-[#4f46e5] shadow-2xl">
            {playing ? (
              <iframe className="h-full w-full" src="https://www.youtube-nocookie.com/embed/pS3BWcbqr2U?rel=0&autoplay=1" title="Présentation d’un Espace Numérique de Travail" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
            ) : (
              <button onClick={() => setPlaying(true)} className="group relative flex h-full w-full flex-col items-center justify-center gap-4 text-white">
                <span className="pointer-events-none absolute inset-0 opacity-[.06]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '26px 26px' }} />
                <span className="relative grid h-20 w-20 place-items-center rounded-full bg-white text-brand-600 shadow-2xl transition group-hover:scale-110 group-hover:bg-indigo-50"><Play size={30} className="ml-1" /></span>
                <span className="relative text-lg font-bold">Lancer la vidéo de présentation</span>
                <span className="relative text-sm text-indigo-200">Vidéo intégrée · lecture directe sur EduSchool</span>
              </button>
            )}
          </div>
          <div className="mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-center gap-6 text-sm text-slate-400">
            <span className="flex items-center gap-2"><Play size={15} className="text-indigo-300" /> Vidéo de démonstration</span>
            <span className="flex items-center gap-2"><ShieldCheck size={15} className="text-indigo-300" /> Lecture protégée, sans cookie tiers</span>
          </div>
        </div>
      </section>

      {/* FONCTIONNALITÉS */}
      <section id="fonctionnalites" className="px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-bold uppercase tracking-[.2em] text-brand-600">Fonctionnalités</p><h2 className="mt-3 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">Tous les outils, toutes les équipes</h2><p className="mt-3 text-slate-500">Un seul espace pour piloter la scolarité et collaborer au quotidien.</p></div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => { const Icon = f.icon; return <div key={f.title} className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon size={20} /></div><h3 className="mt-4 font-display text-base font-bold">{f.title}</h3><p className="mt-2 text-sm leading-relaxed text-slate-500">{f.text}</p></div>; })}
          </div>
        </div>
      </section>

      {/* ÉTABLISSEMENT */}
      <section id="etablissement" className="bg-[#f6f7fb] px-5 py-20 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-brand-600">Pour les établissements</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">De la direction à la famille, tout le monde est connecté</h2>
            <p className="mt-4 leading-relaxed text-slate-600">Proviseur, censeur, professeur principal, enseignant, CPE, secrétaire, conseiller d’orientation, infirmière, bibliothécaire, comptable, informaticien, élève et parent : chacun dispose de son espace et de ses droits.</p>
            <div className="mt-6 flex flex-wrap gap-2">{roles.map((r) => <span key={r} className="rounded-full border border-brand-100 bg-white px-3 py-1.5 text-xs font-semibold text-brand-700">{r}</span>)}</div>
            <div className="mt-7 space-y-3">{[['Suivi complet des élèves', Users], ['Bulletins et conseils de classe', FileText], ['Santé, orientation et vie scolaire', HeartPulse], ['Bibliothèque, frais et matériel', Library]].map(([t, I]: any) => <p key={t} className="flex items-center gap-2 text-sm text-slate-700"><CheckCircle2 size={17} className="text-emerald-500" /> {t} <I size={15} className="ml-auto text-slate-300" /></p>)}</div>
            <Link to="/login" className="btn-primary mt-8">Voir l’espace scolaire <ArrowRight size={16} /></Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: ClipboardCheck, label: 'Appels & surveillances', value: '100%', color: 'from-emerald-500 to-teal-500' },
              { icon: Compass, label: 'Suivi & orientation', value: '16 rôles', color: 'from-violet-500 to-purple-500' },
              { icon: Cloud, label: 'Documents & cloud', value: 'Illimité', color: 'from-sky-500 to-blue-500' },
              { icon: Laptop, label: 'Parc & assistance', value: '24/7', color: 'from-amber-500 to-orange-500' },
            ].map((c) => { const Icon = c.icon; return <div key={c.label} className={`rounded-2xl bg-gradient-to-br ${c.color} p-6 text-white shadow-lg`}><Icon size={22} /><p className="mt-5 text-2xl font-extrabold">{c.value}</p><p className="mt-1 text-xs font-semibold text-white/80">{c.label}</p></div>; })}
          </div>
        </div>
      </section>

      {/* ENTREPRISE */}
      <section id="entreprise" className="px-5 py-20 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div className="order-2 grid grid-cols-2 gap-4 lg:order-1">
            {[['Projets', BriefcaseBusiness], ['Tâches', ClipboardCheck], ['Congés', CalendarDays], ['Temps', Wallet]].map(([t, I]: any) => <div key={t} className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"><I size={22} className="text-brand-600" /><p className="mt-5 font-display text-lg font-bold">{t}</p><p className="mt-1 text-xs text-slate-400">Espace collaboratif</p></div>)}
          </div>
          <div className="order-1 lg:order-2">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-brand-600">Pour les entreprises</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">Un espace de travail structuré et sécurisé</h2>
            <p className="mt-4 leading-relaxed text-slate-600">Responsables et collaborateurs partagent le même espace : projets, tâches, congés, feuilles de temps, équipes, documents et messagerie.</p>
            <Link to="/login" className="btn-primary mt-7">Découvrir l’espace entreprise <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      {/* TARIFS TEASER + CTA */}
      <section className="bg-gradient-to-br from-[#1e2550] via-[#312e81] to-[#4f46e5] px-5 py-20 text-white lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <Sparkles size={30} className="mx-auto text-indigo-300" />
          <h2 className="mt-5 font-display text-3xl font-extrabold sm:text-4xl">Prêt à démarrer ?</h2>
          <p className="mx-auto mt-3 max-w-2xl text-indigo-100/80">Essayez gratuitement toutes les fonctionnalités avec les comptes de démonstration, puis choisissez la formule adaptée à votre structure.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3"><Link to="/login" className="btn-primary !bg-white !text-brand-700">Accéder à la démo <ArrowRight size={16} /></Link><Link to="/tarifs" className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold backdrop-blur hover:bg-white/20">Voir les tarifs</Link></div>
        </div>
      </section>
    </div>
  );
}
