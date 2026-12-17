import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';

import { supabase } from '@/lib/supabase';
import type {
  BoardContent,
  NoteBoard,
  NoteBoardInsert,
  NoteBoardMetaUpdate,
} from '@/types/notes';

import { EMPTY_BOARD_CONTENT, type PresetBoardTopic } from '../lib/presets';
import { parseBoardContent } from '../lib/schema';

interface RequestError {
  message: string;
}

interface RawNoteBoardRow extends Omit<NoteBoard, 'content'> {
  content: unknown;
}

function normalizeBoard(row: RawNoteBoardRow): NoteBoard {
  return {
    ...row,
    content: parseBoardContent(row.content),
  };
}

export const notesApi = createApi({
  reducerPath: 'notesApi',
  baseQuery: fakeBaseQuery<RequestError>(),
  tagTypes: ['NoteBoard', 'NoteBoardList'],
  endpoints: (builder) => ({
    getBoards: builder.query<NoteBoard[], void>({
      queryFn: async () => {
        const { data, error } = await supabase
          .from('note_boards')
          .select('*')
          .order('updated_at', { ascending: false });
        if (error) return { error: { message: error.message } };
        return {
          data: ((data ?? []) as RawNoteBoardRow[]).map(normalizeBoard),
        };
      },
      providesTags: ['NoteBoardList'],
    }),

    getBoard: builder.query<NoteBoard | null, string>({
      queryFn: async (id) => {
        const { data, error } = await supabase
          .from('note_boards')
          .select('*')
          .eq('id', id)
          .maybeSingle();
        if (error) return { error: { message: error.message } };
        return {
          data: data ? normalizeBoard(data as RawNoteBoardRow) : null,
        };
      },
      providesTags: (_result, _error, id) => [{ type: 'NoteBoard', id }],
    }),

    ensurePresetBoard: builder.mutation<NoteBoard, PresetBoardTopic>({
      queryFn: async (preset) => {
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) return { error: { message: 'Требуется вход в аккаунт' } };

        const { data: existing, error: selectError } = await supabase
          .from('note_boards')
          .select('*')
          .eq('slug', preset.slug)
          .maybeSingle();

        if (selectError) return { error: { message: selectError.message } };
        if (existing) {
          return { data: normalizeBoard(existing as RawNoteBoardRow) };
        }

        const { data: inserted, error: insertError } = await supabase
          .from('note_boards')
          .insert({
            user_id: userData.user.id,
            slug: preset.slug,
            title: preset.title,
            description: preset.description,
            color: preset.color,
            is_preset: true,
            content: EMPTY_BOARD_CONTENT,
          })
          .select()
          .single();

        if (insertError) {
          // Если параллельный запрос успел создать ту же доску (unique violation 23505)
          if (insertError.code === '23505') {
            const { data: retry, error: retryError } = await supabase
              .from('note_boards')
              .select('*')
              .eq('slug', preset.slug)
              .single();
            if (retryError) return { error: { message: retryError.message } };
            return { data: normalizeBoard(retry as RawNoteBoardRow) };
          }
          return { error: { message: insertError.message } };
        }

        return { data: normalizeBoard(inserted as RawNoteBoardRow) };
      },
      invalidatesTags: ['NoteBoardList'],
    }),

    createBoard: builder.mutation<NoteBoard, NoteBoardInsert>({
      queryFn: async (input) => {
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) return { error: { message: 'Требуется вход в аккаунт' } };

        const { data, error } = await supabase
          .from('note_boards')
          .insert({
            user_id: userData.user.id,
            slug: input.slug ?? null,
            title: input.title.trim(),
            description: input.description?.trim() || null,
            color: input.color,
            is_preset: input.is_preset ?? false,
            content: input.content ?? EMPTY_BOARD_CONTENT,
          })
          .select()
          .single();

        if (error) return { error: { message: error.message } };
        return { data: normalizeBoard(data as RawNoteBoardRow) };
      },
      invalidatesTags: ['NoteBoardList'],
    }),

    updateBoardMeta: builder.mutation<
      NoteBoard,
      { id: string; changes: NoteBoardMetaUpdate }
    >({
      queryFn: async ({ id, changes }) => {
        const payload: NoteBoardMetaUpdate = {
          ...(changes.title !== undefined ? { title: changes.title.trim() } : {}),
          ...(changes.description !== undefined
            ? { description: changes.description?.trim() || null }
            : {}),
          ...(changes.color !== undefined ? { color: changes.color } : {}),
        };
        const { data, error } = await supabase
          .from('note_boards')
          .update(payload)
          .eq('id', id)
          .select()
          .single();
        if (error) return { error: { message: error.message } };
        return { data: normalizeBoard(data as RawNoteBoardRow) };
      },
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'NoteBoard', id },
        'NoteBoardList',
      ],
    }),

    saveBoardContent: builder.mutation<
      NoteBoard,
      { id: string; content: BoardContent }
    >({
      queryFn: async ({ id, content }) => {
        const { data, error } = await supabase
          .from('note_boards')
          .update({ content })
          .eq('id', id)
          .select()
          .single();
        if (error) return { error: { message: error.message } };
        return { data: normalizeBoard(data as RawNoteBoardRow) };
      },
      onQueryStarted: async ({ id, content }, { dispatch, queryFulfilled }) => {
        const now = new Date().toISOString();
        const patchDetail = dispatch(
          notesApi.util.updateQueryData('getBoard', id, (draft) => {
            if (draft) {
              draft.content = content;
              draft.updated_at = now;
            }
          }),
        );
        const patchList = dispatch(
          notesApi.util.updateQueryData('getBoards', undefined, (draft) => {
            const target = draft.find((item) => item.id === id);
            if (target) {
              target.content = content;
              target.updated_at = now;
            }
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patchDetail.undo();
          patchList.undo();
        }
      },
    }),

    deleteBoard: builder.mutation<void, string>({
      queryFn: async (id) => {
        const { error } = await supabase.from('note_boards').delete().eq('id', id);
        if (error) return { error: { message: error.message } };
        return { data: undefined };
      },
      invalidatesTags: (_result, _error, id) => [
        { type: 'NoteBoard', id },
        'NoteBoardList',
      ],
    }),
  }),
});

export const {
  useGetBoardsQuery,
  useGetBoardQuery,
  useEnsurePresetBoardMutation,
  useCreateBoardMutation,
  useUpdateBoardMetaMutation,
  useSaveBoardContentMutation,
  useDeleteBoardMutation,
} = notesApi;
