import { describe, expect, it } from 'vitest';

import {
  formatDate,
  formatRelativeDate,
  formatSalaryRange,
  localDateString,
  offsetLocalDateString,
  pluralize,
  safeExternalUrl,
  toDateInputValue,
} from './utils';

describe('formatDate', () => {
  it('форматирует ISO-дату в человеческий вид «5 мар»', () => {
    const year = new Date().getFullYear();
    expect(formatDate(`${year}-03-05`)).toBe('5 мар');
  });

  it('добавляет год, если он не текущий', () => {
    expect(formatDate('2020-03-05')).toBe('5 мар 2020');
  });

  it('возвращает тире для пустого значения', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate(undefined)).toBe('—');
  });
});

describe('formatSalaryRange', () => {
  it('показывает диапазон', () => {
    expect(formatSalaryRange(100000, 150000)).toBe('100 000 – 150 000');
  });

  it('показывает «от» и «до» для одной границы', () => {
    expect(formatSalaryRange(100000, null)).toBe('от 100 000');
    expect(formatSalaryRange(null, 150000)).toBe('до 150 000');
  });

  it('возвращает тире без данных', () => {
    expect(formatSalaryRange(null, null)).toBe('—');
  });
});

describe('pluralize', () => {
  it('склоняет русские существительные', () => {
    expect(pluralize(1, ['вопрос', 'вопроса', 'вопросов'])).toBe('вопрос');
    expect(pluralize(3, ['вопрос', 'вопроса', 'вопросов'])).toBe('вопроса');
    expect(pluralize(5, ['вопрос', 'вопроса', 'вопросов'])).toBe('вопросов');
    expect(pluralize(11, ['вопрос', 'вопроса', 'вопросов'])).toBe('вопросов');
    expect(pluralize(21, ['вопрос', 'вопроса', 'вопросов'])).toBe('вопрос');
  });
});

describe('toDateInputValue', () => {
  it('превращает ISO-дату в значение для input[type=date]', () => {
    expect(toDateInputValue('2026-03-05T14:30:00')).toBe('2026-03-05');
  });

  it('возвращает пустую строку без даты', () => {
    expect(toDateInputValue(null)).toBe('');
  });
});

describe('formatRelativeDate', () => {
  it('узнаёт сегодня и завтра', () => {
    const now = localDateString();
    const tomorrow = offsetLocalDateString(1);
    expect(formatRelativeDate(now)).toBe('Сегодня');
    expect(formatRelativeDate(tomorrow)).toBe('Завтра');
  });
});

describe('localDateString / offsetLocalDateString', () => {
  it('форматирует локальную дату без сдвига в UTC в полночь', () => {
    const localMidnight = new Date(2026, 4, 9, 0, 30, 0);
    expect(localDateString(localMidnight)).toBe('2026-05-09');
    expect(offsetLocalDateString(2, localMidnight)).toBe('2026-05-11');
    expect(offsetLocalDateString(-1, localMidnight)).toBe('2026-05-08');
  });
});

describe('safeExternalUrl', () => {
  it('пропускает абсолютные http(s)-ссылки без изменений', () => {
    expect(safeExternalUrl('https://example.com/job/1')).toBe('https://example.com/job/1');
    expect(safeExternalUrl('http://example.com/job/1')).toBe('http://example.com/job/1');
  });

  it('отбрасывает небезопасные схемы', () => {
    expect(safeExternalUrl('javascript:alert(document.cookie)')).toBeUndefined();
    expect(safeExternalUrl('data:text/html,<script>')).toBeUndefined();
  });

  it('отбрасывает относительные пути, мусор и пустые значения', () => {
    expect(safeExternalUrl('/applications/123')).toBeUndefined();
    expect(safeExternalUrl('совсем не ссылка')).toBeUndefined();
    expect(safeExternalUrl('')).toBeUndefined();
    expect(safeExternalUrl(null)).toBeUndefined();
    expect(safeExternalUrl(undefined)).toBeUndefined();
  });
});
