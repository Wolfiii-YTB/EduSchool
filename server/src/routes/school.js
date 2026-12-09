import { Router } from 'express';
import db from '../db.js';
import {
  requireAuth, requireRole, SCHOOL_ADMINS, TEACHING_STAFF, DISCIPLINE_STAFF,
} from '../auth.js';

const router = Router();
router.use(requireAuth);

const all = (sql, ...p) => db.prepare(sql).all(...p);
const get = (sql, ...p) => db.prepare(sql).get(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);
const ph = (n) => (n ? Array(n).fill('?').join(',') : 'NULL');
const STAFF = [...new Set([...SCHOOL_ADMINS, ...TEACHING_STAFF, ...DISCIPLINE_STAFF,
  'secretary', 'counselor', 'nurse', 'librarian', 'accountant', 'it_admin'])];

function studentScope(req, column) {
  if (req.user.role === 'student') return [` AND ${column}=?`, [req.user.id]];
  if (req.user.role === 'parent') {
    const ids = all('SELECT student_id FROM parent_students WHERE parent_id=?', req.user.id).map((x) => x.student_id);
    return ids.length ? [` AND ${column} IN (${ph(ids.length)})`, ids] : [` AND ${column} IN (NULL)`, []];
  }
  return ['', []];
}
function payload(req, fields) {
  return fields.filter((k) => req.body && req.body[k] !== undefined).map((k) => [k, req.body[k]]);
}
function update(table, id, entries, tenantId) {
  if (!entries.length) return;
  run(`UPDATE ${table} SET ${entries.map(([k]) => `${k}=?`).join(',')} WHERE id=? AND tenant_id=?`,
    ...entries.map(([, v]) => v), id, tenantId);
}

/* --------------------------------------------------------- Suivi des élèves */
router.get('/follow-ups', (req, res) => {
  const [scope, params] = studentScope(req, 'f.student_id');
  let sql = `SELECT f.*, u.first_name||' '||u.last_name AS student_name,
    a.first_name||' '||a.last_name AS author_name FROM follow_ups f
    JOIN users u ON u.id=f.student_id LEFT JOIN users a ON a.id=f.author_id
    WHERE f.tenant_id=?`;
  if (!STAFF.includes(req.user.role)) sql += ` AND f.visibility IN ('parent','all')${scope}`;
  else sql += scope;
  sql += ' ORDER BY f.date DESC';
  res.json(all(sql, req.user.tenant_id, ...params));
});
router.post('/follow-ups', requireRole(...STAFF), (req, res) => {
  const { student_id, category, title, note, visibility } = req.body;
  if (!student_id || !title) return res.status(400).json({ error: 'Élève et titre requis' });
  const r = run(`INSERT INTO follow_ups (tenant_id,student_id,author_id,category,title,note,visibility,date)
    VALUES (?,?,?,?,?,?,?,?)`, req.user.tenant_id, student_id, req.user.id, category || 'pedagogie',
    title, note || '', visibility || 'staff', req.body.date || new Date().toISOString().slice(0, 10));
  res.status(201).json(get('SELECT * FROM follow_ups WHERE id=?', r.lastInsertRowid));
});

router.get('/rewards', (req, res) => {
  const [scope, params] = studentScope(req, 'r.student_id');
  res.json(all(`SELECT r.*, u.first_name||' '||u.last_name AS student_name,
    a.first_name||' '||a.last_name AS author_name FROM rewards r
    JOIN users u ON u.id=r.student_id LEFT JOIN users a ON a.id=r.author_id
    WHERE r.tenant_id=?${scope} ORDER BY r.date DESC`, req.user.tenant_id, ...params));
});
router.post('/rewards', requireRole(...STAFF), (req, res) => {
  const { student_id, type, reason, date } = req.body;
  if (!student_id || !type) return res.status(400).json({ error: 'Élève et type requis' });
  const r = run(`INSERT INTO rewards (tenant_id,student_id,author_id,type,reason,date) VALUES (?,?,?,?,?,?)`,
    req.user.tenant_id, student_id, req.user.id, type, reason || '', date || new Date().toISOString().slice(0, 10));
  res.status(201).json(get('SELECT * FROM rewards WHERE id=?', r.lastInsertRowid));
});

