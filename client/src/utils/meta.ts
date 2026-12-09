// Constantes et helpers partagés — gardés hors des composants pour le Fast Refresh.

export function roleLabel(role?: string) {
  const labels: Record<string, string> = {
    super_admin: 'Super administrateur', admin: 'Administrateur', principal: 'Proviseur',
    vice_principal: 'Proviseur adjoint / Censeur', head_teacher: 'Professeur principal',
    teacher: 'Enseignant', supervisor: 'Surveillant / CPE', secretary: 'Secrétaire scolaire',
    counselor: 'Conseiller d’orientation', nurse: 'Infirmière', librarian: 'Bibliothécaire',
    accountant: 'Comptable / Gestionnaire', it_admin: 'Administrateur informatique',
    student: 'Élève', parent: 'Parent', company_admin: 'Responsable entreprise', employee: 'Employé',
  };
  return labels[role || ''] || role || '';
}

type Tone = 'indigo' | 'green' | 'red' | 'amber' | 'blue' | 'slate' | 'purple';

export function gradeTone(v: number): Tone {
  if (v >= 16) return 'green';
  if (v >= 14) return 'blue';
  if (v >= 10) return 'indigo';
  if (v >= 8) return 'amber';
  return 'red';
}

export const attendanceMeta: Record<string, { label: string; tone: Tone }> = {
  present: { label: 'Présent', tone: 'green' },
  absent: { label: 'Absent', tone: 'red' },
  late: { label: 'Retard', tone: 'amber' },
  excused: { label: 'Justifié', tone: 'blue' },
};

export const statusMeta: Record<string, { label: string; tone: Tone }> = {
  todo: { label: 'À faire', tone: 'slate' },
  progress: { label: 'En cours', tone: 'blue' },
  done: { label: 'Terminé', tone: 'green' },
  pending: { label: 'En attente', tone: 'amber' },
  approved: { label: 'Approuvé', tone: 'green' },
  rejected: { label: 'Refusé', tone: 'red' },
  active: { label: 'Actif', tone: 'green' },
  planning: { label: 'Planifié', tone: 'indigo' },
  open: { label: 'Ouvert', tone: 'amber' },
  resolved: { label: 'Résolu', tone: 'green' },
};
