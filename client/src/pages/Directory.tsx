import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mail, Phone, Search, UserRound, Users } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { roleLabel } from '../components/Layout';
import { Avatar, Badge, Card, EmptyState, Modal, PageHeader, StatCard } from '../components/UI';

const roleTone: Record<string, any> = {
  admin: 'indigo', super_admin: 'indigo', principal: 'indigo', vice_principal: 'indigo',
  teacher: 'purple', head_teacher: 'purple', supervisor: 'red', secretary: 'amber',
  counselor: 'purple', nurse: 'blue', librarian: 'green', accountant: 'green', it_admin: 'blue',
  student: 'blue', parent: 'amber', company_admin: 'green', employee: 'green',
};

export default function Directory() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [users, setUsers] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [q, setQ] = useState(params.get('q') || '');
  const [role, setRole] = useState('');
  const [classId, setClassId] = useState('');
  const [selected, setSelected] = useState<any>(null);

  useEffect(() => {
    Promise.all([api.get<any[]>('/users'), api.get<any[]>('/classes').catch(() => [])]).then(([u, c]) => { setUsers(u); setClasses(c); });
  }, [user?.id]);
  useEffect(() => { setQ(params.get('q') || ''); }, [params.get('q')]);

  const filtered = useMemo(() => users.filter((u) =>
    (!role || u.role === role) && (!classId || String(u.class_id) === classId) &&
    (!q || `${u.first_name} ${u.last_name} ${u.email} ${u.class_name || ''}`.toLowerCase().includes(q.toLowerCase()))), [users, role, classId, q]);
  const roles = Array.from(new Set(users.map((u) => u.role)));

  return (
    <div>
      <PageHeader title="Annuaire" subtitle="Retrouvez les membres de votre espace" />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label="Membres" value={users.length} tone="indigo" />
        <StatCard icon={UserRound} label="Rôles différents" value={roles.length} tone="purple" />
        <StatCard icon={Users} label="Classes / équipes" value={classes.length} tone="blue" />
      </div>

      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Rechercher par nom, email ou classe…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input w-auto min-w-[170px]" value={role} onChange={(e) => setRole(e.target.value)}><option value="">Tous les rôles</option>{roles.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}</select>
        {classes.length > 0 && <select className="input w-auto min-w-[170px]" value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Toutes les classes</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
      </div>

      {filtered.length === 0 ? (
        <Card><EmptyState icon={Users} title="Aucun membre trouvé" text="Essayez d’autres critères de recherche." /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((u) => (
            <Card key={u.id} className="cursor-pointer p-5 text-center transition hover:-translate-y-0.5 hover:shadow-lg" onClick={() => setSelected(u)}>
              <div className="flex justify-center"><Avatar name={`${u.first_name} ${u.last_name}`} size="xl" /></div>
              <h3 className="mt-3 font-display text-[15px] font-bold text-slate-900">{u.first_name} {u.last_name}</h3>
              <div className="mt-1.5"><Badge tone={roleTone[u.role] || 'slate'}>{roleLabel(u.role)}</Badge></div>
              <p className="mt-2 truncate text-xs text-slate-400">{u.email}</p>
              {u.class_name && <p className="mt-0.5 text-[11px] font-medium text-brand-600">{u.class_name}</p>}
              {u.subjects && <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">{u.subjects}</p>}
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Fiche du membre">
        {selected && (
          <div className="text-center">
            <div className="flex justify-center"><Avatar name={`${selected.first_name} ${selected.last_name}`} size="xl" /></div>
            <h3 className="mt-3 font-display text-xl font-bold">{selected.first_name} {selected.last_name}</h3>
            <div className="mt-2"><Badge tone={roleTone[selected.role] || 'slate'}>{roleLabel(selected.role)}</Badge></div>
            <div className="mt-5 space-y-2 rounded-xl bg-slate-50 p-4 text-left text-sm">
              <p className="flex items-center gap-2 text-slate-600"><Mail size={15} className="text-brand-500" /> {selected.email}</p>
              {selected.phone && <p className="flex items-center gap-2 text-slate-600"><Phone size={15} className="text-brand-500" /> {selected.phone}</p>}
              {selected.class_name && <p className="flex items-center gap-2 text-slate-600"><Users size={15} className="text-brand-500" /> Classe : {selected.class_name}</p>}
              {selected.subjects && <p className="flex items-center gap-2 text-slate-600"><UserRound size={15} className="text-brand-500" /> Matières : {selected.subjects}</p>}
            </div>
            <Link to={`/messages?contact=${selected.id}`} className="btn-primary mt-5 w-full"><Mail size={16} /> Envoyer un message</Link>
          </div>
        )}
      </Modal>
    </div>
  );
}