/* --------------------------------------------------------- Surveillances */
router.get('/surveillances', (req, res) => {
  let sql = `SELECT d.*, c.name AS class_name, u.first_name||' '||u.last_name AS supervisor_name
    FROM surveillance_duties d LEFT JOIN classes c ON c.id=d.class_id LEFT JOIN users u ON u.id=d.supervisor_id
    WHERE d.tenant_id=?`;
  const p = [req.user.tenant_id];
  if (['teacher', 'head_teacher', 'supervisor'].includes(req.user.role)) {
    sql += ' AND (d.supervisor_id=? OR d.supervisor_id IS NULL)'; p.push(req.user.id);
  }
  if (req.query.from) { sql += ' AND d.date>=?'; p.push(req.query.from); }
  sql += ' ORDER BY d.date';
  res.json(all(sql, ...p));
});
router.post('/surveillances', requireRole(...DISCIPLINE_STAFF, 'secretary'), (req, res) => {
  const { class_id, room, date, slot, supervisor_id } = req.body;
  if (!date) return res.status(400).json({ error: 'Date requise' });
  const r = run(`INSERT INTO surveillance_duties (tenant_id,class_id,room,date,slot,supervisor_id) VALUES (?,?,?,?,?,?)`,
    req.user.tenant_id, class_id || null, room || '', date, slot || '08:00 - 10:00', supervisor_id || null);
  res.status(201).json(get('SELECT * FROM surveillance_duties WHERE id=?', r.lastInsertRowid));
});
router.patch('/surveillances/:id', requireRole(...DISCIPLINE_STAFF), (req, res) => {
  update('surveillance_duties', req.params.id, payload(req, ['supervisor_id', 'status', 'room', 'date', 'slot']), req.user.tenant_id);
  res.json(get('SELECT * FROM surveillance_duties WHERE id=?', req.params.id));
});

/* ------------------------------------------------- Carnet de correspondance */
router.get('/correspondence', (req, res) => {
  const [scope, params] = studentScope(req, 'c.student_id');
  const extra = !STAFF.includes(req.user.role) ? " AND (c.parent_ack=1 OR ?=1)" : '';
  const p = [req.user.tenant_id, ...(extra ? [req.user.role === 'parent' ? 1 : 0] : []), ...params];
  res.json(all(`SELECT c.*, u.first_name||' '||u.last_name AS student_name,
    a.first_name||' '||a.last_name AS author_name FROM correspondence_entries c
    JOIN users u ON u.id=c.student_id LEFT JOIN users a ON a.id=c.author_id
    WHERE c.tenant_id=?${extra}${scope} ORDER BY c.date DESC`, ...p));
});
router.post('/correspondence', requireRole(...STAFF), (req, res) => {
  const { student_id, note, date } = req.body;
  if (!student_id || !note) return res.status(400).json({ error: 'Élève et note requis' });
  const r = run(`INSERT INTO correspondence_entries (tenant_id,student_id,author_id,note,date) VALUES (?,?,?,?,?)`,
    req.user.tenant_id, student_id, req.user.id, note, date || new Date().toISOString().slice(0, 10));
  res.status(201).json(get('SELECT * FROM correspondence_entries WHERE id=?', r.lastInsertRowid));
});
router.patch('/correspondence/:id/ack', requireRole('parent', ...SCHOOL_ADMINS), (req, res) => {
  run('UPDATE correspondence_entries SET parent_ack=1, ack_date=date("now") WHERE id=? AND tenant_id=?', req.params.id, req.user.tenant_id);
  res.json({ ok: true });
});

