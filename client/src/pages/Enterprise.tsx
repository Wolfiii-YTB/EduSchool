import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BriefcaseBusiness, CalendarCheck, CheckCircle2, Clock3, Plus, Users } from 'lucide-react';
import { api, fmtDate, fmtShort } from '../api';
import { useAuth } from '../context/AuthContext';
import { Avatar, Badge, Card, CardTitle, EmptyState, Modal, PageHeader, Progress, StatCard, Tabs } from '../components/UI';
import { statusMeta } from '../utils/meta';

export default function Enterprise() {
  const { user } = useAuth();
  const admin = ['company_admin', 'super_admin'].includes(user?.role || '');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'projects';
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [leave, setLeave] = useState<any[]>([]);
  const [timesheets, setTimesheets] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [modal, setModal] = useState<any>(null);
  const [form, setForm] = useState<any>({});
  const [busy, setBusy] = useState(false);

  const load = () => Promise.all([
    api.get<any[]>('/projects'), api.get<any[]>('/tasks'), api.get<any[]>('/leave'),
    api.get<any[]>('/timesheets'), api.get<any[]>('/teams').catch(() => []), api.get<any[]>('/users'),
  ]).then(([p, t, l, ts, tm, u]) => { setProjects(p); setTasks(t); setLeave(l); setTimesheets(ts); setTeams(tm); setUsers(u); });
  useEffect(() => { load(); }, [user?.id]);

  const open = (type: string) => {
    setForm(type === 'project' ? { name: '', description: '', team_id: teams[0] ? String(teams[0].id) : '', due_date: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10) }
      : type === 'task' ? { title: '', project_id: projects[0] ? String(projects[0].id) : '', assigned_to: '', priority: 'medium', due_date: '', status: 'todo' }
      : type === 'leave' ? { type: 'Congés payés', start_date: '', end_date: '', reason: '' }
      : { date: new Date().toISOString().slice(0, 10), hours: 7, project_id: projects[0] ? String(projects[0].id) : '', note: '' });
    setModal({ type });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      if (modal.type === 'project') await api.post('/projects', { ...form, team_id: Number(form.team_id) || null });
      else if (modal.type === 'task') await api.post('/tasks', { ...form, project_id: Number(form.project_id) || null, assigned_to: Number(form.assigned_to) || null });
      else if (modal.type === 'leave') await api.post('/leave', form);
      else await api.post('/timesheets', { ...form, project_id: Number(form.project_id) || null, hours: Number(form.hours) });
      setModal(null); await load();
    } finally { setBusy(false); }
  };

  const cycleTask = async (t: any) => {
    const next = t.status === 'todo' ? 'progress' : t.status === 'progress' ? 'done' : 'todo';
    await api.patch(`/tasks/${t.id}`, { status: next }); load();
  };
  const decide = async (id: number, status: string) => { await api.patch(`/leave/${id}`, { status }); load(); };
  const updateProgress = async (id: number, progress: number) => { await api.patch(`/projects/${id}`, { progress }); load(); };

  const myHours = useMemo(() => timesheets.filter((t) => !admin || t.user_id === user?.id).reduce((s, t) => s + t.hours, 0), [timesheets, admin, user?.id]);
  const columns = ['todo', 'progress', 'done'];

  return (
    <div>
      <PageHeader title="Espace entreprise" subtitle="Projets, tâches, congés et suivi du temps" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BriefcaseBusiness} label="Projets" value={projects.length} tone="indigo" />
        <StatCard icon={CheckCircle2} label="Tâches en cours" value={tasks.filter((t) => t.status !== 'done').length} tone="blue" />
        <StatCard icon={CalendarCheck} label="Congés à traiter" value={leave.filter((l) => l.status === 'pending').length} tone="amber" />
        <StatCard icon={Clock3} label="Heures enregistrées" value={`${myHours.toFixed(0)}h`} tone="green" />
      </div>

      <Tabs value={tab} onChange={(v) => setParams({ tab: v })} tabs={[
        { id: 'projects', label: 'Projets', icon: BriefcaseBusiness },
        { id: 'tasks', label: 'Tâches', icon: CheckCircle2 },
        { id: 'leave', label: 'Congés', icon: CalendarCheck },
        { id: 'timesheets', label: 'Feuilles de temps', icon: Clock3 },
        ...(admin ? [{ id: 'teams', label: 'Équipes', icon: Users }] : []),
      ]} />

      {tab === 'projects' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {admin && <button className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 text-slate-400 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600" onClick={() => open('project')}><Plus size={26} /><span className="text-sm font-semibold">Nouveau projet</span></button>}
          {projects.map((p) => (
            <Card key={p.id} className="flex flex-col p-5 transition hover:shadow-lg">
              <div className="flex items-start justify-between gap-2">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><BriefcaseBusiness size={19} /></div>
                <Badge tone={statusMeta[p.status]?.tone || 'slate'}>{statusMeta[p.status]?.label || p.status}</Badge>
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-slate-900">{p.name}</h3>
              <p className="mt-1 line-clamp-2 flex-1 text-sm text-slate-500">{p.description || 'Aucune description'}</p>
              <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-400"><span>{p.team_name}</span><span>·</span><span>{p.tasks || 0} tâches</span><span>·</span><span>{p.done_tasks || 0} terminées</span></div>
              <div className="mt-4"><div className="mb-1.5 flex justify-between text-xs"><span className="font-semibold text-slate-600">Avancement</span><span className="font-bold text-brand-600">{p.progress}%</span></div><Progress value={p.progress} /></div>
              {admin && <input type="range" min="0" max="100" value={p.progress} onChange={(e) => updateProgress(p.id, Number(e.target.value))} className="mt-3 w-full accent-brand-600" />}
              <div className="mt-3 flex justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-400"><span>{p.manager_name || '—'}</span><span>Échéance {p.due_date ? fmtShort(p.due_date) : '—'}</span></div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'tasks' && (
        <>
          <div className="mb-4 flex justify-end">{admin && <button className="btn-primary" onClick={() => open('task')}><Plus size={16} /> Nouvelle tâche</button>}</div>
          <div className="grid gap-4 lg:grid-cols-3">
            {columns.map((col) => {
              const meta = statusMeta[col];
              const list = tasks.filter((t) => t.status === col);
              return (
                <Card key={col} className="overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><div className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${{ todo: 'bg-slate-300', progress: 'bg-sky-500', done: 'bg-emerald-500' }[col]}`} /><h3 className="text-sm font-bold">{meta.label}</h3></div><Badge tone={meta.tone}>{list.length}</Badge></div>
                  <div className="space-y-2 p-3">
                    {list.map((t) => (
                      <div key={t.id} className="rounded-xl border border-slate-100 p-3 transition hover:border-brand-200 hover:shadow-sm">
                        <div className="flex items-start justify-between gap-2"><p className="text-sm font-semibold text-slate-800">{t.title}</p><Badge tone={t.priority === 'high' ? 'red' : t.priority === 'medium' ? 'amber' : 'slate'}>{t.priority === 'high' ? 'Haute' : t.priority === 'medium' ? 'Moyenne' : 'Basse'}</Badge></div>
                        <p className="mt-1 text-[11px] text-slate-400">{t.project_name || 'Sans projet'} · {t.assigned_name || 'Non assigné'}</p>
                        <div className="mt-2 flex items-center justify-between"><span className="text-[11px] text-slate-400">{t.due_date ? fmtShort(t.due_date) : '—'}</span><button className="text-[11px] font-bold text-brand-600 hover:underline" onClick={() => cycleTask(t)}>{t.status === 'done' ? 'Rouvrir' : t.status === 'todo' ? 'Démarrer' : 'Terminer'} →</button></div>
                      </div>
                    ))}
                    {!list.length && <p className="py-6 text-center text-xs text-slate-300">Aucune tâche</p>}
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {tab === 'leave' && (
        <Card>
          <CardTitle title="Demandes de congés et absences" action={<button className="btn-primary !py-2 !px-3 text-xs" onClick={() => open('leave')}><Plus size={15} /> Nouvelle demande</button>} />
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Collaborateur</th><th>Type</th><th>Période</th><th>Motif</th><th>Statut</th>{admin && <th></th>}</tr></thead>
              <tbody>
                {leave.map((l) => {
                  const m = statusMeta[l.status] || statusMeta.pending;
                  return <tr key={l.id}><td><div className="flex items-center gap-2"><Avatar name={l.user_name} size="sm" /><span className="text-xs font-semibold">{l.user_name}</span></div></td><td className="text-xs">{l.type}</td><td className="whitespace-nowrap text-xs">{fmtShort(l.start_date)} → {fmtShort(l.end_date)}</td><td className="max-w-[200px] truncate text-xs text-slate-500">{l.reason || '—'}</td><td><Badge tone={m.tone}>{m.label}</Badge></td>
                    {admin && <td><div className="flex gap-1">{l.status === 'pending' ? <><button className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100" onClick={() => decide(l.id, 'approved')}>Approuver</button><button className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100" onClick={() => decide(l.id, 'rejected')}>Refuser</button></> : <span className="text-[11px] text-slate-400">Traité</span>}</div></td>}
                  </tr>;
                })}
              </tbody>
            </table>
            {!leave.length && <EmptyState icon={CalendarCheck} title="Aucune demande" />}
          </div>
        </Card>
      )}

      {tab === 'timesheets' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
          <Card>
            <CardTitle title="Feuilles de temps" action={<button className="btn-primary !py-2 !px-3 text-xs" onClick={() => open('timesheet')}><Plus size={15} /> Saisir des heures</button>} />
            <div className="overflow-x-auto">
              <table className="table"><thead><tr><th>Date</th><th>Collaborateur</th><th>Projet</th><th>Heures</th><th>Note</th></tr></thead>
                <tbody>{timesheets.slice(0, 60).map((t) => <tr key={t.id}><td className="whitespace-nowrap text-xs">{fmtDate(t.date)}</td><td className="text-xs">{t.user_name}</td><td className="text-xs text-slate-500">{t.project_name || '—'}</td><td><Badge tone="indigo">{t.hours}h</Badge></td><td className="text-xs text-slate-500">{t.note || '—'}</td></tr>)}</tbody>
              </table>
              {!timesheets.length && <EmptyState icon={Clock3} title="Aucune saisie" />}
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Récapitulatif</p>
            <p className="mt-2 font-display text-3xl font-extrabold text-brand-600">{myHours.toFixed(1)}h</p>
            <p className="text-xs text-slate-400">Heures enregistrées {admin ? 'par l’équipe' : 'sur la période'}</p>
            <div className="mt-5 space-y-3">
              {Object.values(timesheets.reduce((a: any, t) => { a[t.project_name || 'Divers'] = (a[t.project_name || 'Divers'] || 0) + t.hours; return a; }, {})).slice(0, 5).map((h: any, i) => {
                const entries = Object.entries(timesheets.reduce((a: any, t) => { a[t.project_name || 'Divers'] = (a[t.project_name || 'Divers'] || 0) + t.hours; return a; }, {}));
                const [name, hours] = entries[i] as [string, number];
                return <div key={name}><div className="mb-1 flex justify-between text-[11px]"><span className="truncate text-slate-600">{name}</span><span className="font-bold">{hours}h</span></div><Progress value={hours / (myHours || 1) * 100} color={['#6366f1', '#0ea5e9', '#22c55e', '#f59e0b', '#ec4899'][i % 5]} height={6} /></div>;
              })}
            </div>
          </Card>
        </div>
      )}

      {tab === 'teams' && admin && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {teams.map((t) => (
            <Card key={t.id} className="p-5">
              <div className="flex items-center justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl text-white" style={{ background: t.color }}><Users size={19} /></div><Badge tone="indigo">{t.members} membres</Badge></div>
              <h3 className="mt-4 font-display text-base font-bold">{t.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{t.description}</p>
              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3"><Avatar name={t.manager_name || '?'} size="sm" /><span className="text-xs text-slate-500">Responsable : <strong className="text-slate-700">{t.manager_name}</strong></span></div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.type === 'project' ? 'Nouveau projet' : modal?.type === 'task' ? 'Nouvelle tâche' : modal?.type === 'leave' ? 'Nouvelle demande de congé' : 'Saisir des heures'}>
        <form onSubmit={save} className="space-y-4">
          {modal?.type === 'project' && <>
            <div><label className="label">Nom du projet</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="label">Description</label><textarea className="input min-h-[90px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Équipe</label><select className="input" value={form.team_id} onChange={(e) => setForm({ ...form, team_id: e.target.value })}><option value="">Aucune</option>{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div><div><label className="label">Échéance</label><input className="input" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div></div>
          </>}
          {modal?.type === 'task' && <>
            <div><label className="label">Titre</label><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Projet</label><select className="input" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div><div><label className="label">Assigné à</label><select className="input" value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}><option value="">Non assigné</option>{users.map((u) => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}</select></div></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Priorité</label><select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option></select></div><div><label className="label">Échéance</label><input className="input" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div></div>
          </>}
          {modal?.type === 'leave' && <>
            <div><label className="label">Type d’absence</label><select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{['Congés payés', 'Maladie', 'Télétravail', 'Formation', 'Congé exceptionnel'].map((t) => <option key={t}>{t}</option>)}</select></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Du</label><input className="input" type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div><div><label className="label">Au</label><input className="input" type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div></div>
            <div><label className="label">Motif</label><textarea className="input min-h-[80px]" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
          </>}
          {modal?.type === 'timesheet' && <>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Date</label><input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div><div><label className="label">Heures</label><input className="input" type="number" min="0.5" max="12" step="0.5" required value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} /></div></div>
            <div><label className="label">Projet</label><select className="input" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}><option value="">Aucun</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
            <div><label className="label">Activité</label><input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Ex. Développement, réunion…" /></div>
          </>}
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setModal(null)}>Annuler</button><button className="btn-primary" disabled={busy}>{busy ? 'Envoi…' : 'Enregistrer'}</button></div>
        </form>
      </Modal>
    </div>
  );
}
