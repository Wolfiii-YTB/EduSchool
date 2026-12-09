import { useEffect, useState } from 'react';
import { Download, FileText, Printer, RefreshCw, Award } from 'lucide-react';
import { api, fmtDate } from '../api';
import { useAuth } from '../context/AuthContext';
import { Badge, Card, CardTitle, EmptyState, GradeChip, Modal, PageHeader, StatCard } from '../components/UI';

export default function Bulletins() {
  const { user, tenant } = useAuth();
  const admin = ['admin', 'super_admin'].includes(user?.role || '');
  const [reports, setReports] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [generating, setGenerating] = useState(false);

  const load = () => Promise.all([
    api.get<any[]>('/reports'), api.get<any[]>('/grades'),
    admin ? api.get<any[]>('/users?role=student') : Promise.resolve([]),
  ]).then(([r, g, u]) => { setReports(r); setGrades(g); setUsers(u); });
  useEffect(() => { load(); }, [user?.id]);

  const generate = async () => {
    setGenerating(true);
    try { await api.post('/reports/generate', { period: 'Trimestre 2' }); await load(); }
    finally { setGenerating(false); }
  };

  const openReport = (r: any) => setSelected({ ...r, grades: grades.filter((g) => g.student_id === r.student_id) });

  return (
    <div>
      <PageHeader title="Bulletins scolaires" subtitle="Consultez et téléchargez les bulletins de chaque période"
        actions={admin && <button className="btn-primary" onClick={generate} disabled={generating}><RefreshCw size={16} className={generating ? 'animate-spin' : ''} /> {generating ? 'Génération…' : 'Générer les bulletins'}</button>} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={FileText} label="Bulletins disponibles" value={reports.length} tone="indigo" />
        <StatCard icon={Award} label="Moyenne globale" value={reports.length ? (reports.reduce((s, r) => s + r.average, 0) / reports.length).toFixed(1) + '/20' : '—'} tone="green" />
        <StatCard icon={Award} label="Périodes" value={new Set(reports.map((r) => r.period)).size} tone="blue" />
      </div>

      {reports.length === 0 ? (
        <Card><EmptyState icon={FileText} title="Aucun bulletin disponible" text="Les bulletins seront publiés à la fin de chaque trimestre." /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {reports.map((r) => (
            <Card key={r.id} className="group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="flex items-center justify-between bg-gradient-to-r from-brand-600 to-violet-600 px-5 py-4 text-white">
                <div><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">{tenant?.name}</p><p className="font-display text-base font-bold">{r.period}</p></div>
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/15"><FileText size={19} /></div>
              </div>
              <div className="p-5">
                {admin && <p className="text-sm font-bold text-slate-800">{r.student_name}</p>}
                <p className="text-xs text-slate-400">{r.class_name} · Édité le {fmtDate(r.generated_at)}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                  <div><p className="text-[10px] uppercase text-slate-400">Moyenne</p><p className="text-lg font-extrabold text-brand-600">{r.average}</p></div>
                  <div><p className="text-[10px] uppercase text-slate-400">Rang</p><p className="text-lg font-extrabold text-slate-800">{r.rank}<span className="text-xs text-slate-400">/{r.total}</span></p></div>
                  <div><p className="text-[10px] uppercase text-slate-400">Statut</p><p className="mt-1"><Badge tone="green">Publié</Badge></p></div>
                </div>
                <p className="mt-3 line-clamp-2 text-xs italic text-slate-500">« {r.comment} »</p>
                <button className="btn-ghost mt-4 w-full text-xs" onClick={() => openReport(r)}><Download size={15} /> Consulter le bulletin</button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Bulletin scolaire" width="max-w-3xl">
        {selected && (
          <div id="bulletin-print" className="text-slate-800">
            <div className="flex items-start justify-between border-b-2 border-brand-600 pb-4">
              <div><p className="font-display text-xl font-extrabold text-brand-700">{tenant?.name}</p><p className="text-xs text-slate-500">{tenant?.subtitle}</p></div>
              <div className="text-right"><p className="font-display text-lg font-bold">{selected.period}</p><p className="text-xs text-slate-400">Année 2025-2026</p></div>
            </div>
            <div className="my-5 grid grid-cols-3 gap-4 rounded-xl bg-slate-50 p-4 text-center">
              <div><p className="text-[10px] uppercase text-slate-400">Élève</p><p className="text-sm font-bold">{selected.student_name}</p></div>
              <div><p className="text-[10px] uppercase text-slate-400">Classe</p><p className="text-sm font-bold">{selected.class_name}</p></div>
              <div><p className="text-[10px] uppercase text-slate-400">Rang</p><p className="text-sm font-bold">{selected.rank} / {selected.total}</p></div>
            </div>
            <table className="table rounded-xl border border-slate-100">
              <thead><tr><th>Matière</th><th>Notes</th><th>Moyenne</th><th>Appréciation</th></tr></thead>
              <tbody>
                {Object.values(selected.grades.reduce((a: any, g) => {
                  a[g.subject_name] = a[g.subject_name] || { name: g.subject_name, vals: [], comment: g.comment };
                  a[g.subject_name].vals.push(g.value); return a;
                }, {})).map((s: any) => (
                  <tr key={s.name}><td className="font-semibold">{s.name}</td><td className="text-xs text-slate-500">{s.vals.map((v: number) => v).join(' · ')}</td><td><GradeChip value={s.vals.reduce((a: number, b: number) => a + b, 0) / s.vals.length} /></td><td className="text-xs text-slate-500">{s.comment}</td></tr>
                ))}
              </tbody>
            </table>
            <div className="mt-5 rounded-xl bg-brand-50 p-4"><p className="text-xs font-bold uppercase text-brand-700">Appréciation du conseil de classe</p><p className="mt-1 text-sm">{selected.comment}</p></div>
            <div className="mt-6 flex justify-between text-xs text-slate-400"><p>Moyenne générale : <strong className="text-brand-600">{selected.average}/20</strong></p><p>Le professeur principal · Le chef d’établissement</p></div>
            <div className="mt-5 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setSelected(null)}>Fermer</button><button className="btn-primary" onClick={() => window.print()}><Printer size={16} /> Imprimer / PDF</button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
