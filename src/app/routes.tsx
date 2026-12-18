import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { AppLayout } from '@/components/layout/AppLayout';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { PageLoader } from '@/components/ui/PageLoader';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';

const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('@/features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/features/auth/pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('@/features/auth/pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);
const DashboardPage = lazy(() =>
  import('@/features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const ApplicationsPage = lazy(() =>
  import('@/features/applications/pages/ApplicationsPage').then((m) => ({ default: m.ApplicationsPage })),
);
const ApplicationDetailPage = lazy(() =>
  import('@/features/applications/pages/ApplicationDetailPage').then((m) => ({
    default: m.ApplicationDetailPage,
  })),
);
const ApplicationFormPage = lazy(() =>
  import('@/features/applications/pages/ApplicationFormPage').then((m) => ({
    default: m.ApplicationFormPage,
  })),
);
const JobMarketPage = lazy(() =>
  import('@/features/job-market/pages/JobMarketPage').then((m) => ({ default: m.JobMarketPage })),
);
const InterviewSetupPage = lazy(() =>
  import('@/features/interview-coach/pages/InterviewSetupPage').then((m) => ({
    default: m.InterviewSetupPage,
  })),
);
const InterviewSessionPage = lazy(() =>
  import('@/features/interview-coach/pages/InterviewSessionPage').then((m) => ({
    default: m.InterviewSessionPage,
  })),
);
const DailyPracticePage = lazy(() =>
  import('@/features/daily-practice/pages/DailyPracticePage').then((m) => ({
    default: m.DailyPracticePage,
  })),
);
const HistoryPage = lazy(() =>
  import('@/features/history/pages/HistoryPage').then((m) => ({ default: m.HistoryPage })),
);
const NotesPage = lazy(() =>
  import('@/features/notes/pages/NotesPage').then((m) => ({ default: m.NotesPage })),
);
const NoteBoardPage = lazy(() =>
  import('@/features/notes/pages/NoteBoardPage').then((m) => ({ default: m.NoteBoardPage })),
);
const ProfilePage = lazy(() =>
  import('@/features/profile/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/applications/new" element={<ApplicationFormPage mode="create" />} />
            <Route path="/applications/:id" element={<ApplicationDetailPage />} />
            <Route path="/applications/:id/edit" element={<ApplicationFormPage mode="edit" />} />
            <Route path="/market" element={<JobMarketPage />} />
            <Route path="/daily-practice" element={<DailyPracticePage />} />
            <Route path="/interview-coach" element={<InterviewSetupPage />} />
            <Route path="/interview-coach/session/:id" element={<InterviewSessionPage />} />
            <Route path="/notes" element={<NotesPage />} />
            <Route path="/notes/:id" element={<NoteBoardPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
