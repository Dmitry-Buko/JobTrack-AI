import { afterEach, describe, expect, it } from 'vitest';

import {
  DEFAULT_PROFILE,
  buildSearchProfileFromUser,
  loadProfile,
  loadRegion,
  parseListInput,
  saveProfile,
  saveRegion,
  searchProfileSchema,
} from './profile';

describe('parseListInput', () => {
  it('режет по запятым, точкам с запятой и переносам строк', () => {
    expect(parseListInput('React, TypeScript; CSS\nVue')).toEqual([
      'React',
      'TypeScript',
      'CSS',
      'Vue',
    ]);
  });

  it('убирает дубли без учёта регистра и пустые части', () => {
    expect(parseListInput('react, React,, REACT, vue')).toEqual(['react', 'vue']);
  });

  it('ограничивает список 30 значениями', () => {
    expect(parseListInput(Array.from({ length: 40 }, (_, i) => `s${i}`).join(','))).toHaveLength(30);
  });
});

describe('searchProfileSchema', () => {
  it('требует роль минимум из 2 символов', () => {
    expect(searchProfileSchema.safeParse({ ...DEFAULT_PROFILE, role: 'F' }).success).toBe(false);
    expect(
      searchProfileSchema.safeParse({ ...DEFAULT_PROFILE, role: 'Frontend Developer' }).success,
    ).toBe(true);
  });

  it('принимает валидный уровень и навыки', () => {
    const parsed = searchProfileSchema.safeParse({
      role: 'Frontend Developer',
      skills: ['React', 'TypeScript'],
      level: 'junior_plus',
      locations: ['Минск'],
    });
    expect(parsed.success).toBe(true);
  });
});

describe('профиль в localStorage', () => {
  afterEach(() => localStorage.clear());

  it('сохраняется и читается обратно', () => {
    const profile = { role: 'Backend Dev', skills: ['Node.js'], level: 'middle' as const, locations: [] };
    saveProfile(profile);
    expect(loadProfile()).toEqual(profile);
  });

  it('битые данные откатываются к дефолту', () => {
    localStorage.setItem('job-market:profile', '{"role": 123}');
    expect(loadProfile()).toEqual(DEFAULT_PROFILE);
  });

  it('сохраняет и читает регион поиска', () => {
    expect(loadRegion()).toBe('belarus');
    saveRegion('worldwide');
    expect(loadRegion()).toBe('worldwide');
  });

  it('строит параметры поиска из профиля пользователя и навыков по убыванию уровня', () => {
    const derived = buildSearchProfileFromUser(
      {
        id: 'u1',
        full_name: 'Иван',
        target_role: 'React Frontend Developer',
        experience_level: 'Junior+',
        experience_summary: null,
        created_at: '',
        updated_at: '',
      },
      [
        { id: '1', user_id: 'u1', name: 'CSS', self_assessed_level: 2, notes: null, created_at: '', updated_at: '' },
        { id: '2', user_id: 'u1', name: 'TypeScript', self_assessed_level: 5, notes: null, created_at: '', updated_at: '' },
        { id: '3', user_id: 'u1', name: 'React', self_assessed_level: 4, notes: null, created_at: '', updated_at: '' },
      ],
    );
    expect(derived).toEqual({
      role: 'React Frontend Developer',
      level: 'junior_plus',
      skills: ['TypeScript', 'React', 'CSS'],
    });
  });
});
