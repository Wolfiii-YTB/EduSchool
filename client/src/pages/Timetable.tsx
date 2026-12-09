import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock3, MapPin } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { Badge, Card, EmptyState, PageHeader } from '../components/UI';

const days = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export default function Timetable() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [classId, setClassId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get<any[]>('/timetable'), api.get<any[]>('/classes')]).then(([t, c]) => {
      setItems(t); setClasses(c);
      const mine = c.find((x) => x.name === user?.class_name);
      setClassId(String((mine || c[0])?.id || ''));
    }).finally(() => setLoading(false));
  }, [user?.id]);

  const slots = useMemo(() => Array.from(new Set(items.filter((i) => !classId || String(i.class_id) === classId).map((i) => i.start_time))).sort(), [items, classId]);
  const shown = items.filter((i) => !classId || String(i.class_id) === classId);
  const today = new Date().getDay();
  const subjectColors = Array.from(new Map(shown.map((i) => [i.subject_name, i.color])).entries());

  if (loading) return <div className="py-24 text-center text-sm text-slate-400">Chargement de l’emploi du temps…</div>;

  return (
    <div>
      <PageHeader title="Emploi du temps" subtitle="Votre planning hebdomadaire"
        actions={<div className="flex items-center gap-2"><CalendarDays size={17} className="text-brand-500" />
          <select className="input w-auto min-w-[190px]" value={classId} onChange={(e) => setClassId(e.target.value)}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>} />

      {shown.length === 0 ? (
        <Card><EmptyState icon={CalendarDays} title="Emploi du temps vide" text="Aucun cours n’est planifié pour cette classe." /></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="grid min-w-[980px]" style={{ gridTemplateColumns: '82px repeat(6, minmax(150px, 1fr))' }}>
              <div className="border-b border-r border-slate-100 bg-slate-50/80 p-3 text-center text-[11px] font-bold uppercase text-slate-400">Horaire</div>
              {days.slice(1).map((d, i) => (
                <div key={d} className={`border-b border-slate-100 p-3 text-center text-xs font-bold ${today === i + 1 ? 'bg-brand-50 text-brand-700' : 'bg-slate-50/80 text-slate-600'}`}>
                  {d} {today === i + 1 && <span className="ml-1 rounded bg-brand-600 px-1.5 py-0.5 text-[9px] text-white">AUJ.</span>}
                </div>
              ))}
              {slots.map((slot) => (
                <div key={slot} className="contents">
                  <div className="flex flex-col items-center justify-center border-b border-r border-slate-100 bg-slate-50/50 p-2 text-center">
                    <span className="text-xs font-bold text-slate-700">{slot}</span>
                    <span className="text-[10px] text-slate-400">{shown.find((i) => i.start_time === slot)?.end_time}</span>
                  </div>
                  {days.slice(1).map((_, idx) => {
                    const day = idx + 1;
                    const course = shown.find((i) => i.day === day && i.start_time === slot);
                    return (
                      <div key={`${slot}-${day}`} className={`min-h-[86px] border-b border-r border-slate-100 p-2 ${today === day ? 'bg-brand-50/30' : ''}`}>
                        {course ? (
                          <div className="h-full rounded-lg border-l-[3px] bg-white p-2 shadow-sm" style={{ borderColor: course.color }}>
                            <p className="truncate text-[11px] font-bold text-slate-800">{course.subject_name}</p>
                            <p className="mt-1 truncate text-[10px] text-slate-500">{course.teacher_name}</p>
                            <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400"><MapPin size={10} /> {course.room}</p>
                          </div>
                        ) : <div className="h-full rounded-lg border border-dashed border-slate-100" />}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 px-5 py-4">
            <span className="text-xs font-semibold text-slate-500">Légende :</span>
            {subjectColors.map(([name, color]) => (
              <span key={name} className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />{name}
              </span>
            ))}
          </div>
        </Card>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="card flex items-center gap-3 p-4"><div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><CalendarDays size={18} /></div><div><p className="text-xs text-slate-500">Cours par semaine</p><p className="font-display text-lg font-bold">{shown.length}</p></div></div>
        <div className="card flex items-center gap-3 p-4"><div className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-600"><Clock3 size={18} /></div><div><p className="text-xs text-slate-500">Créneaux quotidiens</p><p className="font-display text-lg font-bold">{slots.length}</p></div></div>
        <div className="card flex items-center gap-3 p-4"><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><MapPin size={18} /></div><div><p className="text-xs text-slate-500">Salles utilisées</p><p className="font-display text-lg font-bold">{new Set(shown.map((i) => i.room)).size}</p></div></div>
      </div>
    </div>
  );
}
