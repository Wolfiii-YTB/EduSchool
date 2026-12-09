import { useEffect, useMemo, useState } from 'react';
import { BookOpen, CalendarDays, CheckCircle2, ClipboardList, Clock3, Plus, Send, Upload } from 'lucide-react';
import { api, fmtDate, fmtShort } from '../api';
import { useAuth } from '../context/AuthContext';
import { Badge, Card, EmptyState, Modal, PageHeader, StatCard, Tabs } from '../components/UI';

export default function Homework() {
  const { user } = useAuth();
  const staff = ['admin', 'teacher', 'super_admin'].includes(user?.role || '');
  const [items, setItems] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [tab, setTab] = useState('mine');
  const [classFilter, setClassFilter] = useState('');
  const [modal, setModal] = useState<any>(null);
  const [form, setForm] = useState({ title: '', description: '', class_id: '', subject_id: '', due_date: '', content: '' });
  const [busy, setBusy] = useState(false);

  const load = () => Promise.all([
    api.get<any[]>('/homeworks'), api.get<any[]>('/submissions'),
    api.get<any[]>('/subjects'), api.get<any[]>('/classes'),
  ]).then(([h, s, sub, c]) => { setItems(h); setSubmissions(s); setSubjects(sub); setClasses(c); });
  useEffect(() => { load(); }, [user?.id]);

  const filtered = useMemo(() => items.filter((h) => !classFilter || String(h.class_id) === classFilter), [items, classFilter]);
  const upcoming = filtered.filter((h) => new Date(h.due_date) >= new Date(new Date().setHours(0, 0, 0, 0)));
  const late = filtered.filter((h) => new Date(h.due_date) < new Date(new Date().setHours(0, 0, 0, 0)));
  const submittedCount = submissions.filter((s) => s.student_id === user?.id).length;
  const sorted = tab === 'cahier' ? [...filtered].sort((a, b) => b.due_date.localeCompare(a.due_date)) : filtered;

  const openNew = () => { setForm({ title: '', description: '', class_id: classes[0] ? String(classes[0].id) : '', subject_id: subjects[0] ? String(subjects[0].id) : '', due_date: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10), content: '' }); setModal({ type: 'new' }); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      if (modal.type === 'new') await api.post('/homeworks', { ...form, class_id: Number(form.class_id), subject_id: Number(form.subject_id) });
      else await api.post(`/homeworks/${modal.item.id}/submit`, { content: form.content });
      setModal(null); await load();
    } finally { setBusy(false); }
  };

  const mySubmission = (id: number) => submissions.find((s) => s.homework_id === id && s.student_id === user?.id);

  return (
    <div>
      <PageHeader title={staff ? 'Devoirs & cahier de texte' : 'Mes devoirs'} subtitle="Consultez les travaux à faire et suivez vos rendus"
        actions={staff && <button className="btn-primary" onClick={openNew}><Plus size={17} /> Nouveau devoir</button>} />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={BookOpen} label="Devoirs affichés" value={filtered.length} tone="indigo" />
        <StatCard icon={CalendarDays} label="À venir" value={upcoming.length} tone="blue" />
        <StatCard icon={Clock3} label="Échéances passées" value={late.length} tone="amber" />
        <StatCard icon={CheckCircle2} label={staff ? 'Rendus reçus' : 'Mes rendus'} value={staff ? submissions.length : submittedCount} tone="green" />
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Tabs value={tab} onChange={setTab} tabs={[
          { id: 'mine', label: staff ? 'Tous les devoirs' : 'Mes devoirs', icon: BookOpen },
          ...(staff ? [{ id: 'cahier', label: 'Cahier de texte', icon: ClipboardList }] : []),
        ]} />
        <select className="input ml-auto w-auto min-w-[170px]" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
          <option value="">Toutes les classes</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {sorted.length === 0 ? (
        <Card><EmptyState icon={BookOpen} title="Aucun devoir" text="Les devoirs de vos classes apparaîtront ici." /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map((h) => {
            const sub = mySubmission(h.id);
            const isLate = new Date(h.due_date) < new Date(new Date().setHours(0, 0, 0, 0));
            return (
              <Card key={h.id} className="flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="h-1.5" style={{ background: h.color || '#6366f1' }} />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      <Badge tone="indigo" dot>{h.subject_name || 'Général'}</Badge>
                      {h.class_name && <Badge tone="slate">{h.class_name}</Badge>}
                    </div>
                    {sub ? <Badge tone="green"><CheckCircle2 size={11} /> Rendu</Badge> : isLate ? <Badge tone="red">En retard</Badge> : <Badge tone="amber">À faire</Badge>}
                  </div>
                  <h3 className="mt-3 font-display text-[15px] font-bold text-slate-900">{h.title}</h3>
                  <p className="mt-1.5 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-500">{h.description || 'Aucune consigne détaillée.'}</p>
                  {sub?.grade != null && <div className="mt-2 text-xs font-semibold text-brand-600">Note : {sub.grade}/20</div>}
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500"><CalendarDays size={14} /> {fmtDate(h.due_date)}</span>
                    {staff ? (
                      <span className="text-xs text-slate-400">{h.submissions} rendu(s)</span>
                    ) : (
                      <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => { setForm({ ...form, content: sub?.content || '' }); setModal({ type: 'submit', item: h }); }}>
                        <Upload size={14} /> {sub ? 'Modifier' : 'Rendre'}
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.type === 'new' ? 'Nouveau devoir' : `Rendre : ${modal?.item?.title || ''}`}>
        <form onSubmit={save} className="space-y-4">
          {modal?.type === 'new' ? (
            <>
              <div><label className="label">Titre</label><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex. Exercices chapitre 4" /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label">Classe</label><select className="input" value={form.class_id} onChange={(e) => setForm({ ...form, class_id: e.target.value })}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div><label className="label">Matière</label><select className="input" value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value })}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              </div>
              <div><label className="label">Date d’échéance</label><input className="input" type="date" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
              <div><label className="label">Consignes</label><textarea className="input min-h-[100px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Détaillez le travail à réaliser…" /></div>
            </>
          ) : (
            <div><label className="label">Votre travail</label><textarea className="input min-h-[160px]" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Rédigez ou collez votre réponse…" /></div>
          )}
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setModal(null)}>Annuler</button><button className="btn-primary" disabled={busy}>{busy ? 'Envoi…' : modal?.type === 'new' ? 'Publier le devoir' : <><Send size={15} /> Envoyer</>}</button></div>
        </form>
      </Modal>
    </div>
  );
}
