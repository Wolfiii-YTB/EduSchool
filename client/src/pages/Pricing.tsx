import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, HelpCircle, Mail, Sparkles } from 'lucide-react';

const plans = [
  {
    name: 'Découverte', tagline: 'Pour tester et se former', monthly: 0, annual: 0, unit: 'gratuit',
    highlight: false, cta: 'Commencer gratuitement',
    features: ['1 espace de démonstration', 'Jusqu’à 30 comptes', 'Notes, devoirs et emploi du temps', 'Messagerie et documents', 'Données de démonstration réalistes', 'Support communauté'],
  },
  {
    name: 'Établissement', tagline: 'Pour les écoles et collèges', monthly: 4.9, annual: 3.9, unit: 'par élève / mois',
    highlight: true, cta: 'Demander une démo',
    features: ['Tous les types de comptes scolaires', 'Vie scolaire, sanctions et surveillances', 'Bulletins et conseils de classe', 'Infirmerie, orientation, bibliothèque', 'QCM, sondages et frais de scolarité', 'Hébergement sécurisé en France', 'Support prioritaire'],
  },
  {
    name: 'Entreprise', tagline: 'Pour les équipes et organisations', monthly: 7.9, annual: 6.5, unit: 'par utilisateur / mois',
    highlight: false, cta: 'Contacter l’équipe',
    features: ['Projets, tâches et tableaux de bord', 'Congés et feuilles de temps', 'Équipes et annuaire', 'Documents et messagerie', 'Rôles et permissions avancés', 'Support dédié', 'Intégration SSO (sur demande)'],
  },
];

const faqs = [
  { q: 'Puis-je essayer avant de choisir une formule ?', a: 'Oui. Les comptes de démonstration donnent accès à toutes les fonctionnalités, sans carte bancaire.' },
  { q: 'Les données sont-elles hébergées en France ?', a: 'L’application peut être déployée sur votre propre infrastructure ou chez un hébergeur européen de votre choix.' },
  { q: 'Puis-je gérer plusieurs établissements ?', a: 'Oui, le compte super administrateur permet de basculer entre plusieurs espaces (établissements ou entreprises).' },
  { q: 'Comment sont gérés les droits d’accès ?', a: 'Chaque compte dispose d’un rôle (proviseur, professeur, élève, parent, CPE…) et ne voit que les données autorisées.' },
  { q: 'Une formation est-elle prévue ?', a: 'Une vidéo de présentation est intégrée à l’accueil, et nous accompagnons les établissements lors du démarrage.' },
];

export default function Pricing() {
  const [annual, setAnnual] = useState(true);
  return (
    <div>
      <section className="relative bg-gradient-to-br from-[#11162b] via-[#1e2550] to-[#4f46e5] px-5 py-20 text-white lg:px-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative mx-auto max-w-4xl text-center">
          <Sparkles size={28} className="mx-auto text-indigo-300" />
          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Des tarifs clairs, pour chaque structure</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-indigo-100/80">Commencez gratuitement, puis évoluez au rythme de votre établissement ou de votre entreprise.</p>
          <div className="mt-8 inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 p-1">
            <button onClick={() => setAnnual(false)} className={`rounded-lg px-4 py-2 text-sm font-bold ${!annual ? 'bg-white text-brand-700' : 'text-indigo-100'}`}>Mensuel</button>
            <button onClick={() => setAnnual(true)} className={`rounded-lg px-4 py-2 text-sm font-bold ${annual ? 'bg-white text-brand-700' : 'text-indigo-100'}`}>Annuel <span className="ml-1 text-xs text-emerald-500">-20%</span></button>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-3">
          {plans.map((p) => {
            const price = annual ? p.annual : p.monthly;
            return (
              <div key={p.name} className={`relative flex flex-col rounded-2xl border bg-white p-7 shadow-sm ${p.highlight ? 'border-brand-500 shadow-xl ring-4 ring-brand-500/10' : 'border-slate-200'}`}>
                {p.highlight && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-1 text-[11px] font-bold text-white">Le plus choisi</span>}
                <p className="font-display text-xl font-extrabold text-slate-900">{p.name}</p>
                <p className="mt-1 text-sm text-slate-500">{p.tagline}</p>
                <div className="mt-6 flex items-end gap-1"><span className="font-display text-4xl font-extrabold text-slate-900">{p.unit === 'gratuit' ? '0 €' : `${price.toFixed(2).replace('.', ',')} €`}</span>{p.unit !== 'gratuit' && <span className="pb-1 text-xs text-slate-400">/ {p.unit.replace('par ', '')}</span>}</div>
                {p.unit === 'gratuit' && <p className="mt-1 text-xs text-slate-400">Sans limite de durée</p>}
                <Link to="/login" className={`btn mt-6 w-full ${p.highlight ? 'btn-primary' : 'btn-ghost'}`}>{p.cta} <ArrowRight size={15} /></Link>
                <div className="my-6 h-px bg-slate-100" />
                <ul className="flex-1 space-y-3">{p.features.map((f) => <li key={f} className="flex items-start gap-2 text-sm text-slate-600"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500" /> {f}</li>)}</ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-[#f6f7fb] px-5 py-16 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="text-center"><HelpCircle size={28} className="mx-auto text-brand-600" /><h2 className="mt-4 font-display text-3xl font-extrabold text-slate-900">Questions fréquentes</h2></div>
          <div className="mt-8 space-y-3">{faqs.map((f) => <details key={f.q} className="group rounded-xl border border-slate-200 bg-white p-5"><summary className="flex cursor-pointer items-center justify-between gap-4 font-semibold text-slate-800">{f.q}<span className="text-brand-600 transition group-open:rotate-45">+</span></summary><p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p></details>)}</div>
        </div>
      </section>

      <section className="px-5 py-16 lg:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-6 rounded-2xl bg-gradient-to-br from-brand-600 to-violet-700 p-8 text-white shadow-glow">
          <div><p className="font-display text-2xl font-extrabold">Besoin d’une offre sur mesure ?</p><p className="mt-2 text-indigo-100/80">Multi-établissements, volume important ou intégration spécifique : parlons-en.</p></div>
          <a href="mailto:contact@eduschool.fr" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-700"><Mail size={16} /> Nous contacter</a>
        </div>
      </section>
    </div>
  );
}
