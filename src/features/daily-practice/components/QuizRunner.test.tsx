import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { PracticeQuestion } from '@/types/daily-practice';

import { QuizRunner } from './QuizRunner';

const SAMPLE_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'q-1',
    topic: 'javascript',
    kind: 'output',
    difficulty: 'junior',
    prompt: 'Что выведет typeof null?',
    code: 'console.log(typeof null);',
    codeLang: 'js',
    options: ['"object"', '"null"', '"undefined"', 'TypeError'],
    correctIndex: 0,
    explanation: 'Историческая особенность JS.',
    takeaway: 'Проверяйте null через === null.',
    source: 'bank',
  },
  {
    id: 'q-2',
    topic: 'react',
    kind: 'concept',
    difficulty: 'junior',
    prompt: 'Зачем нужен стабильный key в списках React?',
    options: [
      'Для корректной реконсиляции и сохранения состояния элементов',
      'Для ускорения загрузки CSS',
      'Для шифрования пропсов',
      'Только для отключения ESLint',
    ],
    correctIndex: 0,
    explanation: 'key связывает DOM и состояние с конкретным элементом.',
    takeaway: 'Не используйте индекс массива для изменяемых списков.',
    source: 'bank',
  },
];

describe('QuizRunner', () => {
  it('shows immediate explanation after answer and calls onComplete after last question', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const onExit = vi.fn();

    render(
      <QuizRunner
        questions={SAMPLE_QUESTIONS}
        onComplete={onComplete}
        onExit={onExit}
      />,
    );

    expect(screen.getByText('Что выведет typeof null?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /"object"/ }));

    expect(screen.getByText(/Верно! \+15 XP/)).toBeInTheDocument();
    expect(screen.getByText('Историческая особенность JS.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Следующий вопрос' }));
    expect(screen.getByText('Зачем нужен стабильный key в списках React?')).toBeInTheDocument();

    // На втором вопросе выбираем неверный ответ с клавиатуры (клавиша 2)
    await user.keyboard('2');
    expect(screen.getByText(/Не совсем/)).toBeInTheDocument();

    await user.keyboard('{Enter}');
    expect(onComplete).toHaveBeenCalledTimes(1);
    const [items, durationSec] = onComplete.mock.calls[0];
    expect(items).toHaveLength(2);
    expect(items[0].isCorrect).toBe(true);
    expect(items[1].isCorrect).toBe(false);
    expect(typeof durationSec).toBe('number');
  });
});