/* ------------------------------------------------------ Réunions parents */
router.get('/parent-meetings', (req, res) => {
  let sql = `SELECT m.*, u.first_name||' '||u.last_name AS student_name,
    t.first_name||' '||t.last_name AS teacher_name, p.first_name||' '||p.last_name AS parent_name
    FROM parent_meetings m JOIN users u ON u.id=m.student_id
    LEFT JOIN users t ON t.id=m.teacher_id LEFT JOIN users p ON p.id=m.parent_id
    WHERE m.tenant_id=?`;
  const p = [req.user.tenant_id];
  if (req.user.role === 'student') {
    sql += ' AND m.student_id=?'; p.push(req.user.id);
  } else if (req.user.role === 'parent') {
    sql += ' AND m.parent_id=?'; p.push(req.user.id);
  }
  sql += ' ORDER BY m.date';
  res.json(all(sql, ...p));
});
router.post('/parent-meetings', requireRole(...STAFF), (req, res) => {
  const { student_id, teacher_id, parent_id, date, topic } = req.body;
  if (!student_id || !date) return res.status(400).json({ error: 'Élève et date requis' });
  const r = run(`INSERT INTO parent_meetings (tenant_id,student_id,teacher_id,parent_id,date,topic) VALUES (?,?,?,?,?,?)`,
    req.user.tenant_id, student_id, teacher_id || null, parent_id || null, date, topic || '');
  res.status(201).json(get('SELECT * FROM parent_meetings WHERE id=?', r.lastInsertRowid));
});
router.patch('/parent-meetings/:id', requireRole(...STAFF), (req, res) => {
  update('parent_meetings', req.params.id, payload(req, ['status', 'notes', 'date', 'topic']), req.user.tenant_id);
  res.json(get('SELECT * FROM parent_meetings WHERE id=?', req.params.id));
});

/* ------------------------------------------------------------ Infirmerie */
router.get('/health-records', (req, res) => {
  const canAll = ['nurse', ...SCHOOL_ADMINS].includes(req.user.role);
  const [scope, params] = studentScope(req, 'h.student_id');
  res.json(all(`SELECT h.*, u.first_name||' '||u.last_name AS student_name,
    n.first_name||' '||n.last_name AS nurse_name FROM health_records h
    JOIN users u ON u.id=h.student_id LEFT JOIN users n ON n.id=h.nurse_id
    WHERE h.tenant_id=?${canAll ? '' : scope} ORDER BY h.date DESC`, req.user.tenant_id, ...params));
});
router.post('/health-records', requireRole('nurse', ...SCHOOL_ADMINS), (req, res) => {
  const { student_id, reason, treatment, note, date } = req.body;
  if (!student_id || !reason) return res.status(400).json({ error: 'Élève et motif requis' });
  const r = run(`INSERT INTO health_records (tenant_id,student_id,nurse_id,date,reason,treatment,note) VALUES (?,?,?,?,?,?,?)`,
    req.user.tenant_id, student_id, req.user.id, date || new Date().toISOString().slice(0, 10), reason, treatment || '', note || '');
  res.status(201).json(get('SELECT * FROM health_records WHERE id=?', r.lastInsertRowid));
});

router.get('/nurse-appointments', (req, res) => {
  const canAll = ['nurse', ...SCHOOL_ADMINS].includes(req.user.role);
  const [scope, params] = studentScope(req, 'a.student_id');
  res.json(all(`SELECT a.*, u.first_name||' '||u.last_name AS student_name FROM nurse_appointments a
    JOIN users u ON u.id=a.student_id WHERE a.tenant_id=?${canAll ? '' : scope} ORDER BY a.date`,
    req.user.tenant_id, ...params));
});
router.post('/nurse-appointments', requireRole('student', 'parent', 'nurse', ...SCHOOL_ADMINS), (req, res) => {
  const student_id = req.user.role === 'student' ? req.user.id : req.body.student_id;
  if (!student_id || !req.body.date) return res.status(400).json({ error: 'Élève et date requis' });
  const r = run(`INSERT INTO nurse_appointments (tenant_id,student_id,date,reason) VALUES (?,?,?,?)`,
    req.user.tenant_id, student_id, req.body.date, req.body.reason || '');
  res.status(201).json(get('SELECT * FROM nurse_appointments WHERE id=?', r.lastInsertRowid));
});
router.patch('/nurse-appointments/:id', requireRole('nurse', ...SCHOOL_ADMINS), (req, res) => {
  update('nurse_appointments', req.params.id, payload(req, ['status', 'date', 'reason']), req.user.tenant_id);
  res.json(get('SELECT * FROM nurse_appointments WHERE id=?', req.params.id));
});

