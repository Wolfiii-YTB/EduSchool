export type Role =
  | 'super_admin' | 'admin' | 'principal' | 'vice_principal' | 'head_teacher'
  | 'teacher' | 'supervisor' | 'secretary' | 'counselor' | 'nurse' | 'librarian'
  | 'accountant' | 'it_admin' | 'student' | 'parent' | 'company_admin' | 'employee';

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: Role;
  avatar?: string;
  phone?: string;
  status?: string;
  class_name?: string;
  class_id?: number;
  subjects?: string;
  tenant_id?: number;
}

export interface Space {
  membership_id: number;
  tenant_id: number;
  user_id: number;
  role: Role | string;
  is_owner: number;
  name: string;
  type: 'school' | 'company';
  subtitle: string;
  logo: string;
  primary_color: string;
  members?: number;
  current?: boolean;
  can_manage?: boolean;
}

export interface Tenant {
  id: number;
  name: string;
  type: 'school' | 'company';
  subtitle: string;
  logo: string;
  primary_color: string;
  settings: Record<string, unknown>;
}

export interface Overview {
  announcements?: any[];
  events?: any[];
  average?: number;
  grades?: any[];
  pendingHomework?: number;
  absences?: number;
  lates?: number;
  today?: any[];
  classes?: number;
  students?: number;
  teachers?: number;
  homeworks?: number;
  recentHomework?: any[];
  sanctions?: number;
  recentUsers?: any[];
  tasks?: number;
  doneTasks?: number;
  pendingLeave?: number;
  hours?: number;
  myTasks?: any[];
  myProjects?: any[];
  projects?: number;
  progress?: number;
  leaveRequests?: any[];
  employees?: number;
  alerts?: Record<string, number>;
  myClass?: any;
  myDuties?: any[];
  upcoming?: any[];
  appointments?: any[];
  recentLoans?: any[];
  recentFees?: any[];
  recentTickets?: any[];
}
