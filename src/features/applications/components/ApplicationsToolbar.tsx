import { LayoutGrid, Plus, Table2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_META,
  PRIORITIES,
  PRIORITY_LABELS,
  type ApplicationPriority,
  type ApplicationStatus,
} from '@/types/application';

import {
  DUE_FILTER_LABELS,
  SORT_LABELS,
  type ApplicationDueFilter,
  type ApplicationFilters,
  type ApplicationSort,
} from '../lib/filters';

export type ApplicationsView = 'table' | 'board';

export interface ApplicationsToolbarProps {
  filters: ApplicationFilters;
  onFiltersChange: (filters: ApplicationFilters) => void;
  sort: ApplicationSort;
  onSortChange: (sort: ApplicationSort) => void;
  view: ApplicationsView;
  onViewChange: (view: ApplicationsView) => void;
}

export function ApplicationsToolbar({
  filters,
  onFiltersChange,
  sort,
  onSortChange,
  view,
  onViewChange,
}: ApplicationsToolbarProps) {
  return (
    <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-end 2xl:justify-between">
      <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          type="search"
          label="Поиск"
          placeholder="Компания, роль, рекрутер…"
          value={filters.search}
          onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
        />
        <Select
          label="Сроки"
          value={filters.due}
          onChange={(event) =>
            onFiltersChange({
              ...filters,
              due: event.target.value as ApplicationDueFilter,
            })
          }
        >
          {(Object.keys(DUE_FILTER_LABELS) as ApplicationDueFilter[]).map((value) => (
            <option key={value} value={value}>
              {DUE_FILTER_LABELS[value]}
            </option>
          ))}
        </Select>
        <Select
          label="Статус"
          value={filters.status}
          onChange={(event) =>
            onFiltersChange({ ...filters, status: event.target.value as ApplicationStatus | 'all' })
          }
        >
          <option value="all">Все статусы</option>
          {APPLICATION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {APPLICATION_STATUS_META[status].label}
            </option>
          ))}
        </Select>
        <Select
          label="Приоритет"
          value={filters.priority}
          onChange={(event) =>
            onFiltersChange({
              ...filters,
              priority: event.target.value as ApplicationPriority | 'all',
            })
          }
        >
          <option value="all">Любой</option>
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {PRIORITY_LABELS[priority]}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3 lg:justify-end">
        <Select
          label="Сортировка"
          value={sort}
          onChange={(event) => onSortChange(event.target.value as ApplicationSort)}
          className="min-w-0 basis-full sm:min-w-52 sm:basis-auto"
        >
          {Object.entries(SORT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>

        <div className="flex flex-1 items-center pb-[1px] sm:flex-none">
          <SegmentedControl
            aria-label="Представление"
            className="w-full sm:w-[200px]"
            value={view}
            onChange={onViewChange}
            options={[
              { value: 'table', label: 'Таблица', icon: Table2 },
              { value: 'board', label: 'Канбан', icon: LayoutGrid },
            ]}
          />
        </div>

        <Link to="/applications/new">
          <Button icon={<Plus className="size-4" strokeWidth={1.75} aria-hidden />}>
            <span className="hidden sm:inline">Добавить вакансию</span>
            <span className="sm:hidden">Добавить</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}
