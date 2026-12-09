import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'eduschool-dev-secret-change-me';

export const hashPassword = (plain) => bcrypt.hashSync(plain, 10);
export const comparePassword = (plain, hash) => bcrypt.compareSync(plain, hash);
export const signToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role, tenant_id: user.tenant_id, account_id: user.account_id || null },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentification requise' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expirée, veuillez vous reconnecter' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentification requise' });
    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }
    next();
  };
}

export const SCHOOL_ADMINS = ['super_admin', 'admin', 'principal', 'vice_principal'];
export const SCHOOL_STAFF = [
  'super_admin', 'admin', 'principal', 'vice_principal', 'teacher', 'head_teacher',
  'supervisor', 'secretary', 'counselor', 'nurse', 'librarian', 'accountant', 'it_admin',
];
export const TEACHING_STAFF = ['super_admin', 'admin', 'principal', 'vice_principal', 'teacher', 'head_teacher'];
export const DISCIPLINE_STAFF = ['super_admin', 'admin', 'principal', 'vice_principal', 'supervisor', 'head_teacher', 'teacher'];
export const isStaff = (role) => SCHOOL_STAFF.includes(role) || role === 'company_admin';
