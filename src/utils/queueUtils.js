import { DEPARTMENTS, DOCTORS, HOSPITAL_INFO } from '../data/mockData.js';

export const STATUS_CONFIG = {
  'In Consultation': {
    label: 'In Consultation',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  Waiting: {
    label: 'Waiting',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  Done: {
    label: 'Done',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
  },
  Skipped: {
    label: 'Skipped',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
};

export function maskPatientName(name) {
  if (!name || typeof name !== 'string') return '***';
  const trimmed = name.trim();
  if (!trimmed) return '***';
  return `${trimmed.charAt(0).toUpperCase()}***`;
}

export function getDepartmentById(departmentId) {
  return DEPARTMENTS.find((d) => d.id === departmentId) || DEPARTMENTS[0];
}

export function getDoctorById(doctorId) {
  return DOCTORS.find((doc) => doc.id === doctorId) || DOCTORS[0];
}

export function generateNextTokenNumber(tokens, departmentId) {
  const dept = getDepartmentById(departmentId);
  const prefix = dept.code;
  const deptNumbers = tokens
    .filter((t) => t.departmentId === departmentId && t.tokenNumber.startsWith(`${prefix}-`))
    .map((t) => parseInt(t.tokenNumber.split('-')[1], 10))
    .filter((n) => !Number.isNaN(n));

  const maxNum = deptNumbers.length > 0 ? Math.max(...deptNumbers) : 100;
  return `${prefix}-${maxNum + 1}`;
}

/**
 * Returns { position, patientsAhead, estimatedWaitMinutes, totalActiveInDept }
 * Position 1 = currently In Consultation or next up.
 * Each active patient ahead adds 10 minutes of estimated wait time.
 */
export function getTokenQueueMetrics(tokens, targetToken) {
  if (!targetToken) {
    return { position: 0, patientsAhead: 0, estimatedWaitMinutes: 0, totalActiveInDept: 0 };
  }

  const deptActiveTokens = tokens
    .filter(
      (t) =>
        t.departmentId === targetToken.departmentId &&
        (t.status === 'In Consultation' || t.status === 'Waiting')
    )
    .sort((a, b) => {
      if (a.status === 'In Consultation' && b.status !== 'In Consultation') return -1;
      if (b.status === 'In Consultation' && a.status !== 'In Consultation') return 1;
      return (a.order ?? 0) - (b.order ?? 0);
    });

  if (targetToken.status === 'Done' || targetToken.status === 'Skipped') {
    return {
      position: 0,
      patientsAhead: 0,
      estimatedWaitMinutes: 0,
      totalActiveInDept: deptActiveTokens.length,
    };
  }

  const index = deptActiveTokens.findIndex((t) => t.id === targetToken.id);
  const patientsAhead = index >= 0 ? index : deptActiveTokens.length;
  const position = patientsAhead + 1;
  const estimatedWaitMinutes = patientsAhead * HOSPITAL_INFO.avgMinutesPerPatient;

  return {
    position,
    patientsAhead,
    estimatedWaitMinutes,
    totalActiveInDept: deptActiveTokens.length,
  };
}

export function getDepartmentCurrentServing(tokens, departmentId) {
  return (
    tokens.find((t) => t.departmentId === departmentId && t.status === 'In Consultation') || null
  );
}

export function formatTimeNow() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
