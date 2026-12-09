import { Briefcase } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { pluralize } from '@/lib/utils';
import type { Application, ApplicationInsert, ApplicationUpdate } from '@/types/application';

import {
  useCreateApplicationMutation,
  useDeleteApplicationMutation,
  useGetApplicationsQuery,
  useUpdateApplicationMutation,
} from '../api/applicationsApi';
import { ApplicationsTable } from '../components/ApplicationsTable';
import { ApplicationsToolbar, type ApplicationsView } from '../components/ApplicationsToolbar';
import { KanbanBoard } from '../components/KanbanBoard';
import {
  DEFAULT_FILTERS,
  filterApplications,
  sortApplications,
  type ApplicationFilters,
  type ApplicationSort,
} from '../lib/filters';

const VIEW_STORAGE_KEY = 'applications:view';

function loadView(): ApplicationsView {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === 'board' ? 'board' : 'table';
  } catch {
    return 'table';
  }
}

function ApplicationsSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} className="h-16" />
      ))}
    </div>
  );
}

export function ApplicationsPage() {
  const { data: applications = [], isLoading, isError, error, refetch } = useGetApplicationsQuery();
  const [updateApplication] = useUpdateApplicationMutation();
  const [createApplication] = useCreateApplicationMutation();
  const [deleteApplication] = useDeleteApplicationMutation();
  const toast = useToast();

  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const initialDueParam = searchParams.get('due');
  const initialDue =
    initialDueParam === 'week' || initialDueParam === 'overdue' ? initialDueParam : 'all';

  const [filters, setFilters] = useState<ApplicationFilters>({
    ...DEFAULT_FILTERS,
    search: initialQuery,
    due: initialDue,
  });
  const [sort, setSort] = useState<ApplicationSort>('updated_desc');
  const [view, setView] = useState<ApplicationsView>(loadView);

  // Синхронизируем фильтры при переходе из глобального поиска или колокольчика в шапке.
  useEffect(() => {
    const q = searchParams.get('q');
    const due = searchParams.get('due');
    if (q !== null || due !== null) {
      setFilters((current) => ({
        ...current,
        ...(q !== null ? { search: q } : {}),
        ...(due === 'week' || due === 'overdue' || due === 'all' ? { due } : {}),
      }));
    }
  }, [searchParams]);

  const visibleApplications = useMemo(
    () => sortApplications(filterApplications(applications, filters), sort),
    [applications, filters, sort],
  );

  const handleViewChange = (next: ApplicationsView) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      /* игнорируем ошибку хранилища */
    }
  };

  const handleUpdate = async (application: Application, changes: ApplicationUpdate) => {
    try {
      await updateApplication({ id: application.id, changes }).unwrap();
      toast.success(
        Object.keys(changes).length === 1 && 'status' in changes
          ? 'Статус обновлён'
          : 'Изменения сохранены',
      );
    } catch {
      toast.error('Не удалось сохранить изменения. Попробуйте ещё раз.');
    }
  };

  const handleCreate = async (input: ApplicationInsert) => {
    try {
      await createApplication(input).unwrap();
      toast.success('Отклик добавлен');
    } catch {
      toast.error('Не удалось добавить отклик. Попробуйте ещё раз.');
      throw new Error('create failed');
    }
  };

  const handleDelete = async (application: Application) => {
    try {
      await deleteApplication(application.id).unwrap();
      toast.success('Вакансия удалена');
    } catch {
      toast.error('Не удалось удалить вакансию. Попробуйте ещё раз.');
    }
  };

  const hasFilters =
    filters.search.trim() !== '' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.due !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>Вакансии</h1>
          <p className="mt-1 text-[15px] text-muted">
            {applications.length}{' '}
            {pluralize(applications.length, ['вакансия', 'вакансии', 'вакансий'])}
          </p>
        </div>
      </div>

      {isLoading ? (
        <ApplicationsSkeleton />
      ) : isError ? (
        <ErrorState
          title="Не удалось загрузить вакансии"
          message={
            typeof error === 'object' && error !== null && 'message' in error
              ? String((error as { message: string }).message)
              : undefined
          }
          onRetry={() => void refetch()}
        />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="size-6" aria-hidden />}
          title="Пока нет сохранённых вакансий"
          description="Добавьте первую вакансию или отклик рекрутеру, чтобы отслеживать статусы, сроки и комментарии."
          action={
            <Link to="/applications/new">
              <Button>Добавить первую вакансию</Button>
            </Link>
          }
        />
      ) : (
        <>
          <ApplicationsToolbar
            filters={filters}
            onFiltersChange={setFilters}
            sort={sort}
            onSortChange={setSort}
            view={view}
            onViewChange={handleViewChange}
          />

          {visibleApplications.length === 0 ? (
            <EmptyState
              title="Ничего не найдено"
              description={
                hasFilters
                  ? 'Под выбранные фильтры не подходит ни одна вакансия. Измените условия поиска.'
                  : undefined
              }
            />
          ) : view === 'table' ? (
            <ApplicationsTable
              applications={visibleApplications}
              onUpdate={handleUpdate}
              onCreate={handleCreate}
              onDelete={handleDelete}
            />
          ) : (
            <KanbanBoard
              applications={visibleApplications}
              onUpdate={handleUpdate}
            />
          )}
        </>
      )}
    </div>
  );
}
