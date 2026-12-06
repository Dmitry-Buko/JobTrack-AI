import { useEffect, useRef } from 'react';

import { useAppDispatch } from '@/app/hooks';
import { aiApi } from '@/features/ai/api/aiApi';
import { applicationsApi } from '@/features/applications/api/applicationsApi';
import { sessionsApi } from '@/features/interview-coach/api/sessionsApi';
import { resetTestSession } from '@/features/interview-coach/testSession/testSessionSlice';
import { profileApi } from '@/features/profile/api/profileApi';
import { supabase } from '@/lib/supabase';

import { sessionCleared, sessionReady } from '../authSlice';

/**
 * Синхронизирует Redux с сессией Supabase: восстанавливает её после
 * перезагрузки страницы, реагирует на вход/выход в других вкладках
 * и сбрасывает кэши RTK Query при выходе или смене аккаунта.
 */
export function AuthListener() {
  const dispatch = useAppDispatch();
  const prevUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const resetUserCaches = () => {
      dispatch(applicationsApi.util.resetApiState());
      dispatch(profileApi.util.resetApiState());
      dispatch(sessionsApi.util.resetApiState());
      dispatch(aiApi.util.resetApiState());
      dispatch(resetTestSession());
    };

    const applySession = (user: { id: string; email?: string | null } | null) => {
      const prevId = prevUserIdRef.current;
      if (user) {
        if (prevId !== null && prevId !== user.id) {
          resetUserCaches();
        }
        prevUserIdRef.current = user.id;
        dispatch(sessionReady({ id: user.id, email: user.email ?? null }));
      } else {
        if (prevId !== null) {
          resetUserCaches();
        }
        prevUserIdRef.current = null;
        dispatch(sessionCleared());
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      applySession(data.session?.user ?? null);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session?.user ?? null);
    });

    return () => subscription.subscription.unsubscribe();
  }, [dispatch]);

  return null;
}
