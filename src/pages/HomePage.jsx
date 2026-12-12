import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  CalendarCheck,
  Clock,
  Layers,
  Radio,
  Stethoscope,
  Ticket,
  Users,
} from 'lucide-react';
import { DEPARTMENTS, HOSPITAL_INFO } from '../data/mockData';
import { useQueue } from '../context/QueueContext';
import { getDepartmentCurrentServing } from '../utils/queueUtils';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { DepartmentIcon } from '../components/ui/DepartmentIcon';

const STEPS = [
  {
    step: '1',
    title: 'Book Token',
    description: 'Select your department, doctor, and preferred time slot online.',
    icon: CalendarCheck,
  },
  {
    step: '2',
    title: 'Track Live Queue',
    description: 'Monitor live token numbers and accurate 10-minute wait estimates.',
    icon: Radio,
  },
  {
    step: '3',
    title: 'Get Notified',
    description: 'See your queue position and walk in right when your turn arrives.',
    icon: BellRing,
  },
];

export function HomePage() {
  const { tokens, stats } = useQueue();

  return (
    <div className="animate-fade-up">
      {/* Simple Hero */}
      <section className="border-b border-slate-100 bg-gradient-to-b from-teal-50/50 to-white py-14 sm:py-18">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
            {HOSPITAL_INFO.name}
          </p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Smart Hospital Queue &amp; Token System
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            {HOSPITAL_INFO.tagline}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/book-token"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700"
            >
              <Ticket className="h-4 w-4" />
              Book Token
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/live-queue"
              className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-6 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              <Radio className="h-4 w-4" />
              Live Queue
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Patients in Queue Today"
            value={stats.activeInQueue}
            icon={Users}
            iconBg="bg-teal-50 text-teal-600"
          />
          <StatCard
            label="Average Wait Time"
            value={`${stats.avgWait} mins`}
            icon={Clock}
            iconBg="bg-blue-50 text-blue-600"
          />
          <StatCard
            label="Doctors Available"
            value={`${stats.availableDoctors}/${stats.totalDoctors}`}
            icon={Stethoscope}
            iconBg="bg-emerald-50 text-emerald-600"
          />
          <StatCard
            label="Departments"
            value={stats.totalDepartments}
            icon={Layers}
            iconBg="bg-indigo-50 text-indigo-600"
          />
        </div>
      </section>

      {/* Departments */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-slate-900">Departments</h2>
        <p className="mt-1 text-sm text-slate-600">Select a department to book a token or check its queue.</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DEPARTMENTS.map((dept) => {
            const serving = getDepartmentCurrentServing(tokens, dept.id);
            const waitingCount = tokens.filter(
              (t) => t.departmentId === dept.id && t.status === 'Waiting'
            ).length;

            return (
              <Card key={dept.id} className="flex flex-col justify-between p-5 hover:border-teal-200">
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${dept.accentBg} ${dept.accentText}`}
                    >
                      <DepartmentIcon name={dept.icon} className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-semibold text-slate-500">
                      Serving: <strong className="text-slate-900">{serving ? serving.tokenNumber : 'Ready'}</strong>
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-slate-900">{dept.name}</h3>
                  <p className="mt-1 text-xs text-slate-600">{dept.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs font-medium text-slate-500">{waitingCount} waiting</span>
                  <div className="flex gap-2">
                    <Link
                      to={`/live-queue?dept=${dept.id}`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Queue
                    </Link>
                    <Link
                      to={`/book-token?dept=${dept.id}`}
                      className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      Book
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-bold text-slate-900">How It Works</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ step, title, description, icon: Icon }) => (
            <Card key={step} className="bg-slate-50/60 p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-sm font-bold text-teal-700">Step {step}</span>
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-600">{description}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
