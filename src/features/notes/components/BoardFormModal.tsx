import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';
import { BOARD_ACCENT_COLORS, type NoteBoard } from '@/types/notes';

import { BOARD_ACCENT_STYLES } from '../lib/presets';
import { boardFormSchema, type BoardFormValues } from '../lib/schema';

interface BoardFormModalProps {
  open: boolean;
  editingBoard: NoteBoard | null;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (values: BoardFormValues) => void | Promise<void>;
}

export function BoardFormModal({
  open,
  editingBoard,
  loading = false,
  onClose,
  onSubmit,
}: BoardFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BoardFormValues>({
    resolver: zodResolver(boardFormSchema),
    defaultValues: {
      title: '',
      description: '',
      color: 'blue',
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      title: editingBoard?.title ?? '',
      description: editingBoard?.description ?? '',
      color: editingBoard?.color ?? 'blue',
    });
  }, [open, editingBoard, reset]);

  const selectedColor = watch('color');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingBoard ? 'Редактировать доску' : 'Новая доска заметок'}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Отмена
          </Button>
          <Button
            type="submit"
            form="note-board-form"
            loading={loading}
          >
            {editingBoard ? 'Сохранить' : 'Создать'}
          </Button>
        </>
      }
    >
      <form
        id="note-board-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <Input
          label="Название темы"
          placeholder="Например: Алгоритмы, System Design, Node.js..."
          error={errors.title?.message}
          {...register('title')}
        />

        <Input
          label="Краткое описание (необязательно)"
          placeholder="Что планируете конспектировать на этой доске"
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="space-y-2">
          <span className="block text-[13px] font-medium text-muted">Акцентный цвет</span>
          <div className="flex flex-wrap gap-2">
            {BOARD_ACCENT_COLORS.map((color) => {
              const style = BOARD_ACCENT_STYLES[color];
              const active = selectedColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => setValue('color', color, { shouldDirty: true })}
                  title={style.label}
                  aria-label={style.label}
                  aria-pressed={active}
                  className={cn(
                    'flex size-8 items-center justify-center rounded-full border border-separator/50 transition hover:scale-105',
                    active && 'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                  )}
                >
                  <span
                    className="size-5 rounded-full"
                    style={{ backgroundColor: style.dot }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
}
