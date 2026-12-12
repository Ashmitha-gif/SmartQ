import React from 'react';
import { HOSPITAL_INFO } from '../../data/mockData';

export function Footer() {
  return (
    <footer className="no-print border-t border-slate-200 bg-slate-50 text-slate-600">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs sm:flex-row sm:px-6 lg:px-8">
        <p className="font-medium text-slate-700">
          SmartQ · {HOSPITAL_INFO.name} — {HOSPITAL_INFO.hours}
        </p>
        <p className="text-slate-500">
          {HOSPITAL_INFO.phone} · {HOSPITAL_INFO.email}
        </p>
      </div>
    </footer>
  );
}
