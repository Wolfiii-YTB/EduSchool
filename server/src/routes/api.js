import { Router } from 'express';
import db from '../db.js';
import {
  requireAuth, requireRole, hashPassword,
  SCHOOL_ADMINS, TEACHING_STAFF, DISCIPLINE_STAFF,
} from '../auth.js';

const router = Router();
router.use(requireAuth);

const all = (sql, ...p) => db.prepare(sql).all(...p);
const get = (sql, ...p) => db.prepare(sql).get(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);
const ph = (n) => (n ? Array(n).fill('?').join(',') : 'NULL');
const isSchoolRole = (r) => ['student', 'parent', 'teacher', 'admin'].includes(r);
const isAdmin = (r) => ['super_admin', 'admin', 'principal', 'vice_principal', 'secretary', 'company_admin'].includes(r);

function visibleStudentIds(req) {
  if (req.user.role === 'student') return [req.user.id];
  if (req.user.role === 'parent') return all('SELECT student_id FROM parent_students WHERE parent_id=?', req.user.id).map((x) => x.student_id);
  return null;
}
function visibleClassIds(req) {
  const { id, role } = req.user;
  if (role === 'student') return all('SELECT class_id FROM enrollments WHERE student_id=?', id).map((x) => x.class_id);
  if (role === 'parent') {
    const ids = visibleStudentIds(req);
    if (!ids.length) return [];
    return all(`SELECT DISTINCT class_id FROM enrollments WHERE student_id IN (${ph(ids.length)})`, ...ids).map((x) => x.class_id);
  }
  if (role === 'teacher') return all('SELECT DISTINCT class_id FROM teachings WHERE teacher_id=?', id).map((x) => x.class_id);
  return null;
}
function scope(sql, params, column, ids) {
  if (ids === null) return [sql, params];
  if (!ids.length) return [`${sql} AND ${column} IN (NULL)`, params];
  return [`${sql} AND ${column} IN (${ph(ids.length)})`, [...params, ...ids]];
}