/* ------------------------------------------------------------ Orientation */
router.get('/orientation-meetings', (req, res) => {
  const canAll = ['counselor', ...SCHOOL_ADMINS].includes(req.user.role);
  const [scope, params] = studentScope(req, 'o.student_id');
  res.json(all(`SELECT o.*, u.first_name||' '||u.last_name AS student_name,
    c.first_name||' '||c.last_name AS counselor_name FROM orientation_meetings o
    JOIN users u ON u.id=o.student_id LEFT JOIN users c ON c.id=o.counselor_id
    WHERE o.tenant_id=?${canAll ? '' : scope} ORDER BY o.date DESC`, req.user.tenant_id, ...params));
});
router.post('/orientation-meetings', requireRole('counselor', ...SCHOOL_ADMINS), (req, res) => {
  const { student_id, date, topic, notes, recommendation } = req.body;
  if (!student_id || !topic || !date) return res.status(400).json({ error: 'Champs obligatoires manquants' });
  const r = run(`INSERT INTO orientation_meetings (tenant_id,student_id,counselor_id,date,topic,notes,recommendation) VALUES (?,?,?,?,?,?,?)`,
    req.user.tenant_id, student_id, req.user.id, date, topic, notes || '', recommendation || '');
  res.status(201).json(get('SELECT * FROM orientation_meetings WHERE id=?', r.lastInsertRowid));
});

/* --------------------------------------------------- Manuels & ressources */
router.get('/textbooks', (req, res) => {
  let sql = `SELECT b.*, s.name AS subject_name, c.name AS class_name FROM textbooks b
    LEFT JOIN subjects s ON s.id=b.subject_id LEFT JOIN classes c ON c.id=b.class_id WHERE b.tenant_id=?`;
  const p = [req.user.tenant_id];
  if (req.query.subjectId) { sql += ' AND b.subject_id=?'; p.push(req.query.subjectId); }
  sql += ' ORDER BY b.title';
  res.json(all(sql, ...p));
});
router.post('/textbooks', requireRole(...TEACHING_STAFF, 'librarian', 'secretary'), (req, res) => {
  const { title, subject_id, class_id, author, kind, reference, content } = req.body;
  if (!title) return res.status(400).json({ error: 'Titre requis' });
  const r = run(`INSERT INTO textbooks (tenant_id,subject_id,class_id,title,author,kind,reference,content) VALUES (?,?,?,?,?,?,?,?)`,
    req.user.tenant_id, subject_id || null, class_id || null, title, author || '', kind || 'Manuel', reference || '', content || '');
  res.status(201).json(get('SELECT * FROM textbooks WHERE id=?', r.lastInsertRowid));
});
router.delete('/textbooks/:id', requireRole(...TEACHING_STAFF, 'librarian'), (req, res) => {
  run('DELETE FROM textbooks WHERE id=? AND tenant_id=?', req.params.id, req.user.tenant_id);
  res.json({ ok: true });
});

