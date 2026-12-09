import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, CalendarCheck, Check, ClipboardList, Clock3, Gift, Plus, ShieldCheck, Users, X } from 'lucide-react';
import { api, fmtDate, fmtShort } from '../api';
import { useAuth } from '../context/AuthContext';
import { Avatar, Badge, Card, CardTitle, EmptyState, Modal, PageHeader, StatCard, Tabs } from '../components/UI';
import { statusMeta } from '../utils/meta';

const attendanceStatuses = [
  { id: 'present', label: 'Présent', icon: Check, color: 'bg-emerald-600' },
  { id: 'late', label: 'Retard', icon: Clock3, color: 'bg-amber-500' },
  { id: 'excused', label: 'Justifié', icon: CalendarCheck, color: 'bg-sky-500' },
  { id: 'absent', label: 'Absent', icon: X, color: 'bg-rose-500' },
];

export default function SchoolLife() {
  const { user } = useAuth();
  const staff = !['student', 'parent'].includes(user?.role || '');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'absences';
  const [attendance, setAttendance] = useState<any[]>([]);
  const [sanctions, setSanctions] = useState<any[]>([]);
  const [rewards, setRewards] = useState<any[]>([]);
  const [duties, setDuties] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [marks, setMarks] = useState<Record<number, string>>({});
  const [saved, setSaved] = useState(false);
  const [modal, setModal] = useState<any>(null);
  const [form, setForm] = useState<any>({});

  const load = () => Promise.all([
    api.get<any[]>('/attendance'), api.get<any[]>('/sanctions'), api.get<any[]>('/rewards').catch(() => []),
    api.get<any[]>('/surveillances').catch(() => []), api.get<any[]>('/classes').catch(() => []),
    staff ? api.get<any[]>('/users?role=student') : Promise.resolve([]),
  ]).then(([a, s, r, d, c, u]) => { setAttendance(a); setSanctions(s); setRewards(r); setDuties(d); setClasses(c); setStudents(u); if (!classId && c[0]) setClassId(String(c[0].id)); });
  useEffect(() => { load(); }, [user?.id]);

  useEffect(() => {
    if (!staff || !classId || tab !== 'appels') return;
    api.get<any[]>(`/users?role=student&classId=${classId}`).then((u) => {
      setStudents(u);
      api.get<any[]>(`/attendance?from=${date}&to=${date}`).then((r) => {
        const m: Record<number, string> = {}; r.forEach((x) => { m[x.student_id] = x.status; }); setMarks(m);
      });
    });
  }, [classId, date, tab, staff]);

  const openModal = (type: string) => {
    setForm(type === 'sanction' ? { student_id: '', type: 'Avertissement', reason: '', severity: 'simple' }
      : type === 'reward' ? { student_id: '', type: 'Encouragement', reason: '' }
      : { class_id: classes[0] ? String(classes[0].id) : '', room: '', date, slot: '08:00 - 10:00', supervisor_id: '' });
    setModal({ type });
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modal.type === 'sanction') await api.post('/sanctions', { ...form, student_id: Number(form.student_id) });
    else if (modal.type === 'reward') await api.post('/rewards', { ...form, student_id: Number(form.student_id) });
    else await api.post('/surveillances', { ...form, class_id: Number(form.class_id), supervisor_id: form.supervisor_id ? Number(form.supervisor_id) : null });
    setModal(null); load();
  };
  const saveCall = async () => {
    const entries = students.filter((s) => marks[s.id]).map((s) => ({ student_id: s.id, class_id: Number(classId), date, status: marks[s.id] }));
    if (!entries.length) return;
    await api.post('/attendance', entries); setSaved(true); setTimeout(() => setSaved(false), 2500);
  };
  const updateDuty = async (id: number, status: string) => { await api.patch(`/surveillances/${id}`, { status }); load(); };

  const tabs = [
    { id: 'absences', label: 'Absences & retards', icon: ClipboardList },
    ...(staff ? [{ id: 'appels', label: 'Faire l’appel', icon: CalendarCheck }, { id: 'surveillance', label: 'Surveillances', icon: ShieldCheck }] : []),
    { id: 'sanctions', label: 'Sanctions', icon: AlertTriangle },
    { id: 'rewards', label: 'Récompenses', icon: Gift },
  ];

  return (
    <div>
      <PageHeader title="Vie de la classe" subtitle="Appels, surveillances, discipline et encouragements"
        actions={staff && <button className="btn-primary" onClick={() => openModal(tab === 'rewards' ? 'reward' : tab === 'surveillance' ? 'duty' : 'sanction')}><Plus size={17} /> Ajouter</button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={AlertTriangle} label="Absences" value={attendance.filter((a) => a.status === 'absent').length} tone="red" />
        <StatCard icon={Clock3} label="Retards" value={attendance.filter((a) => a.status === 'late').length} tone="amber" />
        <StatCard icon={ShieldCheck} label="Sanctions" value={sanctions.length} tone="purple" />
        <StatCard icon={Gift} label="Récompenses" value={rewards.length} tone="green" />
      </div>
      <Tabs tabs={tabs} value={tab} onChange={(v) => setParams({ tab: v })} />

      {tab === 'absences' && (
        <Card><CardTitle title="Historique des présences" /><div className="overflow-x-auto"><table className="table">
          <thead><tr><th>Date</th>{staff && <th>Élève</th>}<th>Statut</th><th>Motif</th><th>Classe</th></tr></thead>
          <tbody>{attendance.slice(0, 80).map((a) => <tr key={a.id}><td className="text-xs">{fmtDate(a.date)}</td>{staff && <td className="text-xs">{a.student_name}</td>}<td><Badge tone={a.status === 'absent' ? 'red' : a.status === 'late' ? 'amber' : a.status === 'excused' ? 'blue' : 'green'} dot>{a.status}</Badge></td><td className="text-xs text-slate-500">{a.reason || '—'}</td><td className="text-xs">{a.class_name || '—'}</td></tr>)}</tbody>
        </table></div></Card>
      )}

      {tab === 'appels' && staff && (
        <Card><CardTitle title="Appel de la classe" action={<div className="flex flex-wrap gap-2"><select className="input w-auto" value={classId} onChange={(e) => setClassId(e.target.value)}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><input className="input w-auto" type="date" value={date} onChange={(e) => setDate(e.target.value)} /><button className="btn-primary" onClick={saveCall}>{saved ? 'Enregistré ✓' : 'Valider'}</button></div>} />
          <div className="divide-y divide-slate-50">{students.map((s) => <div key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3"><Avatar name={`${s.first_name} ${s.last_name}`} size="sm" /><div className="min-w-[140px] flex-1"><p className="text-sm font-semibold">{s.first_name} {s.last_name}</p></div><div className="flex flex-wrap gap-1.5">{attendanceStatuses.map((st) => { const Icon = st.icon; return <button key={st.id} onClick={() => setMarks({ ...marks, [s.id]: st.id })} className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${marks[s.id] === st.id ? `${st.color} border-transparent text-white` : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}><Icon size={12} /> {st.label}</button>; })}</div></div>)}</div>
        </Card>
      )}

      {tab === 'surveillance' && (
        <Card><CardTitle title="Surveillances planifiées" /><div className="divide-y divide-slate-50">{duties.map((d) => <div key={d.id} className="flex flex-wrap items-center gap-3 px-5 py-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><ShieldCheck size={17} /></div><div className="flex-1"><p className="text-sm font-semibold">{d.class_name || 'Surveillance'} · {d.slot}</p><p className="text-[11px] text-slate-400">{d.room} · {d.supervisor_name || 'Non assigné'}</p></div><span className="text-xs text-slate-500">{fmtDate(d.date)}</span><Badge tone={statusMeta[d.status]?.tone || 'slate'}>{d.status}</Badge>{staff && <button className="text-xs font-semibold text-brand-600" onClick={() => updateDuty(d.id, d.status === 'done' ? 'planned' : 'done')}>{d.status === 'done' ? 'Rouvrir' : 'Terminer'}</button>}</div>)}{!duties.length && <EmptyState icon={ShieldCheck} title="Aucune surveillance" />}</div></Card>
      )}

      {tab === 'sanctions' && (
        <Card><CardTitle title="Suivi disciplinaire" /><div className="divide-y divide-slate-50">{sanctions.map((s) => <div key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-600"><AlertTriangle size={17} /></div><div className="flex-1"><p className="text-sm font-semibold">{s.type} — {s.student_name}</p><p className="text-[11px] text-slate-500">{s.reason} · par {s.author_name}</p></div><Badge tone={s.severity === 'grave' ? 'red' : 'amber'}>{s.severity}</Badge><span className="text-xs text-slate-400">{fmtShort(s.date)}</span></div>)}{!sanctions.length && <EmptyState icon={AlertTriangle} title="Aucune sanction" />}</div></Card>
      )}

      {tab === 'rewards' && (
        <Card><CardTitle title="Encouragements et récompenses" /><div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">{rewards.map((r) => <div key={r.id} className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4"><div className="flex items-center gap-2"><Gift size={17} className="text-emerald-600" /><p className="text-sm font-bold text-emerald-800">{r.type}</p></div><p className="mt-2 text-sm font-semibold text-slate-800">{r.student_name}</p><p className="text-xs text-slate-500">{r.reason}</p><p className="mt-2 text-[10px] text-slate-400">{fmtDate(r.date)} · {r.author_name}</p></div>)}{!rewards.length && <EmptyState icon={Gift} title="Aucune récompense" />}</div></Card>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.type === 'sanction' ? 'Nouvelle sanction' : modal?.type === 'reward' ? 'Nouvelle récompense' : 'Planifier une surveillance'}>
        <form onSubmit={save} className="space-y-4">
          {modal?.type === 'duty' ? <>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Classe</label><select className="input" value={form.class_id} onChange={(e) => setForm({ ...form, class_id: e.target.value })}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div><div><label className="label">Salle</label><input className="input" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} /></div></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Date</label><input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div><div><label className="label">Créneau</label><select className="input" value={form.slot} onChange={(e) => setForm({ ...form, slot: e.target.value })}>{['08:00 - 10:00', '10:15 - 12:15', '14:00 - 16:00'].map((s) => <option key={s}>{s}</option>)}</select></div></div>
          </> : <>
            <div><label className="label">Élève</label><select className="input" required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}><option value="">Choisir…</option>{students.map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}</select></div>
            <div><label className="label">Type</label><select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{(modal?.type === 'sanction' ? ['Avertissement', 'Blâme', 'Retard non justifié', 'Exclusion'] : ['Encouragement', 'Médaille du mérite', 'Prix de la progression', 'Bonne action']).map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className="label">Motif</label><textarea className="input min-h-[90px]" required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
            {modal?.type === 'sanction' && <div><label className="label">Gravité</label><select className="input" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}><option value="simple">Simple</option><option value="grave">Grave</option></select></div>}
          </>}
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setModal(null)}>Annuler</button><button className="btn-primary">Enregistrer</button></div>
        </form>
      </Modal>
    </div>
  );
}