/* ------------------------------------------------------------------ Overview */
router.get('/overview', (req, res) => {
  const { id, role, tenant_id } = req.user;
  const tenant = get('SELECT type FROM tenants WHERE id=?', tenant_id);
  if (!tenant) return res.status(401).json({ error: 'Session expirée, veuillez vous reconnecter' });
  const data = {
    announcements: all(`SELECT a.*, u.first_name||' '||u.last_name AS author FROM announcements a
      LEFT JOIN users u ON u.id=a.author_id WHERE a.tenant_id=? ORDER BY a.pinned DESC, a.created_at DESC LIMIT 5`, tenant_id),
    events: all(`SELECT * FROM events WHERE tenant_id=? AND date(date) >= date('now') ORDER BY date LIMIT 6`, tenant_id),
  };

  if (tenant.type === 'school') {
    if (role === 'student' || role === 'parent') {
      const ids = visibleStudentIds(req);
      const sid = ids[0];
      if (sid) {
        data.average = get('SELECT ROUND(AVG(value),1) AS value FROM grades WHERE student_id=?', sid)?.value || 0;
        data.grades = all(`SELECT g.*, s.name AS subject_name, s.color FROM grades g JOIN subjects s ON s.id=g.subject_id
          WHERE g.student_id=? ORDER BY g.date DESC LIMIT 5`, sid);
        const cls = visibleClassIds(req);
        data.pendingHomework = cls.length
          ? get(`SELECT COUNT(*) AS n FROM homeworks h WHERE h.class_id IN (${ph(cls.length)})
              AND h.due_date >= date('now') AND NOT EXISTS
              (SELECT 1 FROM homework_submissions hs WHERE hs.homework_id=h.id AND hs.student_id=?)`, ...cls, sid)?.n || 0
          : 0;
        data.absences = get(`SELECT COUNT(*) AS n FROM attendance WHERE student_id=? AND status='absent'`, sid)?.n || 0;
        data.lates = get(`SELECT COUNT(*) AS n FROM attendance WHERE student_id=? AND status='late'`, sid)?.n || 0;
        const day = new Date().getDay();
        data.today = day >= 1 && day <= 5
          ? all(`SELECT t.*, s.name AS subject_name, s.color, u.first_name||' '||u.last_name AS teacher
              FROM timetable t JOIN subjects s ON s.id=t.subject_id LEFT JOIN users u ON u.id=t.teacher_id
              WHERE t.class_id IN (${ph(cls.length)}) AND t.day=? ORDER BY t.start_time`, ...cls, day)
          : [];
      }
    } else if (role === 'teacher') {
      const cls = visibleClassIds(req);
      data.classes = cls.length;
      data.students = cls.length ? get(`SELECT COUNT(DISTINCT student_id) AS n FROM enrollments WHERE class_id IN (${ph(cls.length)})`, ...cls)?.n || 0 : 0;
      data.homeworks = cls.length ? get(`SELECT COUNT(*) AS n FROM homeworks WHERE class_id IN (${ph(cls.length)})`, ...cls)?.n || 0 : 0;
      data.average = cls.length ? get(`SELECT ROUND(AVG(g.value),1) AS value FROM grades g WHERE g.class_id IN (${ph(cls.length)})`, ...cls)?.value || 0 : 0;
      data.recentHomework = cls.length ? all(`SELECT h.*, c.name AS class_name, s.name AS subject_name FROM homeworks h
        LEFT JOIN classes c ON c.id=h.class_id LEFT JOIN subjects s ON s.id=h.subject_id
        WHERE h.class_id IN (${ph(cls.length)}) ORDER BY h.created_at DESC LIMIT 5`, ...cls) : [];
    } else {
      data.students = get(`SELECT COUNT(*) AS n FROM users WHERE tenant_id=? AND role='student'`, tenant_id)?.n || 0;
      data.teachers = get(`SELECT COUNT(*) AS n FROM users WHERE tenant_id=? AND role='teacher'`, tenant_id)?.n || 0;
      data.classes = get(`SELECT COUNT(*) AS n FROM classes WHERE tenant_id=?`, tenant_id)?.n || 0;
      data.average = get(`SELECT ROUND(AVG(value),1) AS value FROM grades WHERE tenant_id=?`, tenant_id)?.value || 0;
      data.absences = get(`SELECT COUNT(*) AS n FROM attendance WHERE tenant_id=? AND status='absent' AND date(date) >= date('now','-30 day')`, tenant_id)?.n || 0;
      data.sanctions = get(`SELECT COUNT(*) AS n FROM sanctions WHERE tenant_id=?`, tenant_id)?.n || 0;
      data.recentUsers = all(`SELECT id, first_name, last_name, role, avatar, created_at FROM users WHERE tenant_id=? ORDER BY created_at DESC LIMIT 5`, tenant_id);
    }
  } else if (tenant.type === 'company') {
    if (role === 'employee') {
      data.tasks = get(`SELECT COUNT(*) AS n FROM tasks WHERE assigned_to=? AND status!='done'`, id)?.n || 0;
      data.doneTasks = get(`SELECT COUNT(*) AS n FROM tasks WHERE assigned_to=? AND status='done'`, id)?.n || 0;
      data.pendingLeave = get(`SELECT COUNT(*) AS n FROM leave_requests WHERE user_id=? AND status='pending'`, id)?.n || 0;
      data.hours = get(`SELECT ROUND(SUM(hours),1) AS n FROM timesheets WHERE user_id=? AND date(date) >= date('now','-30 day')`, id)?.n || 0;
      data.myTasks = all(`SELECT t.*, p.name AS project_name FROM tasks t LEFT JOIN projects p ON p.id=t.project_id
        WHERE t.assigned_to=? ORDER BY CASE status WHEN 'progress' THEN 0 WHEN 'todo' THEN 1 ELSE 2 END LIMIT 6`, id);
      data.myProjects = all(`SELECT p.* FROM projects p JOIN team_members tm ON tm.team_id=p.team_id WHERE tm.user_id=? ORDER BY p.progress DESC LIMIT 4`, id);
    } else {
      data.employees = get(`SELECT COUNT(*) AS n FROM users WHERE tenant_id=? AND role IN ('employee','company_admin')`, tenant_id)?.n || 0;
      data.projects = get(`SELECT COUNT(*) AS n FROM projects WHERE tenant_id=? AND status='active'`, tenant_id)?.n || 0;
      data.pendingLeave = get(`SELECT COUNT(*) AS n FROM leave_requests WHERE tenant_id=? AND status='pending'`, tenant_id)?.n || 0;
      data.hours = get(`SELECT ROUND(SUM(hours),1) AS n FROM timesheets WHERE tenant_id=? AND date(date) >= date('now','-30 day')`, tenant_id)?.n || 0;
      data.progress = get(`SELECT ROUND(AVG(progress)) AS n FROM projects WHERE tenant_id=?`, tenant_id)?.n || 0;
      data.leaveRequests = all(`SELECT l.*, u.first_name||' '||u.last_name AS user_name FROM leave_requests l JOIN users u ON u.id=l.user_id
        WHERE l.tenant_id=? ORDER BY l.created_at DESC LIMIT 5`, tenant_id);
    }
  }
  // Indicateurs transversaux pour tous les personnels
  if (tenant.type === 'school' && role !== 'student' && role !== 'parent') {
    data.alerts = {
      absencesToday: get(`SELECT COUNT(*) AS n FROM attendance WHERE tenant_id=? AND date=date('now') AND status IN ('absent','late')`, tenant_id)?.n || 0,
      sanctionsMonth: get(`SELECT COUNT(*) AS n FROM sanctions WHERE tenant_id=? AND date(date) >= date('now','-30 day')`, tenant_id)?.n || 0,
      surveillanceToday: get(`SELECT COUNT(*) AS n FROM surveillance_duties WHERE tenant_id=? AND date=date('now')`, tenant_id)?.n || 0,
      openTickets: get(`SELECT COUNT(*) AS n FROM support_tickets WHERE tenant_id=? AND status IN ('open','progress')`, tenant_id)?.n || 0,
      pendingFees: get(`SELECT COUNT(*) AS n FROM fees WHERE tenant_id=? AND status='pending'`, tenant_id)?.n || 0,
      loansDue: get(`SELECT COUNT(*) AS n FROM book_loans WHERE tenant_id=? AND status='borrowed' AND date(due_date) < date('now')`, tenant_id)?.n || 0,
      appointmentsToday: get(`SELECT COUNT(*) AS n FROM nurse_appointments WHERE tenant_id=? AND date=date('now')`, tenant_id)?.n || 0,
    };
    if (role === 'head_teacher') {
      const cls = get('SELECT * FROM classes WHERE principal_id=? AND tenant_id=? LIMIT 1', id, tenant_id);
      data.myClass = cls ? { ...cls, students: get('SELECT COUNT(*) AS n FROM enrollments WHERE class_id=?', cls.id)?.n || 0,
        average: get('SELECT ROUND(AVG(value),1) AS n FROM grades WHERE class_id=?', cls.id)?.n || 0 } : null;
    }
    if (['supervisor', 'vice_principal', 'principal'].includes(role)) {
      data.myDuties = all(`SELECT d.*, c.name AS class_name FROM surveillance_duties d LEFT JOIN classes c ON c.id=d.class_id
        WHERE d.tenant_id=? AND d.date >= date('now') ORDER BY d.date LIMIT 5`, tenant_id);
    }
    if (role === 'counselor') {
      data.upcoming = all(`SELECT o.*, u.first_name||' '||u.last_name AS student_name FROM orientation_meetings o JOIN users u ON u.id=o.student_id
        WHERE o.tenant_id=? ORDER BY o.date DESC LIMIT 5`, tenant_id);
    }
    if (role === 'nurse') {
      data.appointments = all(`SELECT a.*, u.first_name||' '||u.last_name AS student_name FROM nurse_appointments a JOIN users u ON u.id=a.student_id
        WHERE a.tenant_id=? ORDER BY a.date LIMIT 5`, tenant_id);
    }
    if (role === 'librarian') {
      data.recentLoans = all(`SELECT l.*, b.title AS book_title, u.first_name||' '||u.last_name AS user_name FROM book_loans l
        JOIN books b ON b.id=l.book_id JOIN users u ON u.id=l.user_id WHERE l.tenant_id=? ORDER BY l.loan_date DESC LIMIT 5`, tenant_id);
    }
    if (role === 'accountant') {
      data.recentFees = all(`SELECT f.*, u.first_name||' '||u.last_name AS student_name FROM fees f JOIN users u ON u.id=f.student_id
        WHERE f.tenant_id=? ORDER BY f.due_date LIMIT 5`, tenant_id);
    }
    if (role === 'it_admin') {
      data.recentTickets = all(`SELECT t.*, u.first_name||' '||u.last_name AS author_name FROM support_tickets t JOIN users u ON u.id=t.author_id
        WHERE t.tenant_id=? ORDER BY t.created_at DESC LIMIT 5`, tenant_id);
    }
  }
  res.json(data);
});

