import { Router } from 'express';
import db from '../db.js';
import { requireAuth, hashPassword } from '../auth.js';
import { getSpaces } from './auth.js';

const router = Router();
router.use(requireAuth);

const all = (sql, ...p) => db.prepare(sql).all(...p);
const get = (sql, ...p) => db.prepare(sql).get(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);

export const SCHOOL_ROLES = [
  { id: 'admin', label: 'Administrateur', group: 'Direction' },
  { id: 'principal', label: 'Proviseur', group: 'Direction' },
  { id: 'vice_principal', label: 'Proviseur adjoint / Censeur', group: 'Direction' },
  { id: 'head_teacher', label: 'Professeur principal', group: 'Pédagogie' },
  { id: 'teacher', label: 'Enseignant', group: 'Pédagogie' },
  { id: 'supervisor', label: 'Surveillant / CPE', group: 'Vie scolaire' },
  { id: 'secretary', label: 'Secrétaire scolaire', group: 'Administration' },
  { id: 'counselor', label: 'Conseiller d’orientation', group: 'Accompagnement' },
  { id: 'nurse', label: 'Infirmier(ère)', group: 'Santé' },
  { id: 'librarian', label: 'Bibliothécaire', group: 'Services' },
  { id: 'accountant', label: 'Comptable / Gestionnaire', group: 'Services' },
  { id: 'it_admin', label: 'Administrateur informatique', group: 'Technique' },
  { id: 'student', label: 'Élève', group: 'Usagers' },
  { id: 'parent', label: 'Parent', group: 'Usagers' },
];
export const COMPANY_ROLES = [
  { id: 'company_admin', label: 'Responsable entreprise', group: 'Direction' },
  { id: 'employee', label: 'Collaborateur', group: 'Équipe' },
];

const ADMIN_ROLES = ['super_admin', 'admin', 'principal', 'vice_principal', 'company_admin'];

function myMembership(accountId, tenantId) {
  return get('SELECT * FROM memberships WHERE account_id=? AND tenant_id=? AND status=?', accountId, tenantId, 'active');
}

function canManage(req, tenantId) {
  if (!req.user.account_id) return false;
  const m = myMembership(req.user.account_id, tenantId);
  if (!m) return false;
  return m.is_owner === 1 || ADMIN_ROLES.includes(m.role);
}

router.get('/roles', (req, res) => {
  res.json({ school: SCHOOL_ROLES, company: COMPANY_ROLES });
});

/* ------------------------------------------------ Mes espaces / organisations */
router.get('/organizations', (req, res) => {
  if (!req.user.account_id) return res.json([]);
  const spaces = getSpaces(req.user.account_id);
  const rows = spaces.map((s) => {
    const members = get('SELECT COUNT(*) AS n FROM memberships WHERE tenant_id=? AND status=?', s.tenant_id, 'active')?.n || 0;
    const students = get('SELECT COUNT(*) AS n FROM users WHERE tenant_id=? AND role=?', s.tenant_id, 'student')?.n || 0;
    return {
      ...s,
      members,
      students,
      current: s.tenant_id === req.user.tenant_id,
      can_manage: s.is_owner === 1 || ADMIN_ROLES.includes(s.role),
    };
  });
  res.json(rows);
});

router.post('/organizations', (req, res) => {
  const { name, type } = req.body || {};
  if (!name || !['school', 'company'].includes(type)) return res.status(400).json({ error: 'Nom et type (school/company) requis' });
  const account = get('SELECT * FROM accounts WHERE id = ?', req.user.account_id);
  if (!account) return res.status(403).json({ error: 'Compte personnel requis' });

  const org = db.transaction(() => {
    const tenantId = run(`INSERT INTO tenants (name,type,subtitle,logo,primary_color,settings) VALUES (?,?,?,?,?,?)`,
      name, type,
      type === 'school' ? 'Établissement scolaire créé depuis mon compte' : 'Entreprise créée depuis mon compte',
      type === 'school' ? '🎓' : '🚀', type === 'school' ? '#4f46e5' : '#0ea5e9', '{}').lastInsertRowid;
    const role = type === 'school' ? 'principal' : 'company_admin';
    const existingUser = get('SELECT * FROM users WHERE tenant_id=? AND lower(email)=lower(?)', tenantId, account.email);
    const userId = existingUser
      ? existingUser.id
      : run(`INSERT INTO users (tenant_id,email,password_hash,first_name,last_name,role,avatar,phone)
          VALUES (?,?,?,?,?,?,?,?)`, tenantId, account.email, account.password_hash,
        account.first_name, account.last_name, role, account.avatar, account.phone).lastInsertRowid;
    run(`INSERT INTO memberships (account_id,tenant_id,user_id,role,is_owner) VALUES (?,?,?,?,1)`,
      account.id, tenantId, userId, role);
    return get('SELECT * FROM tenants WHERE id=?', tenantId);
  })();

  res.status(201).json({ ...org, settings: JSON.parse(org.settings || '{}') });
});

/* ---------------------------------------------------------- Membres & permissions */
router.get('/organizations/:id/members', (req, res) => {
  const tenantId = Number(req.params.id);
  if (!myMembership(req.user.account_id, tenantId)) return res.status(403).json({ error: 'Accès non autorisé' });
  const members = all(`SELECT m.id AS membership_id, m.role, m.is_owner, m.status, m.created_at,
      u.id AS user_id, u.first_name, u.last_name, u.email, u.avatar, u.phone,
      a.id AS account_id
    FROM memberships m JOIN users u ON u.id = m.user_id
    LEFT JOIN accounts a ON a.id = m.account_id
    WHERE m.tenant_id = ? ORDER BY m.is_owner DESC, m.role, u.last_name`, tenantId);
  const counts = get(`SELECT COUNT(*) AS total, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) AS active,
    SUM(CASE WHEN status!='active' THEN 1 ELSE 0 END) AS pending FROM memberships WHERE tenant_id=?`, tenantId);
  res.json({ members, counts });
});

