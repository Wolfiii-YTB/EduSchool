import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  const links = [
    { label: 'Fonctionnalités', href: '/accueil#fonctionnalites' },
    { label: 'Établissements', href: '/accueil#etablissement' },
    { label: 'Entreprises', href: '/accueil#entreprise' },
    { label: 'Tarifs', href: '/tarifs' },
  ];

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-6 px-5">
          <Link to="/accueil" className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-lg shadow-lg">🎓</span>
            <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">EduSchool</span>
          </Link>
          <nav className="hidden flex-1 items-center gap-7 md:flex">
            {links.map((l) => <a key={l.label} href={l.href} className={`text-sm font-semibold transition hover:text-brand-600 ${pathname === l.href ? 'text-brand-600' : 'text-slate-600'}`}>{l.label}</a>)}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/login" className="btn-ghost hidden !px-4 !py-2 text-sm sm:inline-flex">Se connecter</Link>
            <Link to="/login" className="btn-primary !px-4 !py-2 text-sm">Essayer la démo <ArrowRight size={15} /></Link>
            <button className="rounded-lg p-2 text-slate-500 md:hidden" onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </div>
        {open && <div className="border-t border-slate-100 bg-white px-5 py-3 md:hidden">{links.map((l) => <a key={l.label} href={l.href} onClick={() => setOpen(false)} className="block py-2 text-sm font-semibold text-slate-600">{l.label}</a>)}<Link to="/login" className="mt-2 block py-2 text-sm font-bold text-brand-600">Se connecter</Link></div>}
      </header>

      <main><Outlet /></main>

      <footer className="border-t border-slate-100 bg-slate-950 text-slate-400">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5 text-white"><span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600">🎓</span><span className="font-display text-lg font-extrabold">EduSchool</span></div>
            <p className="mt-3 text-sm leading-relaxed">L’espace numérique de travail qui réunit l’école et l’entreprise dans une seule plateforme sécurisée.</p>
          </div>
          <div><p className="text-sm font-bold text-white">Produit</p><ul className="mt-3 space-y-2 text-sm"><li><a href="/accueil#fonctionnalites" className="hover:text-white">Fonctionnalités</a></li><li><a href="/accueil#etablissement" className="hover:text-white">Établissements</a></li><li><a href="/accueil#entreprise" className="hover:text-white">Entreprises</a></li><li><Link to="/tarifs" className="hover:text-white">Tarifs</Link></li></ul></div>
          <div><p className="text-sm font-bold text-white">Découvrir</p><ul className="mt-3 space-y-2 text-sm"><li><a href="/accueil#video" className="hover:text-white">Vidéo de présentation</a></li><li><Link to="/login" className="hover:text-white">Comptes de démonstration</Link></li><li><a href="https://github.com/" target="_blank" rel="noreferrer" className="hover:text-white">Code source</a></li></ul></div>
          <div><p className="text-sm font-bold text-white">Contact</p><p className="mt-3 text-sm">Une question ? Écrivez-nous et nous vous répondons rapidement.</p><a href="mailto:contact@eduschool.fr" className="mt-2 inline-block text-sm font-semibold text-indigo-300">contact@eduschool.fr</a></div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs">© 2026 EduSchool. Tous droits réservés.</div>
      </footer>
    </div>
  );
}