/* -------------------------------------------------------------- School core */
router.get('/classes', (req, res) => {
  res.json(all(`SELECT c.*, u.first_name||' '||u.last_name AS principal_name,
    (SELECT COUNT(*) FROM enrollments e WHERE e.class_id=c.id) AS students
    FROM classes c LEFT JOIN users u ON u.id=c.principal_id WHERE c.tenant_id=? ORDER BY c.name`, req.user.tenant_id));
});
router.post('/classes', requireRole(...SCHOOL_ADMINS), (req, res) => {
  const { name, level, year, room, principal_id } = req.body;
  if (!name || !level) return res.status(400).json({ error: 'Nom et niveau requis' });
  const r = run('INSERT INTO classes (tenant_id,name,level,year,room,principal_id) VALUES (?,?,?,?,?,?)',
    req.user.tenant_id, name, level, year || '2025-2026', room || '', principal_id || null);
  res.status(201).json(get('SELECT * FROM classes WHERE id=?', r.lastInsertRowid));
});

router.get('/subjects', (req, res) => {
  res.json(all('SELECT * FROM subjects WHERE tenant_id=? ORDER BY name', req.user.tenant_id));
});
router.post('/subjects', requireRole(...SCHOOL_ADMINS), (req, res) => {
  const { name, code, color } = req.body;
  if (!name) return res.status(400).json({ error: 'Nom requis' });
  const r = run('INSERT INTO subjects (tenant_id,name,code,color) VALUES (?,?,?,?)',
    req.user.tenant_id, name, code || name.slice(0, 4).toUpperCase(), color || '#6366f1');
  res.status(201).json(get('SELECT * FROM subjects WHERE id=?', r.lastInsertRowid));
});

