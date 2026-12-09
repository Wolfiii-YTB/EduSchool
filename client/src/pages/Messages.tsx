import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Mail, PenSquare, Search, Send } from 'lucide-react';
import { api, fmtDate } from '../api';
import { useAuth } from '../context/AuthContext';
import { Avatar, Badge, Card, EmptyState, Modal, PageHeader } from '../components/UI';

export default function Messages() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [items, setItems] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ recipient_id: '', subject: '', body: '' });
  const [busy, setBusy] = useState(false);

  const load = () => Promise.all([api.get<any[]>('/messages'), api.get<any[]>('/users')]).then(([m, u]) => {
    setItems(m); setUsers(u);
    if (!active && params.get('contact')) setActive(Number(params.get('contact')));
  });
  useEffect(() => { load(); }, [user?.id]);

  const contacts = useMemo(() => {
    const map = new Map<number, any>();
    items.forEach((m) => {
      const otherId = m.sender_id === user?.id ? m.recipient_id : m.sender_id;
      const other = users.find((u) => u.id === otherId);
      if (!other) return;
      const cur = map.get(otherId);
      if (!cur || m.sent_at > cur.last) map.set(otherId, { ...other, last: m.sent_at, snippet: m.body, unread: !m.read_at && m.recipient_id === user?.id });
    });
    return Array.from(map.values()).filter((c) => `${c.first_name} ${c.last_name}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => b.last.localeCompare(a.last));
  }, [items, users, search, user?.id]);

  const thread = items.filter((m) => active && ((m.sender_id === user?.id && m.recipient_id === active) || (m.sender_id === active && m.recipient_id === user?.id)));
  const activeUser = users.find((u) => u.id === active);

  useEffect(() => {
    thread.filter((m) => !m.read_at && m.recipient_id === user?.id).forEach((m) => api.patch(`/messages/${m.id}/read`).catch(() => {}));
  }, [active, thread.length]);

  const openContact = (id: number) => { setActive(id); setItems((prev) => prev.map((m) => m.recipient_id === user?.id && m.sender_id === id ? { ...m, read_at: new Date().toISOString() } : m)); };

  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      await api.post('/messages', { ...form, recipient_id: Number(form.recipient_id) });
      setModal(false); setForm({ recipient_id: active ? String(active) : '', subject: '', body: '' }); await load();
    } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader title="Messagerie" subtitle="Échangez avec les membres de votre espace"
        actions={<button className="btn-primary" onClick={() => { setForm({ recipient_id: active ? String(active) : '', subject: '', body: '' }); setModal(true); }}><PenSquare size={17} /> Nouveau message</button>} />

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Card className={`overflow-hidden ${active ? 'hidden lg:block' : ''}`}>
          <div className="border-b border-slate-100 p-3">
            <div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9 text-sm" placeholder="Rechercher une conversation…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          </div>
          <div className="max-h-[620px] overflow-y-auto">
            {contacts.map((c) => (
              <button key={c.id} onClick={() => openContact(c.id)} className={`flex w-full items-center gap-3 border-b border-slate-50 px-4 py-3 text-left transition ${active === c.id ? 'bg-brand-50' : 'hover:bg-slate-50'}`}>
                <div className="relative"><Avatar name={`${c.first_name} ${c.last_name}`} size="md" />{c.unread && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-rose-500" />}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-bold text-slate-800">{c.first_name} {c.last_name}</p><span className="shrink-0 text-[10px] text-slate-400">{new Date(c.last).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}</span></div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{c.snippet}</p>
                </div>
              </button>
            ))}
            {!contacts.length && <EmptyState icon={Mail} title="Aucune conversation" text="Cliquez sur Nouveau message pour commencer." />}
          </div>
        </Card>

        <Card className="min-h-[520px] overflow-hidden">
          {activeUser ? (
            <>
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3">
                <button className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={() => setActive(null)}><ArrowLeft size={18} /></button>
                <Avatar name={`${activeUser.first_name} ${activeUser.last_name}`} size="sm" />
                <div className="flex-1"><p className="text-sm font-bold">{activeUser.first_name} {activeUser.last_name}</p><p className="text-[11px] text-slate-400">{activeUser.email}</p></div>
                <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => { setForm({ recipient_id: String(active), subject: '', body: '' }); setModal(true); }}><PenSquare size={14} /> Répondre</button>
              </div>
              <div className="max-h-[500px] space-y-4 overflow-y-auto bg-slate-50/50 p-5">
                {thread.map((m) => {
                  const mine = m.sender_id === user?.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[78%] rounded-2xl px-4 py-3 shadow-sm ${mine ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md border border-slate-100 bg-white text-slate-700'}`}>
                        <p className="text-[11px] font-bold opacity-80">{m.subject}</p>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{m.body}</p>
                        <p className={`mt-2 text-[10px] ${mine ? 'text-indigo-200' : 'text-slate-400'}`}>{fmtDate(m.sent_at, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex h-full min-h-[500px] flex-col items-center justify-center text-center">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-500"><Mail size={28} /></div>
              <p className="mt-4 font-display text-lg font-bold text-slate-800">Sélectionnez une conversation</p>
              <p className="mt-1 max-w-xs text-sm text-slate-400">Choisissez un contact à gauche ou écrivez un nouveau message.</p>
            </div>
          )}
        </Card>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Nouveau message">
        <form onSubmit={send} className="space-y-4">
          <div><label className="label">Destinataire</label><select className="input" required value={form.recipient_id} onChange={(e) => setForm({ ...form, recipient_id: e.target.value })}><option value="">Choisir une personne…</option>{users.filter((u) => u.id !== user?.id).map((u) => <option key={u.id} value={u.id}>{u.first_name} {u.last_name} · {u.role}</option>)}</select></div>
          <div><label className="label">Objet</label><input className="input" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Objet du message" /></div>
          <div><label className="label">Message</label><textarea className="input min-h-[160px]" required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Écrivez votre message…" /></div>
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setModal(false)}>Annuler</button><button className="btn-primary" disabled={busy}>{busy ? 'Envoi…' : <><Send size={15} /> Envoyer</>}</button></div>
        </form>
      </Modal>
    </div>
  );
}