/* --------------------------------------------------------------- QCM / QUIZ */
router.get('/quizzes', (req, res) => {
  let sql = `SELECT q.*, s.name AS subject_name, s.color, c.name AS class_name,
    u.first_name||' '||u.last_name AS teacher_name,
    (SELECT COUNT(*) FROM quiz_attempts a WHERE a.quiz_id=q.id) AS attempts
    FROM quizzes q LEFT JOIN subjects s ON s.id=q.subject_id LEFT JOIN classes c ON c.id=q.class_id
    LEFT JOIN users u ON u.id=q.teacher_id WHERE q.tenant_id=?`;
  const p = [req.user.tenant_id];
  if (req.user.role === 'student') {
    sql += ` AND q.class_id IN (SELECT class_id FROM enrollments WHERE student_id=?) AND q.status='published'`;
    p.push(req.user.id);
  }
  sql += ' ORDER BY q.due_date DESC';
  res.json(all(sql, ...p));
});
router.post('/quizzes', requireRole(...TEACHING_STAFF), (req, res) => {
  const { title, subject_id, class_id, description, questions, due_date } = req.body;
  if (!title || !due_date) return res.status(400).json({ error: 'Titre et date requis' });
  const r = run(`INSERT INTO quizzes (tenant_id,subject_id,class_id,teacher_id,title,description,questions,due_date) VALUES (?,?,?,?,?,?,?,?)`,
    req.user.tenant_id, subject_id || null, class_id || null, req.user.id, title, description || '',
    JSON.stringify(questions || []), due_date);
  res.status(201).json(get('SELECT * FROM quizzes WHERE id=?', r.lastInsertRowid));
});
router.post('/quizzes/:id/attempt', requireRole('student'), (req, res) => {
  const q = get('SELECT questions FROM quizzes WHERE id=? AND tenant_id=?', req.params.id, req.user.tenant_id);
  if (!q) return res.status(404).json({ error: 'QCM introuvable' });
  const questions = JSON.parse(q.questions || '[]');
  const answers = req.body.answers || [];
  const correct = questions.reduce((n, item, i) => n + (answers[i] === item.answer ? 1 : 0), 0);
  const score = questions.length ? Math.round(correct / questions.length * 100) : 0;
  run(`INSERT INTO quiz_attempts (quiz_id,student_id,score,answers) VALUES (?,?,?,?)
    ON CONFLICT(quiz_id,student_id) DO UPDATE SET score=excluded.score, answers=excluded.answers, submitted_at=datetime('now')`,
    req.params.id, req.user.id, score, JSON.stringify(answers));
  res.json({ score, correct, total: questions.length });
});
router.get('/quiz-attempts', (req, res) => {
  let sql = `SELECT a.*, q.title AS quiz_title, u.first_name||' '||u.last_name AS student_name FROM quiz_attempts a
    JOIN quizzes q ON q.id=a.quiz_id JOIN users u ON u.id=a.student_id WHERE q.tenant_id=?`;
  const p = [req.user.tenant_id];
  if (req.user.role === 'student') { sql += ' AND a.student_id=?'; p.push(req.user.id); }
  if (req.query.quizId) { sql += ' AND a.quiz_id=?'; p.push(req.query.quizId); }
  res.json(all(sql + ' ORDER BY a.submitted_at DESC', ...p));
});

/* ------------------------------------------------- Formulaires & sondages */
router.get('/surveys', (req, res) => {
  let sql = `SELECT s.*, u.first_name||' '||u.last_name AS author_name,
    (SELECT COUNT(*) FROM survey_responses r WHERE r.survey_id=s.id) AS responses
    FROM surveys s LEFT JOIN users u ON u.id=s.author_id WHERE s.tenant_id=?`;
  const p = [req.user.tenant_id];
  const roleMap = { student: 'students', parent: 'parents', teacher: 'teachers', employee: 'employees' };
  if (roleMap[req.user.role]) sql += ` AND s.audience IN ('all', '${roleMap[req.user.role]}')`;
  sql += ' ORDER BY s.deadline DESC';
  res.json(all(sql, ...p));
});
router.post('/surveys', requireRole(...STAFF), (req, res) => {
  const { title, description, audience, questions, deadline } = req.body;
  if (!title || !deadline) return res.status(400).json({ error: 'Titre et échéance requis' });
  const r = run(`INSERT INTO surveys (tenant_id,author_id,title,description,audience,questions,deadline) VALUES (?,?,?,?,?,?,?)`,
    req.user.tenant_id, req.user.id, title, description || '', audience || 'all', JSON.stringify(questions || []), deadline);
  res.status(201).json(get('SELECT * FROM surveys WHERE id=?', r.lastInsertRowid));
});
router.post('/surveys/:id/response', (req, res) => {
  const s = get('SELECT id FROM surveys WHERE id=? AND tenant_id=?', req.params.id, req.user.tenant_id);
  if (!s) return res.status(404).json({ error: 'Sondage introuvable' });
  run(`INSERT INTO survey_responses (survey_id,user_id,answers) VALUES (?,?,?)
    ON CONFLICT(survey_id,user_id) DO UPDATE SET answers=excluded.answers, submitted_at=datetime('now')`,
    s.id, req.user.id, JSON.stringify(req.body.answers || {}));
  res.json({ ok: true });
});
router.get('/survey-responses', requireRole(...STAFF), (req, res) => {
  let sql = `SELECT r.*, s.title AS survey_title, u.first_name||' '||u.last_name AS user_name FROM survey_responses r
    JOIN surveys s ON s.id=r.survey_id JOIN users u ON u.id=r.user_id WHERE s.tenant_id=?`;
  const p = [req.user.tenant_id];
  if (req.query.surveyId) { sql += ' AND r.survey_id=?'; p.push(req.query.surveyId); }
  res.json(all(sql + ' ORDER BY r.submitted_at DESC', ...p));
});

