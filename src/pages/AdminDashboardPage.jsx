import React, { useMemo, useState } from 'react';
import { Activity, CheckCircle2, Clock, RotateCcw, Search, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DEPARTMENTS, DOCTORS, TIME_SLOTS } from '../data/mockData';
import { useQueue } from '../context/QueueContext';
import { getDepartmentById, getDoctorById } from '../utils/queueUtils';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/Badge';

export function AdminDashboardPage() {
  const { tokens, stats, bookToken, resetDemoQueue } = useQueue();
  const [searchTerm, setSearchTerm] = useState('');
  const [walkInSuccess, setWalkInSuccess] = useState('');
  const [walkInError, setWalkInError] = useState('');

  const [walkIn, setWalkIn] = useState({
    patientName: '',
    age: '',
    phone: '',
    departmentId: DEPARTMENTS[0].id,
    doctorId: DOCTORS[0].id,
  });

  const availableDoctors = useMemo(
    () => DOCTORS.filter((d) => d.departmentId === walkIn.departmentId),
    [walkIn.departmentId]
  );

  const deptChartData = useMemo(() => {
    return DEPARTMENTS.map((dept) => {
      const deptTokens = tokens.filter((t) => t.departmentId === dept.id);
      return {
        name: dept.name.split(' ')[0],
        Active: deptTokens.filter(
          (t) => t.status === 'Waiting' || t.status === 'In Consultation'
        ).length,
        Completed: deptTokens.filter((t) => t.status === 'Done').length,
      };
    });
  }, [tokens]);

  const filteredTokens = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return tokens
      .filter((t) =>
        q
          ? t.tokenNumber.toLowerCase().includes(q) || t.patientName.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => (b.order ?? 0) - (a.order ?? 0));
  }, [tokens, searchTerm]);

  const handleAddWalkIn = (e) => {
    e.preventDefault();
    setWalkInError('');
    setWalkInSuccess('');

    if (!walkIn.patientName.trim() || !walkIn.age || !walkIn.phone.trim()) {
      setWalkInError('Enter name, age, and phone.');
      return;
    }

    const result = bookToken({
      ...walkIn,
      date: new Date().toISOString().split('T')[0],
      timeSlot: TIME_SLOTS[0],
      reason: 'Walk-in OPD consultation',
      type: 'Walk-in',
      setAsMine: false,
    });

    setWalkInSuccess(`Issued ${result.token.tokenNumber} for ${result.token.patientName}.`);
    setWalkIn((p) => ({ ...p, patientName: '', age: '', phone: '' }));
  };

  return (
    <div className="animate-fade-up mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-3xl font-extrabold text-slate-900">Admin &amp; Reception</h1>
        <button
          type="button"
          onClick={() => {
            resetDemoQueue();
            setWalkInSuccess('');
          }}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Queue
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Tokens Today"
          value={stats.totalToday}
          icon={Activity}
          iconBg="bg-teal-50 text-teal-600"
        />
        <StatCard
          label="In Queue"
          value={stats.activeInQueue}
          icon={Users}
          iconBg="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Completed"
          value={stats.completedCount}
          icon={CheckCircle2}
          iconBg="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Average Wait"
          value={`${stats.avgWait} mins`}
          icon={Clock}
          iconBg="bg-amber-50 text-amber-600"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">Tokens by Department</h2>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="Active" fill="#0D9488" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Completed" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="bg-slate-50/60 p-5 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">Add Walk-in Patient</h2>
          <form onSubmit={handleAddWalkIn} className="mt-4 space-y-3">
            <input
              type="text"
              placeholder="Patient Name"
              value={walkIn.patientName}
              onChange={(e) => setWalkIn((p) => ({ ...p, patientName: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-500"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                placeholder="Age"
                value={walkIn.age}
                onChange={(e) => setWalkIn((p) => ({ ...p, age: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-500"
              />
              <input
                type="tel"
                placeholder="Phone"
                value={walkIn.phone}
                onChange={(e) => setWalkIn((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={walkIn.departmentId}
                onChange={(e) => {
                  const deptId = e.target.value;
                  const doc = DOCTORS.find((d) => d.departmentId === deptId) || DOCTORS[0];
                  setWalkIn((p) => ({ ...p, departmentId: deptId, doctorId: doc.id }));
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                value={walkIn.doctorId}
                onChange={(e) => setWalkIn((p) => ({ ...p, doctorId: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
              >
                {availableDoctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name}
                  </option>
                ))}
              </select>
            </div>

            {walkInError && <p className="text-xs text-rose-600">{walkInError}</p>}
            {walkInSuccess && <p className="text-xs font-semibold text-emerald-700">{walkInSuccess}</p>}

            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Issue Walk-in Token
            </button>
          </form>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-base font-bold text-slate-900">All Tokens ({filteredTokens.length})</h2>
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search token or patient..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-teal-500 focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <th className="py-3 pr-4">Token</th>
                <th className="py-3 pr-4">Patient</th>
                <th className="py-3 pr-4">Department</th>
                <th className="py-3 pr-4">Doctor</th>
                <th className="py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTokens.map((tok) => (
                <tr key={tok.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 font-extrabold text-slate-900">{tok.tokenNumber}</td>
                  <td className="py-3 pr-4 font-medium text-slate-800">{tok.patientName}</td>
                  <td className="py-3 pr-4 text-slate-600">
                    {getDepartmentById(tok.departmentId).name}
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{getDoctorById(tok.doctorId).name}</td>
                  <td className="py-3 text-right">
                    <StatusBadge status={tok.status} />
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
