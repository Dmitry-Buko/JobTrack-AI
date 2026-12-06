import { Compass, Search, UserCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useToast } from '@/components/ui/Toast';
import { useSearchMarketMutation, type MarketRegion } from '@/features/ai/api/aiApi';
import type { MarketSearchResponse, MarketVacancy } from '@/features/ai/lib/schemas';
import { useGetProfileQuery, useGetSkillsQuery } from '@/features/profile/api/profileApi';
import { cn } from '@/lib/utils';

import { TagInput } from '../components/TagInput';
import { VacancyCard } from '../components/VacancyCard';
import { VacancyDetailModal } from '../components/VacancyDetailModal';
import {
  DEFAULT_PROFILE,
  MARKET_LEVELS,
  MARKET_REGIONS,
  buildSearchProfileFromUser,
  loadProfile,
  loadRegion,
  saveProfile,
  saveRegion,
  searchProfileSchema,
  type MarketLevel,
  type SearchProfile,
} from '../lib/profile';

function ResultsSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }, (_, index) => (
        <Card key={index} className="h-[104px] animate-pulse" />
      ))}
    </div>
  );
}

export function JobMarketPage() {
  const toast = useToast();
  const [searchMarket, { isLoading }] = useSearchMarketMutation();
  const { data: userProfile } = useGetProfileQuery();
  const { data: userSkills = [] } = useGetSkillsQuery();

  const [profile, setProfile] = useState<SearchProfile>(DEFAULT_PROFILE);
  const [region, setRegion] = useState<MarketRegion>('belarus');
  const [roleError, setRoleError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [results, setResults] = useState<MarketSearchResponse | null>(null);
  const [selected, setSelected] = useState<MarketVacancy | null>(null);
  const autoFilledRef = useRef(false);

  // Сохранённый профиль и регион подтягиваются один раз при монтировании.
  useEffect(() => {
    setProfile(loadProfile());
    setRegion(loadRegion());
  }, []);

  // Если форма поиска ещё пустая, автоматически подставляем данные из профиля пользователя.
  useEffect(() => {
    if (autoFilledRef.current) return;
    const saved = loadProfile();
    if (saved.role.trim() || saved.skills.length > 0) {
      autoFilledRef.current = true;
      return;
    }
    const derived = buildSearchProfileFromUser(userProfile, userSkills);
    if (derived.role || (derived.skills && derived.skills.length > 0)) {
      autoFilledRef.current = true;
      setProfile((current) => ({ ...current, ...derived }));
    }
  }, [userProfile, userSkills]);

  const updateProfile = (changes: Partial<SearchProfile>) =>
    setProfile((current) => ({ ...current, ...changes }));

  const handleFillFromProfile = () => {
    const derived = buildSearchProfileFromUser(userProfile, userSkills);
    setProfile((current) => ({ ...current, ...derived }));
    toast.success('Данные подставлены из вашего профиля');
  };

  const handleRegionChange = (next: MarketRegion) => {
    setRegion(next);
    saveRegion(next);
  };

  const handleSearch = async () => {
    setRoleError(null);
    setServerError(null);
    const parsed = searchProfileSchema.safeParse(profile);
    if (!parsed.success) {
      setRoleError(parsed.error.issues[0]?.message ?? 'Проверьте параметры поиска');
      return;
    }
    saveProfile(parsed.data);
    saveRegion(region);
    try {
      const response = await searchMarket({ profile: parsed.data, region }).unwrap();
      setResults(response);
    } catch (error) {
      console.error('[job-market] Поиск не удался:', error);
      setServerError(
        typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message: string }).message)
          : 'Поиск не удался. Попробуйте позже.',
      );
    }
  };

  const hasProfileData = Boolean(userProfile?.target_role?.trim() || userSkills.length > 0);
  const hasResults = (results?.vacancies.length ?? 0) > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1>Поиск вакансий</h1>
          <p className="mt-1 text-[15px] text-muted">
            Telegram, RemoteOK и WeWorkRemotely — AI сопоставит каждую вакансию с вашим профилем
            и позволит сохранить подходящие в трекер
          </p>
        </div>
        {hasProfileData && (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleFillFromProfile}
            icon={<UserCheck className="size-4" strokeWidth={1.75} aria-hidden />}
          >
            Заполнить из профиля
          </Button>
        )}
      </div>

      <Card className="p-5">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <Input
              label="Кого ищете"
              placeholder="Например: Frontend Developer"
              value={profile.role}
              onChange={(event) => updateProfile({ role: event.target.value })}
              error={roleError ?? undefined}
            />
          </div>
          <TagInput
            label="Навыки"
            placeholder="React, TypeScript — Enter или запятая"
            tags={profile.skills}
            onChange={(skills) => updateProfile({ skills })}
          />
          <TagInput
            label="Локации"
            placeholder={region === 'belarus' ? 'Минск, Гомель, удалённо' : 'Remote, Europe, Минск'}
            tags={profile.locations}
            onChange={(locations) => updateProfile({ locations })}
            max={10}
          />
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-muted">Уровень</p>
            <SegmentedControl
              options={MARKET_LEVELS}
              value={profile.level}
              onChange={(level: MarketLevel) => updateProfile({ level })}
              aria-label="Уровень"
              size="lg"
            />
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-muted">География</p>
            <SegmentedControl
              options={MARKET_REGIONS}
              value={region}
              onChange={handleRegionChange}
              aria-label="География поиска"
              size="lg"
            />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            onClick={() => void handleSearch()}
            loading={isLoading}
            icon={<Search className="size-4" strokeWidth={1.75} aria-hidden />}
            size="lg"
          >
            Найти вакансии
          </Button>
          {results && !isLoading && (
            <span className="text-[13px] text-muted">
              Найдено: {results.vacancies.length} из {results.meta.total}
              {results.meta.cached ? ' · из кэша' : ''}
            </span>
          )}
        </div>
        {serverError && (
          <p className="mt-3 text-[13px] text-danger-strong">{serverError}</p>
        )}
      </Card>

      {results && results.meta.errors.length > 0 && (
        <p className="rounded-control bg-warning-soft px-4 py-2.5 text-[13px] text-warning-strong">
          {results.meta.errors.join(', ')} — результаты могут быть неполными.
        </p>
      )}
      {results && results.meta.aiError && (
        <p className="rounded-control bg-warning-soft px-4 py-2.5 text-[13px] text-warning-strong">
          {results.meta.aiError} Вакансии показаны без процентов совпадения.
        </p>
      )}

      {isLoading ? (
        <ResultsSkeleton />
      ) : results && hasResults ? (
        <div className={cn('grid gap-3', 'xl:grid-cols-2')}>
          {results.vacancies.map((vacancy) => (
            <VacancyCard key={vacancy.id} vacancy={vacancy} onOpen={() => setSelected(vacancy)} />
          ))}
        </div>
      ) : results ? (
        <EmptyState
          icon={<Compass className="size-6" aria-hidden />}
          title="Ничего не нашлось"
          description={
            region === 'belarus'
              ? 'По Беларуси вакансий не нашлось — попробуйте переключить географию на «Все удалённые (Worldwide)» или изменить роль.'
              : 'Попробуйте изменить роль или уточнить список навыков.'
          }
        />
      ) : null}

      <VacancyDetailModal
        vacancy={selected}
        open={selected !== null}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
