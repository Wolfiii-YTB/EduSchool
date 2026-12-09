import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookMarked, CalendarCheck, Check, Compass, FileText, HeartPulse, MessageSquare, Plus, School, UserCog, Users } from 'lucide-react';
import { api, fmtDate, fmtShort } from '../api';
import { useAuth } from '../context/AuthContext';
import { Avatar, Badge, Card, CardTitle, EmptyState, Modal, PageHeader, StatCard, Tabs } from '../components/UI';

export default function Tracking() {
  const { user } = useAuth();
  const staff = !['student', 'parent'].includes(user?.role || '');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || (staff ? 'follow' : 'class');
  const [data, setData] = useState<Record<string, any[]>>({});
  const [classes, setClasses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [classId, setClassId] = useState('');
  const [modal, setModal] = useState<any>(null);
  const [form, setForm] = useState<any>({});

  const paths: Record<string, string> = {
    follow: '/follow-ups', correspondence: '/correspondence', meetings: '/parent-meetings',
    health: '/health-records', orientation: '/orientation-meetings', appointments: '/nurse-appointments',
  };
  const load = () => Promise.all([
    ...Object.values(paths).map((p) => api.get<any[]>(p).catch(() => [])),
    api.get<any[]>('/classes').catch(() => []),
    staff ? api.get<any[]>('/users?role=student') : Promise.resolve([]),
    api.get<any[]>('/grades').catch(() => []), api.get<any[]>('/attendance').catch(() => []),
  ]).then((r) => {
    const keys = Object.keys(paths);
    const d: Record<string, any[]> = {}; keys.forEach((k, i) => { d[k] = r[i] as any[]; });
    setData(d); setClasses(r[keys.length] as any[]); setStudents(r[keys.length + 1] as any[]);
    d._grades = r[keys.length + 2] as any[]; d._attendance = r[keys.length + 3] as any[]; setData({ ...d });
    if (!classId && (r[keys.length] as any[])[0]) setClassId(String((r[keys.length] as any[])[0].id));
  });
  useEffect(() => { load(); }, [user?.id]);

  const classStudents = useMemo(() => students.filter((s) => !classId || String(s.class_id) === classId), [students, classId]);
  const stats = useMemo(() => classStudents.map((s) => ({
    ...s,
    avg: (data._grades || []).filter((g) => g.student_id === s.id).reduce((a, g) => a + g.value, 0) / Math.max(1, (data._grades || []).filter((g) => g.student_id === s.id).length),
    absences: (data._attendance || []).filter((a) => a.student_id === s.id && a.status === 'absent').length,
  })), [classStudents, data]);

  const open = (type: string) => {
    setForm(type === 'follow' ? { student_id: '', category: 'pedagogie', title: '', note: '', visibility: 'staff' }
      : type === 'correspondence' ? { student_id: '', note: '' }
      : type === 'meetings' ? { student_id: '', teacher_id: '', date: new Date().toISOString().slice(0, 10), topic: '' }
      : type === 'health' ? { student_id: '', date: new Date().toISOString().slice(0, 10), reason: '', treatment: '' }
      : type === 'appointment' ? { student_id: user?.id, date: '', reason: '' }
      : { student_id: '', date: '', topic: '', recommendation: '' });
    setModal({ type });
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const map: Record<string, string> = { follow: '/follow-ups', correspondence: '/correspondence', meetings: '/parent-meetings', health: '/health-records', appointment: '/nurse-appointments', orientation: '/orientation-meetings' };
    await api.post(map[modal.type], { ...form, student_id: Number(form.student_id) });
    setModal(null); load();
  };
  const ack = async (id: number) => { await api.patch(`/correspondence/${id}/ack`); load(); };
  const setMeetingStatus = async (id: number, status: string) => { await api.patch(`/parent-meetings/${id}`, { status }); load(); };
  const setAppointmentStatus = async (id: number, status: string) => { await api.patch(`/nurse-appointments/${id}`, { status }); load(); };

  const tabs = [
    { id: 'class', label: 'Vie de la classe', icon: School },
    { id: 'follow', label: 'Suivi des élèves', icon: UserCog },
    { id: 'correspondence', label: 'Carnet de correspondance', icon: BookMarked },
    { id: 'meetings', label: 'Réunions parents', icon: Users },
    { id: 'health', label: 'Infirmerie', icon: HeartPulse },
    { id: 'orientation', label: 'Orientation', icon: Compass },
  ];

  return (
    <div>
      <PageHeader title="Suivi des élèves" subtitle="Vie de classe, accompagnement, santé et orientation"
        actions={(staff || tab === 'health' || tab === 'orientation') && <button className="btn-primary" onClick={() => open(tab === 'health' ? 'health' : tab === 'orientation' ? 'orientation' : tab === 'correspondence' ? 'correspondence' : tab === 'meetings' ? 'meetings' : 'follow')}><Plus size={17} /> Ajouter</button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={UserCog} label="Notices de suivi" value={(data.follow || []).length} tone="indigo" />
        <StatCard icon={BookMarked} label="Carnet" value={(data.correspondence || []).length} tone="amber" />
        <StatCard icon={HeartPulse} label="Dossiers santé" value={(data.health || []).length} tone="green" />
        <StatCard icon={Compass} label="Entretiens orientation" value={(data.orientation || []).length} tone="purple" />
      </div>
      <Tabs tabs={tabs} value={tab} onChange={(v) => setParams({ tab: v })} />

      {tab === 'class' && (
        <Card><CardTitle title="Vue de la classe" action={classes.length > 0 && <select className="input w-auto" value={classId} onChange={(e) => setClassId(e.target.value)}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>} />
          <div className="overflow-x-auto"><table className="table"><thead><tr><th>Élève</th><th>Moyenne</th><th>Absences</th><th>Suivi</th></tr></thead><tbody>{stats.map((s) => <tr key={s.id}><td><div className="flex items-center gap-2"><Avatar name={`${s.first_name} ${s.last_name}`} size="sm" /><span className="text-sm font-semibold">{s.first_name} {s.last_name}</span></div></td><td><Badge tone={s.avg >= 14 ? 'green' : s.avg >= 10 ? 'indigo' : 'red'}>{s.avg.toFixed(1)}/20</Badge></td><td><Badge tone={s.absences ? 'red' : 'green'}>{s.absences}</Badge></td><td className="text-xs text-slate-500">{(data.follow || []).filter((f) => f.student_id === s.id).length} notice(s)</td></tr>)}</tbody></table></div>
        </Card>
      )}

      {tab === 'follow' && (
        <Card><CardTitle title="Notices de suivi" /><div className="divide-y divide-slate-50">{(data.follow || []).map((f) => <div key={f.id} className="p-5"><div className="flex flex-wrap items-center gap-2"><Badge tone={f.category === 'discipline' ? 'red' : f.category === 'sante' ? 'blue' : f.category === 'orientation' ? 'purple' : 'indigo'}>{f.category}</Badge><p className="text-sm font-bold">{f.title}</p><Badge tone="slate">{f.visibility}</Badge></div><p className="mt-2 text-sm text-slate-600">{f.note}</p><p className="mt-2 text-[11px] text-slate-400">{f.student_name} · {f.author_name} · {fmtDate(f.date)}</p></div>)}{!(data.follow || []).length && <EmptyState icon={UserCog} title="Aucune notice" />}</div></Card>
      )}

      {tab === 'correspondence' && (
        <Card><CardTitle title="Carnet de correspondance" /><div className="divide-y divide-slate-50">{(data.correspondence || []).map((c) => <div key={c.id} className="flex flex-wrap items-start gap-3 p-5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600"><BookMarked size={17} /></div><div className="flex-1"><p className="text-sm">{c.note}</p><p className="mt-1 text-[11px] text-slate-400">{c.student_name} · {c.author_name} · {fmtDate(c.date)}</p></div>{c.parent_ack ? <Badge tone="green"><Check size={11} /> Vu par le parent</Badge> : <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => ack(c.id)}>Accuser réception</button>}</div>)}{!(data.correspondence || []).length && <EmptyState icon={BookMarked} title="Carnet vide" />}</div></Card>
      )}

      {tab === 'meetings' && (
        <Card><CardTitle title="Réunions parents-professeurs" /><div className="divide-y divide-slate-50">{(data.meetings || []).map((m) => <div key={m.id} className="flex flex-wrap items-center gap-3 p-5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><Users size={17} /></div><div className="flex-1"><p className="text-sm font-bold">{m.topic || 'Entretien'}</p><p className="text-[11px] text-slate-500">{m.student_name} · {m.teacher_name} · {fmtDate(m.date)}</p>{m.notes && <p className="mt-1 text-xs text-slate-600">{m.notes}</p>}</div><Badge tone={m.status === 'done' ? 'green' : 'amber'}>{m.status}</Badge>{staff && <button className="text-xs font-semibold text-brand-600" onClick={() => setMeetingStatus(m.id, m.status === 'done' ? 'planned' : 'done')}>{m.status === 'done' ? 'Rouvrir' : 'Terminer'}</button>}</div>)}{!(data.meetings || []).length && <EmptyState icon={Users} title="Aucune réunion" />}</div></Card>
      )}

      {tab === 'health' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card><CardTitle title="Dossiers médicaux" action={<button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => open('health')}><Plus size={14} /> Soin</button>} /><div className="divide-y divide-slate-50">{(data.health || []).map((h) => <div key={h.id} className="p-4"><div className="flex items-center gap-2"><HeartPulse size={15} className="text-rose-500" /><p className="text-sm font-bold">{h.student_name}</p><Badge tone="slate">{fmtShort(h.date)}</Badge></div><p className="mt-1 text-xs text-slate-600">{h.reason} · {h.treatment}</p><p className="text-[11px] text-slate-400">{h.note} · {h.nurse_name}</p></div>)}{!(data.health || []).length && <EmptyState icon={HeartPulse} title="Aucun dossier" />}</div></Card>
          <Card><CardTitle title="Rendez-vous infirmerie" action={<button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => open('appointment')}><Plus size={14} /> Rendez-vous</button>} /><div className="divide-y divide-slate-50">{(data.appointments || []).map((a) => <div key={a.id} className="flex items-center gap-3 p-4"><CalendarCheck size={16} className="text-brand-500" /><div className="flex-1"><p className="text-sm font-semibold">{a.student_name}</p><p className="text-[11px] text-slate-500">{fmtDate(a.date)} · {a.reason}</p></div><Badge tone={a.status === 'done' ? 'green' : 'amber'}>{a.status}</Badge>{staff && <button className="text-xs font-semibold text-brand-600" onClick={() => setAppointmentStatus(a.id, a.status === 'done' ? 'planned' : 'done')}>{a.status === 'done' ? 'Rouvrir' : 'Terminer'}</button>}</div>)}{!(data.appointments || []).length && <EmptyState icon={CalendarCheck} title="Aucun rendez-vous" />}</div></Card>
        </div>
      )}

      {tab === 'orientation' && (
        <Card><CardTitle title="Entretiens d’orientation" /><div className="divide-y divide-slate-50">{(data.orientation || []).map((o) => <div key={o.id} className="p-5"><div className="flex flex-wrap items-center gap-2"><Compass size={16} className="text-violet-500" /><p className="text-sm font-bold">{o.topic}</p><Badge tone="green">{o.status}</Badge></div><p className="mt-1 text-sm text-slate-600">{o.student_name} · {fmtDate(o.date)} · {o.counselor_name}</p>{o.notes && <p className="mt-1 text-xs text-slate-500">{o.notes}</p>}{o.recommendation && <p className="mt-2 rounded-lg bg-violet-50 p-2 text-xs text-violet-800"><strong>Recommandation :</strong> {o.recommendation}</p>}</div>)}{!(data.orientation || []).length && <EmptyState icon={Compass} title="Aucun entretien" />}</div></Card>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title="Nouvelle saisie">
        <form onSubmit={save} className="space-y-4">
          <div><label className="label">Élève</label><select className="input" required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}><option value="">Choisir…</option>{(modal?.type === 'appointment' ? students.concat([{ id: user?.id, first_name: user?.first_name, last_name: user?.last_name }]) : students).map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}</select></div>
          {modal?.type === 'follow' && <><div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Catégorie</label><select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['pedagogie', 'discipline', 'orientation', 'sante', 'social'].map((c) => <option key={c}>{c}</option>)}</select></div><div><label className="label">Visibilité</label><select className="input" value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })}><option value="staff">Personnel</option><option value="parent">Parent</option><option value="all">Tous</option></select></div></div><div><label className="label">Titre</label><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div></>}
          {modal?.type === 'correspondence' && <div><label className="label">Note</label><textarea className="input min-h-[100px]" required value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>}
          {modal?.type === 'meetings' && <><div><label className="label">Enseignant</label><select className="input" value={form.teacher_id} onChange={(e) => setForm({ ...form, teacher_id: e.target.value })}><option value="">Non précisé</option></select></div><div><label className="label">Date</label><input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div><div><label className="label">Sujet</label><input className="input" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} /></div></>}
          {modal?.type === 'health' && <><div><label className="label">Date</label><input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div><div><label className="label">Motif</label><input className="input" required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div><div><label className="label">Soin</label><input className="input" value={form.treatment} onChange={(e) => setForm({ ...form, treatment: e.target.value })} /></div></>}
          {modal?.type === 'appointment' && <><div><label className="label">Date</label><input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div><div><label className="label">Motif</label><input className="input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div></>}
          {modal?.type === 'orientation' && <><div><label className="label">Date</label><input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div><div><label className="label">Sujet</label><input className="input" required value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} /></div><div><label className="label">Recommandation</label><textarea className="input min-h-[80px]" value={form.recommendation} onChange={(e) => setForm({ ...form, recommendation: e.target.value })} /></div></>}
          {modal?.type === 'follow' && <div><label className="label">Note</label><textarea className="input min-h-[90px]" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>}
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setModal(null)}>Annuler</button><button className="btn-primary">Enregistrer</button></div>
        </form>
      </Modal>
    </div>
  );
}
