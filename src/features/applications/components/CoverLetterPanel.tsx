import { Copy, FileText, Mail, RefreshCw, Save } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useGenerateCoverLetterMutation } from '@/features/ai/api/aiApi';
import { useGetProfileQuery, useGetSkillsQuery } from '@/features/profile/api/profileApi';
import type { Application } from '@/types/application';

import { useUpdateApplicationMutation } from '../api/applicationsApi';

/**
 * Панель «AI-сопроводительное письмо»: генерирует письмо под вакансию из профиля
 * и навыков, автоматически сохраняет черновик в вакансии и позволяет редактировать его.
 */
export function CoverLetterPanel({ application }: { application: Application }) {
  const toast = useToast();
  const { data: profile } = useGetProfileQuery();
  const { data: skills = [] } = useGetSkillsQuery();
  const [generateCoverLetter, { isLoading: isGenerating }] = useGenerateCoverLetterMutation();
  const [updateApplication, { isLoading: isSaving }] = useUpdateApplicationMutation();

  const [letter, setLetter] = useState<string>(application.cover_letter ?? '');
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLetter(application.cover_letter ?? '');
  }, [application.id, application.cover_letter]);

  const persistLetter = async (value: string, notifySaved = false) => {
    try {
      await updateApplication({
        id: application.id,
        changes: { cover_letter: value.trim() || null },
      }).unwrap();
      if (notifySaved) toast.success('Черновик письма сохранён');
    } catch {
      if (notifySaved) {
        toast.error('Не удалось сохранить черновик письма в БД');
      }
    }
  };

  const generate = async () => {
    setError(null);
    try {
      const result = await generateCoverLetter({
        company: application.company,
        position: application.position,
        description: application.description ?? undefined,
        targetRole: profile?.target_role ?? null,
        experienceLevel: profile?.experience_level ?? null,
        experienceSummary: profile?.experience_summary ?? null,
        skills: skills.map((skill) => ({ name: skill.name, level: skill.self_assessed_level })),
      }).unwrap();
      setLetter(result);
      setModalOpen(true);
      void persistLetter(result);
    } catch (generateError) {
      setError(
        typeof generateError === 'object' && generateError !== null && 'message' in generateError
          ? String((generateError as { message: string }).message)
          : 'AI-сервис недоступен. Попробуйте позже.',
      );
    }
  };

  const copyLetter = async () => {
    if (!letter.trim()) return;
    try {
      await navigator.clipboard.writeText(letter);
      toast.success('Письмо скопировано в буфер обмена');
    } catch {
      toast.error('Не удалось скопировать. Выделите текст и скопируйте вручную.');
    }
  };

  const hasSavedLetter = letter.trim().length > 0;
  const isDirty = letter.trim() !== (application.cover_letter ?? '').trim();
  const hasDescription = Boolean(application.description && application.description.trim());
  const hasProfileData = Boolean(
    (profile?.target_role ?? profile?.experience_summary ?? profile?.experience_level) ||
      skills.length > 0,
  );

  return (
    <Card>
      <CardHeader
        title="AI-сопроводительное письмо"
        description="Письмо под вакансию по вашему профилю и навыкам"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {hasSavedLetter && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setModalOpen(true)}
                icon={<FileText className="size-4" aria-hidden />}
              >
                Открыть черновик
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => void generate()}
              loading={isGenerating}
              icon={<Mail className="size-4" aria-hidden />}
            >
              {hasSavedLetter ? 'Сгенерировать заново' : 'Сгенерировать'}
            </Button>
          </div>
        }
      />
      <CardContent>
        {error && (
          <p role="alert" className="mb-3 rounded-control bg-danger-soft px-3 py-2 text-[15px] text-danger-strong">
            {error}
          </p>
        )}

        {hasSavedLetter ? (
          <div className="space-y-3">
            <p className="line-clamp-4 whitespace-pre-wrap rounded-control bg-surface-muted/70 px-3.5 py-3 text-sm leading-relaxed text-text">
              {letter}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => void copyLetter()} icon={<Copy className="size-4" aria-hidden />}>
                Копировать текст
              </Button>
            </div>
          </div>
        ) : (
          <>
            {!hasDescription && (
              <p className="text-sm text-muted">
                Описание вакансии не добавлено — письмо будет опираться только на должность и компанию.
                Добавьте описание для более точного результата.
              </p>
            )}

            {hasDescription && !hasProfileData && (
              <p className="text-sm text-muted">
                Заполните профиль (целевая роль, опыт, навыки) — письмо получится заметно персональнее.
              </p>
            )}

            {hasDescription && hasProfileData && (
              <p className="text-sm text-muted">
                Нажмите «Сгенерировать» — ИИ напишет письмо на языке вакансии и сохранит черновик в карточке.
              </p>
            )}
          </>
        )}
      </CardContent>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Сопроводительное письмо"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => void generate()} disabled={isGenerating}>
              <RefreshCw className="size-4" aria-hidden />
              {isGenerating ? 'Генерируем…' : 'Сгенерировать заново'}
            </Button>
            {isDirty && (
              <Button
                variant="secondary"
                onClick={() => void persistLetter(letter, true)}
                loading={isSaving}
                icon={<Save className="size-4" aria-hidden />}
              >
                Сохранить черновик
              </Button>
            )}
            <Button onClick={() => void copyLetter()} icon={<Copy className="size-4" aria-hidden />}>
              Копировать
            </Button>
          </>
        }
      >
        <textarea
          value={letter}
          onChange={(event) => setLetter(event.target.value)}
          rows={12}
          aria-label="Текст сопроводительного письма"
          className="squircle w-full rounded-control bg-surface-muted px-3.5 py-3 text-[15px] leading-relaxed text-text transition duration-200 ease-[var(--ease-ios)] focus:bg-surface focus:ring-2 focus:ring-accent/60 focus:outline-none"
        />
      </Modal>
    </Card>
  );
}
