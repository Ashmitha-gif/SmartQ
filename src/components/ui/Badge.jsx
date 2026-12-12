import React from 'react';
import { STATUS_CONFIG } from '../../utils/queueUtils';

export function StatusBadge({ status, pulse = true }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.Waiting;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.badgeClass}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${cfg.dotClass} ${
          pulse && status === 'In Consultation' ? 'animate-pulse' : ''
        }`}
      />
      {cfg.label}
    </span>
  );
}

export function InfoPill({ children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 ${className}`}
    >
      {children}
    </span>
  );
}
