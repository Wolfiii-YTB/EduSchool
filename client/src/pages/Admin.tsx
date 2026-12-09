import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, BookOpen, CalendarDays, Building2, Plus, School as SchoolIcon, Settings, ShieldCheck, Trash2, UserCog, Users } from 'lucide-react';
import { api, fmtDate, fmtShort } from '../api';
import { useAuth } from '../context/AuthContext';
import { roleLabel } from '../components/Layout';
import { Avatar, Badge, Card, CardTitle, EmptyState, Modal, PageHeader, StatCard, Tabs } from '../components/UI';

const tabs = [
  { id: 'users', label: 'Utilisateurs', icon: Users },
  { id: 'classes', label: 'Classes & matières', icon: SchoolIcon },
  { id: 'announcements', label: 'Annonces & agenda', icon: Bell },
  { id: 'settings', label: 'Paramètres', icon: Settings },
];

export default function Admin() {
  const { user, tenant, refresh } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'users';
  const [users, setUsers] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({});
  const [modal, setModal] = useState<any>(null);
  const [form, setForm] = useState<any>({});
  const [busy, setBusy] = useState(false);

  const load = () => Promise.all([
    api.get<any[]>('/users'), api.get<any[]>('/classes').catch(() => []),
    api.get<any[]>('/subjects').catch(() => []), api.get<any[]>('/users?role=teacher').catch(() => []),
    api.get<any[]>('/announcements'), api.get<any[]>('/events'), api.get<any>('/settings'),
  ]).then(([u, c, s, t, a, e, st]) => { setUsers(u); setClasses(c); setSubjects(s); setTeachers(t); setAnnouncements(a); setEvents(e); setSettings(st); });
  useEffect(() => { load(); }, [user?.id, tenant?.id]);

  const roles = tenant?.type === 'school'
    ? ['admin', 'principal', 'vice_principal', 'head_teacher', 'teacher', 'supervisor', 'secretary', 'counselor', 'nurse', 'librarian', 'accountant', 'it_admin', 'student', 'parent']
    : ['company_admin', 'employee'];

  const openModal = (type: string, extra: any = {}) => {
    setForm(type === 'user' ? { first_name: '', last_name: '', email: '', role: roles[1] || roles[0], phone: '' }
      : type === 'class' ? { name: '', level: 'Seconde', year: '2025-2026', room: '', principal_id: '' }
      : type === 'subject' ? { name: '', code: '', color: '#6366f1' }
      : type === 'announcement' ? { title: '', body: '', audience: 'all', pinned: false }
      : { title: '', date: new Date().toISOString().slice(0, 10), type: 'event', description: '' });
    setModal({ type, ...extra });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      if (modal.type === 'user') await api.post('/users', form);
      else if (modal.type === 'class') await api.post('/classes', { ...form, principal_id: form.principal_id ? Number(form.principal_id) : null });
      else if (modal.type === 'subject') await api.post('/subjects', form);
      else if (modal.type === 'announcement') await api.post('/announcements', form);
      else await api.post('/events', form);
      setModal(null); await load();
    } finally { setBusy(false); }
  };

  const patchUser = async (id: number, data: any) => { await api.patch(`/users/${id}`, data); load(); };
  const removeUser = async (id: number) => { if (confirm('Supprimer cet utilisateur ?')) { await api.del(`/users/${id}`); load(); } };
  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await api.put('/settings', { name: settings.name, subtitle: settings.subtitle, logo: settings.logo, primary_color: settings.primary_color }); await refresh(); await load(); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader title="Administration" subtitle={`Pilotage de l’espace ${tenant?.name}`} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Comptes" value={users.length} tone="indigo" />
        <StatCard icon={ShieldCheck} label="Administrateurs" value={users.filter((u) => u.role.includes('admin')).length} tone="purple" />
        <StatCard icon={SchoolIcon} label={tenant?.type === 'school' ? 'Classes' : 'Équipes'} value={classes.length} tone="blue" />
        <StatCard icon={BookOpen} label="Matières" value={subjects.length} tone="green" />
      </div>

      <Tabs tabs={tabs} value={tab} onChange={(v) => setParams({ tab: v })} />

      {tab === 'users' && (
        <Card>
          <CardTitle title="Gestion des utilisateurs" subtitle={`${users.length} comptes dans cet espace`} action={<button className="btn-primary !py-2 !px-3 text-xs" onClick={() => openModal('user')}><Plus size={15} /> Ajouter</button>} />
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Utilisateur</th><th>Rôle</th><th>Classe</th><th>Contact</th><th>Statut</th><th></th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><div className="flex items-center gap-2.5"><Avatar name={`${u.first_name} ${u.last_name}`} size="sm" /><div><p className="font-semibold">{u.first_name} {u.last_name}</p><p className="text-[11px] text-slate-400">{u.email}</p></div></div></td>
                    <td><select className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 outline-none" value={u.role} onChange={(e) => patchUser(u.id, { role: e.target.value })}>{roles.concat(u.role.includes('super') ? ['super_admin'] : []).map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}</select></td>
                    <td className="text-xs">{u.class_name || '—'}</td>
                    <td className="text-xs text-slate-500">{u.phone || '—'}</td>
                    <td><button onClick={() => patchUser(u.id, { status: u.status === 'active' ? 'inactive' : 'active' })}><Badge tone={u.status === 'active' ? 'green' : 'red'} dot>{u.status === 'active' ? 'Actif' : 'Inactif'}</Badge></button></td>
                    <td><div className="flex gap-1">{u.id !== user?.id && <button onClick={() => removeUser(u.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'classes' && tenant?.type === 'school' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardTitle title="Classes" action={<button className="btn-primary !py-2 !px-3 text-xs" onClick={() => openModal('class')}><Plus size={15} /> Ajouter une classe</button>} />
            <div className="divide-y divide-slate-50">
              {classes.map((c) => (
                <div key={c.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><SchoolIcon size={17} /></div>
                  <div className="flex-1"><p className="text-sm font-bold">{c.name}</p><p className="text-[11px] text-slate-400">{c.level} · {c.room} · {c.students || 0} élèves</p></div>
                  <span className="text-[11px] text-slate-500">{c.principal_name || '—'}</span>
                </div>
              ))}
              {!classes.length && <EmptyState icon={SchoolIcon} title="Aucune classe" />}
            </div>
          </Card>
          <Card>
            <CardTitle title="Matières" action={<button className="btn-primary !py-2 !px-3 text-xs" onClick={() => openModal('subject')}><Plus size={15} /> Ajouter</button>} />
            <div className="grid grid-cols-2 gap-3 p-5">
              {subjects.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
                  <span className="h-9 w-1.5 rounded-full" style={{ background: s.color }} />
                  <div><p className="text-sm font-bold">{s.name}</p><p className="text-[10px] text-slate-400">{s.code}</p></div>
                </div>
              ))}
              {!subjects.length && <EmptyState icon={BookOpen} title="Aucune matière" />}
            </div>
          </Card>
        </div>
      )}

      {tab === 'announcements' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardTitle title="Annonces" action={<button className="btn-primary !py-2 !px-3 text-xs" onClick={() => openModal('announcement')}><Plus size={15} /> Nouvelle annonce</button>} />
            <div className="divide-y divide-slate-50">
              {announcements.map((a) => (
                <div key={a.id} className="p-4"><div className="flex items-start justify-between gap-2"><p className="text-sm font-bold">{a.title}</p>{a.pinned ? <Badge tone="amber">Épinglé</Badge> : null}</div><p className="mt-1 line-clamp-2 text-xs text-slate-500">{a.body}</p><p className="mt-2 text-[10px] text-slate-400">{fmtShort(a.created_at)} · {a.audience}</p></div>
              ))}
            </div>
          </Card>
          <Card>
            <CardTitle title="Agenda / événements" action={<button className="btn-primary !py-2 !px-3 text-xs" onClick={() => openModal('event')}><Plus size={15} /> Ajouter</button>} />
            <div className="divide-y divide-slate-50">
              {events.map((e) => (
                <div key={e.id} className="flex items-center gap-3 px-5 py-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-600"><CalendarDays size={17} /></div><div className="flex-1"><p className="text-sm font-bold">{e.title}</p><p className="text-[11px] text-slate-400">{e.description}</p></div><span className="text-xs text-slate-500">{fmtDate(e.date)}</span></div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'settings' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <Card>
            <CardTitle title="Paramètres de l’espace" subtitle="Ces informations apparaissent dans toute l’application" />
            <form onSubmit={saveSettings} className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label">Nom de l’espace</label><input className="input" value={settings.name || ''} onChange={(e) => setSettings({ ...settings, name: e.target.value })} /></div>
                <div><label className="label">Sous-titre</label><input className="input" value={settings.subtitle || ''} onChange={(e) => setSettings({ ...settings, subtitle: e.target.value })} /></div>
                <div><label className="label">Logo (emoji)</label><input className="input" value={settings.logo || ''} onChange={(e) => setSettings({ ...settings, logo: e.target.value })} /></div>
                <div><label className="label">Couleur principale</label><div className="flex items-center gap-2"><input type="color" className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200" value={settings.primary_color || '#4f46e5'} onChange={(e) => setSettings({ ...settings, primary_color: e.target.value })} /><input className="input" value={settings.primary_color || ''} onChange={(e) => setSettings({ ...settings, primary_color: e.target.value })} /></div></div>
              </div>
              <div className="flex justify-end"><button className="btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer les modifications'}</button></div>
            </form>
          </Card>
          <Card className="p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Aperçu</p>
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-100 p-4"><span className="text-3xl">{settings.logo || '🎓'}</span><div><p className="font-display font-bold">{settings.name}</p><p className="text-xs text-slate-400">{settings.subtitle}</p></div></div>
            <div className="mt-4 rounded-xl p-4 text-white" style={{ background: settings.primary_color || '#4f46e5' }}><p className="text-sm font-bold">Couleur de l’espace</p><p className="mt-1 text-xs opacity-80">{settings.primary_color}</p></div>
            <div className="mt-4 text-xs text-slate-400"><p>Type : {tenant?.type === 'school' ? 'Établissement scolaire' : 'Entreprise'}</p><p className="mt-1">Identifiant : #{tenant?.id}</p></div>
          </Card>
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={
        modal?.type === 'user' ? 'Ajouter un utilisateur' : modal?.type === 'class' ? 'Ajouter une classe'
          : modal?.type === 'subject' ? 'Ajouter une matière' : modal?.type === 'announcement' ? 'Nouvelle annonce' : 'Nouvel événement'}>
        <form onSubmit={save} className="space-y-4">
          {modal?.type === 'user' && <>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Prénom</label><input className="input" required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} /></div><div><label className="label">Nom</label><input className="input" required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></div></div>
            <div><label className="label">E-mail</label><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Rôle</label><select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{roles.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}</select></div><div><label className="label">Téléphone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div></div>
            <p className="text-xs text-slate-400">Mot de passe initial : <strong>password123</strong></p>
          </>}
          {modal?.type === 'class' && <>
            <div><label className="label">Nom de la classe</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Niveau</label><input className="input" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} /></div><div><label className="label">Salle</label><input className="input" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} /></div></div>
            <div><label className="label">Professeur principal</label><select className="input" value={form.principal_id} onChange={(e) => setForm({ ...form, principal_id: e.target.value })}><option value="">Aucun</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>)}</select></div>
          </>}
          {modal?.type === 'subject' && <>
            <div><label className="label">Nom de la matière</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Code</label><input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div><div><label className="label">Couleur</label><input type="color" className="h-10 w-full cursor-pointer rounded-lg border border-slate-200" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} /></div></div>
          </>}
          {modal?.type === 'announcement' && <>
            <div><label className="label">Titre</label><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div><label className="label">Contenu</label><textarea className="input min-h-[110px]" required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Public</label><select className="input" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>{['all', 'students', 'parents', 'teachers', 'employees'].map((a) => <option key={a}>{a}</option>)}</select></div><div className="flex items-end pb-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} className="accent-brand-600" /> Épingler</label></div></div>
          </>}
          {modal?.type === 'event' && <>
            <div><label className="label">Titre</label><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Date</label><input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div><div><label className="label">Type</label><select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{['event', 'meeting', 'exam', 'holiday'].map((t) => <option key={t}>{t}</option>)}</select></div></div>
            <div><label className="label">Description</label><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          </>}
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setModal(null)}>Annuler</button><button className="btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button></div>
        </form>
      </Modal>
    </div>
  );
}
