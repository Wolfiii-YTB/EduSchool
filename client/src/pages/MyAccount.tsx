import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, Building2, Check, ChevronRight, DoorOpen, Mail, Plus, School,
  ShieldCheck, Trash2, UserPlus, Users, X,
} from 'lucide-react';
import { api, fmtDate } from '../api';
import { useAuth } from '../context/AuthContext';
import { roleLabel } from '../utils/meta';
import { Avatar, Badge, Card, CardTitle, EmptyState, Modal, PageHeader } from '../components/UI';
import type { Space } from '../types';

type RoleDef = { id: string; label: string; group: string };

export default function MyAccount() {
  const { account, spaces, tenant, switchTenant, refresh } = useAuth();
  const navigate = useNavigate();
  const [orgs, setOrgs] = useState<Space[]>([]);
  const [roles, setRoles] = useState<{ school: RoleDef[]; company: RoleDef[] }>({ school: [], company: [] });
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'school' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [manage, setManage] = useState<Space | null>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [memberForm, setMemberForm] = useState({ email: '', first_name: '', last_name: '', role: '' });
  const [memberMsg, setMemberMsg] = useState('');

  const load = () => api.get<Space[]>('/organizations').then(setOrgs).catch(() => {});
  useEffect(() => { load(); api.get<any>('/roles').then(setRoles).catch(() => {}); }, [account?.id]);

  const fullName = account ? `${account.first_name} ${account.last_name}` : '';

  const createOrg = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const org = await api.post<any>('/organizations', form);
      setCreateOpen(false); setForm({ name: '', type: 'school' }); await load(); await refresh();
      setManage({ ...org, can_manage: true, is_owner: 1 } as Space);
    } catch (err: any) { setError(err.message); }
    finally { setBusy(false); }
  };

  const openManage = async (org: Space) => {
    setManage(org); setMemberMsg('');
    const data = await api.get<any>(`/organizations/${org.tenant_id}/members`);
    setMembers(data.members || []);
    const roleList = org.type === 'school' ? roles.school : roles.company;
    setMemberForm({ email: '', first_name: '', last_name: '', role: roleList[roleList.length - 1]?.id || '' });
  };
  const reloadMembers = async (org: Space) => {
    const data = await api.get<any>(`/organizations/${org.tenant_id}/members`);
    setMembers(data.members || []); load();
  };

  const addMember = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMemberMsg('');
    try {
      const res = await api.post<any>(`/organizations/${manage!.tenant_id}/members`, memberForm);
      setMemberMsg(`Membre ajouté. Mot de passe initial : ${res.initial_password}`);
      setAddOpen(false);
      await reloadMembers(manage!);
    } catch (err: any) { setMemberMsg(err.message); }
    finally { setBusy(false); }
  };

  const changeRole = async (m: any, role: string) => {
    await api.patch(`/organizations/${manage!.tenant_id}/members/${m.membership_id}`, { role });
    await reloadMembers(manage!);
  };
  const toggleStatus = async (m: any) => {
    await api.patch(`/organizations/${manage!.tenant_id}/members/${m.membership_id}`, { status: m.status === 'active' ? 'suspended' : 'active' });
    await reloadMembers(manage!);
  };
  const removeMember = async (m: any) => {
    if (!confirm(`Retirer ${m.first_name} ${m.last_name} de cet espace ?`)) return;
    await api.del(`/organizations/${manage!.tenant_id}/members/${m.membership_id}`);
    await reloadMembers(manage!);
  };
  const openSpace = async (id: number) => { await switchTenant(id); navigate('/'); };
  const deleteOrg = async (org: Space) => {
    if (!confirm(`Supprimer définitivement « ${org.name} » et toutes ses données ?`)) return;
    await api.del(`/organizations/${org.tenant_id}`);
    await load(); await refresh();
  };

  const roleList = manage ? (manage.type === 'school' ? roles.school : roles.company) : [];
  const grouped = useMemo(() => roleList.reduce((acc: Record<string, RoleDef[]>, r) => { (acc[r.group] = acc[r.group] || []).push(r); return acc; }, {}), [roleList]);

  return (
    <div>
      <PageHeader title="Mon compte" subtitle="Votre identité personnelle, vos espaces et les permissions accordées"
        actions={<button className="btn-primary" onClick={() => setCreateOpen(true)}><Plus size={17} /> Créer un espace</button>} />

      <Card className="mb-6 overflow-hidden">
        <div className="flex flex-wrap items-center gap-4 bg-gradient-to-r from-[#1e2550] to-[#4f46e5] p-6 text-white">
          <Avatar name={fullName} size="lg" />
          <div className="flex-1">
            <p className="font-display text-xl font-extrabold">{fullName}</p>
            <p className="text-sm text-indigo-200">{account?.email}</p>
            <p className="mt-1 text-[11px] text-indigo-200/70">Compte personnel · {orgs.length} espace(s) · Espace actuel : {tenant?.name}</p>
          </div>
          <button className="rounded-xl bg-white/15 px-4 py-2 text-xs font-bold hover:bg-white/25" onClick={() => navigate('/choisir-espace')}><DoorOpen size={14} className="mr-1 inline" /> Changer d’espace</button>
        </div>
      </Card>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-slate-900">Mes espaces</h2>
        <span className="text-xs text-slate-400">Vous êtes propriétaire ou membre de ces espaces</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {orgs.map((org) => (
          <Card key={org.membership_id} className={`p-5 ${org.current ? 'ring-2 ring-brand-400' : ''}`}>
            <div className="flex items-start justify-between">
              <div className={`grid h-12 w-12 place-items-center rounded-xl text-2xl ${org.type === 'school' ? 'bg-brand-50' : 'bg-sky-50'}`}>{org.logo}</div>
              <div className="flex flex-col items-end gap-1">
                <Badge tone={org.type === 'school' ? 'indigo' : 'blue'}>{org.type === 'school' ? 'École' : 'Entreprise'}</Badge>
                {!!org.is_owner && <Badge tone="amber">Propriétaire</Badge>}
              </div>
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-slate-900">{org.name}</h3>
            <p className="text-xs text-slate-400">{roleLabel(org.role)} · {org.members} membre(s)</p>
            <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
              <button className="btn-ghost flex-1 !py-2 text-xs" onClick={() => openSpace(org.tenant_id)}><ArrowRight size={14} /> Ouvrir</button>
              {org.can_manage && <button className="btn-primary flex-1 !py-2 text-xs" onClick={() => openManage(org)}><ShieldCheck size={14} /> Gérer</button>}
              {!!org.is_owner && orgs.filter((o) => o.type === org.type).length > 1 && (
                <button className="rounded-xl px-3 text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={() => deleteOrg(org)} title="Supprimer"><Trash2 size={15} /></button>
              )}
            </div>
          </Card>
        ))}
        {!orgs.length && <Card className="md:col-span-2 xl:col-span-3"><EmptyState icon={Building2} title="Aucun espace" text="Créez votre première école ou entreprise." /></Card>}
      </div>

      {/* Création d'un espace */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Créer un espace">
        <form onSubmit={createOrg} className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {[{ id: 'school', label: 'Établissement scolaire', icon: School, text: 'Élèves, parents, enseignants, direction…' },
              { id: 'company', label: 'Entreprise', icon: Building2, text: 'Responsables, collaborateurs, équipes…' }].map((t) => {
              const Icon = t.icon;
              return <button type="button" key={t.id} onClick={() => setForm({ ...form, type: t.id })}
                className={`rounded-xl border p-4 text-left transition ${form.type === t.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <Icon size={20} className={form.type === t.id ? 'text-brand-600' : 'text-slate-400'} />
                <p className="mt-2 text-sm font-bold text-slate-800">{t.label}</p><p className="mt-0.5 text-[11px] text-slate-500">{t.text}</p>
                {form.type === t.id && <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-brand-600"><Check size={11} /> Sélectionné</span>}
              </button>;
            })}
          </div>
          <div><label className="label">Nom de l’espace</label><input className="input" required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={form.type === 'school' ? 'Ex. Collège Victor Hugo' : 'Ex. Ma société'} /></div>
          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</p>}
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500">Vous en devenez propriétaire et pourrez inviter des personnes avec les permissions de votre choix.</p>
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setCreateOpen(false)}>Annuler</button><button className="btn-primary" disabled={busy}>{busy ? 'Création…' : 'Créer l’espace'}</button></div>
        </form>
      </Modal>

      {/* Gestion des membres */}
      <Modal open={!!manage} onClose={() => { setManage(null); setMembers([]); }} title={`Permissions · ${manage?.name || ''}`} width="max-w-3xl">
        {manage && (
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-4">
              <span className="text-2xl">{manage.logo}</span>
              <div className="flex-1"><p className="text-sm font-bold">{manage.name}</p><p className="text-[11px] text-slate-500">{manage.type === 'school' ? 'Établissement scolaire' : 'Entreprise'} · {members.length} membre(s)</p></div>
              <button className="btn-primary !py-2 text-xs" onClick={() => setAddOpen(true)}><UserPlus size={14} /> Inviter</button>
            </div>
            {memberMsg && <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">{memberMsg}</p>}
            <div className="overflow-x-auto rounded-xl border border-slate-100">
              <table className="table">
                <thead><tr><th>Membre</th><th>Rôle / permissions</th><th>Statut</th><th></th></tr></thead>
                <tbody>{members.map((m) => (
                  <tr key={m.membership_id}>
                    <td><div className="flex items-center gap-2"><Avatar name={`${m.first_name} ${m.last_name}`} size="sm" /><div><p className="text-sm font-semibold">{m.first_name} {m.last_name}{m.is_owner ? <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-700">PROPRIÉTAIRE</span> : null}</p><p className="text-[11px] text-slate-400">{m.email}</p></div></div></td>
                    <td>
                      {m.is_owner || m.account_id === account?.id
                        ? <Badge tone="indigo">{roleLabel(m.role)}</Badge>
                        : <select className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold" value={m.role} onChange={(e) => changeRole(m, e.target.value)}>{roleList.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>}
                    </td>
                    <td><button onClick={() => !m.is_owner && toggleStatus(m)} disabled={!!m.is_owner}><Badge tone={m.status === 'active' ? 'green' : 'red'} dot>{m.status === 'active' ? 'Actif' : 'Suspendu'}</Badge></button></td>
                    <td>{!m.is_owner && <button className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={() => removeMember(m)}><Trash2 size={15} /></button>}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-slate-400">Le rôle détermine les pages et actions accessibles. Les membres invités se connectent avec leur email et le mot de passe initial <strong>password123</strong>.</p>
          </div>
        )}
      </Modal>

      {/* Invitation */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Inviter une personne">
        <form onSubmit={addMember} className="space-y-4">
          <div><label className="label">Email</label><input className="input" type="email" required value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} placeholder="personne@exemple.fr" /></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Prénom (nouveau compte)</label><input className="input" value={memberForm.first_name} onChange={(e) => setMemberForm({ ...memberForm, first_name: e.target.value })} /></div><div><label className="label">Nom</label><input className="input" value={memberForm.last_name} onChange={(e) => setMemberForm({ ...memberForm, last_name: e.target.value })} /></div></div>
          <div><label className="label">Rôle / permissions</label><select className="input" required value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })}>{Object.entries(grouped).map(([group, list]) => <optgroup key={group} label={group}>{list.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</optgroup>)}</select></div>
          <p className="text-[11px] text-slate-400">Si la personne possède déjà un compte, elle retrouvera cet espace dans sa page de connexion ; sinon un compte est créé avec le mot de passe <strong>password123</strong>.</p>
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setAddOpen(false)}>Annuler</button><button className="btn-primary" disabled={busy}>{busy ? 'Ajout…' : <><UserPlus size={15} /> Inviter</>}</button></div>
        </form>
      </Modal>
    </div>
  );
}
