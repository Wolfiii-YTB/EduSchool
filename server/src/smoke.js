// Smoke test : vérifie les principaux endpoints en écriture pour chaque rôle.
const BASE = process.env.API || 'http://localhost:5000/api';

async function call(path, token, body, method = body ? 'POST' : 'GET') {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} : ${JSON.stringify(data)}`);
  return data;
}
async function login(email) {
  const data = await call('/auth/login', null, { email, password: 'password123' });
  return { token: data.token, user: data.user, spaces: data.spaces };
}

const results = [];
const check = async (label, fn) => { await fn(); results.push(`✓ ${label}`); };

const admin = await login('claire.moreau@lycee.fr');
const teacher = await login('marc.dubois@lycee.fr');
const student = await login('lea.martin@lycee.fr');
const boss = await login('alexandre.lefevre@novatech.fr');

const [subjects, classes, students, projects, leaves, teams] = await Promise.all([
  call('/subjects', admin.token),
  call('/classes', admin.token),
  call('/users?role=student', admin.token),
  call('/projects', boss.token),
  call('/leave', boss.token),
  call('/teams', boss.token),
]);
const subjectId = subjects[0].id;
const classId = classes[0].id;
const studentId = students[0].id;
const projectId = projects[0].id;
const pendingLeaveId = leaves.find((l) => l.status === 'pending')?.id || leaves[0].id;

await check('note créée par un enseignant', () => call('/grades', teacher.token, {
  student_id: studentId, subject_id: subjectId, value: 15, coefficient: 2, comment: 'Smoke test', period: 'Trimestre 1',
}));
const homework = await call('/homeworks', teacher.token, {
  class_id: classId, subject_id: subjectId, title: 'Devoir smoke test', description: 'Vérification API', due_date: '2026-12-20',
});
results.push('✓ devoir créé par un enseignant');
await check('devoir rendu par un élève', () => call(`/homeworks/${homework.id}/submit`, student.token, { content: 'Rendu smoke test' }));
await check('appel enregistré', () => call('/attendance', teacher.token, [{ student_id: studentId, class_id: classId, date: '2026-12-09', status: 'present' }]));
await check('message envoyé', () => call('/messages', student.token, { recipient_id: teacher.user.id, subject: 'Smoke test', body: 'Message de vérification' }));
await check('document ajouté', () => call('/documents', teacher.token, { title: 'Doc smoke test', category: 'Cours', content: 'Contenu', is_public: true }));
await check('annonce publiée', () => call('/announcements', teacher.token, { title: 'Annonce smoke test', body: 'Contenu', audience: 'all' }));
await check('projet créé', () => call('/projects', boss.token, { name: 'Projet smoke test', description: 'Vérification', team_id: teams[0]?.id || null }));
await check('tâche créée', () => call('/tasks', boss.token, { title: 'Tâche smoke test', project_id: projectId, assigned_to: boss.user.id, priority: 'high' }));
await check('congé approuvé', () => call(`/leave/${pendingLeaveId}`, boss.token, { status: 'approved' }, 'PATCH'));
await check('feuille de temps saisie', () => call('/timesheets', boss.token, { date: '2026-12-09', hours: 6, project_id: projectId, note: 'Smoke test' }));

// Modules scolaires avancés
const principal = await login('martine.dufour@lycee.fr');
const nurse = await login('chantal.roy@lycee.fr');
const counselor = await login('helene.vasnier@lycee.fr');
const librarian = await login('josiane.perrot@lycee.fr');
const accountant = await login('michel.daval@lycee.fr');
const itAdmin = await login('frederic.siau@lycee.fr');

await check('notice de suivi créée', () => call('/follow-ups', principal.token, { student_id: studentId, category: 'pedagogie', title: 'Smoke', note: 'Test', visibility: 'staff' }));
await check('récompense créée', () => call('/rewards', principal.token, { student_id: studentId, type: 'Encouragement', reason: 'Smoke' }));
const duty = await call('/surveillances', principal.token, { class_id: classId, date: '2026-12-15', slot: '08:00 - 10:00', room: 'Salle 101' });
results.push('✓ surveillance créée');
await check('surveillance terminée', () => call(`/surveillances/${duty.id}`, principal.token, { status: 'done' }, 'PATCH'));
await check('carnet de correspondance', () => call('/correspondence', principal.token, { student_id: studentId, note: 'Smoke test' }));
await check('réunion parents créée', () => call('/parent-meetings', principal.token, { student_id: studentId, date: '2026-12-20', topic: 'Smoke' }));
await check('dossier médical créé', () => call('/health-records', nurse.token, { student_id: studentId, reason: 'Smoke test', treatment: 'Repos' }));
await check('rendez-vous infirmerie', () => call('/nurse-appointments', student.token, { student_id: studentId, date: '2026-12-18', reason: 'Smoke' }));
await check('entretien orientation', () => call('/orientation-meetings', counselor.token, { student_id: studentId, date: '2026-12-17', topic: 'Smoke', recommendation: 'Test' }));
await check('manuel ajouté', () => call('/textbooks', teacher.token, { title: 'Manuel smoke', subject_id: subjectId }));
const quiz = await call('/quizzes', teacher.token, { title: 'QCM smoke', subject_id: subjectId, class_id: classId, due_date: '2026-12-25', questions: [{ q: '2+2?', options: ['3', '4'], answer: 1 }] });
results.push('✓ QCM créé');
await check('tentative QCM corrigée', () => call(`/quizzes/${quiz.id}/attempt`, student.token, { answers: [1] }));
const survey = await call('/surveys', principal.token, { title: 'Sondage smoke', audience: 'students', deadline: '2026-12-30', questions: ['Avis ?'] });
results.push('✓ sondage créé');
await check('réponse au sondage', () => call(`/surveys/${survey.id}/response`, student.token, { answers: ['Très bien'] }));
const book = await call('/books', librarian.token, { title: 'Livre smoke', copies: 2 });
results.push('✓ livre ajouté');
await check('emprunt enregistré', () => call('/book-loans', librarian.token, { book_id: book.id, user_id: studentId, due_date: '2026-12-30' }));
const fee = await call('/fees', accountant.token, { student_id: studentId, label: 'Smoke', amount: 50, due_date: '2026-12-20' });
results.push('✓ frais créés');
await check('frais réglés', () => call(`/fees/${fee.id}`, accountant.token, { status: 'paid' }, 'PATCH'));
await check('équipement ajouté', () => call('/devices', itAdmin.token, { label: 'PC-SMOKE', kind: 'Ordinateur' }));
const ticket = await call('/tickets', student.token, { subject: 'Smoke ticket', category: 'Informatique' });
results.push('✓ ticket créé');
await check('ticket traité', () => call(`/tickets/${ticket.id}`, itAdmin.token, { status: 'resolved' }, 'PATCH'));
await check('espace de travail créé', () => call('/workspaces', principal.token, { name: 'Club smoke', kind: 'club' }));
await check('préférences enregistrées', () => call('/personalization', student.token, { theme: 'light', accent: '#4f46e5', widgets: ['timeline'] }, 'PUT'));

// Identités personnelles, espaces multiples et permissions
const dual = await login('camille.dual@eduschool.fr');
const dualSpaces = await call('/auth/spaces', dual.token);
results.push(`✓ compte multi-espaces (${dualSpaces.length} espaces : ${dualSpaces.map((s) => s.name).join(', ')})`);
if (dualSpaces.length < 2) throw new Error('Le compte de démo devrait avoir 2 espaces');
const switched = await call(`/auth/switch-tenant/${dualSpaces[1].tenant_id}`, dual.token, {}, 'POST');
results.push(`✓ bascule vers « ${switched.tenant.name} »`);
const schoolSpace = dualSpaces.find((s) => s.type === 'school');
const schoolToken = (await call(`/auth/switch-tenant/${schoolSpace.tenant_id}`, dual.token, {}, 'POST')).token;

const signup = await call('/auth/register', null, {
  first_name: 'Inscription', last_name: 'Smoke', email: `inscription.smoke.${Date.now()}@test.fr`,
  password: 'motdepasse', organization_name: 'École smoke inscription', organization_type: 'school',
});
results.push(`✓ inscription réelle (${signup.user.role} dans ${signup.tenant.name})`);
const myOrg = await call('/organizations', schoolToken, { name: 'Espace perso smoke', type: 'company' });
results.push('✓ création d’un espace depuis mon compte perso');
const member = await call(`/organizations/${myOrg.id}/members`, schoolToken, {
  email: 'membre.smoke@test.fr', first_name: 'Membre', last_name: 'Smoke', role: 'employee',
});
results.push('✓ invitation d’un membre avec permissions');
const members = await call(`/organizations/${myOrg.id}/members`, schoolToken);
const target = members.members.find((m) => m.email === 'membre.smoke@test.fr');
await call(`/organizations/${myOrg.id}/members/${target.membership_id}`, schoolToken, { role: 'company_admin' }, 'PATCH');
results.push('✓ changement de permission (employee → company_admin)');
const memberLogin = await login('membre.smoke@test.fr');
results.push(`✓ connexion du membre invité (${memberLogin.user.role})`);
await call(`/organizations/${myOrg.id}/members/${target.membership_id}`, schoolToken, null, 'DELETE');
results.push('✓ retrait du membre');

console.log(results.join('\n'));
console.log('\n✅ Tous les endpoints testés répondent correctement.');