/* --------------------------------------------------------- Bibliothèque */
router.get('/books', (req, res) => {
  res.json(all(`SELECT b.*, (SELECT COUNT(*) FROM book_loans l WHERE l.book_id=b.id AND l.status='borrowed') AS borrowed
    FROM books b WHERE b.tenant_id=? ORDER BY b.title`, req.user.tenant_id));
});
router.post('/books', requireRole('librarian', ...SCHOOL_ADMINS, 'secretary'), (req, res) => {
  const { title, author, isbn, category, copies } = req.body;
  if (!title) return res.status(400).json({ error: 'Titre requis' });
  const n = Number(copies || 1);
  const r = run(`INSERT INTO books (tenant_id,title,author,isbn,category,copies,available) VALUES (?,?,?,?,?,?,?)`,
    req.user.tenant_id, title, author || '', isbn || '', category || 'Général', n, n);
  res.status(201).json(get('SELECT * FROM books WHERE id=?', r.lastInsertRowid));
});
router.get('/book-loans', (req, res) => {
  let sql = `SELECT l.*, b.title AS book_title, u.first_name||' '||u.last_name AS user_name FROM book_loans l
    JOIN books b ON b.id=l.book_id JOIN users u ON u.id=l.user_id WHERE l.tenant_id=?`;
  const p = [req.user.tenant_id];
  if (!STAFF.includes(req.user.role)) { sql += ' AND l.user_id=?'; p.push(req.user.id); }
  if (req.query.status) { sql += ' AND l.status=?'; p.push(req.query.status); }
  res.json(all(sql + ' ORDER BY l.loan_date DESC', ...p));
});
router.post('/book-loans', requireRole('librarian', ...SCHOOL_ADMINS, 'teacher', 'student'), (req, res) => {
  const { book_id, user_id, due_date } = req.body;
  const book = get('SELECT available FROM books WHERE id=? AND tenant_id=?', book_id, req.user.tenant_id);
  if (!book) return res.status(404).json({ error: 'Livre introuvable' });
  if (book.available <= 0) return res.status(400).json({ error: 'Aucun exemplaire disponible' });
  const uid = STAFF.includes(req.user.role) ? (user_id || req.user.id) : req.user.id;
  const r = run(`INSERT INTO book_loans (tenant_id,book_id,user_id,due_date) VALUES (?,?,?,?)`,
    req.user.tenant_id, book_id, uid, due_date);
  run('UPDATE books SET available=available-1 WHERE id=?', book_id);
  res.status(201).json(get('SELECT * FROM book_loans WHERE id=?', r.lastInsertRowid));
});
router.patch('/book-loans/:id', requireRole('librarian', ...SCHOOL_ADMINS), (req, res) => {
  const loan = get('SELECT book_id,status FROM book_loans WHERE id=? AND tenant_id=?', req.params.id, req.user.tenant_id);
  if (!loan) return res.status(404).json({ error: 'Emprunt introuvable' });
  const status = req.body.status || 'returned';
  run('UPDATE book_loans SET status=?, return_date=date("now") WHERE id=?', status, req.params.id);
  if (status === 'returned' && loan.status === 'borrowed') run('UPDATE books SET available=available+1 WHERE id=?', loan.book_id);
  res.json(get('SELECT * FROM book_loans WHERE id=?', req.params.id));
});

