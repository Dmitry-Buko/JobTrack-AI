import { zodResolver } from '@hookform/resolvers/zod';
import { Info, Mic, Play, Shuffle, Target, Type } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { useAppDispatch } from '@/app/hooks';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { useGetApplicationsQuery } from '@/features/applications/api/applicationsApi';
import { getWeakTopics } from '@/features/dashboard/stats';
import { useGetSessionsQuery } from '@/features/interview-coach/api/sessionsApi';
import { cn } from '@/lib/utils';
import {
  DIFFICULTY_LABELS,
  INTERVIEW_DIFFICULTIES,
  INTERVIEW_LANGUAGES,
  INTERVIEW_MODE_LABELS,
  INTERVIEW_TOPICS,
  LANGUAGE_LABELS,
  TOPIC_LABELS,
  type InterviewTopic,
} from '@/types/interview';

import { useCreateSessionMutation } from '../api/sessionsApi';
import {
  DEFAULT_SETUP_VALUES,
  TEST_QUESTION_COUNTS,
  interviewSetupSchema,
  testSetupSchema,
  type InterviewSetupValues,
  type TestSetupValues,
} from '../lib/schema';
import {
  matchWeakSubtopics,
  pickRandomSubtopics,
  subtopicsForTopic,
} from '../lib/subtopics';
import { resetTestSession } from '../testSession/testSessionSlice';

interface RepeatSetupState {
  topic?: InterviewTopic;
  subtopics: string[];
  difficulty: TestSetupValues['difficulty'];
  questionCount: number;
}