router.get('/users', (req, res) => {
  let sql = `SELECT u.id, u.first_name, u.last_name, u.email, u.role, u.avatar, u.phone, u.status, u.created_at,
    c.name AS class_name, c.id AS class_id,
    (SELECT GROUP_CONCAT(s.name, ', ') FROM teachings t JOIN subjects s ON s.id=t.subject_id WHERE t.teacher_id=u.id) AS subjects
    FROM users u LEFT JOIN enrollments e ON e.student_id=u.id LEFT JOIN classes c ON c.id=e.class_id
    WHERE u.tenant_id=?`;
  const params = [req.user.tenant_id];
  if (req.query.role) { sql += ' AND u.role=?'; params.push(req.query.role); }
  if (req.query.classId) { sql += ' AND e.class_id=?'; params.push(req.query.classId); }
  const ids = visibleStudentIds(req);
  if (ids !== null) {
    if (req.user.role === 'parent') { sql += ` AND u.id IN (${ph(ids.length)})`; params.push(...ids); }
    else if (req.user.role === 'student') { sql += ' AND u.id=?'; params.push(req.user.id); }
  } else if (req.user.role === 'teacher' && req.query.role === 'student') {
    const cls = visibleClassIds(req) || [];
    sql += ` AND u.id IN (SELECT student_id FROM enrollments WHERE class_id IN (${ph(cls.length)}))`;
    params.push(...cls);
  }
  if (req.query.q) { sql += ' AND (lower(u.first_name) LIKE lower(?) OR lower(u.last_name) LIKE lower(?) OR lower(u.email) LIKE lower(?))'; params.push(`%${req.query.q}%`, `%${req.query.q}%`, `%${req.query.q}%`); }
  sql += ' ORDER BY u.role, u.last_name, u.first_name';
  res.json(all(sql, ...params));
});
router.post('/users', requireRole(...SCHOOL_ADMINS, 'secretary', 'company_admin'), (req, res) => {
  const { first_name, last_name, email, role, phone, avatar } = req.body;
  if (!first_name || !last_name || !email || !role) return res.status(400).json({ error: 'Champs obligatoires manquants' });
  if (get('SELECT id FROM users WHERE tenant_id=? AND lower(email)=lower(?)', req.user.tenant_id, email)) {
    return res.status(400).json({ error: 'Cet email existe déjà dans cet espace' });
  }
  const id = db.transaction(() => {
    let account = get('SELECT * FROM accounts WHERE lower(email)=lower(?)', email);
    if (!account) {
      const aid = run(`INSERT INTO accounts (email,password_hash,first_name,last_name,avatar,phone)
        VALUES (?,?,?,?,?,?)`, email.toLowerCase(), hashPassword('password123'), first_name, last_name,
        avatar || `${first_name[0]}${last_name[0]}`, phone || '').lastInsertRowid;
      account = get('SELECT * FROM accounts WHERE id=?', aid);
    }
    const uid = run('INSERT INTO users (tenant_id,email,password_hash,first_name,last_name,role,avatar,phone) VALUES (?,?,?,?,?,?,?,?)',
      req.user.tenant_id, email, account.password_hash, first_name, last_name, role,
      avatar || `${first_name[0]}${last_name[0]}`, phone || '').lastInsertRowid;
    run('INSERT OR IGNORE INTO memberships (account_id,tenant_id,user_id,role) VALUES (?,?,?,?)',
      account.id, req.user.tenant_id, uid, role);
    return uid;
  })();
  res.status(201).json(get('SELECT id,first_name,last_name,email,role,avatar,phone,status FROM users WHERE id=?', id));
});
router.patch('/users/:id', (req, res) => {
  const target = get('SELECT * FROM users WHERE id=? AND tenant_id=?', req.params.id, req.user.tenant_id);
  if (!target) return res.status(404).json({ error: 'Utilisateur introuvable' });
  if (target.id !== req.user.id && !isAdmin(req.user.role)) return res.status(403).json({ error: 'Accès non autorisé' });
  const allowed = isAdmin(req.user.role) ? ['first_name','last_name','phone','avatar','status','role'] : ['first_name','last_name','phone','avatar'];
  const entries = Object.entries(req.body).filter(([k]) => allowed.includes(k));
  if (!entries.length) return res.status(400).json({ error: 'Aucune modification valide' });
  run(`UPDATE users SET ${entries.map(([k]) => `${k}=?`).join(',')} WHERE id=?`, ...entries.map(([, v]) => v), target.id);
  res.json(get('SELECT id,first_name,last_name,email,role,avatar,phone,status FROM users WHERE id=?', target.id));
});
router.delete('/users/:id', requireRole(...SCHOOL_ADMINS, 'secretary', 'company_admin'), (req, res) => {
  const target = get('SELECT id FROM users WHERE id=? AND tenant_id=?', req.params.id, req.user.tenant_id);
  if (!target) return res.status(404).json({ error: 'Utilisateur introuvable' });
  run('DELETE FROM users WHERE id=?', target.id);
  res.json({ ok: true });
});

/* -------------------------------------------------------------- Grades API */
router.get('/grades', (req, res) => {
  let sql = `SELECT g.*, s.name AS subject_name, s.code AS subject_code, s.color,
    u.first_name||' '||u.last_name AS student_name, c.name AS class_name
    FROM grades g JOIN subjects s ON s.id=g.subject_id JOIN users u ON u.id=g.student_id
    LEFT JOIN classes c ON c.id=g.class_id WHERE g.tenant_id=?`;
  const params = [req.user.tenant_id];
  const ids = visibleStudentIds(req);
  if (ids !== null) { sql += ` AND g.student_id IN (${ph(ids.length)})`; params.push(...ids); }
  else if (req.query.studentId) { sql += ' AND g.student_id=?'; params.push(req.query.studentId); }
  if (req.query.subjectId) { sql += ' AND g.subject_id=?'; params.push(req.query.subjectId); }
  if (req.query.period) { sql += ' AND g.period=?'; params.push(req.query.period); }
  sql += ' ORDER BY g.date DESC, g.id DESC LIMIT 500';
  res.json(all(sql, ...params));
});
router.post('/grades', requireRole(...TEACHING_STAFF), (req, res) => {
  const { student_id, subject_id, value, coefficient, comment, period, date } = req.body;
  if (!student_id || !subject_id || value === undefined) return res.status(400).json({ error: 'Champs obligatoires manquants' });
  const r = run(`INSERT INTO grades (tenant_id,student_id,subject_id,class_id,teacher_id,value,coefficient,comment,period,date)
    VALUES (?,?,?,(SELECT class_id FROM enrollments WHERE student_id=? LIMIT 1),?,?,?,?,?,?)`,
    req.user.tenant_id, student_id, subject_id, student_id, req.user.id, value, coefficient || 1, comment || '', period || 'Trimestre 1', date || new Date().toISOString().slice(0, 10));
  res.status(201).json(get('SELECT * FROM grades WHERE id=?', r.lastInsertRowid));
});
router.delete('/grades/:id', requireRole(...SCHOOL_ADMINS), (req, res) => {
  run('DELETE FROM grades WHERE id=? AND tenant_id=?', req.params.id, req.user.tenant_id);
  res.json({ ok: true });
});

