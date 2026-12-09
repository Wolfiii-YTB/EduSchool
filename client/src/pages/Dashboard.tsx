import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, Bell, BookOpen, CalendarCheck, CalendarDays, CheckCircle2,
  ClipboardList, Clock3, Compass, FileText, Gift, GraduationCap, HeartPulse, Library,
  Laptop, MessageSquare, Plane, Plus, ShieldCheck, Sparkles, TrendingUp, UserCog,
  Users, Wallet, BriefcaseBusiness, LifeBuoy, School as SchoolIcon,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, fmtDate, fmtShort } from '../api';
import { useAuth } from '../context/AuthContext';
import { roleLabel } from '../components/Layout';
import { Avatar, Badge, Card, CardTitle, GradeChip, Progress, StatCard } from '../components/UI';
import type { Overview } from '../types';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
};

const quickActions: Record<string, { label: string; to: string; icon: any }[]> = {
  principal: [{ label: 'Valider les sanctions', to: '/schoollife?tab=sanctions', icon: ShieldCheck }, { label: 'Bulletins', to: '/bulletins', icon: FileText }],
  vice_principal: [{ label: 'Surveillances', to: '/schoollife?tab=surveillance', icon: ClipboardList }, { label: 'Vie scolaire', to: '/attendance', icon: CalendarCheck }],
  head_teacher: [{ label: 'Vie de la classe', to: '/tracking?tab=class', icon: SchoolIcon }, { label: 'Suivi des élèves', to: '/tracking?tab=follow', icon: UserCog }],
  teacher: [{ label: 'Saisir une note', to: '/grades', icon: GraduationCap }, { label: 'Faire l’appel', to: '/attendance', icon: CalendarCheck }],
  supervisor: [{ label: 'Faire l’appel', to: '/attendance', icon: CalendarCheck }, { label: 'Surveillances', to: '/schoollife?tab=surveillance', icon: ClipboardList }],
  secretary: [{ label: 'Utilisateurs', to: '/admin?tab=users', icon: UserCog }, { label: 'Inscriptions', to: '/admin?tab=classes', icon: SchoolIcon }],
  counselor: [{ label: 'Orientation', to: '/tracking?tab=orientation', icon: Compass }, { label: 'Suivi des élèves', to: '/tracking?tab=follow', icon: UserCog }],
  nurse: [{ label: 'Infirmerie', to: '/tracking?tab=health', icon: HeartPulse }, { label: 'Rendez-vous', to: '/tracking?tab=health', icon: CalendarCheck }],
  librarian: [{ label: 'Bibliothèque', to: '/services?tab=library', icon: Library }, { label: 'Emprunts', to: '/services?tab=library', icon: BookOpen }],
  accountant: [{ label: 'Frais & scolarité', to: '/services?tab=fees', icon: Wallet }],
  it_admin: [{ label: 'Parc informatique', to: '/services?tab=devices', icon: Laptop }, { label: 'Assistance', to: '/services?tab=tickets', icon: LifeBuoy }],
  admin: [{ label: 'Administration', to: '/admin?tab=users', icon: UserCog }, { label: 'Utilisateurs', to: '/directory', icon: Users }],
  student: [{ label: 'Mes devoirs', to: '/homework', icon: BookOpen }, { label: 'Mes notes', to: '/grades', icon: GraduationCap }],
  parent: [{ label: 'Suivi de mon enfant', to: '/tracking?tab=follow', icon: UserCog }, { label: 'Bulletins', to: '/bulletins', icon: FileText }],
};

