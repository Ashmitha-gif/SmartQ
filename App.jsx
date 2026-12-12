import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueueProvider, useQueue } from './context/QueueContext';
import { Layout } from './components/layout/Layout';

const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const BookTokenPage = lazy(() =>
  import('./pages/BookTokenPage').then((m) => ({ default: m.BookTokenPage }))
);
const LiveQueuePage = lazy(() =>
  import('./pages/LiveQueuePage').then((m) => ({ default: m.LiveQueuePage }))
);
const MyTokenPage = lazy(() =>
  import('./pages/MyTokenPage').then((m) => ({ default: m.MyTokenPage }))
);
const DoctorDashboardPage = lazy(() =>
  import('./pages/DoctorDashboardPage').then((m) => ({ default: m.DoctorDashboardPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
}

function AppRoutes() {
  const { user } = useQueue();

  const fallback = (
    <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
      Loading...
    </div>
  );

  if (!user) {
    return (
      <Suspense fallback={fallback}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <Layout>
      <Suspense fallback={fallback}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/book-token" element={<BookTokenPage />} />
          <Route path="/live-queue" element={<LiveQueuePage />} />
          <Route path="/my-token" element={<MyTokenPage />} />
          <Route path="/doctor-dashboard" element={<DoctorDashboardPage />} />
          <Route path="/admin-dashboard" element={<AdminDashboardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export default function App() {
  return (
    <QueueProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppRoutes />
      </BrowserRouter>
    </QueueProvider>
  );
}