/* ------------------------------------------------------------ Homework API */
router.get('/homeworks', (req, res) => {
  let sql = `SELECT h.*, c.name AS class_name, s.name AS subject_name, s.color,
    u.first_name||' '||u.last_name AS teacher_name,
    (SELECT COUNT(*) FROM homework_submissions hs WHERE hs.homework_id=h.id) AS submissions
    FROM homeworks h LEFT JOIN classes c ON c.id=h.class_id LEFT JOIN subjects s ON s.id=h.subject_id
    LEFT JOIN users u ON u.id=h.teacher_id WHERE h.tenant_id=?`;
  const params = [req.user.tenant_id];
  const cls = visibleClassIds(req);
  if (cls !== null) { sql += ` AND h.class_id IN (${ph(cls.length)})`; params.push(...cls); }
  sql += ' ORDER BY h.due_date DESC LIMIT 200';
  res.json(all(sql, ...params));
});
router.post('/homeworks', requireRole(...TEACHING_STAFF), (req, res) => {
  const { class_id, subject_id, title, description, due_date } = req.body;
  if (!title || !due_date) return res.status(400).json({ error: 'Titre et date requis' });
  const r = run(`INSERT INTO homeworks (tenant_id,class_id,subject_id,teacher_id,title,description,due_date)
    VALUES (?,?,?,?,?,?,?)`, req.user.tenant_id, class_id || null, subject_id || null, req.user.id, title, description || '', due_date);
  res.status(201).json(get('SELECT * FROM homeworks WHERE id=?', r.lastInsertRowid));
});
router.post('/homeworks/:id/submit', requireRole('student'), (req, res) => {
  const hw = get('SELECT id FROM homeworks WHERE id=? AND tenant_id=?', req.params.id, req.user.tenant_id);
  if (!hw) return res.status(404).json({ error: 'Devoir introuvable' });
  run(`INSERT INTO homework_submissions (homework_id,student_id,content) VALUES (?,?,?)
    ON CONFLICT(homework_id,student_id) DO UPDATE SET content=excluded.content, submitted_at=datetime('now')`,
    hw.id, req.user.id, req.body.content || '');
  res.json({ ok: true });
});
router.get('/submissions', (req, res) => {
  let sql = `SELECT hs.*, h.title AS homework_title, u.first_name||' '||u.last_name AS student_name
    FROM homework_submissions hs JOIN homeworks h ON h.id=hs.homework_id JOIN users u ON u.id=hs.student_id WHERE h.tenant_id=?`;
  const params = [req.user.tenant_id];
  if (req.user.role === 'student') { sql += ' AND hs.student_id=?'; params.push(req.user.id); }
  res.json(all(sql, ...params));
});

/* ----------------------------------------------------------- Timetable API */
router.get('/timetable', (req, res) => {
  let sql = `SELECT t.*, s.name AS subject_name, s.code, s.color,
    u.first_name||' '||u.last_name AS teacher_name, c.name AS class_name
    FROM timetable t JOIN subjects s ON s.id=t.subject_id LEFT JOIN users u ON u.id=t.teacher_id
    JOIN classes c ON c.id=t.class_id WHERE t.tenant_id=?`;
  const params = [req.user.tenant_id];
  const cls = req.query.classId ? [req.query.classId] : visibleClassIds(req);
  if (cls !== null) { sql += ` AND t.class_id IN (${ph(cls.length)})`; params.push(...cls); }
  sql += ' ORDER BY t.day, t.start_time';
  res.json(all(sql, ...params));
});
router.post('/timetable', requireRole(...SCHOOL_ADMINS), (req, res) => {
  const { class_id, subject_id, teacher_id, day, start_time, end_time, room } = req.body;
  if (!class_id || !subject_id || !day) return res.status(400).json({ error: 'Champs obligatoires manquants' });
  const r = run(`INSERT INTO timetable (tenant_id,class_id,subject_id,teacher_id,day,start_time,end_time,room)
    VALUES (?,?,?,?,?,?,?,?)`, req.user.tenant_id, class_id, subject_id, teacher_id || null, day, start_time, end_time, room || '');
  res.status(201).json(get('SELECT * FROM timetable WHERE id=?', r.lastInsertRowid));
});

/* ---------------------------------------------------------- Attendance API */
router.get('/attendance', (req, res) => {
  let sql = `SELECT a.*, u.first_name||' '||u.last_name AS student_name, c.name AS class_name
    FROM attendance a JOIN users u ON u.id=a.student_id LEFT JOIN classes c ON c.id=a.class_id WHERE a.tenant_id=?`;
  const params = [req.user.tenant_id];
  const ids = visibleStudentIds(req);
  if (ids !== null) { sql += ` AND a.student_id IN (${ph(ids.length)})`; params.push(...ids); }
  else if (req.query.studentId) { sql += ' AND a.student_id=?'; params.push(req.query.studentId); }
  if (req.query.from) { sql += ' AND a.date>=?'; params.push(req.query.from); }
  if (req.query.to) { sql += ' AND a.date<=?'; params.push(req.query.to); }
  sql += ' ORDER BY a.date DESC LIMIT 500';
  res.json(all(sql, ...params));
});
router.post('/attendance', requireRole(...DISCIPLINE_STAFF), (req, res) => {
  const entries = Array.isArray(req.body) ? req.body : [req.body];
  if (!entries.length) return res.status(400).json({ error: 'Aucune donnée' });
  db.transaction(() => {
    entries.forEach((e) => {
      run(`INSERT INTO attendance (tenant_id,student_id,class_id,date,status,reason,recorded_by) VALUES (?,?,?,?,?,?,?)
        ON CONFLICT DO NOTHING`, req.user.tenant_id, e.student_id, e.class_id || null, e.date, e.status, e.reason || '', req.user.id);
    });
  })();
  res.json({ ok: true, saved: entries.length });
});

