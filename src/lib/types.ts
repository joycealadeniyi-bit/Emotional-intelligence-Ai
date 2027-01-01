export type Role = 'student' | 'lecturer' | 'adviser' | 'hod' | 'dean' | 'records' | 'admin';

export type CaseStatus = 'In Review' | 'Returned' | 'Resolved' | 'Rejected';

export type Priority = 'low' | 'normal' | 'high';

export interface Profile {
  id: string;
  auth_id: string | null;
  email: string;
  full_name: string;
  role: Role;
  matric_no: string | null;
  faculty: string | null;
  department: string | null;
  level: string | null;
  staff_title: string | null;
  phone: string | null;
  active: boolean;
  created_at: string;
}

export interface Stage {
  id: number;
  position: number;
  key: Role;
  label: string;
  description: string;
  sla_share: number;
}

export interface Settings {
  sla_hours?: number;
  escalation_email?: string;
  support_email?: string;
  support_phone?: string;
  portal_name?: string;
  session_current?: string;
  [key: string]: unknown;
}

export interface Course {
  id: number;
  code: string;
  title: string;
  units: number;
  department: string | null;
  level: string | null;
  lecturer_name: string | null;
}

export interface Department {
  id: number;
  faculty: string;
  name: string;
}

export interface CaseRecord {
  id: number;
  case_ref: string;
  student_id: string;
  owner_email: string;
  matric_no: string;
  student_name: string;
  faculty: string | null;
  department: string | null;
  level: string | null;
  course_code: string;
  course_title: string | null;
  session_term: string;
  issue_type: string;
  details: string;
  status: CaseStatus;
  stage_index: number;
  priority: Priority;
  escalated: boolean;
  evidence_path: string | null;
  evidence_name: string | null;
  evidence_type: string | null;
  resolution: string | null;
  sla_deadline: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface CaseEvent {
  id: number;
  case_id: number;
  actor_id: string | null;
  actor_name: string | null;
  actor_role: string | null;
  action: string;
  from_stage: string | null;
  to_stage: string | null;
  note: string | null;
  visibility: 'public' | 'internal';
  created_at: string;
}

export interface ResultRow {
  id: number;
  student_id: string | null;
  matric_no: string;
  course_code: string;
  course_title: string | null;
  units: number;
  score: number;
  grade: string;
  point: number;
  session: string;
  semester: string;
}

export interface AuditEntry {
  id: number;
  seq: number;
  actor_email: string;
  actor_role: string;
  action: string;
  target_ref: string;
  meta: Record<string, unknown> | null;
  prev_hash: string;
  hash: string;
  payload: string;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  user_id: string;
  title: string;
  body: string;
  case_ref: string | null;
  read: boolean;
  created_at: string;
}

export interface PublicMetrics {
  total: number;
  resolved: number;
  open: number;
  overdue: number;
  resolutionRate: number;
  onTimeRate: number | null;
  medianTurnaroundHours: number;
  courses: number;
}

export interface TrackedCase {
  case_ref: string;
  course_code: string;
  course_title: string | null;
  session_term: string;
  issue_type: string;
  status: CaseStatus;
  department: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  sla_deadline: string;
  resolution: string | null;
  stage_label: string;
  timeline: { label: string; description: string; state: string; at: string | null }[];
  updates: { action: string; stage: string | null; note: string | null; at: string }[];
}

export interface AnalyticsData {
  totals: {
    total: number;
    open: number;
    resolved: number;
    rejected: number;
    returned: number;
    overdue: number;
    escalated: number;
    resolutionRate: number;
    onTimeRate: number | null;
    avgTurnaroundHours: number;
    medianTurnaroundHours: number;
  };
  byDepartment: { label: string; count: number }[];
  byIssueType: { label: string; count: number }[];
  byCourse: { label: string; count: number }[];
  byStatus: { label: string; count: number }[];
  openByStage: { label: string; count: number }[];
  stagePerformance: {
    label: string;
    role: string;
    cases: number;
    avgHours: number;
    medianHours: number;
  }[];
  trend: { label: string; created: number; resolved: number }[];
}
