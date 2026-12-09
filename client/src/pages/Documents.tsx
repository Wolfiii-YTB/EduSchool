import { useEffect, useMemo, useState } from 'react';
import { BookOpen, BriefcaseBusiness, FileText, FolderOpen, Globe, Lock, Plus, Search, Trash2, Upload } from 'lucide-react';
import { api, fmtDate } from '../api';
import { useAuth } from '../context/AuthContext';
import { Badge, Card, EmptyState, Modal, PageHeader, StatCard } from '../components/UI';

const catIcon: Record<string, any> = { Cours: BookOpen, Devoir: FileText, Administratif: FolderOpen, RH: BriefcaseBusiness, Projet: BriefcaseBusiness, TP: FileText };
const catColor: Record<string, string> = { Cours: 'bg-brand-50 text-brand-600', Devoir: 'bg-sky-50 text-sky-600', Administratif: 'bg-amber-50 text-amber-600', RH: 'bg-violet-50 text-violet-600', Projet: 'bg-emerald-50 text-emerald-600', TP: 'bg-rose-50 text-rose-600' };

export default function Documents() {
  const { user } = useAuth();
  const [docs, setDocs] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('');
  const [view, setView] = useState<any>(null);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Cours', content: '', is_public: true });
  const [busy, setBusy] = useState(false);

  const load = () => api.get<any[]>('/documents').then(setDocs);
  useEffect(() => { load(); }, [user?.id]);

  const filtered = useMemo(() => docs.filter((d) =>
    (!cat || d.category === cat) && (!search || `${d.title} ${d.content}`.toLowerCase().includes(search.toLowerCase()))), [docs, cat, search]);
  const categories = Array.from(new Set(docs.map((d) => d.category)));

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await api.post('/documents', form); setModal(false); setForm({ title: '', category: 'Cours', content: '', is_public: true }); await load(); }
    finally { setBusy(false); }
  };
  const remove = async (id: number) => { if (confirm('Supprimer ce document ?')) { await api.del(`/documents/${id}`); load(); } };

  return (
    <div>
      <PageHeader title="Documents" subtitle="Vos cours, devoirs et documents partagés"
        actions={<button className="btn-primary" onClick={() => setModal(true)}><Plus size={17} /> Ajouter un document</button>} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={FolderOpen} label="Documents" value={docs.length} tone="indigo" />
        <StatCard icon={Globe} label="Partagés" value={docs.filter((d) => d.is_public).length} tone="green" />
        <StatCard icon={Lock} label="Privés" value={docs.filter((d) => !d.is_public).length} tone="slate" />
      </div>

      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Rechercher un document…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select className="input w-auto min-w-[170px]" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Toutes les catégories</option>{categories.map((c) => <option key={c}>{c}</option>)}</select>
      </div>

      {filtered.length === 0 ? (
        <Card><EmptyState icon={FolderOpen} title="Aucun document" text="Ajoutez un document ou modifiez vos filtres." /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((d) => {
            const Icon = catIcon[d.category] || FileText;
            return (
              <Card key={d.id} className="group cursor-pointer p-5 transition hover:-translate-y-0.5 hover:shadow-lg" onClick={() => setView(d)}>
                <div className="flex items-start justify-between">
                  <div className={`grid h-12 w-12 place-items-center rounded-xl ${catColor[d.category] || 'bg-slate-100 text-slate-500'}`}><Icon size={22} /></div>
                  <div className="flex items-center gap-2">
                    {d.is_public ? <Badge tone="green">Partagé</Badge> : <Badge tone="slate">Privé</Badge>}
                    {(d.owner_id === user?.id || ['admin', 'super_admin'].includes(user?.role || '')) && (
                      <button className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600" onClick={(e) => { e.stopPropagation(); remove(d.id); }}><Trash2 size={15} /></button>
                    )}
                  </div>
                </div>
                <h3 className="mt-4 line-clamp-1 font-display text-[15px] font-bold text-slate-900">{d.title}</h3>
                <p className="mt-1.5 line-clamp-2 min-h-[40px] text-sm leading-relaxed text-slate-500">{d.content || 'Aucun aperçu disponible.'}</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                  <span>{d.owner_name}</span><span>{fmtDate(d.created_at)}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Ajouter un document">
        <form onSubmit={save} className="space-y-4">
          <div><label className="label">Titre</label><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Nom du document" /></div>
          <div><label className="label">Catégorie</label><select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Cours', 'Devoir', 'Administratif', 'TP', 'RH', 'Projet', 'Divers'].map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label">Contenu / description</label><textarea className="input min-h-[140px]" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Saisissez le contenu du document…" /></div>
          <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={form.is_public} onChange={(e) => setForm({ ...form, is_public: e.target.checked })} className="h-4 w-4 accent-brand-600" /> Rendre ce document visible par tous les membres</label>
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setModal(false)}>Annuler</button><button className="btn-primary" disabled={busy}>{busy ? 'Enregistrement…' : <><Upload size={15} /> Ajouter</>}</button></div>
        </form>
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title={view?.title || ''} width="max-w-2xl">
        {view && <div>
          <div className="mb-4 flex flex-wrap gap-2"><Badge tone="indigo">{view.category}</Badge>{view.is_public ? <Badge tone="green">Partagé</Badge> : <Badge tone="slate">Privé</Badge>}<span className="text-xs text-slate-400">Par {view.owner_name} · {fmtDate(view.created_at)}</span></div>
          <div className="min-h-[180px] whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50 p-5 text-sm leading-relaxed text-slate-700">{view.content || 'Document sans contenu texte.'}</div>
        </div>}
      </Modal>
    </div>
  );
}
