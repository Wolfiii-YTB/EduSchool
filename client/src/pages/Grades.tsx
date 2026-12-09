import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Award, Filter, Plus, Search, Trash2, TrendingUp } from 'lucide-react';
import { api, fmtDate } from '../api';
import { useAuth } from '../context/AuthContext';
import { Badge, Card, CardTitle, EmptyState, GradeChip, gradeTone, Modal, PageHeader, StatCard, Tabs } from '../components/UI';

export default function Grades() {
  const { user } = useAuth();
  const staff = ['admin', 'teacher', 'super_admin'].includes(user?.role || '');
  const [grades, setGrades] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [filters, setFilters] = useState({ subject: '', period: '', student: '' });
  const [tab, setTab] = useState('list');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ student_id: '', subject_id: '', value: '', coefficient: 1, comment: '', period: 'Trimestre 1', date: new Date().toISOString().slice(0, 10) });
  const [busy, setBusy] = useState(false);

  const load = () => Promise.all([
    api.get<any[]>('/grades'), api.get<any[]>('/subjects'),
    staff ? api.get<any[]>('/users?role=student') : Promise.resolve([]),
  ]).then(([g, s, u]) => { setGrades(g); setSubjects(s); setStudents(u); });
  useEffect(() => { load(); }, [user?.id]);

  const filtered = useMemo(() => grades.filter((g) =>
    (!filters.subject || String(g.subject_id) === filters.subject) &&
    (!filters.period || g.period === filters.period) &&
    (!filters.student || String(g.student_id) === filters.student)), [grades, filters]);

  const average = filtered.length ? Math.round(filtered.reduce((s, g) => s + g.value, 0) / filtered.length * 10) / 10 : 0;
  const best = filtered.length ? Math.max(...filtered.map((g) => g.value)) : 0;
  const bySubject = Object.values(filtered.reduce((acc: any, g) => {
    acc[g.subject_name] = acc[g.subject_name] || { subject: g.subject_name.length > 11 ? g.subject_name.slice(0, 11) + '.' : g.subject_name, total: 0, n: 0, color: g.color };
    acc[g.subject_name].total += g.value; acc[g.subject_name].n++;
    return acc;
  }, {})).map((x: any) => ({ subject: x.subject, avg: Math.round(x.total / x.n * 10) / 10, color: x.color }));
  const periods = Array.from(new Set(grades.map((g) => g.period))).filter(Boolean);

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      await api.post('/grades', { ...form, student_id: Number(form.student_id), subject_id: Number(form.subject_id), value: Number(form.value), coefficient: Number(form.coefficient) });
      setModal(false); setForm({ ...form, value: '', comment: '' }); await load();
    } finally { setBusy(false); }
  };
  const remove = async (id: number) => { if (confirm('Supprimer cette note ?')) { await api.del(`/grades/${id}`); load(); } };

  return (
    <div>
      <PageHeader title={staff ? 'Gestion des notes' : 'Mes notes'} subtitle="Suivi des résultats et des évaluations"
        actions={staff && <button className="btn-primary" onClick={() => setModal(true)}><Plus size={17} /> Ajouter une note</button>} />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={TrendingUp} label="Moyenne" value={`${average}/20`} hint={`${filtered.length} évaluations`} tone="indigo" />
        <StatCard icon={Award} label="Meilleure note" value={`${best}/20`} tone="green" />
        <StatCard icon={Filter} label="Matières" value={bySubject.length} tone="blue" />
        <StatCard icon={Award} label="Notes ≥ 14" value={filtered.filter((g) => g.value >= 14).length} tone="amber" />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'list', label: 'Détail des notes' }, { id: 'chart', label: 'Analyse par matière' }]} />

      {tab === 'chart' ? (
        <Card>
          <CardTitle title="Moyenne par matière" subtitle="Sur la sélection courante" />
          <div className="h-[380px] p-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bySubject} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef0f5" />
                <XAxis dataKey="subject" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 20]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} cursor={{ fill: '#f8fafc' }} />
                <Bar dataKey="avg" name="Moyenne" radius={[8, 8, 0, 0]} barSize={34}>
                  {bySubject.map((s: any, i: number) => <Cell key={i} fill={s.color || '#6366f1'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
            <div className="relative flex-1 min-w-[180px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select className="input appearance-none pl-9" value={filters.subject} onChange={(e) => setFilters({ ...filters, subject: e.target.value })}>
                <option value="">Toutes les matières</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <select className="input w-auto min-w-[150px]" value={filters.period} onChange={(e) => setFilters({ ...filters, period: e.target.value })}>
              <option value="">Toutes les périodes</option>
              {periods.map((p) => <option key={p}>{p}</option>)}
            </select>
            {staff && <select className="input w-auto min-w-[170px]" value={filters.student} onChange={(e) => setFilters({ ...filters, student: e.target.value })}>
              <option value="">Tous les élèves</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
            </select>}
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Matière</th>{staff && <th>Élève</th>}<th>Note</th><th>Coef.</th><th>Commentaire</th><th>Période</th><th>Date</th>{user?.role === 'admin' && <th></th>}</tr></thead>
              <tbody>
                {filtered.map((g) => (
                  <tr key={g.id}>
                    <td><div className="flex items-center gap-2"><span className="h-8 w-1 rounded-full" style={{ background: g.color }} /><span className="font-semibold">{g.subject_name}</span></div></td>
                    {staff && <td className="text-xs">{g.student_name}</td>}
                    <td><GradeChip value={g.value} /></td>
                    <td><Badge tone="slate">×{g.coefficient}</Badge></td>
                    <td className="max-w-[240px] truncate text-xs text-slate-500">{g.comment || '—'}</td>
                    <td className="text-xs">{g.period}</td>
                    <td className="whitespace-nowrap text-xs text-slate-500">{fmtDate(g.date)}</td>
                    {user?.role === 'admin' && <td><button onClick={() => remove(g.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button></td>}
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && <EmptyState icon={Award} title="Aucune note trouvée" text="Modifiez vos filtres ou ajoutez une nouvelle évaluation." />}
          </div>
        </Card>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Ajouter une note">
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Élève</label><select className="input" required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}><option value="">Choisir…</option>{students.map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}</select></div>
            <div><label className="label">Matière</label><select className="input" required value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value })}><option value="">Choisir…</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
            <div><label className="label">Note (/20)</label><input className="input" type="number" min="0" max="20" step="0.5" required value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></div>
            <div><label className="label">Coefficient</label><select className="input" value={form.coefficient} onChange={(e) => setForm({ ...form, coefficient: Number(e.target.value) })}><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option></select></div>
            <div><label className="label">Période</label><select className="input" value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })}>{['Trimestre 1', 'Trimestre 2', 'Trimestre 3'].map((p) => <option key={p}>{p}</option>)}</select></div>
            <div><label className="label">Date</label><input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          </div>
          <div><label className="label">Commentaire</label><textarea className="input min-h-[80px]" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder="Remarque pour l’élève…" /></div>
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setModal(false)}>Annuler</button><button className="btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer la note'}</button></div>
        </form>
      </Modal>
    </div>
  );
}
