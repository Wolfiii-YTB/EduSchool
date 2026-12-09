import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Grid2X2, Laptop, LifeBuoy, Library, Plus, RotateCcw, Sparkles, Wallet } from 'lucide-react';
import { api, fmtDate, fmtShort } from '../api';
import { useAuth } from '../context/AuthContext';
import { Badge, Card, CardTitle, EmptyState, Modal, PageHeader, StatCard, Tabs } from '../components/UI';
import { statusMeta } from '../utils/meta';

export default function Services() {
  const { user } = useAuth();
  const canManage = ['librarian', 'accountant', 'it_admin', 'admin', 'principal', 'vice_principal', 'super_admin', 'teacher'].includes(user?.role || '');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'library';
  const [data, setData] = useState<Record<string, any[]>>({});
  const [users, setUsers] = useState<any[]>([]);
  const [modal, setModal] = useState<any>(null);
  const [form, setForm] = useState<any>({});

  const paths: Record<string, string> = { books: '/books', loans: '/book-loans', fees: '/fees', devices: '/devices', tickets: '/tickets', workspaces: '/workspaces', apps: '/applications' };
  const load = () => Promise.all([...Object.values(paths).map((p) => api.get<any[]>(p).catch(() => [])), api.get<any[]>('/users')]).then((r) => {
    const d: Record<string, any[]> = {}; Object.keys(paths).forEach((k, i) => { d[k] = r[i] as any[]; });
    setData(d); setUsers(r[Object.keys(paths).length] as any[]);
  });
  useEffect(() => { load(); }, [user?.id]);

  const open = (type: string) => {
    setForm(type === 'book' ? { title: '', author: '', isbn: '', category: 'Général', copies: 1 }
      : type === 'loan' ? { book_id: data.books?.[0]?.id || '', user_id: user?.id, due_date: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10) }
      : type === 'fee' ? { student_id: '', label: 'Frais de scolarité', amount: '', due_date: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10) }
      : type === 'device' ? { label: '', kind: 'Ordinateur', assigned_to: '', location: '', status: 'available' }
      : type === 'ticket' ? { category: 'Informatique', subject: '', description: '' }
      : { name: '', description: '', kind: 'club', schedule: '', color: '#6366f1' });
    setModal({ type });
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const map: Record<string, string> = { book: '/books', loan: '/book-loans', fee: '/fees', device: '/devices', ticket: '/tickets', workspace: '/workspaces' };
    await api.post(map[modal.type], { ...form, copies: form.copies ? Number(form.copies) : undefined, amount: form.amount ? Number(form.amount) : undefined, book_id: form.book_id ? Number(form.book_id) : undefined });
    setModal(null); load();
  };
  const patch = async (path: string, id: number, body: any) => { await api.patch(`${path}/${id}`, body); load(); };

  const tabs = [
    { id: 'library', label: 'Bibliothèque', icon: Library },
    { id: 'fees', label: 'Frais & scolarité', icon: Wallet },
    { id: 'devices', label: 'Parc informatique', icon: Laptop },
    { id: 'tickets', label: 'Assistance', icon: LifeBuoy },
    { id: 'workspaces', label: 'Espaces de travail', icon: Grid2X2 },
    { id: 'apps', label: 'Mes applis', icon: Sparkles },
  ];

  return (
    <div>
      <PageHeader title="Services de l’établissement" subtitle="Bibliothèque, frais, matériel et espaces collaboratifs"
        actions={canManage && tab !== 'apps' && <button className="btn-primary" onClick={() => open(tab === 'library' ? 'book' : tab === 'fees' ? 'fee' : tab === 'devices' ? 'device' : tab === 'tickets' ? 'ticket' : 'workspace')}><Plus size={17} /> Ajouter</button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Library} label="Livres" value={data.books?.length || 0} tone="indigo" />
        <StatCard icon={Wallet} label="Frais en attente" value={(data.fees || []).filter((f) => f.status === 'pending').length} tone="amber" />
        <StatCard icon={Laptop} label="Équipements" value={data.devices?.length || 0} tone="blue" />
        <StatCard icon={LifeBuoy} label="Tickets ouverts" value={(data.tickets || []).filter((t) => t.status !== 'resolved').length} tone="green" />
      </div>
      <Tabs tabs={tabs} value={tab} onChange={(v) => setParams({ tab: v })} />

      {tab === 'library' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card><CardTitle title="Catalogue" action={<button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => open('loan')}><Plus size={14} /> Emprunter</button>} /><div className="overflow-x-auto"><table className="table"><thead><tr><th>Titre</th><th>Auteur</th><th>Disponibles</th></tr></thead><tbody>{(data.books || []).map((b) => <tr key={b.id}><td><p className="text-sm font-semibold">{b.title}</p><p className="text-[10px] text-slate-400">{b.category} · {b.isbn}</p></td><td className="text-xs">{b.author}</td><td><Badge tone={b.available > 0 ? 'green' : 'red'}>{b.available}/{b.copies}</Badge></td></tr>)}</tbody></table></div></Card>
          <Card><CardTitle title="Emprunts" /><div className="divide-y divide-slate-50">{(data.loans || []).map((l) => <div key={l.id} className="flex flex-wrap items-center gap-3 p-4"><div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600"><BookOpen size={16} /></div><div className="flex-1"><p className="text-sm font-semibold">{l.book_title}</p><p className="text-[11px] text-slate-500">{l.user_name} · retour {fmtShort(l.due_date)}</p></div><Badge tone={l.status === 'returned' ? 'green' : new Date(l.due_date) < new Date() ? 'red' : 'indigo'}>{l.status}</Badge>{canManage && l.status === 'borrowed' && <button className="text-xs font-bold text-brand-600" onClick={() => patch('/book-loans', l.id, { status: 'returned' })}><RotateCcw size={13} className="inline" /> Retour</button>}</div>)}{!(data.loans || []).length && <EmptyState icon={BookOpen} title="Aucun emprunt" />}</div></Card>
        </div>
      )}

      {tab === 'fees' && (
        <Card><CardTitle title="Frais de scolarité" /><div className="overflow-x-auto"><table className="table"><thead><tr><th>Élève</th><th>Libellé</th><th>Montant</th><th>Échéance</th><th>Statut</th><th></th></tr></thead><tbody>{(data.fees || []).map((f) => <tr key={f.id}><td className="text-sm font-semibold">{f.student_name}</td><td className="text-xs">{f.label}</td><td className="font-bold">{f.amount} €</td><td className="text-xs">{fmtDate(f.due_date)}</td><td><Badge tone={f.status === 'paid' ? 'green' : 'red'}>{f.status}</Badge></td><td>{canManage && f.status !== 'paid' && <button className="text-xs font-bold text-emerald-600" onClick={() => patch('/fees', f.id, { status: 'paid' })}><CheckCircle2 size={14} className="inline" /> Payer</button>}</td></tr>)}</tbody></table></div></Card>
      )}

      {tab === 'devices' && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{(data.devices || []).map((d) => <Card key={d.id} className="p-5"><div className="flex items-start justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl bg-sky-50 text-sky-600"><Laptop size={19} /></div><Badge tone={d.status === 'available' ? 'green' : d.status === 'maintenance' ? 'red' : 'blue'}>{d.status}</Badge></div><h3 className="mt-4 font-display text-base font-bold">{d.label}</h3><p className="text-xs text-slate-500">{d.kind} · {d.location}</p><p className="mt-3 text-sm text-slate-600">{d.assigned_name ? `Assigné à ${d.assigned_name}` : 'Non assigné'}</p>{d.note && <p className="mt-1 text-xs text-rose-500">{d.note}</p>}{canManage && <div className="mt-4 flex gap-2"><select className="input !py-1.5 text-xs" value={d.status} onChange={(e) => patch('/devices', d.id, { status: e.target.value })}><option value="available">Disponible</option><option value="assigned">Assigné</option><option value="maintenance">Maintenance</option></select></div>}</Card>)}</div>
      )}

      {tab === 'tickets' && (
        <Card><CardTitle title="Demandes d’assistance" action={<button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => open('ticket')}><Plus size={14} /> Nouveau ticket</button>} /><div className="divide-y divide-slate-50">{(data.tickets || []).map((t) => <div key={t.id} className="flex flex-wrap items-center gap-3 p-4"><div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600"><LifeBuoy size={17} /></div><div className="flex-1"><p className="text-sm font-bold">{t.subject}</p><p className="text-[11px] text-slate-500">{t.category} · {t.author_name} · {fmtShort(t.created_at)}</p><p className="mt-1 text-xs text-slate-600">{t.description}</p></div><Badge tone={statusMeta[t.status]?.tone || 'slate'}>{t.status}</Badge>{canManage && <select className="input !py-1.5 text-xs" value={t.status} onChange={(e) => patch('/tickets', t.id, { status: e.target.value })}><option value="open">Ouvert</option><option value="progress">En cours</option><option value="resolved">Résolu</option></select>}</div>)}{!(data.tickets || []).length && <EmptyState icon={LifeBuoy} title="Aucun ticket" />}</div></Card>
      )}

      {tab === 'workspaces' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{(data.workspaces || []).map((w) => <Card key={w.id} className="overflow-hidden"><div className="h-1.5" style={{ background: w.color }} /><div className="p-5"><div className="flex items-start justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl text-white" style={{ background: w.color }}><Grid2X2 size={19} /></div><Badge tone="indigo">{w.members} membres</Badge></div><h3 className="mt-4 font-display text-base font-bold">{w.name}</h3><p className="text-sm text-slate-500">{w.description}</p><div className="mt-4 flex justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-400"><span>{w.schedule}</span><span>{w.supervisor_name}</span></div></div></Card>)}</div>
      )}

      {tab === 'apps' && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{(data.apps || []).map((a) => <Card key={a.id} className="flex flex-col items-center p-5 text-center transition hover:-translate-y-0.5 hover:shadow-lg"><span className="text-3xl">{a.icon}</span><p className="mt-3 text-sm font-bold">{a.name}</p><Badge tone="slate">{a.category}</Badge></Card>)}</div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title="Nouvelle saisie">
        <form onSubmit={save} className="space-y-4">
          {modal?.type === 'book' && <><div><label className="label">Titre</label><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Auteur</label><input className="input" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} /></div><div><label className="label">Exemplaires</label><input className="input" type="number" min="1" value={form.copies} onChange={(e) => setForm({ ...form, copies: e.target.value })} /></div></div></>}
          {modal?.type === 'loan' && <><div><label className="label">Livre</label><select className="input" required value={form.book_id} onChange={(e) => setForm({ ...form, book_id: e.target.value })}>{(data.books || []).map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}</select></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Emprunteur</label><select className="input" required value={form.user_id} onChange={(e) => setForm({ ...form, user_id: e.target.value })}>{users.map((u) => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}</select></div><div><label className="label">Retour prévu</label><input className="input" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div></div></>}
          {modal?.type === 'fee' && <><div><label className="label">Élève</label><select className="input" required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}><option value="">Choisir…</option>{users.filter((u) => u.role === 'student').map((u) => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}</select></div><div><label className="label">Libellé</label><input className="input" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Montant (€)</label><input className="input" type="number" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div><div><label className="label">Échéance</label><input className="input" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div></div></>}
          {modal?.type === 'device' && <><div><label className="label">Libellé</label><input className="input" required value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="PC-SALLE-013" /></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Type</label><select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>{['Ordinateur', 'Tablette', 'Imprimante', 'Tableau'].map((k) => <option key={k}>{k}</option>)}</select></div><div><label className="label">Localisation</label><input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div></div></>}
          {modal?.type === 'ticket' && <><div><label className="label">Catégorie</label><select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Informatique', 'Matériel', 'Compte', 'Réseau'].map((c) => <option key={c}>{c}</option>)}</select></div><div><label className="label">Sujet</label><input className="input" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div><div><label className="label">Description</label><textarea className="input min-h-[90px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div></>}
          {modal?.type === 'workspace' && <><div><label className="label">Nom</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div><div><label className="label">Description</label><textarea className="input min-h-[80px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Type</label><select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}><option value="club">Club</option><option value="projet">Projet</option></select></div><div><label className="label">Horaires</label><input className="input" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} /></div></div></>}
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setModal(null)}>Annuler</button><button className="btn-primary">Enregistrer</button></div>
        </form>
      </Modal>
    </div>
  );
}
