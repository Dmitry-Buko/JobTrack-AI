import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAppSelector } from '@/app/hooks';

import { LogoMark, LogoWordmark } from './Logo';

export function AuthLayout() {
  const status = useAppSelector((state) => state.auth.status);
  const location = useLocation();

  // Авторизованному пользователю не нужны login/register/forgot-password;
  // исключение — /reset-password, где recovery-ссылка открывает временную сессию.
  if (status === 'authenticated' && location.pathname !== '/reset-password') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10">
      <Link to="/login" className="mb-8 flex items-center gap-2.5" aria-label="JobTrack AI — на главную">
        <LogoMark className="size-10 rounded-[11px]" />
        <LogoWordmark className="text-[19px]" />
      </Link>
      <div className="w-full max-w-md">
        <Outlet />
      </div>
    </div>
  );
}
