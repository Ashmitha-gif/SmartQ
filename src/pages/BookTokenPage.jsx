import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Ticket, X } from 'lucide-react';
import { DEPARTMENTS, DOCTORS, HOSPITAL_INFO, TIME_SLOTS } from '../data/mockData';
import { useQueue } from '../context/QueueContext';
import { getDepartmentById, getDoctorById } from '../utils/queueUtils';
import { Card } from '../components/ui/Card';

export function BookTokenPage() {
  const [searchParams] = useSearchParams();
  const initialDept = DEPARTMENTS.some((d) => d.id === searchParams.get('dept'))
    ? searchParams.get('dept')
    : DEPARTMENTS[0].id;

  const { tokens, bookToken } = useQueue();
  const todayStr = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState(() => {
    const firstDoc = DOCTORS.find((d) => d.departmentId === initialDept) || DOCTORS[0];
    return {
      patientName: '',
      age: '',
      phone: '',
      departmentId: initialDept,
      doctorId: firstDoc.id,
      date: todayStr,
      timeSlot: TIME_SLOTS[1],
      reason: '',
    };
  });

  const [errors, setErrors] = useState({});
  const [bookedResult, setBookedResult] = useState(null);

  const departmentDoctors = useMemo(
    () => DOCTORS.filter((d) => d.departmentId === form.departmentId),
    [form.departmentId]
  );

  const estimatedWait = useMemo(() => {
    const activeAhead = tokens.filter(
      (t) =>
        t.departmentId === form.departmentId &&
        (t.status === 'In Consultation' || t.status === 'Waiting')
    ).length;
    return activeAhead * HOSPITAL_INFO.avgMinutesPerPatient;
  }, [tokens, form.departmentId]);

  const handleDepartmentChange = (deptId) => {
    const firstDoc = DOCTORS.find((d) => d.departmentId === deptId) || DOCTORS[0];
    setForm((prev) => ({ ...prev, departmentId: deptId, doctorId: firstDoc.id }));
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (form.patientName.trim().length < 2) next.patientName = 'Enter patient name.';
    const ageNum = Number(form.age);
    if (!form.age || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
      next.age = 'Enter valid age (1–120).';
    }
    const digits = form.phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) next.phone = 'Enter valid 10-digit phone.';
    if (!form.date) next.date = 'Select a date.';
    if (form.reason.trim().length < 5) next.reason = 'Enter reason (min 5 characters).';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const result = bookToken({ ...form, type: 'Online', setAsMine: true });
    setBookedResult({
      token: result.token,
      metrics: result.metrics,
      department: getDepartmentById(form.departmentId),
      doctor: getDoctorById(form.doctorId),
    });
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500 focus:bg-white';

  return (
    <div className="animate-fade-up mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-slate-900">Book Token</h1>
        <p className="mt-1 text-sm text-slate-600">
          Estimated wait for selected department: <strong className="text-blue-600">{estimatedWait} mins</strong>
        </p>
      </div>

      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Patient Name *</label>
              <input
                type="text"
                value={form.patientName}
                onChange={(e) => handleChange('patientName', e.target.value)}
                placeholder="Full name"
                className={inputClass}
              />
              {errors.patientName && <p className="mt-1 text-xs text-rose-600">{errors.patientName}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Age *</label>
              <input
                type="number"
                min="1"
                max="120"
                value={form.age}
                onChange={(e) => handleChange('age', e.target.value)}
                placeholder="Age"
                className={inputClass}
              />
              {errors.age && <p className="mt-1 text-xs text-rose-600">{errors.age}</p>}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Phone *</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="10-digit phone number"
              className={inputClass}
            />
            {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Department *</label>
              <select
                value={form.departmentId}
                onChange={(e) => handleDepartmentChange(e.target.value)}
                className={inputClass}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Doctor *</label>
              <select
                value={form.doctorId}
                onChange={(e) => handleChange('doctorId', e.target.value)}
                className={inputClass}
              >
                {departmentDoctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} ({doc.roomNumber})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Date *</label>
              <input
                type="date"
                min={todayStr}
                value={form.date}
                onChange={(e) => handleChange('date', e.target.value)}
                className={inputClass}
              />
              {errors.date && <p className="mt-1 text-xs text-rose-600">{errors.date}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Time Slot *</label>
              <select
                value={form.timeSlot}
                onChange={(e) => handleChange('timeSlot', e.target.value)}
                className={inputClass}
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Reason for Visit *</label>
            <textarea
              rows={3}
              value={form.reason}
              onChange={(e) => handleChange('reason', e.target.value)}
              placeholder="Symptoms or checkup reason"
              className={inputClass}
            />
            {errors.reason && <p className="mt-1 text-xs text-rose-600">{errors.reason}</p>}
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            <Ticket className="h-4 w-4" />
            Generate Token
          </button>
        </form>
      </Card>

      {bookedResult && bookedResult.token && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="relative w-full max-w-sm p-6 text-center shadow-xl">
            <button
              type="button"
              onClick={() => setBookedResult(null)}
              aria-label="Close"
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>

            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h2 className="mt-3 text-lg font-bold text-slate-900">Token Booked!</h2>
            <p className="mt-3 text-4xl font-black text-teal-700">{bookedResult.token.tokenNumber}</p>
            <p className="mt-1 text-xs text-slate-600">
              {bookedResult.department.name} · {bookedResult.doctor.name}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-500">Est. Wait</p>
                <p className="mt-0.5 text-base font-bold text-blue-600">
                  {bookedResult.metrics.estimatedWaitMinutes} mins
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-500">Queue Position</p>
                <p className="mt-0.5 text-base font-bold text-slate-900">
                  #{bookedResult.metrics.position}
                </p>
              </div>
            </div>

            <div className="mt-5 flex gap-2.5">
              <Link
                to="/my-token"
                className="flex-1 rounded-xl bg-teal-600 py-2.5 text-xs font-semibold text-white hover:bg-teal-700"
              >
                My Token
              </Link>
              <Link
                to="/live-queue"
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Live Queue
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