/* --------------------------------------------------------------- Frais */
router.get('/fees', (req, res) => {
  let sql = `SELECT f.*, u.first_name||' '||u.last_name AS student_name FROM fees f
    JOIN users u ON u.id=f.student_id WHERE f.tenant_id=?`;
  const p = [req.user.tenant_id];
  if (!['accountant', ...SCHOOL_ADMINS].includes(req.user.role)) {
    const ids = req.user.role === 'student' ? [req.user.id]
      : all('SELECT student_id FROM parent_students WHERE parent_id=?', req.user.id).map((x) => x.student_id);
    sql += ` AND f.student_id IN (${ph(ids.length)})`; p.push(...ids);
  }
  if (req.query.status) { sql += ' AND f.status=?'; p.push(req.query.status); }
  res.json(all(sql + ' ORDER BY f.due_date DESC', ...p));
});
router.post('/fees', requireRole('accountant', ...SCHOOL_ADMINS), (req, res) => {
  const { student_id, label, amount, due_date } = req.body;
  if (!student_id || !label || !amount) return res.status(400).json({ error: 'Champs obligatoires manquants' });
  const r = run(`INSERT INTO fees (tenant_id,student_id,label,amount,due_date) VALUES (?,?,?,?,?)`,
    req.user.tenant_id, student_id, label, amount, due_date);
  res.status(201).json(get('SELECT * FROM fees WHERE id=?', r.lastInsertRowid));
});
router.patch('/fees/:id', requireRole('accountant', ...SCHOOL_ADMINS), (req, res) => {
  const entries = payload(req, ['status', 'paid_date', 'amount', 'label', 'due_date']);
  if (req.body.status === 'paid' && !req.body.paid_date) entries.push(['paid_date', new Date().toISOString().slice(0, 10)]);
  update('fees', req.params.id, entries, req.user.tenant_id);
  res.json(get('SELECT * FROM fees WHERE id=?', req.params.id));
});

/* -------------------------------------------------- Parc informatique */
router.get('/devices', (req, res) => {
  let sql = `SELECT d.*, u.first_name||' '||u.last_name AS assigned_name FROM devices d
    LEFT JOIN users u ON u.id=d.assigned_to WHERE d.tenant_id=?`;
  const p = [req.user.tenant_id];
  if (req.query.status) { sql += ' AND d.status=?'; p.push(req.query.status); }
  res.json(all(sql + ' ORDER BY d.label', ...p));
});
router.post('/devices', requireRole('it_admin', ...SCHOOL_ADMINS), (req, res) => {
  const { label, kind, assigned_to, location, status, note } = req.body;
  if (!label) return res.status(400).json({ error: 'Libellé requis' });
  const r = run(`INSERT INTO devices (tenant_id,label,kind,assigned_to,location,status,note) VALUES (?,?,?,?,?,?,?)`,
    req.user.tenant_id, label, kind || 'Ordinateur', assigned_to || null, location || '', status || 'available', note || '');
  res.status(201).json(get('SELECT * FROM devices WHERE id=?', r.lastInsertRowid));
});
router.patch('/devices/:id', requireRole('it_admin', ...SCHOOL_ADMINS), (req, res) => {
  update('devices', req.params.id, payload(req, ['label', 'kind', 'assigned_to', 'location', 'status', 'note']), req.user.tenant_id);
  res.json(get('SELECT * FROM devices WHERE id=?', req.params.id));
});