/* ------------------------------------------------------------ Sanctions API */
router.get('/sanctions', (req, res) => {
  let sql = `SELECT s.*, u.first_name||' '||u.last_name AS student_name,
    a.first_name||' '||a.last_name AS author_name FROM sanctions s
    JOIN users u ON u.id=s.student_id LEFT JOIN users a ON a.id=s.author_id WHERE s.tenant_id=?`;
  const params = [req.user.tenant_id];
  const ids = visibleStudentIds(req);
  if (ids !== null) { sql += ` AND s.student_id IN (${ph(ids.length)})`; params.push(...ids); }
  sql += ' ORDER BY s.date DESC';
  res.json(all(sql, ...params));
});
router.post('/sanctions', requireRole(...DISCIPLINE_STAFF), (req, res) => {
  const { student_id, type, reason, severity, date } = req.body;
  if (!student_id || !type || !reason) return res.status(400).json({ error: 'Champs obligatoires manquants' });
  const r = run(`INSERT INTO sanctions (tenant_id,student_id,author_id,type,reason,severity,date) VALUES (?,?,?,?,?,?,?)`,
    req.user.tenant_id, student_id, req.user.id, type, reason, severity || 'simple', date || new Date().toISOString().slice(0, 10));
  res.status(201).json(get('SELECT * FROM sanctions WHERE id=?', r.lastInsertRowid));
});

/* -------------------------------------------------------------- Reports API */
router.get('/reports', (req, res) => {
  let sql = `SELECT r.*, u.first_name||' '||u.last_name AS student_name, c.name AS class_name FROM reports r
    JOIN users u ON u.id=r.student_id LEFT JOIN classes c ON c.id=r.class_id WHERE r.tenant_id=?`;
  const params = [req.user.tenant_id];
  const ids = visibleStudentIds(req);
  if (ids !== null) { sql += ` AND r.student_id IN (${ph(ids.length)})`; params.push(...ids); }
  else if (req.query.studentId) { sql += ' AND r.student_id=?'; params.push(req.query.studentId); }
  sql += ' ORDER BY r.generated_at DESC';
  res.json(all(sql, ...params));
});
router.post('/reports/generate', requireRole(...SCHOOL_ADMINS), (req, res) => {
  const { period } = req.body;
  const students = all('SELECT id FROM users WHERE tenant_id=? AND role=?', req.user.tenant_id, 'student');
  db.transaction(() => {
    students.forEach((s) => {
      const avg = get('SELECT ROUND(AVG(value),1) AS a FROM grades WHERE student_id=? AND period=?', s.id, period)?.a || 0;
      run(`INSERT INTO reports (tenant_id,student_id,class_id,period,average,rank,total,comment)
        VALUES (?,?,(SELECT class_id FROM enrollments WHERE student_id=? LIMIT 1),?,?,?,?,?)`,
        req.user.tenant_id, s.id, s.id, period, avg, 1 + Math.floor(Math.random() * students.length), students.length, 'Bulletin généré automatiquement.');
    });
  })();
  res.json({ ok: true, generated: students.length });
});

/* -------------------------------------------------------------- Messages API */
router.get('/messages', (req, res) => {
  let sql = `SELECT m.*, u.first_name||' '||u.last_name AS sender_name, u.avatar AS sender_avatar,
    r.first_name||' '||r.last_name AS recipient_name FROM messages m
    JOIN users u ON u.id=m.sender_id JOIN users r ON r.id=m.recipient_id WHERE m.tenant_id=?`;
  const params = [req.user.tenant_id];
  if (!isAdmin(req.user.role)) { sql += ' AND (m.sender_id=? OR m.recipient_id=?)'; params.push(req.user.id, req.user.id); }
  if (req.query.contactId) { sql += ' AND ((m.sender_id=? AND m.recipient_id=?) OR (m.sender_id=? AND m.recipient_id=?))'; params.push(req.user.id, req.query.contactId, req.query.contactId, req.user.id); }
  sql += ' ORDER BY m.sent_at DESC LIMIT 300';
  res.json(all(sql, ...params));
});
router.post('/messages', (req, res) => {
  const { recipient_id, subject, body, parent_id } = req.body;
  if (!recipient_id || !subject || !body) return res.status(400).json({ error: 'Destinataire, objet et message requis' });
  const recipient = get('SELECT id FROM users WHERE id=? AND tenant_id=?', recipient_id, req.user.tenant_id);
  if (!recipient) return res.status(404).json({ error: 'Destinataire introuvable' });
  const r = run(`INSERT INTO messages (tenant_id,sender_id,recipient_id,subject,body,parent_id) VALUES (?,?,?,?,?,?)`,
    req.user.tenant_id, req.user.id, recipient_id, subject, body, parent_id || null);
  res.status(201).json(get('SELECT * FROM messages WHERE id=?', r.lastInsertRowid));
});
router.patch('/messages/:id/read', (req, res) => {
  run('UPDATE messages SET read_at=datetime("now") WHERE id=? AND recipient_id=?', req.params.id, req.user.id);
  res.json({ ok: true });
});

