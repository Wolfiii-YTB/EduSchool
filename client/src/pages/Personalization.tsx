import { useEffect, useState } from 'react';
import { Bell, CalendarDays, Check, GraduationCap, LayoutDashboard, Palette, Save, Sparkles } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { Card, CardTitle, PageHeader } from '../components/UI';

const widgetOptions = [
  { id: 'timeline', label: 'Fil d’actualité', icon: Bell },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'grades', label: 'Notes', icon: GraduationCap },
  { id: 'announcements', label: 'Annonces', icon: Sparkles },
  { id: 'overview', label: 'Vue d’ensemble', icon: LayoutDashboard },
];
const accents = ['#4f46e5', '#0ea5e9', '#22c55e', '#f59e0b', '#ec4899', '#8b5cf6'];

export default function Personalization() {
  const { user, refresh } = useAuth();
  const [form, setForm] = useState<any>({ theme: 'light', accent: '#4f46e5', locale: 'fr', widgets: ['timeline', 'agenda'] });
  const [msg, setMsg] = useState('');

  useEffect(() => { api.get<any>('/personalization').then((p) => setForm({ ...p, widgets: Array.isArray(p.widgets) ? p.widgets : [] })).catch(() => {}); }, [user?.id]);

  const toggle = (id: string) => setForm({ ...form, widgets: form.widgets.includes(id) ? form.widgets.filter((w: string) => w !== id) : [...form.widgets, id] });
  const save = async (e: React.FormEvent) => { e.preventDefault(); await api.put('/personalization', form); await refresh(); setMsg('Préférences enregistrées.'); setTimeout(() => setMsg(''), 3000); };

  return (
    <div>
      <PageHeader title="Personnalisation" subtitle="Adaptez l’interface à vos habitudes" />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardTitle title="Apparence" icon={Palette} />
          <form onSubmit={save} className="space-y-6 p-5">
            <div><label className="label">Thème</label><div className="flex gap-3">{['light', 'dark'].map((t) => <button type="button" key={t} onClick={() => setForm({ ...form, theme: t })} className={`flex-1 rounded-xl border p-4 text-left text-sm font-semibold capitalize ${form.theme === t ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600'}`}>{t === 'light' ? '☀️ Clair' : '🌙 Sombre'}</button>)}</div></div>
            <div><label className="label">Couleur d’accent</label><div className="flex flex-wrap gap-3">{accents.map((c) => <button type="button" key={c} onClick={() => setForm({ ...form, accent: c })} className={`h-10 w-10 rounded-full border-4 transition ${form.accent === c ? 'border-slate-800 scale-110' : 'border-white shadow'}`} style={{ background: c }} />)}</div></div>
            <div><label className="label">Langue</label><select className="input" value={form.locale} onChange={(e) => setForm({ ...form, locale: e.target.value })}><option value="fr">Français</option><option value="en">English</option></select></div>
            <div><label className="label">Widgets du tableau de bord</label><div className="grid gap-2 sm:grid-cols-2">{widgetOptions.map((w) => { const Icon = w.icon; const active = form.widgets.includes(w.id); return <button type="button" key={w.id} onClick={() => toggle(w.id)} className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm ${active ? 'border-brand-300 bg-brand-50' : 'border-slate-200'}`}><Icon size={16} className={active ? 'text-brand-600' : 'text-slate-400'} /><span className="flex-1 font-semibold">{w.label}</span><span className={`grid h-5 w-5 place-items-center rounded-md ${active ? 'bg-brand-600 text-white' : 'bg-slate-100'}`}>{active && <Check size={12} />}</span></button>; })}</div></div>
            <div className="flex items-center gap-3">{msg && <span className="text-sm text-emerald-600">{msg}</span>}<button className="btn-primary ml-auto"><Save size={16} /> Enregistrer</button></div>
          </form>
        </Card>
        <Card className="p-5"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Aperçu</p><div className="mt-4 rounded-xl border border-slate-100 p-4"><div className="h-2 w-20 rounded-full" style={{ background: form.accent }} /><p className="mt-3 font-display text-base font-bold">Mon espace</p><p className="mt-1 text-xs text-slate-500">Thème {form.theme} · {form.locale.toUpperCase()} · {form.widgets.length} widgets</p><div className="mt-4 flex flex-wrap gap-2">{form.widgets.map((w: string) => <span key={w} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{widgetOptions.find((x) => x.id === w)?.label}</span>)}</div></div><p className="mt-4 text-xs leading-relaxed text-slate-400">Ces préférences sont enregistrées dans votre profil et restent disponibles à chaque connexion.</p></Card>
      </div>
    </div>
  );
}
