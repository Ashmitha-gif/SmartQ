import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Printer, Ticket, Trash2 } from 'lucide-react';
import { HOSPITAL_INFO } from '../data/mockData';
import { useQueue } from '../context/QueueContext';
import { getDepartmentById, getDoctorById, getTokenQueueMetrics } from '../utils/queueUtils';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/Badge';

export function MyTokenPage() {
  const { tokens, myToken, cancelMyToken } = useQueue();
  const [confirmCancel, setConfirmCancel] = useState(false);

  const metrics = useMemo(
    () => (myToken ? getTokenQueueMetrics(tokens, myToken) : null),
    [tokens, myToken]
  );

  const department = useMemo(
    () => (myToken ? getDepartmentById(myToken.departmentId) : null),
    [myToken]
  );

  const doctor = useMemo(
    () => (myToken ? getDoctorById(myToken.doctorId) : null),
    [myToken]
  );

  if (!myToken) {
    return (
      <div className="animate-fade-up mx-auto max-w-lg px-4 py-16">
        <Card className="p-8 text-center">
          <Ticket className="mx-auto h-10 w-10 text-teal-600" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">No Active Token</h1>
          <p className="mt-1 text-sm text-slate-600">Book an OPD token to track your status here.</p>
          <Link
            to="/book-token"
            className="mt-5 inline-block rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Book Token
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="animate-fade-up mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-slate-900">My Token</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-blue-600" />
            Print Token
          </button>

          {!confirmCancel ? (
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-4 w-4" />
              Cancel Token
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs">
              <span className="font-semibold text-rose-700">Cancel?</span>
              <button
                type="button"
                onClick={() => {
                  cancelMyToken();
                  setConfirmCancel(false);
                }}
                className="rounded-lg bg-rose-600 px-2 py-1 font-bold text-white"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="rounded-lg bg-white px-2 py-1 font-semibold text-slate-700"
              >
                No
              </button>
            </div>
          )}
        </div>
      </div>

      <Card className="print-only-card overflow-hidden">
        <div className="bg-gradient-to-r from-teal-600 to-blue-600 px-6 py-5 text-white">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-100">
                {HOSPITAL_INFO.name}
              </p>
              <p className="mt-1 text-4xl font-black">{myToken.tokenNumber}</p>
            </div>
            <StatusBadge status={myToken.status} />
          </div>
        </div>

        <div className="p-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Live Position</p>
              <p className="mt-0.5 text-lg font-bold text-teal-700">
                {myToken.status === 'Waiting' ? `#${metrics.position}` : myToken.status}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Estimated Wait</p>
              <p className="mt-0.5 text-lg font-bold text-blue-600">
                {myToken.status === 'Waiting' ? `${metrics.estimatedWaitMinutes} mins` : '0 mins'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">Room</p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">{doctor.roomNumber}</p>
            </div>
          </div>

          <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Patient</dt>
              <dd className="font-semibold text-slate-900">
                {myToken.patientName} ({myToken.age} yrs)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Doctor</dt>
              <dd className="font-semibold text-slate-900">{doctor.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Department</dt>
              <dd className="font-semibold text-slate-900">{department.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Slot</dt>
              <dd className="font-semibold text-slate-900">
                {myToken.date} · {myToken.timeSlot}
              </dd>
            </div>
          </dl>
        </div>
      </Card>
    </div>
  );
}
