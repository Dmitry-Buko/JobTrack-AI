import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import type { Application } from '@/types/application';

import { ApplicationsTable } from './ApplicationsTable';

const sample: Application = {
  id: 'app-1',
  user_id: 'u1',
  company: 'Acme',
  position: 'Frontend Developer',
  url: null,
  description: null,
  location: 'Минск',
  work_format: 'remote',
  salary_min: 1500,
  salary_max: 2500,
  status: 'applied',
  priority: 'medium',
  applied_at: '2026-12-01',
  next_action_at: '2026-12-10',
  recruiter_name: 'Елена',
  recruiter_contact: '@elena_hr',
  source_channel: 'telegram',
  notes: 'Отправил резюме',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

describe('ApplicationsTable', () => {
  it('отображает поля рекрутера и сохраняет inline-изменения комментария и канала', () => {
    const onUpdate = vi.fn();
    render(
      <MemoryRouter>
        <ApplicationsTable
          applications={[sample]}
          onUpdate={onUpdate}
          onCreate={vi.fn()}
          onDelete={vi.fn()}
        />
      </MemoryRouter>,
    );

    const noteInput = screen.getByLabelText('Комментарий') as HTMLInputElement;
    expect(noteInput.value).toBe('Отправил резюме');

    fireEvent.change(noteInput, { target: { value: 'Созвон в четверг' } });
    fireEvent.blur(noteInput);
    expect(onUpdate).toHaveBeenCalledWith(sample, { notes: 'Созвон в четверг' });

    const channelSelect = screen.getByLabelText('Канал отклика') as HTMLSelectElement;
    fireEvent.change(channelSelect, { target: { value: 'linkedin' } });
    expect(onUpdate).toHaveBeenCalledWith(sample, { source_channel: 'linkedin' });
  });
});
