import { useEffect, useState } from 'react';
import { AlertTriangle, CalendarCheck, Check, ClipboardList, Clock3, Plus, UserCheck, Users, X } from 'lucide-react';
import { api, fmtDate, fmtShort } from '../api';
import { useAuth } from '../context/AuthContext';
import { Avatar, Badge, Card, CardTitle, EmptyState, Modal, PageHeader, StatCard, Tabs } from '../components/UI';
import { attendanceMeta } from '../utils/meta';

const statuses = [
  { id: 'present', label: 'Présent', icon: Check, color: 'bg-emerald-600' },
  { id: 'late', label: 'Retard', icon: Clock3, color: 'bg-amber-500' },
  { id: 'excused', label: 'Justifié', icon: UserCheck, color: 'bg-sky-500' },
  { id: 'absent', label: 'Absent', icon: X, color: 'bg-rose-500' },
];

export default function Attendance() {
  const { user } = useAuth();
  const staff = ['admin', 'teacher', 'super_admin'].includes(user?.role || '');
  const [tab, setTab] = useState(staff ? 'appels' : 'summary');
  const [records, setRecords] = useState<any[]>([]);
  const [sanctions, setSanctions] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [marks, setMarks] = useState<Record<number, string>>({});
  const [statusFilter, setStatusFilter] = useState('');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ student_id: '', type: 'Avertissement', reason: '', severity: 'simple', date: new Date().toISOString().slice(0, 10) });
  const [saved, setSaved] = useState(false);

  const load = () => Promise.all([
    api.get<any[]>('/attendance'), api.get<any[]>('/sanctions'), api.get<any[]>('/classes'),
    staff ? api.get<any[]>('/users?role=student') : Promise.resolve([]),
  ]).then(([a, s, c, u]) => { setRecords(a); setSanctions(s); setClasses(c); setStudents(u); if (!classId && c[0]) setClassId(String(c[0].id)); });
  useEffect(() => { load(); }, [user?.id]);

  useEffect(() => {
    if (!staff || !classId) return;
    api.get<any[]>(`/users?role=student&classId=${classId}`).then((u) => {
      setStudents(u);
      api.get<any[]>(`/attendance?from=${date}&to=${date}`).then((r) => {
        const m: Record<number, string> = {};
        r.forEach((x) => { m[x.student_id] = x.status; });
        setMarks(m); setSaved(false);
      });
    });
  }, [classId, date, staff]);

  const counts = (status: string) => records.filter((r) => r.status === status).length;
  const filteredRecords = records.filter((r) => !statusFilter || r.status === statusFilter);

  const saveCall = async () => {
    const entries = students.filter((s) => marks[s.id]).map((s) => ({ student_id: s.id, class_id: Number(classId), date, status: marks[s.id] }));
    if (!entries.length) return;
    await api.post('/attendance', entries);
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  };

  const addSanction = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/sanctions', { ...form, student_id: Number(form.student_id) });
    setModal(false); load();
  };

  return (
    <div>
      <PageHeader title="Vie scolaire" subtitle="Absences, retards, appels et suivi disciplinaire"
        actions={staff && <button className="btn-primary" onClick={() => setModal(true)}><Plus size={17} /> Nouvelle sanction</button>} />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={ClipboardList} label="Absences" value={counts('absent')} tone="red" />
        <StatCard icon={Clock3} label="Retards" value={counts('late')} tone="amber" />
        <StatCard icon={UserCheck} label="Justifiées" value={counts('excused')} tone="blue" />
        <StatCard icon={AlertTriangle} label="Sanctions" value={sanctions.length} tone="purple" />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[
        ...(staff ? [{ id: 'appels', label: 'Faire l’appel', icon: Users }] : [{ id: 'summary', label: 'Mon suivi', icon: CalendarCheck }]),
        { id: 'absences', label: 'Absences & retards', icon: ClipboardList },
        { id: 'sanctions', label: 'Sanctions', icon: AlertTriangle },
      ]} />

      {tab === 'appels' && staff && (
        <Card>
          <CardTitle title="Appel de la classe" subtitle="Sélectionnez la classe et la date, puis validez les présences"
            action={<div className="flex flex-wrap gap-2">
              <select className="input w-auto min-w-[160px]" value={classId} onChange={(e) => setClassId(e.target.value)}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              <input className="input w-auto" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              <button className="btn-primary" onClick={saveCall}>{saved ? 'Enregistré ✓' : 'Valider l’appel'}</button>
            </div>} />
          <div className="divide-y divide-slate-50">
            {students.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <Avatar name={`${s.first_name} ${s.last_name}`} size="sm" />
                <div className="min-w-[150px] flex-1"><p className="text-sm font-semibold">{s.first_name} {s.last_name}</p><p className="text-[11px] text-slate-400">{s.class_name}</p></div>
                <div className="flex flex-wrap gap-1.5">
                  {statuses.map((st) => {
                    const Icon = st.icon;
                    return <button key={st.id} onClick={() => setMarks({ ...marks, [s.id]: st.id })}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${marks[s.id] === st.id ? `${st.color} border-transparent text-white` : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
                      <Icon size={13} /> {st.label}
                    </button>;
                  })}
                </div>
              </div>
            ))}
            {!students.length && <EmptyState icon={Users} title="Aucun élève dans cette classe" />}
          </div>
        </Card>
      )}

      {tab === 'summary' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardTitle title="Historique des 30 derniers jours" />
            <div className="p-5">
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 30 }, (_, i) => {
                  const d = new Date(); d.setDate(d.getDate() - (29 - i));
                  const key = d.toISOString().slice(0, 10);
                  const rec = records.find((r) => r.date === key);
                  const bg = !rec ? 'bg-slate-100' : rec.status === 'present' ? 'bg-emerald-400' : rec.status === 'absent' ? 'bg-rose-400' : rec.status === 'late' ? 'bg-amber-400' : 'bg-sky-400';
                  return <div key={key} className={`grid h-9 place-items-center rounded-lg text-[10px] font-bold text-white ${bg}`} title={`${fmtDate(key)} : ${rec ? attendanceMeta[rec.status]?.label : 'Aucun cours'}`}>{d.getDate()}</div>;
                })}
              </div>
              <div className="mt-5 flex flex-wrap gap-4 text-[11px] text-slate-500">
                {Object.entries(attendanceMeta).map(([k, v]) => <span key={k} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${{ present: 'bg-emerald-400', absent: 'bg-rose-400', late: 'bg-amber-400', excused: 'bg-sky-400' }[k]}`} />{v.label}</span>)}
              </div>
            </div>
          </Card>
          <Card>
            <CardTitle title="Résumé" />
            <div className="space-y-4 p-5">
              {[['Présences', counts('present'), 'bg-emerald-500'], ['Absences', counts('absent'), 'bg-rose-500'], ['Retards', counts('late'), 'bg-amber-500']].map(([label, val, color]) => {
                const pct = records.length ? Number(val) / records.length * 100 : 0;
                return <div key={label as string}><div className="mb-1 flex justify-between text-xs"><span className="font-semibold text-slate-600">{label}</span><span className="font-bold">{String(val)}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: color as string }} /></div></div>;
              })}
              <div className="rounded-xl bg-brand-50 p-4 text-xs text-brand-800"><strong>Conseil :</strong> un suivi régulier des présences permet de mieux progresser. Parlez à votre professeur principal en cas de difficulté.</div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'absences' && (
        <Card>
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
            <select className="input w-auto min-w-[180px]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Tous les statuts</option>
              {Object.entries(attendanceMeta).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <span className="ml-auto text-xs text-slate-400">{filteredRecords.length} enregistrement(s)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Date</th>{staff && <th>Élève</th>}<th>Statut</th><th>Motif</th><th>Classe</th></tr></thead>
              <tbody>
                {filteredRecords.slice(0, 80).map((r) => {
                  const m = attendanceMeta[r.status] || attendanceMeta.present;
                  return <tr key={r.id}><td className="whitespace-nowrap text-xs">{fmtDate(r.date)}</td>{staff && <td className="text-xs">{r.student_name}</td>}<td><Badge tone={m.tone} dot>{m.label}</Badge></td><td className="text-xs text-slate-500">{r.reason || '—'}</td><td className="text-xs text-slate-500">{r.class_name || '—'}</td></tr>;
                })}
              </tbody>
            </table>
            {!filteredRecords.length && <EmptyState icon={ClipboardList} title="Aucune donnée" />}
          </div>
        </Card>
      )}

      {tab === 'sanctions' && (
        <Card>
          <CardTitle title="Suivi des sanctions" />
          <div className="divide-y divide-slate-50">
            {sanctions.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className={`grid h-10 w-10 place-items-center rounded-xl ${s.severity === 'grave' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'}`}><AlertTriangle size={17} /></div>
                <div className="min-w-[180px] flex-1"><p className="text-sm font-semibold">{s.type} — {s.student_name}</p><p className="text-[11px] text-slate-500">{s.reason} · par {s.author_name}</p></div>
                <Badge tone={s.severity === 'grave' ? 'red' : 'amber'}>{s.severity === 'grave' ? 'Grave' : 'Simple'}</Badge>
                <span className="text-xs text-slate-400">{fmtShort(s.date)}</span>
              </div>
            ))}
            {!sanctions.length && <EmptyState icon={AlertTriangle} title="Aucune sanction" text="Le suivi disciplinaire est vide." />}
          </div>
        </Card>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Nouvelle sanction">
        <form onSubmit={addSanction} className="space-y-4">
          <div><label className="label">Élève concerné</label><select className="input" required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}><option value="">Choisir…</option>{students.map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}</select></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Type</label><select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{['Avertissement', 'Blâme', 'Retard non justifié', 'Exclusion temporaire'].map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className="label">Gravité</label><select className="input" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}><option value="simple">Simple</option><option value="grave">Grave</option></select></div>
          </div>
          <div><label className="label">Motif</label><textarea className="input min-h-[90px]" required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
          <div><label className="label">Date</label><input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setModal(false)}>Annuler</button><button className="btn-primary">Enregistrer</button></div>
        </form>
      </Modal>
    </div>
  );
}
