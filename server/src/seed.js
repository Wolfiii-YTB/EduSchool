import bcrypt from 'bcryptjs';
import db from './db.js';

const pwd = bcrypt.hashSync('password123', 10);
const today = new Date();
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d); };
const daysAgo = (n) => addDays(-n);
const pick = (arr, i) => arr[i % arr.length];

const tables = [
  'memberships', 'accounts',
  'personalizations', 'applications', 'workspace_members', 'workspaces', 'support_tickets',
  'devices', 'fees', 'book_loans', 'books', 'survey_responses', 'surveys',
  'quiz_attempts', 'quizzes', 'textbooks', 'orientation_meetings', 'nurse_appointments',
  'health_records', 'parent_meetings', 'correspondence_entries', 'surveillance_duties',
  'rewards', 'follow_ups',
  'timesheets', 'leave_requests', 'tasks', 'projects', 'team_members', 'teams',
  'events', 'announcements', 'documents', 'messages', 'reports', 'sanctions',
  'attendance', 'timetable', 'homework_submissions', 'homeworks', 'grades',
  'teachings', 'subjects', 'enrollments', 'classes', 'parent_students', 'users', 'tenants',
];
db.transaction(() => {
  tables.forEach((t) => db.prepare(`DELETE FROM ${t}`).run());

  const insert = (table, obj) => {
    const cols = Object.keys(obj);
    const sql = `INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`;
    return Number(db.prepare(sql).run(...cols.map((c) => obj[c])).lastInsertRowid);
  };

  const schoolId = insert('tenants', {
    name: 'Lycée Jean-Moulin', type: 'school',
    subtitle: 'Établissement scolaire · Académie de Paris',
    logo: '🎓', primary_color: '#4f46e5',
    settings: JSON.stringify({ periods: ['Trimestre 1', 'Trimestre 2', 'Trimestre 3'], classes: 4, students: 12 }),
  });
  const companyId = insert('tenants', {
    name: 'NovaTech Solutions', type: 'company',
    subtitle: 'Espace de travail collaboratif',
    logo: '🚀', primary_color: '#0ea5e9',
    settings: JSON.stringify({ departments: 3, remoteDays: 2 }),
  });

  const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  const user = (tenant, first, last, role, extra = {}) => insert('users', {
    tenant_id: tenant, first_name: first, last_name: last, role,
    email: `${slug(first)}.${slug(last)}@${tenant === schoolId ? 'lycee.fr' : 'novatech.fr'}`,
    password_hash: pwd,
    avatar: `${first[0]}${last[0]}`,
    phone: `06 12 34 56 ${String(10 + Math.floor(Math.random() * 80))}`,
    ...extra,
  });

  // ---- School users ----
  const admin = user(schoolId, 'Claire', 'Moreau', 'admin', { avatar: 'CM' });
  // Tous les types de comptes de l'établissement
  const principal = user(schoolId, 'Martine', 'Dufour', 'principal', { avatar: 'MD', phone: '01 43 55 10 01' });
  const vicePrincipal = user(schoolId, 'Bernard', 'Lemaire', 'vice_principal', { avatar: 'BL', phone: '01 43 55 10 02' });
  const headTeacher = user(schoolId, 'Isabelle', 'Colombo', 'head_teacher', { avatar: 'IC' });
  const supervisor = user(schoolId, 'Patrick', 'Nogaro', 'supervisor', { avatar: 'PN' });
  const secretary = user(schoolId, 'Sylvie', 'Bruel', 'secretary', { avatar: 'SB' });
  const counselor = user(schoolId, 'Hélène', 'Vasnier', 'counselor', { avatar: 'HV' });
  const nurse = user(schoolId, 'Chantal', 'Roy', 'nurse', { avatar: 'CR' });
  const librarian = user(schoolId, 'Josiane', 'Perrot', 'librarian', { avatar: 'JP' });
  const accountant = user(schoolId, 'Michel', 'Daval', 'accountant', { avatar: 'MD' });
  const itAdmin = user(schoolId, 'Frédéric', 'Siau', 'it_admin', { avatar: 'FS' });
  const teachers = [
    user(schoolId, 'Marc', 'Dubois', 'teacher'),      // Maths
    user(schoolId, 'Sophie', 'Bernard', 'teacher'),   // Français
    user(schoolId, 'Karim', 'Benali', 'teacher'),     // Physique
    user(schoolId, 'Julie', 'Petit', 'teacher'),      // Anglais
    user(schoolId, 'Thomas', 'Roux', 'teacher'),      // Histoire
    user(schoolId, 'Nadia', 'Fontaine', 'teacher'),   // SVT
  ];
  const firstNames = ['Léa', 'Hugo', 'Manon', 'Lucas', 'Emma', 'Nathan', 'Chloé', 'Antoine', 'Jade', 'Maxime', 'Inès', 'Raphaël'];
  const lastNames = ['Martin', 'Lefebvre', 'Garcia', 'Roux', 'Fontaine', 'Chevalier', 'François', 'Legrand', 'Garnier', 'Faure', 'Rousseau', 'Vincent'];
  const students = firstNames.map((f, i) => user(schoolId, f, lastNames[i], 'student'));
  const parents = [
    user(schoolId, 'Pascale', 'Martin', 'parent'),
    user(schoolId, 'Didier', 'Lefebvre', 'parent'),
    user(schoolId, 'Nathalie', 'Garcia', 'parent'),
    user(schoolId, 'Olivier', 'Roux', 'parent'),
  ];
  parents.forEach((parentId, i) =>
    insert('parent_students', { parent_id: parentId, student_id: students[i * 2 + 1] })
  );
  // Super admin (can access both workspaces)
  const superAdmin = user(schoolId, 'Super', 'Admin', 'super_admin', { avatar: 'SA' });

  // ---- Company users ----
  const boss = user(companyId, 'Alexandre', 'Lefèvre', 'company_admin', { avatar: 'AL' });
  // Le super administrateur est aussi membre de l'espace entreprise (même identité)
  user(companyId, 'Super', 'Admin', 'company_admin', { avatar: 'SA', email: 'super.admin@lycee.fr' });
  const employees = [
    user(companyId, 'Camille', 'Renard', 'employee'),
    user(companyId, 'Yanis', 'Morel', 'employee'),
    user(companyId, 'Sarah', 'Benoît', 'employee'),
    user(companyId, 'Hugo', 'Marchand', 'employee'),
    user(companyId, 'Lina', 'Barbier', 'employee'),
  ];
  // Une même personne, deux espaces (scolaire + entreprise)
  const dualEmail = 'camille.dual@eduschool.fr';
  const dualSchool = user(schoolId, 'Camille', 'Dual', 'teacher', { avatar: 'CD', email: dualEmail });
  const dualCompany = user(companyId, 'Camille', 'Dual', 'employee', { avatar: 'CD', email: dualEmail });

  // ---- Classes / subjects ----
  const classDefs = [
    ['2nde A', 'Seconde', '2025-2026', 'A-101', headTeacher],
    ['2nde B', 'Seconde', '2025-2026', 'A-102', teachers[0]],
    ['1ère A', 'Première', '2025-2026', 'B-204', vicePrincipal],
    ['Terminale S', 'Terminale', '2025-2026', 'C-301', teachers[3]],
  ];
  const classes = classDefs.map(([name, level, year, room, principal]) =>
    insert('classes', { tenant_id: schoolId, name, level, year, room, principal_id: principal })
  );
  students.forEach((s, i) => insert('enrollments', { class_id: classes[Math.floor(i / 3)], student_id: s }));

  const subjectDefs = [
    ['Mathématiques', 'MATH', '#6366f1'], ['Français', 'FRAN', '#ec4899'],
    ['Physique-Chimie', 'PHY', '#0ea5e9'], ['Anglais', 'ANG', '#14b8a6'],
    ['Histoire-Géo', 'HG', '#f59e0b'], ['SVT', 'SVT', '#22c55e'],
    ['Espagnol', 'ESP', '#ef4444'], ['EPS', 'EPS', '#8b5cf6'], ['Informatique', 'INFO', '#64748b'],
  ];
  const subjects = subjectDefs.map(([name, code, color]) =>
    insert('subjects', { tenant_id: schoolId, name, code, color })
  );
  subjects.forEach((sid, i) => {
    const t = teachers[i % teachers.length];
    classes.forEach((cid) => insert('teachings', { teacher_id: t, subject_id: sid, class_id: cid }));
  });

  // ---- Grades ----
  let g = 0;
  students.forEach((sid) => {
    subjects.slice(0, 7).forEach((subjectId, j) => {
      const base = 8 + ((sid * 7 + j * 5) % 12);
      const count = 2 + ((sid + j) % 2);
      for (let k = 0; k < count; k++) {
        insert('grades', {
          tenant_id: schoolId, student_id: sid, subject_id: subjectId,
          class_id: classes[Math.floor((sid - 1) / 3)], teacher_id: teachers[j % teachers.length],
          value: Math.min(20, Math.max(2, base + ((k * 3 + g) % 5) - 2)),
          coefficient: [1, 2, 3][(j + k) % 3],
          comment: pick(['Bonne progression', 'Travail sérieux', 'À approfondir', 'Excellent', 'Continuez ainsi'], g),
          period: 'Trimestre 1', date: daysAgo(5 + ((g * 3) % 60)),
        });
        g++;
      }
    });
  });

  // ---- Timetable ----
  classes.forEach((cid) => {
    for (let day = 1; day <= 5; day++) {
      for (let slot = 0; slot < 5; slot++) {
        const subjectId = subjects[(day * 2 + slot + cid) % subjects.length];
        const teacherId = teachers[(day + slot + cid) % teachers.length];
        const start = ['08:00',  '09:00', '10:15', '11:15', '14:00'][slot];
        const end   = ['09:00',  '10:00', '11:15', '12:15', '15:00'][slot];
        insert('timetable', { tenant_id: schoolId, class_id: cid, subject_id: subjectId, teacher_id: teacherId,
          day, start_time: start, end_time: end, room: `Salle ${100 + ((day + slot + cid) % 12)}` });
      }
    }
  });

  // ---- Attendance ----
  students.forEach((sid) => {
    for (let d = 1; d <= 30; d++) {
      const date = daysAgo(d);
      const dayOfWeek = new Date(date).getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) continue;
      const n = (sid * 13 + d * 7) % 17;
      const status = n === 0 ? 'absent' : n === 1 ? 'late' : n === 2 ? 'excused' : 'present';
      insert('attendance', { tenant_id: schoolId, student_id: sid,
        class_id: classes[Math.floor((sid - 1) / 3)], date, status,
        reason: status === 'absent' ? 'Absence non justifiée' : status === 'late' ? 'Retard' : '',
        recorded_by: teachers[0] });
    }
  });

  // ---- Sanctions ----
  const sanctionTypes = [['Avertissement', 'simple'], ['Blâme', 'grave'], ['Retard non justifié', 'simple'], ['Exclusion temporaire', 'grave']];
  for (let i = 0; i < 8; i++) {
    const [type, severity] = sanctionTypes[i % sanctionTypes.length];
    insert('sanctions', { tenant_id: schoolId, student_id: students[(i * 3 + 1) % students.length],
      author_id: admin, type, severity, reason: pick(['Comportement inapproprié en classe', 'Retards répétés', 'Travail non fait', 'Trouble à l’ordre'], i),
      date: daysAgo(3 + i * 4) });
  }

  // ---- Reports ----
  students.forEach((sid) => {
    const avg = 9 + ((sid * 5) % 9) + ((sid % 3) / 10);
    insert('reports', { tenant_id: schoolId, student_id: sid, class_id: classes[Math.floor((sid - 1) / 3)],
      period: 'Trimestre 1', average: Math.round(avg * 10) / 10, rank: 1 + ((sid * 3) % 12), total: 12,
      comment: pick(['Très bon trimestre, continuez.', 'Progression régulière.', 'Des efforts à fournir en mathématiques.'], sid) });
  });

  // ---- Homework ----
  const hwTitles = [
    ['Exercices sur les dérivées', 'Faire les exercices 1 à 8 page 142.'],
    ['Dissertation sur le romantisme', 'Rédiger une dissertation de 400 mots.'],
    ['Rapport de TP : circuits électriques', 'Rendre le compte-rendu avec les mesures.'],
    ['Presentation orale sur Londres', 'Préparer un exposé de 5 minutes.'],
    ['Carte de la Première Guerre mondiale', 'Annoter la carte et répondre aux questions.'],
    ['Exercise book chapter 3', 'Complete exercises 12 to 20.'],
    ['Recherche sur la photosynthèse', 'Documenter les étapes et rendre un schéma.'],
    ['Contrôle de mathématiques', 'Réviser les chapitres 4 et 5.'],
    ['Lecture augmentée', 'Lire les pages 30 à 60 et prendre des notes.'],
    ['Projet informatique', 'Créer une page HTML simple.'],
    ['Tableau de fractions', 'Compléter le tableau exercice 7.'],
    ['Poème à réciter', 'Apprendre le poème de Baudelaire.'],
  ];
  const homeworkIds = hwTitles.map(([title, description], i) =>
    insert('homeworks', { tenant_id: schoolId, class_id: classes[i % classes.length],
      subject_id: subjects[i % subjects.length], teacher_id: teachers[i % teachers.length],
      title, description, due_date: addDays(2 + i) })
  );
  // A couple of submissions
  insert('homework_submissions', { homework_id: homeworkIds[0], student_id: students[0], content: 'Exercices terminés', grade: 16 });
  insert('homework_submissions', { homework_id: homeworkIds[1], student_id: students[1], content: 'Dissertation rendue' });

  // ---- Messages ----
  const msgDefs = [
    [teachers[0], students[0], 'Votre progression en maths', 'Bonjour Léa, vos derniers résultats sont très encourageants. Continuez comme ça !'],
    [admin, parents[0], 'Réunion parents-professeurs', 'Bonjour, la réunion du trimestre se tiendra le 14 mars à 18h. Cordialement.'],
    [students[2], teachers[1], 'Question sur le devoir', 'Bonjour Madame, je ne comprends pas la consigne de la dissertation.'],
    [teachers[1], students[2], 'Re: Question sur le devoir', 'Bonjour Manon, il faut vous concentrer sur le thème du romantisme.'],
    [admin, students[5], 'Convocation', 'Veuillez passer au bureau de la vie scolaire.'],
    [teachers[2], parents[1], 'Suivi scolaire', 'Hugo suit régulièrement les cours de physique.'],
    [students[7], teachers[3], 'Absence justifiée', 'Bonjour, voici mon certificat médical.'],
    [boss, employees[0], 'Point projet', 'Camille, peux-tu me faire un point sur le projet Alpha ?'],
    [employees[0], boss, 'Re: Point projet', 'Bien sûr, je vous envoie un compte-rendu cet après-midi.'],
    [boss, employees[2], 'Congés', 'Sarah, votre demande de congés a été approuvée.'],
  ];
  msgDefs.forEach(([sender, recipient, subject, body], i) =>
    insert('messages', { tenant_id: sender === boss || recipient === boss ? companyId : schoolId,
      sender_id: sender, recipient_id: recipient, subject, body,
      read_at: i % 3 === 0 ? null : new Date().toISOString().slice(0, 19).replace('T', ' ') })
  );

  // ---- Documents ----
  const docDefs = [
    [admin, 'Règlement intérieur 2025-2026', 'Administratif', 'Le règlement intérieur de l’établissement.'],
    [teachers[0], 'Cours de dérivation', 'Cours', 'Définition : la dérivée mesure la variation instantanée...'],
    [teachers[1], 'Fiche de lecture : Les Misérables', 'Cours', 'Victor Hugo, 1862. Thèmes : la justice, la pauvreté...'],
    [teachers[2], 'TP Électricité – Corrigé', 'TP', 'Montage série et parallèle, lois d’Ohm...'],
    [students[0], 'Mon exposé sur les planètes', 'Devoir', 'Le système solaire comporte huit planètes...'],
    [boss, 'Charte de télétravail', 'RH', 'Deux jours de télétravail par semaine...'],
    [boss, 'Procédure de congés', 'RH', 'Toute demande doit être soumise 15 jours à l’avance...'],
    [employees[1], 'Compte-rendu sprint 12', 'Projet', 'Objectifs atteints : 8 sur 10...'],
    [employees[3], 'Documentation API', 'Projet', 'Endpoints disponibles et exemples...'],
  ];
  docDefs.forEach(([owner, title, category, content]) =>
    insert('documents', { tenant_id: owner === boss || employees.includes(owner) ? companyId : schoolId,
      owner_id: owner, title, category, content, is_public: category === 'Cours' || category === 'Administratif' ? 1 : 0 })
  );

  // ---- Announcements ----
  insert('announcements', { tenant_id: schoolId, author_id: admin, title: 'Rentrée des classes',
    body: 'La rentrée est fixée au 2 septembre. Accueil des élèves à 8h30 dans la cour principale.', audience: 'all', pinned: 1 });
  insert('announcements', { tenant_id: schoolId, author_id: admin, title: 'Conseil de discipline',
    body: 'Une réunion du conseil de discipline est prévue vendredi à 14h.', audience: 'teachers' });
  insert('announcements', { tenant_id: schoolId, author_id: teachers[0], title: 'Olympiades de mathématiques',
    body: 'Les inscriptions sont ouvertes jusqu’au 20 du mois. Rejoignez l’équipe du lycée !', audience: 'students' });
  insert('announcements', { tenant_id: companyId, author_id: boss, title: 'Réunion générale',
    body: 'Réunion de toute l’équipe jeudi à 10h en salle de conférence.', audience: 'all', pinned: 1 });
  insert('announcements', { tenant_id: companyId, author_id: boss, title: 'Nouvelle politique de congés',
    body: 'Les demandes de congés doivent désormais être saisies dans l’ENT.', audience: 'all' });

  // ---- Events ----
  [['Conseil de classe', daysAgo(2), 'meeting', 'Réunion des conseils de classe'],
   ['Vacances de Toussaint', addDays(12), 'holiday', 'Aucun cours'],
   ['Contrôle continu', addDays(5), 'exam', 'Épreuves de mathématiques et français'],
   ['Journée portes ouvertes', addDays(25), 'event', 'Découverte de l’établissement'],
   ['Réunion équipe NovaTech', addDays(3), 'meeting', 'Point hebdomadaire'],
   ['Sprint review', addDays(9), 'meeting', 'Présentation des avancées'],
  ].forEach(([title, date, type, description], i) =>
    insert('events', { tenant_id: i < 4 ? schoolId : companyId, title, date, type, description }));

  // ---- Enterprise workspaces ----
  const teams = [
    insert('teams', { tenant_id: companyId, name: 'Équipe Produit', description: 'Conception et roadmap produit', manager_id: boss, color: '#6366f1' }),
    insert('teams', { tenant_id: companyId, name: 'Équipe Technique', description: 'Développement et infrastructure', manager_id: employees[1], color: '#0ea5e9' }),
    insert('teams', { tenant_id: companyId, name: 'Équipe Commerciale', description: 'Prospection et clients', manager_id: employees[3], color: '#22c55e' }),
  ];
  employees.forEach((e, i) => insert('team_members', { team_id: teams[i % 3], user_id: e }));
  insert('team_members', { team_id: teams[0], user_id: boss });

  const projects = [
    insert('projects', { tenant_id: companyId, team_id: teams[0], name: 'Plateforme Client 2.0', description: 'Refonte du portail client', status: 'active', progress: 65, due_date: addDays(40), manager_id: boss }),
    insert('projects', { tenant_id: companyId, team_id: teams[1], name: 'Migration infrastructure', description: 'Passage au cloud', status: 'active', progress: 40, due_date: addDays(60), manager_id: employees[1] }),
    insert('projects', { tenant_id: companyId, team_id: teams[2], name: 'Campagne Q4', description: 'Acquisition de nouveaux clients', status: 'active', progress: 80, due_date: addDays(20), manager_id: employees[3] }),
    insert('projects', { tenant_id: companyId, team_id: teams[0], name: 'Application mobile', description: 'Version iOS et Android', status: 'planning', progress: 10, due_date: addDays(90), manager_id: boss }),
  ];
  const taskDefs = [
    ['Finaliser la maquette', 'done', 'high', employees[0]],
    ['Rédiger le cahier des charges', 'done', 'medium', boss],
    ['Intégrer l’API paiement', 'progress', 'high', employees[1]],
    ['Tests utilisateurs', 'todo', 'medium', employees[2]],
    ['Configurer le pipeline CI', 'progress', 'high', employees[1]],
    ['Préparer la présentation client', 'todo', 'low', employees[3]],
    ['Optimiser les requêtes SQL', 'todo', 'medium', employees[4]],
    ['Réviser les tarifs', 'done', 'medium', employees[3]],
  ];
  taskDefs.forEach(([title, status, priority, assigned], i) =>
    insert('tasks', { tenant_id: companyId, project_id: projects[i % projects.length],
      title, status, priority, assigned_to: assigned, due_date: addDays(3 + i * 2) })
  );
  const leaveDefs = [
    [employees[0], 'Congés payés', addDays(7), addDays(12), 'Vacances familiales', 'approved'],
    [employees[2], 'Congés payés', addDays(15), addDays(19), 'Déménagement', 'pending'],
    [employees[3], 'Maladie', daysAgo(5), daysAgo(3), 'Grippe', 'approved'],
    [employees[4], 'Télétravail', addDays(2), addDays(2), 'Travaux à domicile', 'pending'],
    [employees[1], 'Formation', addDays(20), addDays(21), 'Conférence tech', 'approved'],
  ];
  leaveDefs.forEach(([uid, type, start, end, reason, status]) =>
    insert('leave_requests', { tenant_id: companyId, user_id: uid, type, start_date: start,
      end_date: end, reason, status, approved_by: status === 'approved' ? boss : null })
  );
  employees.forEach((uid) => {
    for (let d = 1; d <= 10; d++) {
      insert('timesheets', { tenant_id: companyId, user_id: uid, project_id: projects[(uid + d) % projects.length],
        date: daysAgo(d), hours: 6 + ((uid + d) % 3), note: pick(['Développement', 'Réunion', 'Documentation'], d) });
    }
  });

  // ===================== Modules scolaires avancés =====================
  const followDefs = [
    [0, headTeacher, 'pedagogie', 'Progression régulière', 'Bon trimestre, mais les copies de mathématiques restent perfectibles.', 'parent'],
    [1, supervisor, 'discipline', 'Retards répétés', 'Trois retards constatés cette semaine. Entretien prévu avec la famille.', 'staff'],
    [2, counselor, 'orientation', 'Entretien d’orientation', 'Intéressé par les filières scientifiques. Projet à creuser.', 'parent'],
    [3, nurse, 'sante', 'Suivi infirmerie', 'Consultation pour migraine, repos prévu.', 'staff'],
    [4, headTeacher, 'pedagogie', 'Encouragement', 'Très bonne participation en classe.', 'parent'],
    [5, supervisor, 'social', 'Adaptation', 'Bonne intégration dans la classe depuis la rentrée.', 'staff'],
    [6, counselor, 'orientation', 'Choix des spécialités', 'A lis le dossier de la filière littéraire.', 'all'],
    [7, headTeacher, 'pedagogie', 'Méthodologie', 'Travail à organiser davantage avant les contrôles.', 'parent'],
    [8, nurse, 'sante', 'Vaccination', 'Carnet de vaccination à jour.', 'staff'],
    [9, headTeacher, 'discipline', 'Rappel à l’ordre', 'Téléphone portable confisqué en classe.', 'staff'],
  ];
  followDefs.forEach(([si, author, category, title, note, visibility], i) =>
    insert('follow_ups', { tenant_id: schoolId, student_id: students[si], author_id: author,
      category: category, title: title, note: note,
      visibility: visibility, date: daysAgo(2 + i * 3) })
  );

  [['Encouragement', students[0]], ['Médaille du mérite', students[4]], ['Prix de la progression', students[7]],
   ['Bonne action', students[2]], ['Élève exemplaire', students[9]], ['Remerciement du club', students[5]]]
    .forEach(([type, sid], i) => insert('rewards', { tenant_id: schoolId, student_id: sid,
      author_id: i % 2 ? vicePrincipal : headTeacher, type: type,
      reason: 'Comportement et travail remarquables', date: daysAgo(4 + i * 6) }));

  for (let i = 0; i < 10; i++) {
    const d = new Date(today); d.setDate(d.getDate() + (i % 5) + 1);
    insert('surveillance_duties', { tenant_id: schoolId, class_id: classes[i % classes.length],
      room: `Salle ${110 + i}`, date: iso(d), slot: i % 2 ? '10:15 - 12:15' : '08:00 - 10:00',
      supervisor_id: i % 3 === 0 ? supervisor : teachers[i % teachers.length],
      status: i < 3 ? 'done' : 'planned' });
  }

  students.slice(0, 8).forEach((sid, i) => insert('correspondence_entries', {
    tenant_id: schoolId, student_id: sid, author_id: i % 2 ? supervisor : headTeacher,
    note: pick(['Travail à fournir en mathématiques', 'Félicitations pour votre progression', 'Absence à justifier', 'Réunion de parents à prévoir'], i),
    parent_ack: i % 3 === 0 ? 1 : 0, ack_date: i % 3 === 0 ? daysAgo(i) : null,
    date: daysAgo(i + 1) }));

  students.slice(0, 6).forEach((sid, i) => insert('parent_meetings', {
    tenant_id: schoolId, student_id: sid, teacher_id: teachers[i % teachers.length],
    parent_id: parents[Math.floor(i / 2)], date: addDays(3 + i * 2),
    topic: pick(['Suivi scolaire', 'Orientation', 'Comportement', 'Résultats du trimestre'], i),
    status: i < 2 ? 'done' : 'planned', notes: i < 2 ? 'Échange constructif avec la famille.' : '' }));

  students.slice(0, 5).forEach((sid, i) => insert('health_records', {
    tenant_id: schoolId, student_id: sid, nurse_id: nurse, date: daysAgo(i * 4 + 1),
    reason: pick(['Migraine', 'Entorse légère', 'Rhume', 'Fatigue', 'Consultation de routine'], i),
    treatment: pick(['Repos', 'Pansement', 'Médication légère', 'Renvoi en classe', 'Aucun soin'], i),
    note: 'Dossier suivi par l’infirmerie.' }));

  students.slice(4, 9).forEach((sid, i) => insert('nurse_appointments', {
    tenant_id: schoolId, student_id: sid, date: addDays(i + 1),
    reason: pick(['Contrôle de vue', 'Renouvellement de traitement', 'Consultation', 'Vaccination', 'Suivi allergie'], i),
    status: i === 2 ? 'done' : 'planned' }));

  students.slice(0, 5).forEach((sid, i) => insert('orientation_meetings', {
    tenant_id: schoolId, student_id: sid, counselor_id: counselor, date: daysAgo(i * 7 + 2),
    topic: pick(['Choix d’orientation', 'Projet professionnel', 'Difficultés scolaires', 'Préparation des spécialités', 'Entretien de suivi'], i),
    notes: 'Échange individualisé avec l’élève.',
    recommendation: pick(['Filière scientifique conseillée', 'Filière littéraire conseillée', 'Accompagnement renforcé', 'Stage de découverte conseillé', 'Projet validé'], i),
    status: 'done' }));

  subjectDefs.forEach(([name, code, color], i) => insert('textbooks', {
    tenant_id: schoolId, subject_id: subjects[i], class_id: classes[i % classes.length],
    title: `${name} — Manuel ${i % 2 ? '2de' : '1re'}`, author: pick(['Éditions Duval', 'Larousse', 'Hatier', 'Bordas'], i),
    kind: i % 3 === 0 ? 'Manuel' : i % 3 === 1 ? 'Fiche de révision' : 'Document ressource',
    reference: `${code}-2025-${i + 1}`, content: `Ressource pédagogique pour ${name}.` }));

  const quizQuestions = JSON.stringify([
    { q: 'Quelle est la dérivée de x² ?', options: ['2x', 'x', 'x³', '1'], answer: 0 },
    { q: 'Combien vaut 2 + 2 ?', options: ['3', '4', '5', '6'], answer: 1 },
    { q: 'Quel est le contraire de « augmenter » ?', options: ['Croître', 'Diminuer', 'Monter', 'Grandir'], answer: 1 },
  ]);
  const quizIds = [['QCM de mathématiques', 0, 0], ['QCM de français', 1, 1], ['QCM de physique', 2, 2], ['QCM d’anglais', 3, 3], ['QCM d’histoire', 4, 0]]
    .map(([title, si, ci], i) => insert('quizzes', {
      tenant_id: schoolId, subject_id: subjects[si], class_id: classes[ci],
      teacher_id: teachers[si], title: title,
      description: 'Évaluation rapide à choix multiples.', questions: quizQuestions,
      due_date: addDays(3 + i * 2), status: i === 4 ? 'draft' : 'published' }));
  [0, 1, 2, 4, 6].forEach((si, i) => insert('quiz_attempts', {
    quiz_id: quizIds[i], student_id: students[si], score: [100, 66, 33, 100, 66][i],
    answers: JSON.stringify([0, 1, 1]) }));

  const surveyIds = [['Enquête sur les besoins des élèves', 'students'], ['Sondage sur la vie de la classe', 'all'], ['Formulaire de sortie scolaire', 'parents']]
    .map(([title, audience], i) => insert('surveys', {
      tenant_id: schoolId, author_id: i === 2 ? secretary : principal, title,
      description: 'Votre avis nous aide à améliorer l’établissement.',
      audience, questions: JSON.stringify(['Question 1 : votre avis ?', 'Question 2 : vos suggestions ?']),
      deadline: addDays(10 + i * 3), status: i === 2 ? 'closed' : 'open' }));
  students.slice(0, 6).forEach((sid) => insert('survey_responses', {
    survey_id: surveyIds[0], user_id: sid, answers: JSON.stringify(['Très satisfait', 'Plus de sorties']) }));
  parents.slice(0, 3).forEach((pid) => insert('survey_responses', {
    survey_id: surveyIds[2], user_id: pid, answers: JSON.stringify(['D’accord', 'Rien à signaler']) }));

  const bookIds = [['Le Petit Prince', 'Antoine de Saint-Exupéry', 'Littérature', '978-0156012195'],
   ['Les Misérables', 'Victor Hugo', 'Littérature', '978-2253096137'],
   ['Mathématiques terminale', 'Collectif', 'Sciences', '978-2011298721'],
   ['Atlas géographique', 'Collectif', 'Géographie', '978-2035873211'],
   ['Physique-Chimie 2de', 'Collectif', 'Sciences', '978-2011298738'],
   ['English Grammar', 'John Eastwood', 'Langues', '978-0194313644'],
   ['Histoire du monde', 'Collectif', 'Histoire', '978-2215089876'],
   ['Biologie végétale', 'Collectif', 'Sciences', '978-2225763117'],
   ['Philosophie notions', 'Collectif', 'Philosophie', '978-2200264658'],
   ['Album de la classe', 'Élèves', 'Divers', 'LOCAL-001']]
    .map(([title, author, category, isbn], i) => insert('books', {
      tenant_id: schoolId, title, author, category, isbn,
      copies: 2 + (i % 3), available: i % 4 === 0 ? 0 : 1 + (i % 2) }));
  students.slice(0, 4).forEach((sid, i) => insert('book_loans', {
    tenant_id: schoolId, book_id: bookIds[i + 1], user_id: sid, loan_date: daysAgo(5 + i),
    due_date: addDays(5 - i), status: i === 3 ? 'returned' : 'borrowed',
    return_date: i === 3 ? daysAgo(1) : null }));
  teachers.slice(0, 2).forEach((tid, i) => insert('book_loans', {
    tenant_id: schoolId, book_id: bookIds[4 + i], user_id: tid, loan_date: daysAgo(3), due_date: addDays(11), status: 'borrowed' }));

  students.slice(0, 8).forEach((sid, i) => insert('fees', {
    tenant_id: schoolId, student_id: sid,
    label: i % 2 ? 'Frais de scolarité — trimestre 1' : 'Cantine — mois en cours',
    amount: i % 2 ? 450 : 120, due_date: addDays(i * 2 - 3),
    status: i % 3 === 0 ? 'paid' : 'pending', paid_date: i % 3 === 0 ? daysAgo(4) : null }));

  for (let i = 0; i < 12; i++) insert('devices', {
    tenant_id: schoolId, label: `PC-SALLE-${String(i + 1).padStart(2, '0')}`,
    kind: i % 4 === 0 ? 'Tablette' : 'Ordinateur', assigned_to: i < 4 ? students[i] : null,
    location: `Salle ${100 + (i % 4)}`, status: i === 7 ? 'maintenance' : i < 4 ? 'assigned' : 'available',
    note: i === 7 ? 'Clavier à remplacer' : '' });

  [['Imprimante salle 109 en panne', 'Imprimante', students[1], itAdmin, 'resolved'],
   ['Accès Wi-Fi Randy', 'Réseau', teachers[0], itAdmin, 'progress'],
   ['Problème de connexion ENT', 'Logiciel', parents[0], null, 'open'],
   ['Demande de compte élève', 'Compte', secretary, itAdmin, 'resolved'],
   ['Tableau interactif HS', 'Matériel', teachers[2], null, 'open'],
   ['Mot de passe oublié', 'Compte', parents[2], itAdmin, 'progress']]
    .forEach(([subject, category, author, assigned, status], i) => insert('support_tickets', {
      tenant_id: schoolId, author_id: author, category: category,
      subject: subject, description: 'Signalement via l’espace numérique de travail.',
      status: status, assigned_to: assigned || null,
      created_at: daysAgo(i + 1) + ' 09:00:00' }));

  const workDefs = [
    ['Club Théâtre', 'club', headTeacher, 'Mercredi 15h — Salle des fêtes', '#ec4899'],
    ['Atelier Robotique', 'club', teachers[2], 'Mardi 14h — Laboratoire', '#0ea5e9'],
    ['Journal de la classe', 'projet', teachers[1], 'Jeudi 12h — CDI', '#22c55e'],
    ['Chorale', 'club', librarian, 'Lundi 16h — Auditorium', '#f59e0b'],
    ['Espoir Solidarité', 'projet', counselor, 'Vendredi 14h — Salle 201', '#8b5cf6'],
  ];
  const workspaceIds = workDefs.map(([name, kind, supervisor, schedule, color], i) =>
    insert('workspaces', { tenant_id: schoolId, name, description: 'Espace de travail collaboratif des élèves.',
      kind, supervisor_id: supervisor, schedule, color }));
  students.forEach((sid, i) => insert('workspace_members', { workspace_id: workspaceIds[i % workspaceIds.length], user_id: sid }));

  [['Pronote', '📊', 'Pédagogie'], ['EcoleDirecte', '📚', 'Pédagogie'], ['CDI numérique', '📖', 'Ressources'],
   ['QCM', '✅', 'Évaluation'], ['Cloud', '☁️', 'Ressources'], ['Messagerie', '✉️', 'Communication'],
   ['Emploi du temps', '🗓️', 'Organisation'], ['Bulletins', '📄', 'Suivi'], ['Infirmerie', '🩺', 'Santé'],
   ['Orientation', '🧭', 'Accompagnement'], ['Bibliothèque', '📚', 'Ressources'], ['Cantine', '🍽️', 'Services']]
    .forEach(([name, icon, category], i) => insert('applications', {
      tenant_id: schoolId, name, icon, category, url: '#', enabled: i !== 11 ? 1 : 0 }));

  [principal, vicePrincipal, headTeacher, supervisor, secretary, counselor, nurse, librarian, accountant, itAdmin, students[0], teachers[0]]
    .forEach((uid, i) => insert('personalizations', {
      user_id: uid, theme: i % 5 === 0 ? 'dark' : 'light',
      accent: ['#4f46e5', '#0ea5e9', '#22c55e', '#f59e0b', '#ec4899'][i % 5],
      locale: 'fr', widgets: JSON.stringify(['timeline', 'agenda', 'grades', 'announcements']) }));

  // ===================== Identités personnelles & appartenances =====================
  const allUsers = db.prepare('SELECT * FROM users ORDER BY id').all();
  const accountByEmail = new Map();
  const ownerSeen = new Set();
  allUsers.forEach((u) => {
    let accountId = accountByEmail.get(u.email.toLowerCase());
    if (!accountId) {
      accountId = insert('accounts', {
        email: u.email.toLowerCase(), password_hash: u.password_hash,
        first_name: u.first_name, last_name: u.last_name,
        avatar: u.avatar || `${u.first_name[0]}${u.last_name[0]}`, phone: u.phone || '', status: 'active',
      });
      accountByEmail.set(u.email.toLowerCase(), accountId);
    }
    const ownerRoles = ['principal', 'admin', 'company_admin', 'super_admin'];
    const isOwner = ownerRoles.includes(u.role) && !ownerSeen.has(u.tenant_id) ? 1 : 0;
    if (isOwner) ownerSeen.add(u.tenant_id);
    insert('memberships', { account_id: accountId, tenant_id: u.tenant_id, user_id: u.id,
      role: u.role, is_owner: isOwner, status: 'active' });
  });

  console.log('✅ Base de données initialisée avec des données de démonstration.');
  console.log('   Comptes de démo (mot de passe : password123) :');
  console.log('   - martine.dufour@lycee.fr (proviseur)');
  console.log('   - bernard.lemaire@lycee.fr (censeur)');
  console.log('   - isabelle.colombo@lycee.fr (professeur principal)');
  console.log('   - patrick.nogaro@lycee.fr (surveillant / CPE)');
  console.log('   - sylvie.bruel@lycee.fr (secrétaire)');
  console.log('   - helene.vasnier@lycee.fr (conseiller d’orientation)');
  console.log('   - chantal.roy@lycee.fr (infirmière)');
  console.log('   - josiane.perrot@lycee.fr (bibliothécaire)');
  console.log('   - michel.daval@lycee.fr (comptable)');
  console.log('   - frederic.siau@lycee.fr (administrateur informatique)');
  console.log('   - claire.moreau@lycee.fr (administration)');
  console.log('   - marc.dubois@lycee.fr (professeur)');
  console.log('   - lea.martin@lycee.fr (élève)');
  console.log('   - pascale.martin@lycee.fr (parent)');
  console.log('   - alexandre.lefevre@novatech.fr (entreprise)');
  console.log('   - camille.renard@novatech.fr (employé)');
})();
