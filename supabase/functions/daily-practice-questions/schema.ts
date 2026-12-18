import { z } from 'zod';

import { topicEnum } from '../shared/schemas.ts';

export const CONCRETE_TOPICS = [
  'javascript',
  'typescript',
  'react',
  'redux_toolkit',
  'html_css',
  'browser_apis',
  'networking',
] as const;

export const concreteTopicEnum = z.enum(CONCRETE_TOPICS);

export const dailyPracticeBodySchema = z.object({
  track: topicEnum,
  difficulty: z.enum(['junior', 'junior_plus', 'middle']),
  count: z.number().int().min(1).max(10).default(5),
  weakTopics: z.array(z.string().trim().min(1).max(120)).max(10).optional(),
  skills: z
    .array(z.object({ name: z.string().max(120), level: z.number().int().min(1).max(5) }))
    .max(50)
    .optional(),
});

export const aiPracticeQuestionSchema = z.object({
  topic: concreteTopicEnum,
  kind: z.enum(['output', 'bug', 'concept']),
  prompt: z.string().trim().min(5).max(500),
  code: z.string().max(1500).nullable().optional(),
  codeLang: z.enum(['js', 'ts', 'tsx', 'css', 'html', 'http']).nullable().optional(),
  options: z.tuple([
    z.string().trim().min(1).max(300),
    z.string().trim().min(1).max(300),
    z.string().trim().min(1).max(300),
    z.string().trim().min(1).max(300),
  ]),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(10).max(1200),
  takeaway: z.string().trim().min(5).max(300),
});

export const dailyPracticeResponseSchema = z.object({
  questions: z.array(aiPracticeQuestionSchema).min(1).max(10),
});

export type DailyPracticeBody = z.infer<typeof dailyPracticeBodySchema>;
export type AiPracticeQuestion = z.infer<typeof aiPracticeQuestionSchema>;