export function InterviewSetupPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { data: applications = [] } = useGetApplicationsQuery();
  const { data: sessions = [] } = useGetSessionsQuery();
  const [createSession, { isLoading }] = useCreateSessionMutation();
  const [serverError, setServerError] = useState<string | null>(null);

  const repeatSetup = (location.state as { repeatSetup?: RepeatSetupState } | null)?.repeatSetup;
  const preselectedApplicationId = searchParams.get('applicationId') ?? '';

  const {
    register,
    handleSubmit,
    watch,
    setValue,
  } = useForm<InterviewSetupValues>({
    resolver: zodResolver(interviewSetupSchema),
    defaultValues: {
      ...DEFAULT_SETUP_VALUES,
      topic: repeatSetup?.topic ?? DEFAULT_SETUP_VALUES.topic,
      difficulty: repeatSetup?.difficulty ?? DEFAULT_SETUP_VALUES.difficulty,
      questionCount: repeatSetup?.questionCount ?? DEFAULT_SETUP_VALUES.questionCount,
      applicationId: preselectedApplicationId,
    },
  });

  const mode = watch('mode');
  const topic = watch('topic');
  const difficulty = watch('difficulty');
  const questionCount = watch('questionCount');

  const availableSubtopics = useMemo(() => subtopicsForTopic(topic), [topic]);
  const availableKeys = useMemo(
    () => new Set(availableSubtopics.map((item) => item.key)),
    [availableSubtopics],
  );

  // Слабые темы из отчётов прошлых тренировок в рамках выбранного раздела.
  const weakSubtopicKeys = useMemo(
    () => new Set(matchWeakSubtopics(getWeakTopics(sessions).map((item) => item.topic), topic)),
    [sessions, topic],
  );

  const [subtopics, setSubtopics] = useState<string[]>(repeatSetup?.subtopics ?? []);

  // Предвыбор слабых тем («Повторить слабые темы») — один раз при монтировании.
  useEffect(() => {
    if (repeatSetup?.subtopics?.length) {
      if (repeatSetup.topic) setValue('topic', repeatSetup.topic);
      setSubtopics(repeatSetup.subtopics);
    }
  }, [repeatSetup, setValue]);

  // При смене раздела оставляем только валидные подтемы этого раздела.
  useEffect(() => {
    setSubtopics((current) => current.filter((key) => availableKeys.has(key)));
  }, [availableKeys]);

  const toggleSubtopic = (key: string) => {
    setSubtopics((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  };

  const canStartTest = mode === 'voice' || subtopics.length > 0;

  const onSubmit = async (values: InterviewSetupValues) => {
    setServerError(null);
    if (values.mode === 'text') {
      const normalizedCount = TEST_QUESTION_COUNTS.includes(
        questionCount as (typeof TEST_QUESTION_COUNTS)[number],
      )
        ? questionCount
        : TEST_QUESTION_COUNTS[0];
      const testValues = testSetupSchema.safeParse({
        ...values,
        subtopics,
        questionCount: normalizedCount,
      });
      if (!testValues.success) {
        setServerError(testValues.error.errors[0]?.message ?? 'Выберите хотя бы одну тему');
        return;
      }
      try {
        const session = await createSession({
          mode: 'text',
          format: 'test',
          selected_topics: testValues.data.subtopics,
          topic: testValues.data.topic,
          difficulty: testValues.data.difficulty,
          language: testValues.data.language,
          question_count: testValues.data.questionCount,
          application_id: testValues.data.applicationId === '' ? null : testValues.data.applicationId,
          status: 'active',
        }).unwrap();
        dispatch(resetTestSession());
        navigate(`/interview-coach/session/${session.id}`);
      } catch (error) {
        console.error('[interview-setup] Не удалось создать тестовую сессию:', error);
        setServerError('Не удалось начать тест. Подробности — в консоли браузера.');
      }
      return;
    }

    try {
      const session = await createSession({
        mode: values.mode,
        topic: values.topic,
        difficulty: values.difficulty,
        language: values.language,
        question_count: values.questionCount,
        application_id: values.applicationId === '' ? null : values.applicationId,
        status: 'active',
      }).unwrap();
      navigate(`/interview-coach/session/${session.id}`);
    } catch (error) {
      console.error('[interview-setup] Не удалось создать голосовую сессию:', error);
      setServerError('Не удалось создать тренировку. Подробности — в консоли браузера.');
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1>Тренажёр собеседований</h1>
        <p className="mt-1 text-[15px] text-muted">
          {mode === 'text'
            ? 'Выберите раздел, подтемы и уровень — вопросы появятся по одному, разбор ждёт в конце.'
            : 'Голосовая тренировка с AI-интервьюером.'}
        </p>
      </div>

      <Card className="p-5 sm:p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-muted">Режим</span>
            <SegmentedControl
              aria-label="Режим тренировки"
              size="lg"
              value={mode}
              onChange={(next) => setValue('mode', next)}
              options={[
                { value: 'text', label: 'Тест', icon: Type },
                { value: 'voice', label: INTERVIEW_MODE_LABELS.voice, icon: Mic },
              ]}
            />
          </div>

          <Select label="Раздел" {...register('topic')}>
            {INTERVIEW_TOPICS.map((item) => (
              <option key={item} value={item}>
                {TOPIC_LABELS[item]}
              </option>
            ))}
          </Select>

          {mode === 'text' ? (
            <>
              {/* Подтемы выбранного раздела: мультивыбор чипами, минимум одна */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-muted">
                    Подтемы{' '}
                    <span className="text-subtle">
                      {subtopics.length > 0
                        ? `· выбрано ${subtopics.length}`
                        : '· минимум одна'}
                    </span>
                    {weakSubtopicKeys.size > 0 && (
                      <span className="ml-2 inline-flex items-center gap-1 text-warning-strong">
                        <span className="size-1.5 rounded-full bg-warning" aria-hidden />
                        {weakSubtopicKeys.size} стоит повторить
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-1">
                    {weakSubtopicKeys.size > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        icon={<Target className="size-4" strokeWidth={1.75} aria-hidden />}
                        onClick={() => setSubtopics([...weakSubtopicKeys].slice(0, 15))}
                      >
                        Слабые темы
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      icon={<Shuffle className="size-4" strokeWidth={1.75} aria-hidden />}
                      onClick={() => setSubtopics(pickRandomSubtopics(undefined, topic))}
                    >
                      Любые темы
                    </Button>
                  </div>
                </div>
                <div className="flex max-h-64 flex-wrap gap-2 overflow-y-auto py-0.5" role="group" aria-label="Темы теста">
                  {availableSubtopics.map((subtopic) => {
                    const active = subtopics.includes(subtopic.key);
                    const weak = weakSubtopicKeys.has(subtopic.key);
                    return (
                      <button
                        key={subtopic.key}
                        type="button"
                        aria-pressed={active}
                        title={weak ? 'Слабая тема по отчётам тренировок' : undefined}
                        onClick={() => toggleSubtopic(subtopic.key)}
                        className={cn(
                          'squircle inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium',
                          'transition duration-200 ease-[var(--ease-ios)] active:scale-[0.96]',
                          active
                            ? 'bg-accent text-accent-contrast'
                            : 'bg-surface-muted text-text hover:bg-black/[0.08] dark:hover:bg-white/[0.12]',
                        )}
                      >
                        {weak && (
                          <span
                            className={cn(
                              'size-1.5 shrink-0 rounded-full',
                              active ? 'bg-accent-contrast/80' : 'bg-warning',
                            )}
                            aria-hidden
                          />
                        )}
                        {subtopic.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[13px] font-medium text-muted">Уровень</span>
                <SegmentedControl
                  aria-label="Уровень сложности"
                  value={difficulty}
                  onChange={(next) => setValue('difficulty', next)}
                  options={INTERVIEW_DIFFICULTIES.map((level) => ({
                    value: level,
                    label: DIFFICULTY_LABELS[level],
                  }))}
                />
              </div>

              <div>
                <span className="mb-1.5 block text-[13px] font-medium text-muted">
                  Количество вопросов
                </span>
                <SegmentedControl
                  aria-label="Количество вопросов"
                  value={String(questionCount) as '5' | '10'}
                  onChange={(next) => setValue('questionCount', Number(next))}
                  options={TEST_QUESTION_COUNTS.map((count) => ({
                    value: String(count) as '5' | '10',
                    label: `${count} вопросов`,
                  }))}
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <span className="mb-1.5 block text-[13px] font-medium text-muted">Уровень</span>
                <SegmentedControl
                  aria-label="Уровень сложности"
                  value={difficulty}
                  onChange={(next) => setValue('difficulty', next)}
                  options={INTERVIEW_DIFFICULTIES.map((level) => ({
                    value: level,
                    label: DIFFICULTY_LABELS[level],
                  }))}
                />
              </div>

              <div>
                <span className="mb-1.5 block text-[13px] font-medium text-muted">
                  Количество вопросов
                </span>
                <SegmentedControl
                  aria-label="Количество вопросов"
                  value={String(questionCount) as '5' | '10'}
                  onChange={(next) => setValue('questionCount', Number(next))}
                  options={TEST_QUESTION_COUNTS.map((count) => ({
                    value: String(count) as '5' | '10',
                    label: `${count} вопросов`,
                  }))}
                />
              </div>

              <p className="flex items-start gap-2 rounded-control bg-surface-muted px-3 py-2.5 text-[13px] leading-relaxed text-muted">
                <Info className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                Доступ к микрофону запрашивается после нажатия «Начать». Аудио обрабатывается внешним
                AI-сервисом Google (Gemini); записи не сохраняются — в историю попадает только
                текстовая расшифровка и результаты оценки.
              </p>
            </>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Язык общения" {...register('language')}>
              {INTERVIEW_LANGUAGES.map((language) => (
                <option key={language} value={language}>
                  {LANGUAGE_LABELS[language]}
                </option>
              ))}
            </Select>
            <Select
              label="Вакансия (необязательно)"
              hint="Вопросы учтут требования выбранной вакансии"
              {...register('applicationId')}
            >
              <option value="">Без привязки к вакансии</option>
              {applications.map((application) => (
                <option key={application.id} value={application.id}>
                  {application.company} — {application.position}
                </option>
              ))}
            </Select>
          </div>

          <p className="rounded-control bg-surface-muted px-3 py-2 text-[13px] text-muted">
            Тренировка — это подготовка, а не экзамен: оценки AI помогают увидеть пробелы, но не
            являются официальным результатом.
          </p>

          {serverError && (
            <p role="alert" className="rounded-control bg-danger-soft px-3 py-2 text-[15px] text-danger-strong">
              {serverError}
            </p>
          )}

          <Button
            type="submit"
            className="w-full"
            size="lg"
            loading={isLoading}
            disabled={!canStartTest}
            icon={<Play className="size-4" strokeWidth={1.75} aria-hidden />}
          >
            {mode === 'text' ? 'Начать тест' : 'Перейти к голосовой сессии'}
          </Button>
        </form>
      </Card>

      <p className="px-1 text-center text-[13px] text-muted">
        Подсказка расходует один запрос к AI — как и оценка ответа.
      </p>
    </div>
  );
}
