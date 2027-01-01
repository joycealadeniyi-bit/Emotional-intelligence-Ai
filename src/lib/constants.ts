import type { Role, CaseStatus, Priority } from './types';

export const ROLE_META: Record<Role, { label: string; description: string; badge: string }> = {
  student: { label: 'Student', description: 'Files and tracks result appeals', badge: 'Student' },
  lecturer: { label: 'Course Lecturer', description: 'Verifies course records', badge: 'Lecturer' },
  adviser: { label: 'Level Adviser', description: 'Reviews student academic history', badge: 'Adviser' },
  hod: { label: 'Head of Department', description: 'Departmental approval', badge: 'HOD' },
  dean: { label: 'Faculty Dean', description: 'Faculty sign-off', badge: 'Dean' },
  records: { label: 'Exams & Records', description: 'Registry processing', badge: 'Registry' },
  admin: { label: 'Administrator', description: 'Portal configuration', badge: 'Admin' },
};

export const ISSUE_TYPES = [
  'Missing Score',
  'Grade Discrepancy',
  'Unrecorded CA',
  'Carryover Error',
  'Transcript Error',
  'Other',
];

export const SESSION_TERMS = [
  '2026/2027 - Harmattan',
  '2025/2026 - Rain',
  '2025/2026 - Harmattan',
  '2024/2025 - Rain',
];

export const LEVELS = ['100', '200', '300', '400', '500', '600'];

export const GRADE_SCALE = [
  { grade: 'A', min: 70, max: 100, point: 5 },
  { grade: 'B', min: 60, max: 69, point: 4 },
  { grade: 'C', min: 50, max: 59, point: 3 },
  { grade: 'D', min: 45, max: 49, point: 2 },
  { grade: 'E', min: 40, max: 44, point: 1 },
  { grade: 'F', min: 0, max: 39, point: 0 },
];

export const CLASSIFICATIONS = [
  { min: 4.5, max: 5.0, label: 'First Class Honours', short: 'First Class' },
  { min: 3.5, max: 4.49, label: 'Second Class Honours (Upper)', short: '2:1' },
  { min: 2.4, max: 3.49, label: 'Second Class Honours (Lower)', short: '2:2' },
  { min: 1.5, max: 2.39, label: 'Third Class Honours', short: 'Third Class' },
  { min: 1.0, max: 1.49, label: 'Pass', short: 'Pass' },
  { min: 0, max: 0.99, label: 'Fail', short: 'Fail' },
];

export const STATUS_TONE: Record<CaseStatus, 'info' | 'warning' | 'success' | 'danger'> = {
  'In Review': 'info',
  Returned: 'warning',
  Resolved: 'success',
  Rejected: 'danger',
};

export const PRIORITY_TONE: Record<Priority, 'neutral' | 'info' | 'danger'> = {
  low: 'neutral',
  normal: 'info',
  high: 'danger',
};

export const FACULTIES = [
  'School of Computing & Engineering',
  'School of Communication',
  'Management Sciences',
  'Social Sciences',
  'Science',
  'Arts',
  'Education',
  'Law',
  'School of Agriculture',
  'College of Medicine (LASUCOM)',
];
