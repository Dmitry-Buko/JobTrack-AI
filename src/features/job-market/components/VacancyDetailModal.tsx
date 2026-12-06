import { Check, ExternalLink, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import {
  useCreateApplicationMutation,
  useGetApplicationsQuery,
} from '@/features/applications/api/applicationsApi';
import type { MarketVacancy } from '@/features/ai/lib/schemas';
import { cn, formatDateTime, safeExternalUrl } from '@/lib/utils';
import type { WorkFormat } from '@/types/application';

import { SOURCE_META, sourceLabel } from '../lib/source';
import { MatchRing } from './MatchRing';

function inferWorkFormat(vacancy: MarketVacancy): WorkFormat | null {
  if (vacancy.source === 'remoteok' || vacancy.source === 'wwr') return 'remote';
  const text = `${vacancy.location} ${vacancy.description}`.toLowerCase();
  if (/гибрид|hybrid/.test(text)) return 'hybrid';
  if (/удал[её]н|remote/.test(text)) return 'remote';
  if (/офис|office/.test(text)) return 'office';
  return null;
}

/** Детальный разбор вакансии: процент, совпадения/пробелы, сохранение в трекер и описание. */
export function VacancyDetailModal({
  vacancy,
  open,
  onClose,
}: {
  vacancy: MarketVacancy | null;
  open: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const [expanded, setExpanded] = useState(false);
  const { data: applications = [] } = useGetApplicationsQuery();
  const [createApplication, { isLoading: isSaving }] = useCreateApplicationMutation();

  useEffect(() => {
    setExpanded(false);
  }, [vacancy?.id]);

  if (!vacancy) return null;
  const SourceIcon = SOURCE_META[vacancy.source].icon;
  const position = vacancy.position || 'Позиция уточняется в посте';
  const company = vacancy.company || 'Компания из источника';
  const match = vacancy.match;
  // url приходит из внешних источников: в href и в БД уходит только http(s).
  const externalUrl = safeExternalUrl(vacancy.url);

  const existingApplication = applications.find(
    (app) =>
      (externalUrl && app.url === externalUrl) ||
      (Boolean(vacancy.company) &&
        Boolean(vacancy.position) &&
        app.company.toLowerCase() === vacancy.company.toLowerCase() &&
        app.position.toLowerCase() === vacancy.position.toLowerCase()),
  );

  const handleSaveToApplications = async () => {
    try {
      await createApplication({
        company: company.slice(0, 120),
        position: position.slice(0, 120),
        url: externalUrl ?? null,
        description: vacancy.description ? vacancy.description.slice(0, 10000) : null,
        location: vacancy.location ? vacancy.location.slice(0, 120) : null,
        work_format: inferWorkFormat(vacancy),
        salary_min: null,
        salary_max: null,
        status: 'saved',
        priority: 'medium',
        applied_at: null,
        next_action_at: null,
        source_channel: vacancy.source === 'telegram' ? 'telegram' : 'other',
        notes: vacancy.salary ? `Указанная зарплата: ${vacancy.salary}` : null,
      }).unwrap();
      toast.success('Вакансия добавлена в ваш трекер');
    } catch {
      toast.error('Не удалось сохранить вакансию. Попробуйте ещё раз.');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={position} size="md">
      <div className="flex items-start gap-4 pb-4">
        {match ? (
          <div className="flex flex-col items-center gap-1">
            <MatchRing percent={match.percent} size={64} />
            <span className="text-[12px] text-muted">совпадение</span>
          </div>
        ) : (
          <Badge className="bg-warning-soft text-warning-strong">Проценты недоступны</Badge>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-[15px] font-semibold text-text">{vacancy.company || 'Компания не указана'}</p>
          <p className="text-[13px] text-muted">
            {[vacancy.location, vacancy.salary].filter(Boolean).join(' · ') || '—'}
          </p>
          <div className="flex items-center gap-2 pt-0.5">
            <Badge className="bg-surface-muted text-muted">
              <SourceIcon className="size-3" strokeWidth={1.75} aria-hidden />
              {sourceLabel(vacancy)}
            </Badge>
            {vacancy.publishedAt && (
              <span className="text-[12px] text-muted">{formatDateTime(vacancy.publishedAt)}</span>
            )}
          </div>
        </div>
      </div>

      {match && (
        <div className="space-y-3 border-t border-separator py-4">
          {match.summary && <p className="text-[14px] leading-relaxed text-text">{match.summary}</p>}
          {match.matched.length > 0 && (
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-muted">Совпадает</p>
              <div className="flex flex-wrap gap-1.5">
                {match.matched.map((skill) => (
                  <Badge key={skill} className="bg-success-soft text-success-strong">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          {match.missing.length > 0 && (
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-muted">Чего не хватает</p>
              <div className="flex flex-wrap gap-1.5">
                {match.missing.map((skill) => (
                  <Badge key={skill} className="bg-warning-soft text-warning-strong">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {vacancy.description && (
        <div className="border-t border-separator py-4">
          <p className="mb-1.5 text-[13px] font-medium text-muted">Описание</p>
          <p className={cn('whitespace-pre-line text-[14px] leading-relaxed text-text', !expanded && 'line-clamp-8')}>
            {vacancy.description}
          </p>
          {vacancy.description.length > 400 && (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="mt-1 text-[13px] font-medium text-accent transition active:scale-[0.97]"
            >
              {expanded ? 'Свернуть' : 'Показать полностью'}
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 pb-1 pt-2 sm:flex-row sm:justify-end">
        {externalUrl && (
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-surface-muted px-4 text-[15px] font-medium text-text transition duration-200 ease-[var(--ease-ios)] hover:bg-black/[0.08] active:scale-[0.97] dark:hover:bg-white/[0.12]"
          >
            <ExternalLink className="size-4" strokeWidth={1.75} aria-hidden />
            Открыть источник
          </a>
        )}
        {existingApplication ? (
          <Link to={`/applications/${existingApplication.id}`} onClick={onClose}>
            <Button
              variant="secondary"
              className="w-full sm:w-auto"
              icon={<Check className="size-4 text-success-strong" strokeWidth={2} aria-hidden />}
            >
              Открыть в моих вакансиях
            </Button>
          </Link>
        ) : (
          <Button
            onClick={() => void handleSaveToApplications()}
            loading={isSaving}
            icon={<Plus className="size-4" strokeWidth={1.75} aria-hidden />}
          >
            Сохранить в мои вакансии
          </Button>
        )}
      </div>
    </Modal>
  );
}
