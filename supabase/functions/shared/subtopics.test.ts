import { describe, it } from '@std/testing/bdd';
import { expect } from '@std/expect';

import { ALL_SUBTOPIC_KEYS, JS_SUBTOPIC_KEYS, subtopicLabel } from './subtopics.ts';

describe('subtopics allowlist', () => {
  it('содержит все JS-ключи и дополнительные разделы без дублей', () => {
    expect(new Set(ALL_SUBTOPIC_KEYS).size).toBe(ALL_SUBTOPIC_KEYS.length);
    expect(JS_SUBTOPIC_KEYS).toHaveLength(15);
    expect(ALL_SUBTOPIC_KEYS).toContain('react_effect_lifecycle');
    expect(ALL_SUBTOPIC_KEYS).toContain('ts_generics');
    expect(ALL_SUBTOPIC_KEYS).toContain('net_cors_preflight');
  });

  it('возвращает читаемую метку по ключу и fallback на сам ключ', () => {
    expect(subtopicLabel('event_loop')).toBe('Event Loop');
    expect(subtopicLabel('unknown_key')).toBe('unknown_key');
  });
});