/* ------------------------------------------------------------- Documents API */
router.get('/documents', (req, res) => {
  const rows = all(`SELECT d.*, u.first_name||' '||u.last_name AS owner_name FROM documents d
    JOIN users u ON u.id=d.owner_id WHERE d.tenant_id=? AND (d.is_public=1 OR d.owner_id=? OR ?=1)
    ORDER BY d.created_at DESC`, req.user.tenant_id, req.user.id, isAdmin(req.user.role) ? 1 : 0);
  res.json(rows);
});
router.post('/documents', (req, res) => {
  const { title, category, content, is_public } = req.body;
  if (!title) return res.status(400).json({ error: 'Titre requis' });
  const r = run(`INSERT INTO documents (tenant_id,owner_id,title,category,content,is_public) VALUES (?,?,?,?,?,?)`,
    req.user.tenant_id, req.user.id, title, category || 'Divers', content || '', is_admin_check(req) ? (is_public ? 1 : 0) : 0);
  res.status(201).json(get('SELECT * FROM documents WHERE id=?', r.lastInsertRowid));
});
function is_admin_check(req) { return isAdmin(req.user.role) || req.user.role === 'teacher'; }
router.delete('/documents/:id', (req, res) => {
  const d = get('SELECT owner_id FROM documents WHERE id=? AND tenant_id=?', req.params.id, req.user.tenant_id);
  if (!d) return res.status(404).json({ error: 'Document introuvable' });
  if (d.owner_id !== req.user.id && !isAdmin(req.user.role)) return res.status(403).json({ error: 'Accès non autorisé' });
  run('DELETE FROM documents WHERE id=?', req.params.id);
  res.json({ ok: true });
});

/* ---------------------------------------------------- Announcements & events */
router.get('/announcements', (req, res) => {
  res.json(all(`SELECT a.*, u.first_name||' '||u.last_name AS author FROM announcements a LEFT JOIN users u ON u.id=a.author_id
    WHERE a.tenant_id=? ORDER BY a.pinned DESC, a.created_at DESC`, req.user.tenant_id));
});
router.post('/announcements', requireRole(...SCHOOL_ADMINS, ...TEACHING_STAFF, 'secretary', 'counselor', 'supervisor', 'nurse', 'librarian', 'company_admin'), (req, res) => {
  const { title, body, audience, pinned } = req.body;
  if (!title || !body) return res.status(400).json({ error: 'Titre et contenu requis' });
  const r = run('INSERT INTO announcements (tenant_id,author_id,title,body,audience,pinned) VALUES (?,?,?,?,?,?)',
    req.user.tenant_id, req.user.id, title, body, audience || 'all', pinned ? 1 : 0);
  res.status(201).json(get('SELECT * FROM announcements WHERE id=?', r.lastInsertRowid));
});
router.get('/events', (req, res) => {
  res.json(all('SELECT * FROM events WHERE tenant_id=? ORDER BY date', req.user.tenant_id));
});
router.post('/events', requireRole(...SCHOOL_ADMINS, 'secretary', 'company_admin'), (req, res) => {
  const { title, date, type, description } = req.body;
  if (!title || !date) return res.status(400).json({ error: 'Titre et date requis' });
  const r = run('INSERT INTO events (tenant_id,title,date,type,description) VALUES (?,?,?,?,?)',
    req.user.tenant_id, title, date, type || 'event', description || '');
  res.status(201).json(get('SELECT * FROM events WHERE id=?', r.lastInsertRowid));
});

/* ------------------------------------------------------------- Settings API */
router.get('/settings', (req, res) => {
  const t = get('SELECT * FROM tenants WHERE id=?', req.user.tenant_id);
  if (!t) return res.status(401).json({ error: 'Session expirée, veuillez vous reconnecter' });
  res.json({ ...t, settings: JSON.parse(t.settings || '{}') });
});
router.put('/settings', requireRole(...SCHOOL_ADMINS, 'secretary', 'company_admin'), (req, res) => {
  const t = get('SELECT settings FROM tenants WHERE id=?', req.user.tenant_id);
  if (!t) return res.status(401).json({ error: 'Session expirée, veuillez vous reconnecter' });
  const merged = { ...JSON.parse(t.settings || '{}'), ...req.body };
  run('UPDATE tenants SET settings=? WHERE id=?', JSON.stringify(merged), req.user.tenant_id);
  res.json({ ok: true, settings: merged });
});

/* ------------------------------------------------------------- Enterprise */
router.get('/teams', (req, res) => {
  res.json(all(`SELECT t.*, u.first_name||' '||u.last_name AS manager_name,
    (SELECT COUNT(*) FROM team_members tm WHERE tm.team_id=t.id) AS members FROM teams t
    LEFT JOIN users u ON u.id=t.manager_id WHERE t.tenant_id=? ORDER BY t.name`, req.user.tenant_id));
});
router.get('/projects', (req, res) => {
  let sql = `SELECT p.*, t.name AS team_name, u.first_name||' '||u.last_name AS manager_name,
    (SELECT COUNT(*) FROM tasks k WHERE k.project_id=p.id) AS tasks,
    (SELECT COUNT(*) FROM tasks k WHERE k.project_id=p.id AND k.status='done') AS done_tasks
    FROM projects p LEFT JOIN teams t ON t.id=p.team_id LEFT JOIN users u ON u.id=p.manager_id WHERE p.tenant_id=?`;
  const params = [req.user.tenant_id];
  if (req.user.role === 'employee') {
    sql += ` AND p.team_id IN (SELECT team_id FROM team_members WHERE user_id=?)`;
    params.push(req.user.id);
  }
  sql += ' ORDER BY p.progress DESC';
  res.json(all(sql, ...params));
});
router.post('/projects', requireRole('company_admin', 'super_admin'), (req, res) => {
  const { name, description, team_id, due_date, manager_id, status } = req.body;
  if (!name) return res.status(400).json({ error: 'Nom requis' });
  const r = run(`INSERT INTO projects (tenant_id,team_id,name,description,status,progress,due_date,manager_id)
    VALUES (?,?,?,?,?,?,?,?)`, req.user.tenant_id, team_id || null, name, description || '', status || 'active', 0, due_date || '', manager_id || null);
  res.status(201).json(get('SELECT * FROM projects WHERE id=?', r.lastInsertRowid));
});
router.patch('/projects/:id', requireRole('company_admin', 'super_admin'), (req, res) => {
  const allowed = ['name', 'description', 'status', 'progress', 'due_date', 'team_id', 'manager_id'];
  const entries = Object.entries(req.body).filter(([k]) => allowed.includes(k));
  run(`UPDATE projects SET ${entries.map(([k]) => `${k}=?`).join(',')} WHERE id=? AND tenant_id=?`,
    ...entries.map(([, v]) => v), req.params.id, req.user.tenant_id);
  res.json(get('SELECT * FROM projects WHERE id=?', req.params.id));
});