export default function Dashboard() {
  const { user, tenant } = useAuth();
  const [ov, setOv] = useState<Overview>({});
  const [extra, setExtra] = useState<Record<string, any[]>>({});
  const [dayMode, setDayMode] = useState<'today' | 'tomorrow'>('today');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const paths = ['/overview', '/grades', '/attendance', '/sanctions', '/homeworks', '/announcements', '/events', '/timetable'];
    Promise.all(paths.map((p) => api.get<any[] | Overview>(p).catch(() => [])))
      .then(([o, grades, attendance, sanctions, homeworks, announcements, events, timetable]) => {
        setOv(o as Overview);
        setExtra({ grades: grades as any[], attendance: attendance as any[], sanctions: sanctions as any[], homeworks: homeworks as any[], announcements: announcements as any[], events: events as any[], timetable: timetable as any[] });
      })
      .finally(() => setLoading(false));
  }, [user?.id, tenant?.id]);

  const role = user?.role || '';
  const school = tenant?.type === 'school';
  const staff = school && !['student', 'parent'].includes(role);

  const timeline = useMemo(() => {
    const items: any[] = [];
    const push = (type: string, date: string, title: string, subtitle: string, icon: any, tone = 'red') =>
      items.push({ type, date, title, subtitle, icon, tone });
    (extra.grades || []).slice(0, 6).forEach((g) => push('eval', g.date, `NOUVELLE ÉVALUATION · ${g.subject_name}`, `${g.value}/20 · ${g.period}`, GraduationCap, 'indigo'));
    (extra.attendance || []).filter((a) => a.status !== 'present').slice(0, 5).forEach((a) =>
      push('attendance', a.date, a.status === 'absent' ? 'ABSENCE' : a.status === 'late' ? `RETARD ${a.reason || ''}` : 'ABSENCE JUSTIFIÉE', a.student_name || '', AlertTriangle, 'red'));
    (extra.sanctions || []).slice(0, 3).forEach((s) => push('sanction', s.date, `SANCTION · ${s.type}`, s.reason, AlertTriangle, 'red'));
    (extra.homeworks || []).slice(0, 4).forEach((h) => push('homework', h.due_date, `NOUVEAU DEVOIR · ${h.subject_name || ''}`, h.title, BookOpen, 'blue'));
    (extra.announcements || []).slice(0, 3).forEach((a) => push('info', a.created_at, `INFORMATION · ${a.title}`, a.body, Bell, 'amber'));
    (extra.events || []).slice(0, 3).forEach((e) => push('event', e.date, `AGENDA · ${e.title}`, e.description, CalendarDays, 'green'));
    return items.sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 12);
  }, [extra]);

  const bySubject = useMemo(() => Object.values((extra.grades || []).reduce((acc: any, g) => {
    acc[g.subject_name] = acc[g.subject_name] || { subject: g.subject_name.slice(0, 11), total: 0, n: 0, color: g.color };
    acc[g.subject_name].total += g.value; acc[g.subject_name].n++;
    return acc;
  }, {})).map((x: any) => ({ subject: x.subject, avg: Math.round(x.total / x.n * 10) / 10, color: x.color })), [extra.grades]);

  const targetDay = dayMode === 'today' ? new Date().getDay() : (new Date().getDay() + 1) % 7;
  const dayCourses = (extra.timetable || []).filter((c) => c.day === targetDay).sort((a, b) => a.start_time.localeCompare(b.start_time));

  if (loading) return <div className="grid place-items-center py-24 text-sm text-slate-400">Chargement du tableau de bord…</div>;

  const actions = quickActions[role] || [];
  const alerts = ov.alerts || {};

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1e2550] via-[#312e81] to-[#4f46e5] p-6 text-white shadow-glow md:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-violet-300/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-indigo-100">
              <Sparkles size={13} /> {fmtDate(new Date().toISOString(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">{greeting()}, {user?.first_name} 👋</h1>
            <p className="mt-2 max-w-xl text-sm text-indigo-100/80">Voici ce qui vous attend aujourd’hui dans votre espace {school ? 'scolaire' : 'entreprise'}.</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold">{roleLabel(role)}</span>
              <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold">{tenant?.name}</span>
            </div>
            {!!actions.length && (
              <div className="mt-5 flex flex-wrap gap-2">
                {actions.map((a) => { const Icon = a.icon; return <Link key={a.label} to={a.to} className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25"><Icon size={14} /> {a.label}</Link>; })}
              </div>
            )}
          </div>
          <Link to="/messages" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-brand-700 shadow-lg transition hover:bg-indigo-50"><MessageSquare size={17} /> Messagerie <ArrowRight size={15} /></Link>
        </div>
      </div>

      {/* Statistiques */}
      {school && !staff && (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatCard icon={GraduationCap} label="Moyenne générale" value={`${ov.average || 0}/20`} tone="indigo" />
          <StatCard icon={BookOpen} label="Devoirs à rendre" value={ov.pendingHomework || 0} tone="blue" />
          <StatCard icon={ClipboardList} label="Absences" value={ov.absences || 0} tone="red" />
          <StatCard icon={Clock3} label="Retards" value={ov.lates || 0} tone="amber" />
        </div>
      )}
      {school && staff && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-5">
          <StatCard icon={Users} label="Élèves" value={ov.students || 0} tone="indigo" />
          <StatCard icon={ShieldCheck} label="Absences aujourd’hui" value={alerts.absencesToday || 0} tone="red" />
          <StatCard icon={AlertTriangle} label="Sanctions (30j)" value={alerts.sanctionsMonth || 0} tone="amber" />
          <StatCard icon={ClipboardList} label="Surveillances" value={alerts.surveillanceToday || 0} tone="blue" />
          <StatCard icon={Wallet} label="Frais en attente" value={alerts.pendingFees || 0} tone="green" />
        </div>
      )}
      {!school && (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {role === 'employee' ? <>
            <StatCard icon={CheckCircle2} label="Tâches à faire" value={ov.tasks || 0} tone="amber" />
            <StatCard icon={CheckCircle2} label="Tâches terminées" value={ov.doneTasks || 0} tone="green" />
            <StatCard icon={Plane} label="Congés en attente" value={ov.pendingLeave || 0} tone="purple" />
            <StatCard icon={Clock3} label="Heures (30j)" value={`${ov.hours || 0}h`} tone="blue" />
          </> : <>
            <StatCard icon={Users} label="Collaborateurs" value={ov.employees || 0} tone="indigo" />
            <StatCard icon={BriefcaseBusiness} label="Projets actifs" value={ov.projects || 0} tone="blue" />
            <StatCard icon={Plane} label="Congés à valider" value={ov.pendingLeave || 0} tone="amber" />
            <StatCard icon={TrendingUp} label="Avancement moyen" value={`${ov.progress || 0}%`} tone="green" />
          </>}
        </div>
      )}

      {/* Rôles spécialisés */}
      {school && staff && (
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {ov.myClass && <Card className="p-5"><p className="text-xs font-bold uppercase text-slate-400">Ma classe</p><p className="mt-1 font-display text-lg font-bold">{ov.myClass.name}</p><p className="text-xs text-slate-500">{ov.myClass.level} · {ov.myClass.students} élèves · moyenne {ov.myClass.average}/20</p><Link to="/tracking?tab=class" className="mt-3 inline-block text-xs font-semibold text-brand-600">Ouvrir la classe →</Link></Card>}
          {ov.myDuties?.length ? <Card className="p-5"><p className="text-xs font-bold uppercase text-slate-400">Mes surveillances</p>{ov.myDuties.slice(0, 3).map((d) => <p key={d.id} className="mt-2 text-sm"><strong>{fmtShort(d.date)}</strong> · {d.class_name} · {d.slot}</p>)}<Link to="/schoollife?tab=surveillance" className="mt-3 inline-block text-xs font-semibold text-brand-600">Voir tout →</Link></Card> : null}
          {ov.appointments?.length ? <Card className="p-5"><p className="text-xs font-bold uppercase text-slate-400">Rendez-vous infirmerie</p>{ov.appointments.slice(0, 3).map((a) => <p key={a.id} className="mt-2 text-sm"><strong>{fmtShort(a.date)}</strong> · {a.student_name} · {a.reason}</p>)}</Card> : null}
          {ov.upcoming?.length ? <Card className="p-5"><p className="text-xs font-bold uppercase text-slate-400">Entretiens d’orientation</p>{ov.upcoming.slice(0, 3).map((a) => <p key={a.id} className="mt-2 text-sm"><strong>{fmtShort(a.date)}</strong> · {a.student_name} · {a.topic}</p>)}</Card> : null}
          {ov.recentLoans?.length ? <Card className="p-5"><p className="text-xs font-bold uppercase text-slate-400">Emprunts récents</p>{ov.recentLoans.slice(0, 3).map((a) => <p key={a.id} className="mt-2 text-sm"><strong>{a.book_title}</strong> · {a.user_name}</p>)}</Card> : null}
          {ov.recentFees?.length ? <Card className="p-5"><p className="text-xs font-bold uppercase text-slate-400">Frais à suivre</p>{ov.recentFees.slice(0, 3).map((a) => <p key={a.id} className="mt-2 text-sm"><strong>{a.student_name}</strong> · {a.label} · {a.amount}€</p>)}</Card> : null}
          {ov.recentTickets?.length ? <Card className="p-5"><p className="text-xs font-bold uppercase text-slate-400">Tickets ouverts</p>{ov.recentTickets.slice(0, 3).map((a) => <p key={a.id} className="mt-2 text-sm"><strong>{a.subject}</strong> · {a.author_name}</p>)}</Card> : null}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          {school && bySubject.length > 0 && (
            <Card>
              <CardTitle title="Moyennes par matière" subtitle="Vue d’ensemble des résultats" action={<Link to="/grades" className="text-xs font-semibold text-brand-600">Voir les notes →</Link>} />
              <div className="h-60 px-3 py-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bySubject} margin={{ top: 5, right: 12, left: -22, bottom: 0 }} barSize={26}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef0f5" />
                    <XAxis dataKey="subject" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 20]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                    <Bar dataKey="avg" name="Moyenne /20" radius={[7, 7, 0, 0]}>{bySubject.map((s: any, i: number) => <Cell key={i} fill={s.color || '#6366f1'} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {school && !staff && (
            <div className="grid gap-5 md:grid-cols-2">
              <Card>
                <CardTitle title="Dernières notes" action={<Link to="/grades" className="text-xs font-semibold text-brand-600">Tout voir →</Link>} />
                <div className="divide-y divide-slate-50">{(ov.grades || []).slice(0, 5).map((g) => (
                  <div key={g.id} className="flex items-center gap-3 px-5 py-3"><span className="h-9 w-1.5 rounded-full" style={{ background: g.color }} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{g.subject_name}</p><p className="text-[11px] text-slate-400">{fmtShort(g.date)} · coef. {g.coefficient}</p></div><GradeChip value={g.value} /></div>
                ))}</div>
              </Card>
              <Card>
                <CardTitle title="Cours" action={<Link to="/timetable" className="text-xs font-semibold text-brand-600">Voir l’agenda →</Link>} />
                <div className="divide-y divide-slate-50">{(ov.today || []).slice(0, 5).map((c) => (
                  <div key={c.id} className="flex items-center gap-3 px-5 py-2.5"><div className="w-12 shrink-0 text-xs font-bold text-slate-500">{c.start_time}</div><div className="h-8 w-1 rounded-full" style={{ background: c.color }} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{c.subject_name}</p><p className="text-[11px] text-slate-400">{c.teacher} · {c.room}</p></div></div>
                ))}</div>
              </Card>
            </div>
          )}

          {!school && role === 'employee' && (
            <div className="grid gap-5 md:grid-cols-2">
              <Card><CardTitle title="Mes tâches" />{/* ... */}<div className="divide-y divide-slate-50">{(ov.myTasks || []).slice(0, 5).map((t) => <div key={t.id} className="px-5 py-3"><p className="text-sm font-semibold">{t.title}</p><p className="text-[11px] text-slate-400">{t.project_name}</p></div>)}</div></Card>
              <Card><CardTitle title="Mes projets" /><div className="space-y-4 p-5">{(ov.myProjects || []).map((p) => <div key={p.id}><div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold">{p.name}</span><span className="font-bold text-brand-600">{p.progress}%</span></div><Progress value={p.progress} /></div>)}</div></Card>
            </div>
          )}
          {!school && role !== 'employee' && (
            <Card><CardTitle title="Demandes de congés" action={<Link to="/enterprise?tab=leave" className="text-xs font-semibold text-brand-600">Traitement →</Link>} /><div className="divide-y divide-slate-50">{(ov.leaveRequests || []).map((l) => <div key={l.id} className="flex items-center gap-3 px-5 py-3"><Avatar name={l.user_name} size="sm" /><div className="flex-1"><p className="text-sm font-semibold">{l.user_name}</p><p className="text-[11px] text-slate-400">{l.type} · {fmtShort(l.start_date)}</p></div><Badge tone={l.status === 'approved' ? 'green' : 'amber'}>{l.status}</Badge></div>)}</div></Card>
          )}
        </div>

        {/* Colonne droite */}
        <div className="space-y-5">
          {school && (
            <Card>
              <CardTitle title="Fil d’actualité" subtitle="Tout ce qui s’est passé récemment" icon={Bell} />
              <div className="max-h-[520px] overflow-y-auto p-4">
                {timeline.map((t, i) => {
                  const Icon = t.icon;
                  return (
                    <div key={i} className="relative flex gap-3 pb-4 pl-1">
                      {i < timeline.length - 1 && <span className="absolute left-[19px] top-8 h-full w-px bg-slate-100" />}
                      <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-white ${t.tone === 'red' ? 'bg-rose-500' : t.tone === 'indigo' ? 'bg-brand-600' : t.tone === 'blue' ? 'bg-sky-500' : t.tone === 'green' ? 'bg-emerald-500' : 'bg-amber-500'}`}><Icon size={14} /></div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">{t.title}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{t.subtitle}</p>
                        <p className="mt-1 text-[10px] text-slate-400">{fmtDate(t.date)}</p>
                      </div>
                    </div>
                  );
                })}
                {!timeline.length && <p className="py-8 text-center text-sm text-slate-400">Aucune actualité récente</p>}
              </div>
            </Card>
          )}

          {school && (
            <Card>
              <CardTitle title="Emploi du temps" action={<div className="flex rounded-lg bg-slate-100 p-0.5">{(['today', 'tomorrow'] as const).map((m) => <button key={m} onClick={() => setDayMode(m)} className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${dayMode === m ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500'}`}>{m === 'today' ? 'Aujourd’hui' : 'Demain'}</button>)}</div>} />
              <div className="divide-y divide-slate-50">
                {dayCourses.map((c) => <div key={c.id} className="flex items-center gap-3 px-4 py-2.5"><span className="w-12 shrink-0 text-xs font-bold text-slate-500">{c.start_time}</span><span className="h-8 w-1 rounded-full" style={{ background: c.color }} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{c.subject_name}</p><p className="text-[11px] text-slate-400">{c.teacher_name} · {c.room}</p></div></div>)}
                {!dayCourses.length && <p className="px-4 py-6 text-center text-sm text-slate-400">Aucun cours {dayMode === 'today' ? 'aujourd’hui' : 'demain'} 🎉</p>}
              </div>
            </Card>
          )}

          <Card>
            <CardTitle title="Agenda à venir" icon={CalendarDays} />
            <div className="space-y-1 p-3">{(ov.events || []).slice(0, 4).map((e) => (
              <div key={e.id} className="flex gap-3 rounded-xl p-2.5 hover:bg-slate-50"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><span className="text-sm font-extrabold leading-none">{new Date(e.date).getDate()}</span><span className="text-[9px] font-bold uppercase">{new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date(e.date))}</span></div><div className="min-w-0 pt-0.5"><p className="truncate text-sm font-semibold">{e.title}</p><p className="truncate text-[11px] text-slate-400">{e.description}</p></div></div>
            ))}</div>
          </Card>

          <Card><CardTitle title="Annonces" /><div className="divide-y divide-slate-50">{(ov.announcements || []).slice(0, 3).map((a) => <div key={a.id} className="p-4"><div className="flex items-start justify-between gap-2"><p className="text-sm font-bold">{a.title}</p>{a.pinned ? <Badge tone="amber">Épinglé</Badge> : null}</div><p className="mt-1 line-clamp-2 text-xs text-slate-500">{a.body}</p><p className="mt-2 text-[10px] text-slate-400">{a.author} · {fmtShort(a.created_at)}</p></div>)}</div></Card>

          <Card className="overflow-hidden border-0 bg-gradient-to-br from-brand-600 to-violet-700 p-5 text-white shadow-glow"><Bell size={20} className="text-indigo-200" /><p className="mt-3 font-display text-base font-bold">Besoin d’aide ?</p><p className="mt-1 text-xs text-indigo-100/80">Consultez vos messages ou contactez l’administration.</p><Link to="/messages" className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25">Écrire un message <ArrowRight size={13} /></Link></Card>
        </div>
      </div>
    </div>
  );
}
