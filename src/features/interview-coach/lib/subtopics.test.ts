import { describe, expect, it } from 'vitest';

import {
  ALL_SUBTOPIC_KEYS,
  JS_SUBTOPICS,
  REACT_SUBTOPICS,
  TS_SUBTOPICS,
  matchWeakSubtopics,
  pickRandomSubtopics,
  subtopicsForTopic,
} from './subtopics';

describe('matchWeakSubtopics', () => {
  it('сопоставляет свободный текст отчётов с ключами тем', () => {
    const matched = matchWeakSubtopics(['Замыкания', 'Промисы', 'Event Loop']);
    expect(matched).toContain('functions_closures');
    expect(matched).toContain('promises_async');
    expect(matched).toContain('event_loop');
  });

  it('находит тему по частичному названию', () => {
    const matched = matchWeakSubtopics(['Массивы', 'деструктуризация']);
    expect(matched).toContain('arrays_methods');
    expect(matched).toContain('objects_destructuring');
  });

  it('игнорирует короткий мусор и незнакомый текст', () => {
    expect(matchWeakSubtopics(['js', '', 'Квантовая физика'])).toEqual([]);
  });

  it('не матчит всё подряд от одного символа', () => {
    expect(matchWeakSubtopics(['map'])).not.toContain('arrays_methods');
    expect(matchWeakSubtopics(['map'])).toContain('map_set');
  });
});

describe('pickRandomSubtopics', () => {
  it('выбирает 5 уникальных тем без повторов по умолчанию (JS)', () => {
    const picked = pickRandomSubtopics();
    expect(picked).toHaveLength(5);
    expect(new Set(picked).size).toBe(5);
    for (const key of picked) {
      expect(JS_SUBTOPICS.some((subtopic) => subtopic.key === key)).toBe(true);
    }
  });

  it('выбирает темы только из выбранного раздела (React / TypeScript)', () => {
    const reactPicked = pickRandomSubtopics(4, 'react');
    expect(reactPicked).toHaveLength(4);
    for (const key of reactPicked) {
      expect(REACT_SUBTOPICS.some((subtopic) => subtopic.key === key)).toBe(true);
    }

    const tsPicked = pickRandomSubtopics(4, 'typescript');
    expect(tsPicked).toHaveLength(4);
    for (const key of tsPicked) {
      expect(TS_SUBTOPICS.some((subtopic) => subtopic.key === key)).toBe(true);
    }
  });

  it('поддерживает все разделы без дублей ключей', () => {
    expect(new Set(ALL_SUBTOPIC_KEYS).size).toBe(ALL_SUBTOPIC_KEYS.length);
    expect(subtopicsForTopic('mixed').length).toBe(ALL_SUBTOPIC_KEYS.length);
  });
});
