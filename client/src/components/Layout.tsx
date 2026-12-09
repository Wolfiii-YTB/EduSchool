import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell, BookOpen, BriefcaseBusiness, CalendarCheck, CalendarDays, CheckSquare, Check,
  ChevronDown, ClipboardList, Clock3, FileText, FolderOpen, GraduationCap,
  LayoutDashboard, LogOut, Menu, MessageSquare, School, Search, Settings,
  ShieldCheck, UserCog, Users, X, Building2, HeartPulse, Compass,
  Library, Wallet, Laptop, LifeBuoy, Sparkles, Gift, ClipboardCheck, Palette,
  Cloud, LayoutGrid, BookMarked,
} from 'lucide-react';
import { api, fmtShort } from '../api';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './UI';

type Item = { to: string; label: string; icon: any; roles?: string[]; types?: ('school' | 'company')[] };

const DIRECTION = ['super_admin', 'admin', 'principal', 'vice_principal'];
const TEACHING = [...DIRECTION, 'head_teacher', 'teacher'];
const DISCIPLINE = [...DIRECTION, 'head_teacher', 'supervisor'];
const SCHOOL_STAFF = [...TEACHING, 'supervisor', 'secretary', 'counselor', 'nurse', 'librarian', 'accountant', 'it_admin'];
const groups: { title: string; items: Item[] }[] = [
  {
    title: 'Accueil',
    items: [{ to: '/', label: 'Vue d’ensemble', icon: LayoutDashboard }],
  },
  {
    title: 'Suivi scolaire',
    items: [
      { to: '/grades', label: 'Notes', icon: GraduationCap, types: ['school'] },
      { to: '/homework', label: 'Devoirs & cahier', icon: BookOpen, types: ['school'] },
      { to: '/timetable', label: 'Emploi du temps', icon: CalendarDays, types: ['school'] },
      { to: '/attendance', label: 'Vie scolaire', icon: ClipboardList, types: ['school'] },
      { to: '/schoollife?tab=surveillance', label: 'Surveillances', icon: ClipboardCheck, roles: [...DISCIPLINE, 'secretary'], types: ['school'] },
      { to: '/schoollife?tab=rewards', label: 'Récompenses', icon: Gift, types: ['school'] },
      { to: '/bulletins', label: 'Bulletins', icon: FileText, types: ['school'] },
      { to: '/tracking?tab=class', label: 'Vie de la classe', icon: School, roles: [...TEACHING, 'counselor'], types: ['school'] },
      { to: '/tracking?tab=follow', label: 'Suivi des élèves', icon: UserCog, roles: SCHOOL_STAFF, types: ['school'] },
    ],
  },
  {
    title: 'Communication & ressources',
    items: [
      { to: '/messages', label: 'Messagerie', icon: MessageSquare },
      { to: '/tracking?tab=correspondence', label: 'Carnet de correspondance', icon: BookMarked, types: ['school'] },
      { to: '/tracking?tab=meetings', label: 'Réunions parents', icon: Users, roles: [...TEACHING, 'counselor', 'parent'], types: ['school'] },
      { to: '/documents', label: 'Documents', icon: FolderOpen },
      { to: '/documents?tab=cloud', label: 'Mon cloud', icon: Cloud },
      { to: '/learning?tab=textbooks', label: 'Manuels & ressources', icon: BookOpen, types: ['school'] },
      { to: '/learning?tab=quizzes', label: 'QCM', icon: CheckSquare, types: ['school'] },
      { to: '/learning?tab=surveys', label: 'Formulaires & sondages', icon: ClipboardList, types: ['school'] },
    ],
  },
  {
    title: 'Services de l’établissement',
    items: [
      { to: '/tracking?tab=health', label: 'Infirmerie', icon: HeartPulse, types: ['school'] },
      { to: '/tracking?tab=orientation', label: 'Orientation', icon: Compass, types: ['school'] },
      { to: '/services?tab=library', label: 'Bibliothèque', icon: Library, types: ['school'] },
      { to: '/services?tab=fees', label: 'Frais & scolarité', icon: Wallet, roles: [...DIRECTION, 'accountant', 'secretary', 'parent', 'student'], types: ['school'] },
      { to: '/services?tab=devices', label: 'Parc informatique', icon: Laptop, roles: [...DIRECTION, 'it_admin'], types: ['school'] },
      { to: '/services?tab=tickets', label: 'Assistance', icon: LifeBuoy, types: ['school'] },
      { to: '/services?tab=workspaces', label: 'Espaces de travail', icon: LayoutGrid, types: ['school'] },
      { to: '/services?tab=apps', label: 'Mes applis', icon: Sparkles },
    ],
  },
  {
    title: 'Espace entreprise',
    items: [
      { to: '/enterprise?tab=projects', label: 'Projets', icon: BriefcaseBusiness, types: ['company'] },
      { to: '/enterprise?tab=tasks', label: 'Tâches', icon: CheckSquare, types: ['company'] },
      { to: '/enterprise?tab=leave', label: 'Congés & absences', icon: CalendarCheck, types: ['company'] },
      { to: '/enterprise?tab=timesheets', label: 'Feuilles de temps', icon: Clock3, types: ['company'] },
      { to: '/enterprise?tab=teams', label: 'Équipes', icon: Building2, types: ['company'], roles: ['company_admin', 'super_admin'] },
      { to: '/directory', label: 'Annuaire', icon: Users, types: ['company'] },
    ],
  },
  {
    title: 'Administration',
    items: [
      { to: '/admin?tab=users', label: 'Utilisateurs', icon: UserCog, roles: [...DIRECTION, 'secretary', 'company_admin', 'it_admin'] },
      { to: '/admin?tab=classes', label: 'Classes & matières', icon: School, roles: DIRECTION, types: ['school'] },
      { to: '/admin?tab=announcements', label: 'Annonces & agenda', icon: Bell, roles: [...SCHOOL_STAFF, 'company_admin'], types: ['school', 'company'] },
      { to: '/admin?tab=settings', label: 'Paramètres', icon: Settings, roles: [...DIRECTION, 'company_admin'] },
    ],
  },
  {
    title: 'Mon compte',
    items: [
      { to: '/personalization', label: 'Personnalisation', icon: Palette },
      { to: '/profile', label: 'Mon profil', icon: ShieldCheck },
    ],
  },
];

