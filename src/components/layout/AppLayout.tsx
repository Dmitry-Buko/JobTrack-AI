import { Bell, LogOut, Search, User } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useMatch, useNavigate } from 'react-router-dom';

import { useAppSelector } from '@/app/hooks';
import { useGetApplicationsQuery } from '@/features/applications/api/applicationsApi';
import { signOut } from '@/features/auth/lib/authService';
import { getUpcomingEvents } from '@/features/dashboard/stats';
import { cn, isOverdue } from '@/lib/utils';

import { LogoMark, LogoWordmark } from './Logo';
import { MobileMenu } from './MobileMenu';
import { Sidebar } from './Sidebar';
import { ThemeToggle } from './ThemeToggle';

export function AppLayout() {
  const navigate = useNavigate();
  const isFullBleedBoard = Boolean(useMatch('/notes/:id'));
  const email = useAppSelector((state) => state.auth.user?.email ?? null);
  const { data: applications = [] } = useGetApplicationsQuery();
  const [searchQuery, setSearchQuery] = useState('');

  const overdueCount = applications.filter((item) => isOverdue(item.next_action_at)).length;
  const upcomingCount = getUpcomingEvents(applications).length;
  const hasNotifications = overdueCount > 0 || upcomingCount > 0;
  const avatarInitial = email?.trim()?.[0]?.toUpperCase() ?? null;

  const handleGlobalSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/applications?q=${encodeURIComponent(trimmed)}` : '/applications');
  };

  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="lg:pl-[264px]">
        {/* Мобильная шапка */}
        <header
          className={cn(
            'sticky top-0 z-20 flex items-center justify-between gap-2 px-4 py-2.5 lg:hidden',
            'border-b border-separator/70 bg-surface/75 backdrop-blur-xl',
          )}
          style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top))' }}
        >
          <div className="flex items-center gap-2">
            <MobileMenu />
            <LogoMark className="size-8 rounded-[9px]" />
            <LogoWordmark />
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link
              to="/profile"
              aria-label="Профиль"
              title={email ?? 'Профиль'}
              className="flex size-9 items-center justify-center rounded-full bg-surface-muted/80 text-[13px] font-semibold text-text transition hover:bg-surface-muted"
            >
              {avatarInitial ?? <User className="size-[18px]" strokeWidth={1.75} aria-hidden />}
            </Link>
            <button
              type="button"
              aria-label="Выйти из аккаунта"
              className="flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-black/[0.05] hover:text-text dark:hover:bg-white/[0.08]"
              onClick={() => {
                void signOut();
                navigate('/login');
              }}
            >
              <LogOut className="size-[18px]" strokeWidth={1.75} aria-hidden />
            </button>
          </div>
        </header>

        {/* Верхняя стеклянная панель на десктопе: поиск по компаниям/HR, уведомления и профиль */}
        {!isFullBleedBoard && (
        <header className="mx-auto hidden w-full max-w-6xl items-center justify-end gap-2.5 px-8 pt-6 lg:flex">
          <form onSubmit={handleGlobalSearch} className="relative w-full max-w-xs">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
              strokeWidth={1.75}
              aria-hidden
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Поиск по компаниям или HR..."
              aria-label="Поиск по компаниям или HR"
              className="glass-card h-10 w-full rounded-full pl-10 pr-4 text-[14px] text-text placeholder:text-muted transition focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </form>

          <Link
            to={overdueCount > 0 ? '/applications?due=overdue' : '/applications?due=week'}
            aria-label={
              overdueCount > 0
                ? `Просроченные действия: ${overdueCount}`
                : upcomingCount > 0
                  ? `Ближайшие события: ${upcomingCount}`
                  : 'Уведомлений нет'
            }
            title={
              overdueCount > 0
                ? `Просрочено: ${overdueCount}`
                : upcomingCount > 0
                  ? `Запланировано: ${upcomingCount}`
                  : 'Нет запланированных событий'
            }
            className="glass-card relative flex size-10 shrink-0 items-center justify-center rounded-full text-text transition hover:scale-[1.03] active:scale-95"
          >
            <Bell className="size-[18px]" strokeWidth={1.75} aria-hidden />
            {hasNotifications && (
              <span
                className={cn(
                  'absolute right-2.5 top-2.5 size-2 rounded-full ring-2 ring-surface',
                  overdueCount > 0 ? 'bg-danger' : 'bg-accent',
                )}
                aria-hidden
              />
            )}
          </Link>

          <NavLink
            to="/profile"
            aria-label="Профиль"
            title={email ?? 'Профиль'}
            className={({ isActive }) =>
              cn(
                'glass-card flex size-10 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold transition hover:scale-[1.03] active:scale-95',
                isActive ? 'ring-2 ring-accent text-accent' : 'text-text',
              )
            }
          >
            {avatarInitial ?? <User className="size-[18px]" strokeWidth={1.75} aria-hidden />}
          </NavLink>
        </header>
        )}

        <main
          className={
            isFullBleedBoard
              ? 'w-full'
              : 'mx-auto w-full max-w-6xl px-4 pb-12 pt-5 lg:px-8 lg:pt-5'
          }
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
