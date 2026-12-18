import {
  Briefcase,
  Compass,
  Flame,
  GraduationCap,
  History,
  LayoutDashboard,
  NotebookPen,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

/** Профиль вынесен в правый верхний угол шапки — в сайдбаре не дублируется. */
export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Дашборд', icon: LayoutDashboard },
  { to: '/applications', label: 'Вакансии', icon: Briefcase },
  { to: '/market', label: 'Поиск вакансий', icon: Compass },
  { to: '/daily-practice', label: 'Практика дня', icon: Flame },
  { to: '/interview-coach', label: 'Тренажёр', icon: GraduationCap },
  { to: '/notes', label: 'Заметки', icon: NotebookPen },
  { to: '/history', label: 'История', icon: History },
];
