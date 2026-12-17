import {
  ArrowRight,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { cn, formatDate } from '@/lib/utils';
import type { NoteBoard } from '@/types/notes';

import {
  useCreateBoardMutation,
  useDeleteBoardMutation,
  useEnsurePresetBoardMutation,
  useGetBoardsQuery,
  useUpdateBoardMetaMutation,
} from '../api/notesApi';
import { BoardFormModal } from '../components/BoardFormModal';
import { BoardPreviewSvg } from '../components/BoardPreviewSvg';
import {
  BOARD_ACCENT_STYLES,
  PRESET_BOARD_TOPICS,
  type PresetBoardTopic,
} from '../lib/presets';
import type { BoardFormValues } from '../lib/schema';

function formatElementsCount(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} элемент`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} элемента`;
  }
  return `${count} элементов`;
}

export function NotesPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const { data: boards = [], isLoading, isError, refetch } = useGetBoardsQuery();
  const [ensurePresetBoard] = useEnsurePresetBoardMutation();
  const [createBoard, { isLoading: isCreating }] = useCreateBoardMutation();
  const [updateBoardMeta, { isLoading: isUpdating }] = useUpdateBoardMetaMutation();
  const [deleteBoard, { isLoading: isDeleting }] = useDeleteBoardMutation();

  const [query, setQuery] = useState('');
  const [openingSlug, setOpeningSlug] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBoard, setEditingBoard] = useState<NoteBoard | null>(null);
  const [deletingBoard, setDeletingBoard] = useState<NoteBoard | null>(null);

  const boardsBySlug = useMemo(() => {
    const map = new Map<string, NoteBoard>();
    for (const board of boards) {
      if (board.slug) map.set(board.slug, board);
    }
    return map;
  }, [boards]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredPresets = useMemo(() => {
    if (!normalizedQuery) return PRESET_BOARD_TOPICS;
    return PRESET_BOARD_TOPICS.filter(
      (preset) =>
        preset.title.toLowerCase().includes(normalizedQuery) ||
        preset.badge.toLowerCase().includes(normalizedQuery) ||
        preset.description.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  const customBoards = useMemo(() => {
    const list = boards.filter((board) => !board.is_preset);
    if (!normalizedQuery) return list;
    return list.filter(
      (board) =>
        board.title.toLowerCase().includes(normalizedQuery) ||
        (board.description?.toLowerCase().includes(normalizedQuery) ?? false),
    );
  }, [boards, normalizedQuery]);

  const handleOpenPreset = async (preset: PresetBoardTopic) => {
    const existing = boardsBySlug.get(preset.slug);
    if (existing) {
      navigate(`/notes/${existing.id}`);
      return;
    }

    setOpeningSlug(preset.slug);
    try {
      const board = await ensurePresetBoard(preset).unwrap();
      navigate(`/notes/${board.id}`);
    } catch {
      toast.error('Не удалось открыть доску. Проверьте подключение и миграцию БД.');
    } finally {
      setOpeningSlug(null);
    }
  };

  const handleSubmitForm = async (values: BoardFormValues) => {
    try {
      if (editingBoard) {
        await updateBoardMeta({
          id: editingBoard.id,
          changes: {
            title: values.title,
            description: values.description || null,
            color: values.color,
          },
        }).unwrap();
        toast.success('Доска обновлена');
        setModalOpen(false);
        setEditingBoard(null);
      } else {
        const created = await createBoard({
          title: values.title,
          description: values.description || null,
          color: values.color,
        }).unwrap();
        toast.success('Доска создана');
        setModalOpen(false);
        navigate(`/notes/${created.id}`);
      }
    } catch {
      toast.error('Не удалось сохранить доску');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingBoard) return;
    try {
      await deleteBoard(deletingBoard.id).unwrap();
      toast.success(`Доска «${deletingBoard.title}» удалена`);
      setDeletingBoard(null);
    } catch {
      toast.error('Не удалось удалить доску');
    }
  };

  return (
    <div className="space-y-8 animate-appear">
      {/* Заголовок и действия */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-text">Заметки</h1>
          <p className="mt-1 text-[15px] text-muted">
            Интерактивные доски по темам: стикеры, схемы, стрелки, код и свободное рисование.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
              strokeWidth={1.75}
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по темам..."
              aria-label="Поиск по темам заметок"
              className="glass-card h-10 w-full rounded-full pl-10 pr-4 text-[14px] text-text placeholder:text-muted transition focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>

          <Button
            icon={<Plus className="size-4" aria-hidden />}
            onClick={() => {
              setEditingBoard(null);
              setModalOpen(true);
            }}
          >
            Новая доска
          </Button>
        </div>
      </div>

      {isError && (
        <ErrorState
          title="Не удалось загрузить доски заметок"
          message="Проверьте подключение к Supabase и применение миграции 0012_note_boards.sql."
          onRetry={() => void refetch()}
        />
      )}

      {/* Предустановленные темы */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-accent" strokeWidth={1.9} aria-hidden />
          <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-text">
            Темы для подготовки
          </h2>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-56 rounded-card" />
            ))}
          </div>
        ) : filteredPresets.length === 0 ? (
          <p className="text-[14px] text-muted">
            По запросу «{query}» предустановленных тем не найдено.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPresets.map((preset) => {
              const board = boardsBySlug.get(preset.slug);
              const accent = BOARD_ACCENT_STYLES[preset.color];
              const count = board?.content.elements.length ?? 0;
              const isOpening = openingSlug === preset.slug;

              return (
                <button
                  key={preset.slug}
                  type="button"
                  disabled={isOpening}
                  onClick={() => void handleOpenPreset(preset)}
                  className={cn(
                    'squircle glass-card group flex flex-col gap-3 rounded-card p-4 text-left',
                    'transition duration-200 ease-[var(--ease-ios)] hover:-translate-y-0.5 hover:shadow-pop active:scale-[0.99]',
                    'disabled:opacity-60',
                  )}
                >
                  <BoardPreviewSvg
                    elements={board?.content.elements ?? []}
                    accentDot={accent.dot}
                  />

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide',
                            accent.badgeBg,
                            accent.badgeText,
                          )}
                        >
                          {preset.badge}
                        </span>
                        <h3 className="truncate text-[16px] font-semibold text-text">
                          {preset.title}
                        </h3>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">
                        {preset.description}
                      </p>
                    </div>
                    <ArrowRight
                      className="mt-1 size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                      aria-hidden
                    />
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-separator/50 pt-2.5 text-[12px] text-muted">
                    <span>{isOpening ? 'Открытие...' : formatElementsCount(count)}</span>
                    <span>
                      {board ? `Обновлено ${formatDate(board.updated_at)}` : 'Готова к работе'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Пользовательские доски */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <NotebookPen className="size-4 text-accent" strokeWidth={1.9} aria-hidden />
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-text">
              Мои доски
            </h2>
          </div>
          {customBoards.length > 0 && (
            <span className="text-[13px] text-muted">{customBoards.length}</span>
          )}
        </div>

        {!isLoading && customBoards.length === 0 ? (
          <EmptyState
            icon={<NotebookPen className="size-6" aria-hidden />}
            title={
              normalizedQuery
                ? 'Своих досок по запросу не найдено'
                : 'Пока нет пользовательских досок'
            }
            description={
              normalizedQuery
                ? 'Попробуйте изменить поисковый запрос или создайте новую доску.'
                : 'Создайте свою доску для алгоритмов, System Design, вопросов к интервью или заметок по компаниям.'
            }
            action={
              <Button
                variant="secondary"
                icon={<Plus className="size-4" aria-hidden />}
                onClick={() => {
                  setEditingBoard(null);
                  setModalOpen(true);
                }}
              >
                Создать доску
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {customBoards.map((board) => {
              const accent = BOARD_ACCENT_STYLES[board.color] ?? BOARD_ACCENT_STYLES.blue;
              const count = board.content.elements.length;

              return (
                <div
                  key={board.id}
                  className={cn(
                    'squircle glass-card group relative flex flex-col gap-3 rounded-card p-4',
                    'transition duration-200 ease-[var(--ease-ios)] hover:-translate-y-0.5 hover:shadow-pop',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/notes/${board.id}`)}
                    className="flex flex-1 flex-col gap-3 text-left"
                  >
                    <BoardPreviewSvg
                      elements={board.content.elements}
                      accentDot={accent.dot}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: accent.dot }}
                          aria-hidden
                        />
                        <h3 className="truncate text-[16px] font-semibold text-text">
                          {board.title}
                        </h3>
                      </div>
                      {board.description && (
                        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">
                          {board.description}
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center justify-between border-t border-separator/50 pt-2.5 text-[12px] text-muted">
                    <span>
                      {formatElementsCount(count)} · {formatDate(board.updated_at)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Редактировать доску ${board.title}`}
                        title="Редактировать"
                        onClick={() => {
                          setEditingBoard(board);
                          setModalOpen(true);
                        }}
                        className="flex size-7 items-center justify-center rounded-full text-muted transition hover:bg-surface-muted hover:text-text"
                      >
                        <Pencil className="size-3.5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        aria-label={`Удалить доску ${board.title}`}
                        title="Удалить"
                        onClick={() => setDeletingBoard(board)}
                        className="flex size-7 items-center justify-center rounded-full text-muted transition hover:bg-danger-soft hover:text-danger-strong"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <BoardFormModal
        open={modalOpen}
        editingBoard={editingBoard}
        loading={isCreating || isUpdating}
        onClose={() => {
          setModalOpen(false);
          setEditingBoard(null);
        }}
        onSubmit={handleSubmitForm}
      />

      <ConfirmDialog
        open={deletingBoard !== null}
        title="Удалить доску?"
        message={
          deletingBoard
            ? `Доска «${deletingBoard.title}» и все её элементы будут удалены без возможности восстановления.`
            : ''
        }
        confirmLabel="Удалить"
        danger
        loading={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingBoard(null)}
      />
    </div>
  );
}
