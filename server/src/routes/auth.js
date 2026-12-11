import { Router } from 'express';
import db from '../db.js';
import { hashPassword, comparePassword, signToken, requireAuth } from '../auth.js';

const router = Router();

const spaceSql = `
  SELECT m.id AS membership_id, m.tenant_id, m.user_id, m.role, m.is_owner,
    t.name, t.type, t.subtitle, t.logo, t.primary_color
  FROM memberships m JOIN tenants t ON t.id = m.tenant_id
  WHERE m.account_id = ? AND m.status = 'active'`;

export function getSpaces(accountId) {
  return db.prepare(spaceSql + ' ORDER BY m.is_owner DESC, t.name').all(accountId);
}

export function getAccount(accountId) {
  return db.prepare(`SELECT id, email, first_name, last_name, avatar, phone, status, created_at
    FROM accounts WHERE id = ?`).get(accountId);
}

export function issueSession(account, space) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(space.user_id);
  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(space.tenant_id);
  const token = signToken({ ...user, account_id: account.id });
  return {
    token,
    account: { id: account.id, email: account.email, first_name: account.first_name, last_name: account.last_name, avatar: account.avatar },
    user: { ...user, password_hash: undefined },
    tenant: { ...tenant, settings: JSON.parse(tenant.settings || '{}') },
  };
}

