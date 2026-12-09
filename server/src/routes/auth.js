import { Router } from 'express';
import db from '../db.js';
import { hashPassword, comparePassword, signToken, requireAuth } from '../auth.js';

const router = Router();

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis' });
  const user = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?) AND status = ?').get(email, 'active');
  if (!user || !comparePassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Identifiants incorrects' });
  }
  const tenant = db.prepare('SELECT id, name, type, subtitle, logo, primary_color, settings FROM tenants WHERE id = ?').get(user.tenant_id);
  const token = signToken(user);
  const { password_hash, ...safe } = user;
  res.json({ token, user: safe, tenant: { ...tenant, settings: JSON.parse(tenant.settings || '{}') } });
});

router.get('/me', requireAuth, (req, res) => {
  const user = db.prepare(`SELECT u.id, u.tenant_id, u.first_name, u.last_name, u.email, u.role, u.avatar, u.phone, u.status, u.created_at,
    t.id AS tenant_id, t.name AS tenant_name, t.type AS tenant_type, t.subtitle AS tenant_subtitle, t.logo AS tenant_logo, t.primary_color
    FROM users u JOIN tenants t ON t.id = u.tenant_id WHERE u.id = ?`).get(req.user.id);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
  res.json(user);
});

router.put('/password', requireAuth, (req, res) => {
  const { current, next } = req.body || {};
  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!comparePassword(current || '', user.password_hash)) return res.status(400).json({ error: 'Mot de passe actuel incorrect' });
  if (!next || next.length < 6) return res.status(400).json({ error: '6 caractères minimum' });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(next), req.user.id);
  res.json({ ok: true });
});

// Switch workspace for the super admin (demo feature)
router.get('/tenants', requireAuth, (req, res) => {
  if (req.user.role !== 'super_admin') return res.status(403).json({ error: 'Accès réservé au super administrateur' });
  res.json(db.prepare('SELECT id, name, type, subtitle, logo, primary_color FROM tenants ORDER BY id').all());
});
router.post('/switch-tenant/:id', requireAuth, (req, res) => {
  if (req.user.role !== 'super_admin') return res.status(403).json({ error: 'Accès réservé au super administrateur' });
  const tenant = db.prepare('SELECT * FROM tenants WHERE id=?').get(req.params.id);
  if (!tenant) return res.status(404).json({ error: 'Espace introuvable' });
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
  const token = signToken({ ...user, tenant_id: tenant.id });
  res.json({ token, tenant: { ...tenant, settings: JSON.parse(tenant.settings || '{}') } });
});

export default router;
