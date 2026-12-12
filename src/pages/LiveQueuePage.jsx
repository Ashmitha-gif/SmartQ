import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Clock, Pause, Play, Search } from 'lucide-react';
import { DEPARTMENTS, HOSPITAL_INFO } from '../data/mockData';
import { useQueue } from '../context/QueueContext';
import {
  getDepartmentById,
  getDepartmentCurrentServing,
  getDoctorById,
  getTokenQueueMetrics,
  maskPatientName,
} from '../utils/queueUtils';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/Badge';

export function LiveQueuePage() {
  const [searchParams] = useSearchParams();
  const initialDept = DEPARTMENTS.some((d) => d.id === searchParams.get('dept'))
    ? searchParams.get('dept')
    : 'all';

  const { tokens, myToken, advanceQueueSimulation } = useQueue();
  const [selectedDept, setSelectedDept] = useState(initialDept);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [countdown, setCountdown] = useState(10);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          advanceQueueSimulation();
          return 10;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [autoRefresh, advanceQueueSimulation]);

  const myMetrics = useMemo(
    () => (myToken ? getTokenQueueMetrics(tokens, myToken) : null),
    [tokens, myToken]
  );

  const myProgressPct = useMemo(() => {
    if (!myToken || !myMetrics) return 0;
    if (myToken.status === 'Done') return 100;
    if (myToken.status === 'In Consultation') return 95;
    if (myToken.status === 'Skipped') return 10;
    const total = Math.max(myMetrics.totalActiveInDept, 1);
    return Math.min(90, Math.max(15, Math.round(((total - myMetrics.patientsAhead) / total) * 100)));
  }, [myToken, myMetrics]);

  const filteredTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tokens
      .filter((t) => (selectedDept === 'all' ? true : t.departmentId === selectedDept))
      .filter((t) =>
        statusFilter === 'active'
          ? t.status === 'In Consultation' || t.status === 'Waiting'
          : true
      )
      .filter((t) => (q ? t.tokenNumber.toLowerCase().includes(q) : true))
      .sort((a, b) => {
        const rank = { 'In Consultation': 0, Waiting: 1, Skipped: 2, Done: 3 };
        if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
        return (a.order ?? 0) - (b.order ?? 0);
      });
  }, [tokens, selectedDept, statusFilter, searchQuery]);

  return (
    <div className="animate-fade-up mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Live Queue</h1>
          <p className="mt-1 text-sm text-slate-600">
            Estimated wait: {HOSPITAL_INFO.avgMinutesPerPatient} mins per patient ahead.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
            <Clock className="h-3.5 w-3.5 text-teal-600" />
            {autoRefresh ? `Refresh in ${countdown}s` : 'Paused'}
          </span>
          <button
            type="button"
            onClick={() => setAutoRefresh((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {autoRefresh ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoRefresh ? 'Pause' : 'Resume'}
          </button>
        </div>
      </div>

      {/* Slim Your Token Progress Strip */}
      {myToken && myMetrics && (
        <div className="mt-5 rounded-2xl border border-teal-200 bg-teal-50/70 px-5 py-3.5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="text-sm font-semibold text-slate-800">
              Your Token: <span className="text-teal-700">{myToken.tokenNumber}</span> (
              {myToken.status === 'Waiting'
                ? `Position #${myMetrics.position} · ${myMetrics.estimatedWaitMinutes} mins wait`
                : myToken.status}
              )
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 w-40 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-500"
                  style={{ width: `${myProgressPct}%` }}
                />
              </div>
              <Link to="/my-token" className="text-xs font-semibold text-blue-600 hover:underline">
                Details
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Now Serving Strip */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {DEPARTMENTS.map((dept) => {
          const serving = getDepartmentCurrentServing(tokens, dept.id);
          const isSelected = selectedDept === dept.id;
          return (
            <button
              key={dept.id}
              type="button"
              onClick={() => setSelectedDept(isSelected ? 'all' : dept.id)}
              className={`rounded-xl border p-3.5 text-left transition ${
                isSelected
                  ? 'border-teal-500 bg-teal-50'
                  : 'border-slate-200 bg-slate-50/60 hover:bg-white'
              }`}
            >
              <p className="truncate text-xs font-medium text-slate-500">{dept.name}</p>
              <p className="mt-1 text-xl font-extrabold text-slate-900">
                {serving ? serving.tokenNumber : '—'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Search, Filter & Table */}
      <Card className="mt-6 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search token (e.g. A-105)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>

            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-teal-500"
            >
              <option value="all">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`rounded-lg px-3 py-1.5 ${
                statusFilter === 'active' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-lg px-3 py-1.5 ${
                statusFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              All ({tokens.length})
            </button>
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
                <th className="py-3 pr-4">Est. Wait</th>
                <th className="py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTokens.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                    No matching tokens found.
                  </td>
                </tr>
              ) : (
                filteredTokens.map((token) => {
                  const dept = getDepartmentById(token.departmentId);
                  const doc = getDoctorById(token.doctorId);
                  const metrics = getTokenQueueMetrics(tokens, token);

                  return (
                    <tr key={token.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-extrabold text-slate-900">
                        {token.tokenNumber}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-700">
                        {maskPatientName(token.patientName)}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{dept.name}</td>
                      <td className="py-3 pr-4 text-slate-600">
                        {doc.name} ({doc.roomNumber})
                      </td>
                      <td className="py-3 pr-4 font-semibold text-blue-600">
                        {token.status === 'Waiting'
                          ? `${metrics.estimatedWaitMinutes} mins`
                          : token.status === 'In Consultation'
                          ? 'Now Serving'
                          : '—'}
                      </td>
                      <td className="py-3 text-right">
                        <StatusBadge status={token.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