router.get('/tasks', (req, res) => {
  let sql = `SELECT k.*, p.name AS project_name, u.first_name||' '||u.last_name AS assigned_name FROM tasks k
    LEFT JOIN projects p ON p.id=k.project_id LEFT JOIN users u ON u.id=k.assigned_to WHERE k.tenant_id=?`;
  const params = [req.user.tenant_id];
  if (req.user.role === 'employee') { sql += ' AND k.assigned_to=?'; params.push(req.user.id); }
  if (req.query.projectId) { sql += ' AND k.project_id=?'; params.push(req.query.projectId); }
  sql += ` ORDER BY CASE k.status WHEN 'progress' THEN 0 WHEN 'todo' THEN 1 ELSE 2 END, k.due_date`;
  res.json(all(sql, ...params));
});
router.post('/tasks', requireRole('company_admin', 'super_admin'), (req, res) => {
  const { title, project_id, assigned_to, status, priority, due_date } = req.body;
  if (!title) return res.status(400).json({ error: 'Titre requis' });
  const r = run(`INSERT INTO tasks (tenant_id,project_id,title,assigned_to,status,priority,due_date) VALUES (?,?,?,?,?,?,?)`,
    req.user.tenant_id, project_id || null, title, assigned_to || null, status || 'todo', priority || 'medium', due_date || '');
  res.status(201).json(get('SELECT * FROM tasks WHERE id=?', r.lastInsertRowid));
});
router.patch('/tasks/:id', (req, res) => {
  const t = get('SELECT assigned_to FROM tasks WHERE id=? AND tenant_id=?', req.params.id, req.user.tenant_id);
  if (!t) return res.status(404).json({ error: 'Tâche introuvable' });
  if (t.assigned_to !== req.user.id && !isAdmin(req.user.role)) return res.status(403).json({ error: 'Accès non autorisé' });
  const allowed = ['title', 'status', 'priority', 'due_date', 'assigned_to'];
  const entries = Object.entries(req.body).filter(([k]) => allowed.includes(k));
  run(`UPDATE tasks SET ${entries.map(([k]) => `${k}=?`).join(',')} WHERE id=?`, ...entries.map(([, v]) => v), req.params.id);
  res.json(get('SELECT * FROM tasks WHERE id=?', req.params.id));
});

router.get('/leave', (req, res) => {
  let sql = `SELECT l.*, u.first_name||' '||u.last_name AS user_name, a.first_name||' '||a.last_name AS approver_name
    FROM leave_requests l JOIN users u ON u.id=l.user_id LEFT JOIN users a ON a.id=l.approved_by WHERE l.tenant_id=?`;
  const params = [req.user.tenant_id];
  if (req.user.role === 'employee') { sql += ' AND l.user_id=?'; params.push(req.user.id); }
  sql += ' ORDER BY l.created_at DESC';
  res.json(all(sql, ...params));
});
router.post('/leave', requireRole('employee', 'company_admin', 'super_admin'), (req, res) => {
  const { type, start_date, end_date, reason } = req.body;
  if (!type || !start_date || !end_date) return res.status(400).json({ error: 'Champs obligatoires manquants' });
  const r = run(`INSERT INTO leave_requests (tenant_id,user_id,type,start_date,end_date,reason) VALUES (?,?,?,?,?,?)`,
    req.user.tenant_id, req.user.id, type, start_date, end_date, reason || '');
  res.status(201).json(get('SELECT * FROM leave_requests WHERE id=?', r.lastInsertRowid));
});
router.patch('/leave/:id', requireRole('company_admin', 'super_admin'), (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(status)) return res.status(400).json({ error: 'Statut invalide' });
  run('UPDATE leave_requests SET status=?, approved_by=? WHERE id=? AND tenant_id=?', status, req.user.id, req.params.id, req.user.tenant_id);
  res.json(get('SELECT * FROM leave_requests WHERE id=?', req.params.id));
});

router.get('/timesheets', (req, res) => {
  let sql = `SELECT s.*, u.first_name||' '||u.last_name AS user_name, p.name AS project_name FROM timesheets s
    JOIN users u ON u.id=s.user_id LEFT JOIN projects p ON p.id=s.project_id WHERE s.tenant_id=?`;
  const params = [req.user.tenant_id];
  if (req.user.role === 'employee') { sql += ' AND s.user_id=?'; params.push(req.user.id); }
  if (req.query.userId) { sql += ' AND s.user_id=?'; params.push(req.query.userId); }
  sql += ' ORDER BY s.date DESC LIMIT 300';
  res.json(all(sql, ...params));
});
router.post('/timesheets', requireRole('employee', 'company_admin', 'super_admin'), (req, res) => {
  const { date, hours, project_id, note } = req.body;
  if (!date || !hours) return res.status(400).json({ error: 'Date et heures requises' });
  const r = run('INSERT INTO timesheets (tenant_id,user_id,project_id,date,hours,note) VALUES (?,?,?,?,?,?)',
    req.user.tenant_id, req.user.id, project_id || null, date, hours, note || '');
  res.status(201).json(get('SELECT * FROM timesheets WHERE id=?', r.lastInsertRowid));
});

export default router;