// Création d'une vraie session : nouveau compte personnel + premier espace.
router.post('/register', (req, res) => {
  const { first_name, last_name, email, password, organization_name, organization_type, phone } = req.body || {};
  if (!first_name || !last_name || !email || !password) return res.status(400).json({ error: 'Prénom, nom, email et mot de passe requis' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Adresse email invalide' });
  if (String(password).length < 6) return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères' });
  if (!organization_name) return res.status(400).json({ error: 'Le nom de votre établissement ou entreprise est requis' });
  if (!['school', 'company'].includes(organization_type)) return res.status(400).json({ error: 'Type d’espace invalide' });
  if (db.prepare('SELECT id FROM accounts WHERE lower(email)=lower(?)').get(email)) {
    return res.status(409).json({ error: 'Un compte existe déjà avec cet email' });
  }

  const hash = hashPassword(password);
  const school = organization_type === 'school';
  const { accountId, space } = db.transaction(() => {
    const accId = db.prepare(`INSERT INTO accounts (email,password_hash,first_name,last_name,avatar,phone)
      VALUES (?,?,?,?,?,?)`).run(email.toLowerCase(), hash, first_name, last_name,
      `${first_name[0]}${last_name[0]}`.toUpperCase(), phone || '').lastInsertRowid;
    const tenantId = db.prepare(`INSERT INTO tenants (name,type,subtitle,logo,primary_color,settings)
      VALUES (?,?,?,?,?,?)`).run(organization_name, organization_type,
      school ? 'Établissement scolaire' : 'Espace de travail collaboratif',
      school ? '🎓' : '🚀', school ? '#4f46e5' : '#0ea5e9', '{}').lastInsertRowid;
    const role = school ? 'principal' : 'company_admin';
    const userId = db.prepare(`INSERT INTO users (tenant_id,email,password_hash,first_name,last_name,role,avatar,phone)
      VALUES (?,?,?,?,?,?,?,?)`).run(tenantId, email.toLowerCase(), hash, first_name, last_name,
      role, `${first_name[0]}${last_name[0]}`.toUpperCase(), phone || '').lastInsertRowid;
    db.prepare('INSERT INTO memberships (account_id,tenant_id,user_id,role,is_owner) VALUES (?,?,?,?,1)')
      .run(accId, tenantId, userId, role);
    return { accountId: accId, space: { membership_id: 0, tenant_id: tenantId, user_id: userId, role, is_owner: 1,
      name: organization_name, type: organization_type, subtitle: '', logo: school ? '🎓' : '🚀',
      primary_color: school ? '#4f46e5' : '#0ea5e9' } };
  })();

  const account = db.prepare('SELECT * FROM accounts WHERE id=?').get(accountId);
  const spaces = getSpaces(accountId);
  const session = issueSession(account, spaces[0] || space);
  res.status(201).json({ ...session, spaces, account: { ...session.account, first_name, last_name } });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis' });

  let account = db.prepare('SELECT * FROM accounts WHERE lower(email) = lower(?) AND status = ?').get(email, 'active');
  if (!account) {
    // Compatibilité avec les comptes historiques : on rattache l'identité au premier passage.
    const legacy = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?) AND status = ? ORDER BY id').get(email, 'active');
    if (legacy && comparePassword(password, legacy.password_hash)) {
      const existing = db.prepare('SELECT id FROM accounts WHERE lower(email)=lower(?)').get(email);
      if (existing) account = db.prepare('SELECT * FROM accounts WHERE id=?').get(existing.id);
      else {
        const r = db.prepare(`INSERT INTO accounts (email,password_hash,first_name,last_name,avatar,phone)
          VALUES (?,?,?,?,?,?)`).run(legacy.email.toLowerCase(), legacy.password_hash, legacy.first_name,
          legacy.last_name, legacy.avatar, legacy.phone);
        account = db.prepare('SELECT * FROM accounts WHERE id=?').get(r.lastInsertRowid);
      }
      if (!db.prepare('SELECT id FROM memberships WHERE account_id=? AND tenant_id=?').get(account.id, legacy.tenant_id)) {
        db.prepare('INSERT INTO memberships (account_id,tenant_id,user_id,role) VALUES (?,?,?,?)')
          .run(account.id, legacy.tenant_id, legacy.id, legacy.role);
      }
    }
  }
  if (!account) {
    return res.status(401).json({ error: 'Aucun compte avec cet email. Vérifiez l’adresse ou créez votre session.' });
  }
  if (!comparePassword(password, account.password_hash)) {
    return res.status(401).json({ error: 'Mot de passe incorrect pour ce compte.' });
  }

  const spaces = getSpaces(account.id);
  if (!spaces.length) return res.status(403).json({ error: 'Aucun espace associé à ce compte' });
  const session = issueSession(account, spaces[0]);
  res.json({ ...session, spaces, account: { ...session.account, ...getAccount(account.id), id: account.id } });
});

router.get('/me', requireAuth, (req, res) => {
  const user = db.prepare(`SELECT u.id, u.tenant_id, u.first_name, u.last_name, u.email, u.role, u.avatar, u.phone, u.status, u.created_at,
    t.id AS tenant_id, t.name AS tenant_name, t.type AS tenant_type, t.subtitle AS tenant_subtitle, t.logo AS tenant_logo, t.primary_color
    FROM users u JOIN tenants t ON t.id = u.tenant_id WHERE u.id = ?`).get(req.user.id);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
  res.json({ ...user, account: req.user.account_id ? getAccount(req.user.account_id) : null,
    spaces: req.user.account_id ? getSpaces(req.user.account_id) : [] });
});

router.get('/spaces', requireAuth, (req, res) => {
  if (!req.user.account_id) return res.json([]);
  res.json(getSpaces(req.user.account_id));
});

router.put('/password', requireAuth, (req, res) => {
  const { current, next } = req.body || {};
  const source = req.user.account_id
    ? db.prepare('SELECT password_hash FROM accounts WHERE id = ?').get(req.user.account_id)
    : db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!comparePassword(current || '', source.password_hash)) return res.status(400).json({ error: 'Mot de passe actuel incorrect' });
  if (!next || next.length < 6) return res.status(400).json({ error: '6 caractères minimum' });
  const hash = hashPassword(next);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, req.user.id);
  if (req.user.account_id) {
    db.prepare('UPDATE accounts SET password_hash = ? WHERE id = ?').run(hash, req.user.account_id);
    db.prepare(`UPDATE users SET password_hash = ? WHERE id IN
      (SELECT user_id FROM memberships WHERE account_id = ?)`).run(hash, req.user.account_id);
  }
  res.json({ ok: true });
});

// Liste des espaces accessibles au compte connecté
router.get('/tenants', requireAuth, (req, res) => {
  if (!req.user.account_id) return res.json([]);
  res.json(getSpaces(req.user.account_id));
});

// Bascule vers un autre espace (école ↔ entreprise) du même compte
router.post('/switch-tenant/:id', requireAuth, (req, res) => {
  if (!req.user.account_id) return res.status(403).json({ error: 'Compte personnel requis' });
  const spaces = getSpaces(req.user.account_id);
  const space = spaces.find((s) => String(s.tenant_id) === String(req.params.id));
  if (!space) return res.status(403).json({ error: 'Vous n’avez pas accès à cet espace' });
  const account = getAccount(req.user.account_id);
  const session = issueSession(account, space);
  res.json({ ...session, spaces });
});

export default router;
