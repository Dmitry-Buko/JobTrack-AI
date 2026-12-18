import type { InterviewDifficulty, InterviewTopic } from './interview';

export type PracticeTrack = InterviewTopic;

export type ConcretePracticeTopic = Exclude<InterviewTopic, 'mixed'>;

export const CONCRETE_PRACTICE_TOPICS: readonly ConcretePracticeTopic[] = [
  'javascript',
  'typescript',
  'react',
  'redux_toolkit',
  'html_css',
  'browser_apis',
  'networking',
] as const;

export type PracticeQuestionKind = 'output' | 'bug' | 'concept';

export const PRACTICE_KIND_LABELS: Record<PracticeQuestionKind, string> = {
  output: 'Что выведет код?',
  bug: 'Найди баг',
  concept: 'Как работает?',
};

export type PracticeCodeLang = 'js' | 'ts' | 'tsx' | 'css' | 'html' | 'http';

export type PracticeSource = 'bank' | 'ai';

export interface PracticeQuestion {
  id: string;
  topic: ConcretePracticeTopic;
  kind: PracticeQuestionKind;
  difficulty: InterviewDifficulty;
  prompt: string;
  code?: string;
  codeLang?: PracticeCodeLang;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  takeaway: string;
  source: PracticeSource;
}

export interface DailyPracticeRunItem {
  questionId: string;
  topic: ConcretePracticeTopic;
  kind: PracticeQuestionKind;
  prompt: string;
  code?: string;
  codeLang?: PracticeCodeLang;
  options: [string, string, string, string];
  selectedIndex: 0 | 1 | 2 | 3;
  correctIndex: 0 | 1 | 2 | 3;
  isCorrect: boolean;
  explanation: string;
  takeaway: string;
}

export interface DailyPracticeRun {
  id: string;
  user_id: string;
  practice_date: string;
  track: PracticeTrack;
  source: PracticeSource;
  difficulty: InterviewDifficulty;
  total_questions: number;
  correct_count: number;
  xp_earned: number;
  duration_sec: number | null;
  items: DailyPracticeRunItem[];
  completed_at: string;
  created_at: string;
}

export interface DailyPracticeProgress {
  user_id: string;
  question_id: string;
  topic: ConcretePracticeTopic;
  attempts: number;
  correct_attempts: number;
  last_correct: boolean;
  last_seen_at: string;
  next_review_at: string;
}

export interface DailyPracticeRunInsert {
  practice_date: string;
  track: PracticeTrack;
  source: PracticeSource;
  difficulty: InterviewDifficulty;
  total_questions: number;
  correct_count: number;
  xp_earned: number;
  duration_sec: number | null;
  items: DailyPracticeRunItem[];
}

export interface PracticeDayActivity {
  date: string;
  label: string;
  completed: boolean;
  isToday: boolean;
}

export interface PracticeStats {
  currentStreak: number;
  bestStreak: number;
  totalXp: number;
  level: number;
  levelProgressXp: number;
  levelTargetXp: number;
  totalRuns: number;
  totalAnswered: number;
  accuracyPercent: number | null;
  completedToday: boolean;
  runsToday: number;
  last7Days: PracticeDayActivity[];
}
