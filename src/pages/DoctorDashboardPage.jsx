import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  PlayCircle,
  RotateCcw,
  SkipForward,
  UserCheck,
  Users,
} from 'lucide-react';
import { DOCTORS } from '../data/mockData';
import { useQueue } from '../context/QueueContext';
import { getDepartmentById, getDoctorById } from '../utils/queueUtils';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/Badge';

export function DoctorDashboardPage() {
  const {
    tokens,
    callNextForDoctor,
    markDoctorPatientDone,
    skipDoctorPatient,
    recallSkippedPatient,
  } = useQueue();

  const [selectedDoctorId, setSelectedDoctorId] = useState(DOCTORS[0].id);

  const doctor = useMemo(() => getDoctorById(selectedDoctorId), [selectedDoctorId]);
  const department = useMemo(
    () => getDepartmentById(doctor.departmentId),
    [doctor.departmentId]
  );

  const doctorTokens = useMemo(() => {
    const rank = { 'In Consultation': 0, Waiting: 1, Skipped: 2, Done: 3 };
    return tokens
      .filter((t) => t.doctorId === selectedDoctorId)
      .sort((a, b) => {
        if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
        return (a.order ?? 0) - (b.order ?? 0);
      });
  }, [tokens, selectedDoctorId]);

  const currentPatient = useMemo(
    () => doctorTokens.find((t) => t.status === 'In Consultation') || null,
    [doctorTokens]
  );

  const nextWaitingPatient = useMemo(
    () => doctorTokens.find((t) => t.status === 'Waiting') || null,
    [doctorTokens]
  );

  const seenToday = useMemo(
    () => doctorTokens.filter((t) => t.status === 'Done').length,
    [doctorTokens]
  );

  const remaining = useMemo(
    () =>
      doctorTokens.filter((t) => t.status === 'Waiting' || t.status === 'In Consultation')
        .length,
    [doctorTokens]
  );

  return (
    <div className="animate-fade-up mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">{doctor.name}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {department.name} · {doctor.roomNumber}
          </p>
        </div>

        <select
          value={selectedDoctorId}
          onChange={(e) => setSelectedDoctorId(e.target.value)}
          aria-label="Select Doctor"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500"
        >
          {DOCTORS.map((doc) => (
            <option key={doc.id} value={doc.id}>
              {doc.name} ({getDepartmentById(doc.departmentId).name})
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Patients Seen Today"
          value={seenToday}
          icon={UserCheck}
          iconBg="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Remaining Patients"
          value={remaining}
          icon={Users}
          iconBg="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Now Serving"
          value={currentPatient ? currentPatient.tokenNumber : 'Idle'}
          icon={ClipboardList}
          iconBg="bg-teal-50 text-teal-600"
        />
      </div>

      {/* Queue Controls */}
      <Card className="mt-6 border-teal-200 bg-teal-50/40 p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            {currentPatient ? (
              <p className="text-base font-bold text-slate-900">
                Current: {currentPatient.tokenNumber} — {currentPatient.patientName} (
                {currentPatient.reason})
              </p>
            ) : (
              <p className="text-sm font-semibold text-slate-700">
                {nextWaitingPatient
                  ? `Next waiting: ${nextWaitingPatient.tokenNumber} (${nextWaitingPatient.patientName})`
                  : 'No patients waiting.'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!nextWaitingPatient && !currentPatient}
              onClick={() => callNextForDoctor(selectedDoctorId)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              <PlayCircle className="h-4 w-4" />
              Call Next Patient
            </button>
            <button
              type="button"
              disabled={!currentPatient}
              onClick={() => currentPatient && markDoctorPatientDone(currentPatient.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Mark as Done
            </button>
            <button
              type="button"
              disabled={!currentPatient && !nextWaitingPatient}
              onClick={() => {
                const target = currentPatient || nextWaitingPatient;
                if (target) skipDoctorPatient(target.id);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
            >
              <SkipForward className="h-4 w-4" />
              Skip Patient
            </button>
          </div>
        </div>
      </Card>

      {/* Queue List */}
      <Card className="mt-6 p-5">
        <h2 className="text-base font-bold text-slate-900">Patient Queue ({doctorTokens.length})</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <th className="py-3 pr-4">Token</th>
                <th className="py-3 pr-4">Patient</th>
                <th className="py-3 pr-4">Reason</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {doctorTokens.map((tok) => (
                <tr key={tok.id}>
                  <td className="py-3 pr-4 font-extrabold text-slate-900">{tok.tokenNumber}</td>
                  <td className="py-3 pr-4 font-medium text-slate-800">
                    {tok.patientName} ({tok.age}y)
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{tok.reason}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={tok.status} />
                  </td>
                  <td className="py-3 text-right">
                    {tok.status === 'Skipped' && (
                      <button
                        type="button"
                        onClick={() => recallSkippedPatient(tok.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Recall
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