const titles: Record<string, string> = {
  '/': 'Vue d’ensemble', '/grades': 'Notes', '/homework': 'Devoirs & cahier de texte',
  '/timetable': 'Emploi du temps', '/attendance': 'Vie scolaire', '/bulletins': 'Bulletins',
  '/schoollife': 'Vie de la classe & surveillances', '/tracking': 'Suivi des élèves',
  '/learning': 'Manuels, QCM & sondages', '/services': 'Services de l’établissement',
  '/messages': 'Messagerie', '/documents': 'Documents', '/directory': 'Annuaire',
  '/enterprise': 'Espace entreprise', '/admin': 'Administration', '/profile': 'Mon profil',
  '/personalization': 'Personnalisation',
};

export default function Layout() {
  const { user, tenant, logout, switchTenant, tenants } = useAuth();
  const [open, setOpen] = useState(false);
  const [switcher, setSwitcher] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [query, setQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    api.get<any[]>('/messages').then((m) => setNotifications(m.filter((x) => !x.read_at && x.recipient_id === user?.id).slice(0, 5))).catch(() => {});
  }, [location.pathname, user?.id]);
  useEffect(() => { setOpen(false); setNotifOpen(false); }, [location.pathname, location.search]);

  const visible = useMemo(() => groups.map((g) => ({
    title: g.title,
    items: g.items.filter((i) =>
      (!i.roles || (user && i.roles.includes(user.role))) &&
      (!i.types || (tenant && i.types.includes(tenant.type)))),
  })).filter((g) => g.items.length), [user, tenant]);

  const title = titles[location.pathname] || 'EduSchool';
  const fullName = user ? `${user.first_name} ${user.last_name}` : '';

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} />}

      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-white/5 bg-[#11162b] text-slate-300 transition-transform duration-300 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[72px] items-center gap-3 px-6">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-400 to-violet-600 text-lg shadow-lg">🎓</div>
          <div className="flex-1">
            <div className="font-display text-lg font-extrabold tracking-tight text-white">EduSchool</div>
            <div className="text-[10px] font-semibold uppercase tracking-[.18em] text-indigo-300/70">Espace numérique</div>
          </div>
          <button className="rounded-lg p-1 text-slate-400 hover:bg-white/10 lg:hidden" onClick={() => setOpen(false)}><X size={18} /></button>
        </div>

        {tenant && (
          <div className="relative mx-3 mb-3 rounded-xl border border-white/10 bg-white/[.06] p-3">
            <button className="flex w-full items-center gap-3 text-left" onClick={() => user?.role === 'super_admin' && setSwitcher(!switcher)}>
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/10 text-lg">{tenant.logo}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-white">{tenant.name}</span>
                <span className="block text-[11px] text-slate-400">{tenant.type === 'school' ? 'Établissement scolaire' : 'Entreprise'}</span>
              </span>
              {user?.role === 'super_admin' && <ChevronDown size={15} className={`text-slate-400 transition ${switcher ? 'rotate-180' : ''}`} />}
            </button>
            {switcher && tenants.length > 0 && (
              <div className="absolute left-3 right-3 top-full z-50 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
                {tenants.map((t) => (
                  <button key={t.id} onClick={async () => { await switchTenant(t.id); setSwitcher(false); }}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50 ${t.id === tenant.id ? 'text-brand-600' : 'text-slate-700'}`}>
                    <span>{t.logo}</span><span className="flex-1">{t.name}</span>{t.id === tenant.id && <Check size={14} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <nav className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-3 pb-4">
          {visible.map((group) => (
            <div key={group.title}>
              <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[.14em] text-slate-500">{group.title}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink key={item.to} to={item.to} end={item.to === '/'}
                      className={({ isActive }) => {
                        const active = item.to.includes('?')
                          ? location.pathname === item.to.split('?')[0] && location.search === '?' + item.to.split('?')[1]
                          : isActive;
                        return `group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium transition ${
                          active ? 'bg-brand-600 text-white shadow-lg shadow-brand-900/30'
                            : 'text-slate-400 hover:bg-white/[.06] hover:text-white'}`;
                      }}>
                      <Icon size={16} strokeWidth={2} />
                      <span className="flex-1 leading-tight">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-xl bg-white/[.05] p-2.5">
            <Avatar name={fullName} size="sm" color="#6366f1" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{fullName}</p>
              <p className="truncate text-[10px] text-slate-400">{roleLabel(user?.role)}</p>
            </div>
            <button onClick={() => { logout(); navigate('/login'); }} title="Déconnexion" className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-xl md:px-7">
          <button className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)}><Menu size={21} /></button>
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-base font-bold text-slate-900 md:text-lg">{title}</h2>
            <p className="hidden text-[11px] text-slate-400 md:block">{tenant?.subtitle || 'Bienvenue sur votre espace de travail'}</p>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); navigate(`/directory?q=${encodeURIComponent(query)}`); }} className="hidden md:block">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une personne…"
                className="w-52 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:w-64 focus:border-brand-300 focus:bg-white focus:ring-4 focus:ring-brand-500/10" />
            </div>
          </form>
          <div className="relative">
            <button onClick={() => setNotifOpen(!notifOpen)} className="relative rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 hover:bg-slate-50">
              <Bell size={18} />
              {notifications.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{notifications.length}</span>}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                <div className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-800">Messages non lus</div>
                {notifications.length ? notifications.map((n) => (
                  <Link to="/messages" key={n.id} className="block border-b border-slate-50 px-4 py-3 hover:bg-slate-50">
                    <p className="text-xs font-semibold text-slate-800">{n.subject}</p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">{n.body}</p>
                    <p className="mt-1 text-[10px] text-slate-400">{fmtShort(n.sent_at)}</p>
                  </Link>
                )) : <p className="px-4 py-6 text-center text-sm text-slate-400">Aucun message non lu</p>}
                <Link to="/messages" className="block py-3 text-center text-xs font-semibold text-brand-600 hover:bg-brand-50">Voir tous les messages</Link>
              </div>
            )}
          </div>
          <Link to="/profile" className="hidden sm:block"><Avatar name={fullName} size="md" color={tenant?.primary_color || '#6366f1'} /></Link>
        </header>

        <main className="mx-auto max-w-[1500px] p-4 md:p-7">
          <div className="animate-fade-in"><Outlet /></div>
        </main>
      </div>
    </div>
  );
}

export function roleLabel(role?: string) {
  const labels: Record<string, string> = {
    super_admin: 'Super administrateur', admin: 'Administrateur', principal: 'Proviseur',
    vice_principal: 'Proviseur adjoint / Censeur', head_teacher: 'Professeur principal',
    teacher: 'Enseignant', supervisor: 'Surveillant / CPE', secretary: 'Secrétaire scolaire',
    counselor: 'Conseiller d’orientation', nurse: 'Infirmière', librarian: 'Bibliothécaire',
    accountant: 'Comptable / Gestionnaire', it_admin: 'Administrateur informatique',
    student: 'Élève', parent: 'Parent', company_admin: 'Responsable entreprise', employee: 'Employé',
  };
  return labels[role || ''] || role || '';
}
