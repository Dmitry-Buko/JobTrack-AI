import { LogOut, MoonStar } from 'lucide-react';
import { NavLink } from 'react-router-dom';

import { useTheme } from '@/components/theme/ThemeProvider';
import { Switch } from '@/components/ui/Switch';
import { signOut } from '@/features/auth/lib/authService';
import { cn } from '@/lib/utils';

import { LogoMark, LogoWordmark } from './Logo';
import { NAV_ITEMS } from './navItems';

export function Sidebar() {
  const { theme, toggleTheme } = useTheme();

  return (
    <aside
      className={cn(
        'fixed inset-y-3 left-3 z-30 hidden w-60 flex-col rounded-[24px]',
        'squircle glass-shell lg:flex',
      )}
    >
      <div className="flex items-center gap-2.5 px-5 pb-2 pt-5">
        <LogoMark />
        <LogoWordmark />
      </div>

      <nav aria-label="Основная навигация" className="flex-1 space-y-1 px-3 pt-4">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center gap-3 rounded-full px-3.5 text-[15px] font-medium',
                'transition duration-200 ease-[var(--ease-ios)] active:scale-[0.98]',
                isActive
                  ? 'glass-pill-primary text-accent-contrast font-semibold'
                  : 'text-text hover:bg-black/[0.05] dark:hover:bg-white/[0.08]',
              )
            }
          >
            <item.icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-1 border-t border-separator/70 p-3">
        <div className="flex min-h-11 items-center justify-between gap-2 rounded-xl px-2">
          <span className="flex min-w-0 items-center gap-2.5">
            <MoonStar className="size-4 shrink-0 text-titanium" strokeWidth={1.75} aria-hidden />
            <span className="truncate text-[14px] font-medium text-text">Тёмная тема</span>
          </span>
          <Switch checked={theme === 'dark'} label="Тёмная тема" onClick={toggleTheme} />
        </div>

        <button
          type="button"
          onClick={() => void signOut()}
          className={cn(
            'flex min-h-10 w-full items-center gap-2.5 rounded-xl px-2 text-[14px] font-medium text-danger-strong',
            'transition duration-200 ease-[var(--ease-ios)] hover:bg-danger-soft active:scale-[0.98]',
          )}
        >
          <LogOut className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
          Выйти
        </button>
      </div>
    </aside>
  );
}
