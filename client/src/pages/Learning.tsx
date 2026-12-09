import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, ClipboardList, FileQuestion, Plus, Send, Trophy } from 'lucide-react';
import { api, fmtDate, fmtShort } from '../api';
import { useAuth } from '../context/AuthContext';
import { Badge, Card, CardTitle, EmptyState, Modal, PageHeader, Progress, StatCard, Tabs } from '../components/UI';

const emptyQuestions = [
  { q: '', options: ['', '', '', ''], answer: 0 },
  { q: '', options: ['', '', '', ''], answer: 0 },
];

export default function Learning() {
  const { user } = useAuth();
  const staff = !['student', 'parent'].includes(user?.role || '');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'textbooks';
  const [books, setBooks] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [surveys, setSurveys] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [modal, setModal] = useState<any>(null);
  const [form, setForm] = useState<any>({});
  const [questions, setQuestions] = useState<any[]>(emptyQuestions);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<any>(null);

  const load = () => Promise.all([
    api.get<any[]>('/textbooks'), api.get<any[]>('/quizzes'), api.get<any[]>('/quiz-attempts'),
    api.get<any[]>('/surveys'), api.get<any[]>('/subjects').catch(() => []), api.get<any[]>('/classes').catch(() => []),
  ]).then(([b, q, a, s, sub, c]) => { setBooks(b); setQuizzes(q); setAttempts(a); setSurveys(s); setSubjects(sub); setClasses(c); });
  useEffect(() => { load(); }, [user?.id]);

  const open = (type: string, item?: any) => {
    if (type === 'attempt') { setModal({ type, item }); setAnswers({}); setResult(null); return; }
    if (type === 'respond') { setModal({ type, item }); setForm({ answers: {} }); return; }
    setQuestions(emptyQuestions);
    setForm(type === 'textbook' ? { title: '', subject_id: '', class_id: '', author: '', kind: 'Manuel', reference: '', content: '' }
      : type === 'quiz' ? { title: '', subject_id: '', class_id: '', description: '', due_date: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10) }
      : { title: '', description: '', audience: 'students', deadline: new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10) });
    setModal({ type });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modal.type === 'textbook') await api.post('/textbooks', { ...form, subject_id: Number(form.subject_id) || null, class_id: Number(form.class_id) || null });
    else if (modal.type === 'quiz') await api.post('/quizzes', { ...form, subject_id: Number(form.subject_id) || null, class_id: Number(form.class_id) || null, questions });
    else await api.post('/surveys', { ...form, questions: JSON.parse(form.questionText || '[]') });
    setModal(null); load();
  };
  const submitAttempt = async () => {
    const r = await api.post<any>(`/quizzes/${modal.item.id}/attempt`, { answers: Object.values(answers) });
    setResult(r); await load();
  };
  const respond = async () => { await api.post(`/surveys/${modal.item.id}/response`, { answers: form.answers }); setModal(null); };

  const tabs = [
    { id: 'textbooks', label: 'Manuels & ressources', icon: BookOpen },
    { id: 'quizzes', label: 'QCM', icon: FileQuestion },
    { id: 'surveys', label: 'Formulaires & sondages', icon: ClipboardList },
  ];

  return (
    <div>
      <PageHeader title="Manuels, QCM & sondages" subtitle="Ressources pédagogiques et évaluations interactives"
        actions={staff && <button className="btn-primary" onClick={() => open(tab === 'quizzes' ? 'quiz' : tab === 'surveys' ? 'survey' : 'textbook')}><Plus size={17} /> Ajouter</button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={BookOpen} label="Ressources" value={books.length} tone="indigo" />
        <StatCard icon={FileQuestion} label="QCM" value={quizzes.length} tone="blue" />
        <StatCard icon={Trophy} label="Tentatives" value={attempts.length} tone="amber" />
        <StatCard icon={ClipboardList} label="Sondages" value={surveys.length} tone="green" />
      </div>
      <Tabs tabs={tabs} value={tab} onChange={(v) => setParams({ tab: v })} />

      {tab === 'textbooks' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{books.map((b) => (
          <Card key={b.id} className="p-5"><div className="flex items-start justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><BookOpen size={19} /></div><Badge tone="indigo">{b.kind}</Badge></div><h3 className="mt-4 font-display text-[15px] font-bold">{b.title}</h3><p className="text-xs text-slate-500">{b.author} · {b.subject_name}</p><p className="mt-3 line-clamp-2 text-sm text-slate-500">{b.content || 'Ressource pédagogique'}</p><div className="mt-4 flex justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-400"><span>{b.class_name || 'Toutes classes'}</span><span>{b.reference}</span></div></Card>
        ))}{!books.length && <Card><EmptyState icon={BookOpen} title="Aucune ressource" /></Card>}</div>
      )}

      {tab === 'quizzes' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{quizzes.map((q) => {
          const my = attempts.find((a) => a.quiz_id === q.id && a.student_id === user?.id);
          const qs = JSON.parse(q.questions || '[]');
          return (
            <Card key={q.id} className="flex flex-col p-5"><div className="flex items-start justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl bg-sky-50 text-sky-600"><FileQuestion size={19} /></div><Badge tone={q.status === 'published' ? 'green' : 'slate'}>{q.status}</Badge></div><h3 className="mt-4 font-display text-[15px] font-bold">{q.title}</h3><p className="text-xs text-slate-500">{q.subject_name} · {q.class_name} · {qs.length} questions</p><p className="mt-3 flex-1 text-sm text-slate-500">{q.description}</p>{my && <div className="mt-3"><div className="mb-1 flex justify-between text-xs"><span>Votre score</span><span className="font-bold text-brand-600">{my.score}%</span></div><Progress value={my.score} /></div>}<div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-[11px] text-slate-400">Échéance {fmtShort(q.due_date)}</span><button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => open('attempt', q)}>{my ? 'Refaire' : 'Commencer'}</button></div></Card>
          );
        })}{!quizzes.length && <Card><EmptyState icon={FileQuestion} title="Aucun QCM" /></Card>}</div>
      )}

      {tab === 'surveys' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{surveys.map((s) => {
          const qs = JSON.parse(s.questions || '[]');
          return (
            <Card key={s.id} className="flex flex-col p-5"><div className="flex items-start justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl bg-violet-50 text-violet-600"><ClipboardList size={19} /></div><Badge tone={s.status === 'open' ? 'green' : 'slate'}>{s.status}</Badge></div><h3 className="mt-4 font-display text-[15px] font-bold">{s.title}</h3><p className="mt-1 flex-1 text-sm text-slate-500">{s.description}</p><p className="mt-3 text-xs text-slate-400">{qs.length} questions · {s.responses} réponses · {s.audience}</p><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-[11px] text-slate-400">Avant le {fmtShort(s.deadline)}</span><button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => open('respond', s)}><Send size={13} /> Répondre</button></div></Card>
          );
        })}{!surveys.length && <Card><EmptyState icon={ClipboardList} title="Aucun sondage" /></Card>}</div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.type === 'attempt' ? modal.item?.title : modal?.type === 'respond' ? modal.item?.title : modal?.type === 'textbook' ? 'Nouvelle ressource' : modal?.type === 'quiz' ? 'Nouveau QCM' : 'Nouveau sondage'}>
        {modal?.type === 'attempt' && (
          <div className="space-y-5">
            {(JSON.parse(modal.item?.questions || '[]')).map((q: any, i: number) => <div key={i}><p className="mb-2 text-sm font-semibold">{i + 1}. {q.q}</p><div className="space-y-1.5">{q.options.map((o: string, j: number) => <label key={j} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2 text-sm ${answers[i] === j ? 'border-brand-400 bg-brand-50' : 'border-slate-200'}`}><input type="radio" name={`q${i}`} checked={answers[i] === j} onChange={() => setAnswers({ ...answers, [i]: j })} className="accent-brand-600" />{o}</label>)}</div></div>)}
            {result && <div className="rounded-xl bg-emerald-50 p-4 text-center"><p className="text-sm font-bold text-emerald-800">Score : {result.score}% ({result.correct}/{result.total} bonnes réponses)</p></div>}
            <div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => setModal(null)}>Fermer</button><button className="btn-primary" onClick={submitAttempt}><Send size={15} /> Envoyer mes réponses</button></div>
          </div>
        )}
        {modal?.type === 'respond' && (
          <div className="space-y-4">{(JSON.parse(modal.item?.questions || '[]')).map((q: string, i: number) => <div key={i}><label className="label">{q}</label><textarea className="input min-h-[70px]" value={form.answers?.[i] || ''} onChange={(e) => setForm({ ...form, answers: { ...form.answers, [i]: e.target.value } })} /></div>)}<div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => setModal(null)}>Annuler</button><button className="btn-primary" onClick={respond}><Send size={15} /> Envoyer</button></div></div>
        )}
        {['textbook', 'quiz', 'survey'].includes(modal?.type) && (
          <form onSubmit={save} className="space-y-4">
            <div><label className="label">Titre</label><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            {modal?.type === 'textbook' && <>
              <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Matière</label><select className="input" value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value })}><option value="">—</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div><div><label className="label">Classe</label><select className="input" value={form.class_id} onChange={(e) => setForm({ ...form, class_id: e.target.value })}><option value="">Toutes</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div></div>
              <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Auteur / éditeur</label><input className="input" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} /></div><div><label className="label">Type</label><select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>{['Manuel', 'Fiche de révision', 'Document ressource'].map((k) => <option key={k}>{k}</option>)}</select></div></div>
              <div><label className="label">Contenu</label><textarea className="input min-h-[90px]" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
            </>}
            {modal?.type === 'quiz' && <>
              <div className="grid gap-4 sm:grid-cols-3"><div><label className="label">Matière</label><select className="input" value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value })}><option value="">—</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div><div><label className="label">Classe</label><select className="input" value={form.class_id} onChange={(e) => setForm({ ...form, class_id: e.target.value })}><option value="">—</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div><div><label className="label">Échéance</label><input className="input" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div></div>
              <div><label className="label">Description</label><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="space-y-3">{questions.map((q, i) => <div key={i} className="rounded-xl border border-slate-100 p-3"><p className="mb-2 text-xs font-bold uppercase text-slate-500">Question {i + 1}</p><input className="input mb-2" placeholder="Énoncé" value={q.q} onChange={(e) => setQuestions(questions.map((x, j) => j === i ? { ...x, q: e.target.value } : x))} /><div className="grid grid-cols-2 gap-2">{q.options.map((o: string, j: number) => <input key={j} className="input" placeholder={`Option ${j + 1}`} value={o} onChange={(e) => setQuestions(questions.map((x, k) => k === i ? { ...x, options: x.options.map((v: string, n: number) => n === j ? e.target.value : v) } : x))} />)}</div><label className="mt-2 flex items-center gap-2 text-xs text-slate-500">Bonne réponse <select className="rounded-lg border border-slate-200 px-2 py-1" value={q.answer} onChange={(e) => setQuestions(questions.map((x, k) => k === i ? { ...x, answer: Number(e.target.value) } : x))}>{[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n + 1}</option>)}</select></label></div>)}</div>
              <button type="button" className="btn-ghost text-xs" onClick={() => setQuestions([...questions, { q: '', options: ['', '', '', ''], answer: 0 }])}><Plus size={14} /> Ajouter une question</button>
            </>}
            {modal?.type === 'survey' && <>
              <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Public</label><select className="input" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>{['students', 'parents', 'teachers', 'all'].map((a) => <option key={a}>{a}</option>)}</select></div><div><label className="label">Échéance</label><input className="input" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></div></div>
              <div><label className="label">Description</label><textarea className="input min-h-[80px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div><label className="label">Questions (une par ligne)</label><textarea className="input min-h-[100px]" defaultValue={'Votre avis ?\nVos suggestions ?'} onChange={(e) => setForm({ ...form, questionText: JSON.stringify(e.target.value.split('\n').filter(Boolean)) })} /></div>
            </>}
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setModal(null)}>Annuler</button><button className="btn-primary" disabled={!form.questionText && modal?.type === 'survey'}>Enregistrer</button></div>
          </form>
        )}
      </Modal>
    </div>
  );
}
