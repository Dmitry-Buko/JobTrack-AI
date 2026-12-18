import type { ConcretePracticeTopic, PracticeQuestion } from '@/types/daily-practice';

import { BROWSER_APIS_QUESTIONS } from './browser_apis';
import { HTML_CSS_QUESTIONS } from './html_css';
import { JAVASCRIPT_QUESTIONS } from './javascript';
import { NETWORKING_QUESTIONS } from './networking';
import { REACT_QUESTIONS } from './react';
import { REDUX_TOOLKIT_QUESTIONS } from './redux_toolkit';
import { TYPESCRIPT_QUESTIONS } from './typescript';

export const PRACTICE_BANK_BY_TOPIC: Record<ConcretePracticeTopic, PracticeQuestion[]> = {
  javascript: JAVASCRIPT_QUESTIONS,
  typescript: TYPESCRIPT_QUESTIONS,
  react: REACT_QUESTIONS,
  redux_toolkit: REDUX_TOOLKIT_QUESTIONS,
  html_css: HTML_CSS_QUESTIONS,
  browser_apis: BROWSER_APIS_QUESTIONS,
  networking: NETWORKING_QUESTIONS,
};

export const PRACTICE_BANK: PracticeQuestion[] = [
  ...JAVASCRIPT_QUESTIONS,
  ...TYPESCRIPT_QUESTIONS,
  ...REACT_QUESTIONS,
  ...REDUX_TOOLKIT_QUESTIONS,
  ...HTML_CSS_QUESTIONS,
  ...BROWSER_APIS_QUESTIONS,
  ...NETWORKING_QUESTIONS,
];