router.post('/organizations/:id/members', (req, res) => {
  const tenantId = Number(req.params.id);
  if (!canManage(req, tenantId)) return res.status(403).json({ error: 'Accès non autorisé' });
  const tenant = get('SELECT * FROM tenants WHERE id=?', tenantId);
  const { email, first_name, last_name, role, phone } = req.body || {};
  if (!email || !role) return res.status(400).json({ error: 'Email et rôle requis' });
  const roles = tenant.type === 'school' ? SCHOOL_ROLES : COMPANY_ROLES;
  if (!roles.some((r) => r.id === role)) return res.status(400).json({ error: 'Rôle invalide pour cet espace' });

  const result = db.transaction(() => {
    let account = get('SELECT * FROM accounts WHERE lower(email)=lower(?)', email);
    if (!account) {
      const id = run(`INSERT INTO accounts (email,password_hash,first_name,last_name,avatar,phone)
        VALUES (?,?,?,?,?,?)`, email.toLowerCase(), hashPassword('password123'),
        first_name || email.split('@')[0], last_name || '', `${(first_name || '?')[0]}${(last_name || '?')[0]}`.toUpperCase(), phone || '').lastInsertRowid;
      account = get('SELECT * FROM accounts WHERE id=?', id);
    }
    let user = get('SELECT * FROM users WHERE tenant_id=? AND lower(email)=lower(?)', tenantId, email);
    if (!user) {
      const id = run(`INSERT INTO users (tenant_id,email,password_hash,first_name,last_name,role,avatar,phone)
        VALUES (?,?,?,?,?,?,?,?)`, tenantId, email, account.password_hash,
        first_name || account.first_name, last_name || account.last_name, role, account.avatar, phone || account.phone).lastInsertRowid;
      user = get('SELECT * FROM users WHERE id=?', id);
    } else {
      run('UPDATE users SET role=? WHERE id=?', role, user.id);
    }
    const existing = get('SELECT * FROM memberships WHERE account_id=? AND tenant_id=?', account.id, tenantId);
    if (existing) run('UPDATE memberships SET role=?, user_id=?, status=? WHERE id=?', role, user.id, 'active', existing.id);
    else run('INSERT INTO memberships (account_id,tenant_id,user_id,role) VALUES (?,?,?,?)', account.id, tenantId, user.id, role);
    return user;
  })();
  res.status(201).json({ ok: true, user: result, initial_password: 'password123' });
});

router.patch('/organizations/:id/members/:membershipId', (req, res) => {
  const tenantId = Number(req.params.id);
  if (!canManage(req, tenantId)) return res.status(403).json({ error: 'Accès non autorisé' });
  const membership = get('SELECT * FROM memberships WHERE id=? AND tenant_id=?', req.params.membershipId, tenantId);
  if (!membership) return res.status(404).json({ error: 'Membre introuvable' });
  if (membership.is_owner && membership.account_id !== req.user.account_id) return res.status(403).json({ error: 'Impossible de modifier le propriétaire' });
  const { role, status } = req.body || {};
  if (role) {
    run('UPDATE memberships SET role=? WHERE id=?', role, membership.id);
    run('UPDATE users SET role=? WHERE id=?', role, membership.user_id);
  }
  if (status && ['active', 'suspended'].includes(status)) run('UPDATE memberships SET status=? WHERE id=?', status, membership.id);
  res.json(get('SELECT * FROM memberships WHERE id=?', membership.id));
});

router.delete('/organizations/:id/members/:membershipId', (req, res) => {
  const tenantId = Number(req.params.id);
  if (!canManage(req, tenantId)) return res.status(403).json({ error: 'Accès non autorisé' });
  const membership = get('SELECT * FROM memberships WHERE id=? AND tenant_id=?', req.params.membershipId, tenantId);
  if (!membership) return res.status(404).json({ error: 'Membre introuvable' });
  if (membership.is_owner) return res.status(403).json({ error: 'Le propriétaire ne peut pas être retiré' });
  run('DELETE FROM memberships WHERE id=?', membership.id);
  run('DELETE FROM users WHERE id=?', membership.user_id);
  res.json({ ok: true });
});

router.patch('/organizations/:id', (req, res) => {
  const tenantId = Number(req.params.id);
  if (!canManage(req, tenantId)) return res.status(403).json({ error: 'Accès non autorisé' });
  const allowed = ['name', 'subtitle', 'logo', 'primary_color'];
  const entries = Object.entries(req.body || {}).filter(([k]) => allowed.includes(k));
  if (entries.length) run(`UPDATE tenants SET ${entries.map(([k]) => `${k}=?`).join(',')} WHERE id=?`, ...entries.map(([, v]) => v), tenantId);
  res.json(get('SELECT * FROM tenants WHERE id=?', tenantId));
});

router.delete('/organizations/:id', (req, res) => {
  const tenantId = Number(req.params.id);
  if (!req.user.account_id) return res.status(403).json({ error: 'Accès non autorisé' });
  const m = myMembership(req.user.account_id, tenantId);
  if (!m || m.is_owner !== 1) return res.status(403).json({ error: 'Seul le propriétaire peut supprimer cet espace' });
  run('DELETE FROM tenants WHERE id=?', tenantId);
  res.json({ ok: true });
});

export default router;