router.get('/tickets', (req, res) => {
  let sql = `SELECT t.*, u.first_name||' '||u.last_name AS author_name,
    a.first_name||' '||a.last_name AS assigned_name FROM support_tickets t
    JOIN users u ON u.id=t.author_id LEFT JOIN users a ON a.id=t.assigned_to WHERE t.tenant_id=?`;
  const p = [req.user.tenant_id];
  if (!['it_admin', ...SCHOOL_ADMINS].includes(req.user.role)) { sql += ' AND t.author_id=?'; p.push(req.user.id); }
  if (req.query.status) { sql += ' AND t.status=?'; p.push(req.query.status); }
  res.json(all(sql + ' ORDER BY t.created_at DESC', ...p));
});
router.post('/tickets', (req, res) => {
  const { category, subject, description } = req.body;
  if (!subject) return res.status(400).json({ error: 'Sujet requis' });
  const r = run(`INSERT INTO support_tickets (tenant_id,author_id,category,subject,description) VALUES (?,?,?,?,?)`,
    req.user.tenant_id, req.user.id, category || 'Informatique', subject, description || '');
  res.status(201).json(get('SELECT * FROM support_tickets WHERE id=?', r.lastInsertRowid));
});
router.patch('/tickets/:id', requireRole('it_admin', ...SCHOOL_ADMINS), (req, res) => {
  update('support_tickets', req.params.id, payload(req, ['status', 'assigned_to', 'category']), req.user.tenant_id);
  res.json(get('SELECT * FROM support_tickets WHERE id=?', req.params.id));
});

/* --------------------------------------------- Espaces de travail / Applis */
router.get('/workspaces', (req, res) => {
  let sql = `SELECT w.*, u.first_name||' '||u.last_name AS supervisor_name,
    (SELECT COUNT(*) FROM workspace_members m WHERE m.workspace_id=w.id) AS members
    FROM workspaces w LEFT JOIN users u ON u.id=w.supervisor_id WHERE w.tenant_id=?`;
  const p = [req.user.tenant_id];
  if (!STAFF.includes(req.user.role)) {
    sql += ' AND w.id IN (SELECT workspace_id FROM workspace_members WHERE user_id=?)'; p.push(req.user.id);
  }
  res.json(all(sql + ' ORDER BY w.name', ...p));
});
router.post('/workspaces', requireRole(...STAFF), (req, res) => {
  const { name, description, kind, supervisor_id, schedule, color } = req.body;
  if (!name) return res.status(400).json({ error: 'Nom requis' });
  const r = run(`INSERT INTO workspaces (tenant_id,name,description,kind,supervisor_id,schedule,color) VALUES (?,?,?,?,?,?,?)`,
    req.user.tenant_id, name, description || '', kind || 'club', supervisor_id || req.user.id, schedule || '', color || '#6366f1');
  if (Array.isArray(req.body.members)) req.body.members.forEach((uid) => run('INSERT OR IGNORE INTO workspace_members (workspace_id,user_id) VALUES (?,?)', r.lastInsertRowid, uid));
  res.status(201).json(get('SELECT * FROM workspaces WHERE id=?', r.lastInsertRowid));
});

router.get('/applications', (req, res) => {
  res.json(all('SELECT * FROM applications WHERE tenant_id=? AND enabled=1 ORDER BY category, name', req.user.tenant_id));
});
router.post('/applications', requireRole(...SCHOOL_ADMINS, 'it_admin'), (req, res) => {
  const { name, icon, url, category, enabled } = req.body;
  if (!name) return res.status(400).json({ error: 'Nom requis' });
  const r = run(`INSERT INTO applications (tenant_id,name,icon,url,category,enabled) VALUES (?,?,?,?,?,?)`,
    req.user.tenant_id, name, icon || '🧩', url || '', category || 'Pédagogie', enabled === false ? 0 : 1);
  res.status(201).json(get('SELECT * FROM applications WHERE id=?', r.lastInsertRowid));
});

/* ------------------------------------------------------ Personnalisation */
router.get('/personalization', (req, res) => {
  const row = get('SELECT * FROM personalizations WHERE user_id=?', req.user.id);
  res.json(row || { theme: 'light', accent: '#4f46e5', locale: 'fr', widgets: [] });
});
router.put('/personalization', (req, res) => {
  const { theme, accent, locale, widgets } = req.body;
  run(`INSERT INTO personalizations (user_id,theme,accent,locale,widgets) VALUES (?,?,?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET theme=excluded.theme, accent=excluded.accent,
    locale=excluded.locale, widgets=excluded.widgets`,
    req.user.id, theme || 'light', accent || '#4f46e5', locale || 'fr', JSON.stringify(widgets || []));
  res.json({ ok: true });
});

export default router;
