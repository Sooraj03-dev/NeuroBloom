'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { configured, safeNext } from '@/lib/config';
import { browserClient } from '@/lib/supabase/browser';

/**
 * Handles Supabase implicit hash fragments (#access_token=... or #error_description=...)
 * when an auth redirect lands on a page without hitting /auth/callback query params.
 */
export function AuthHashHandler({ next = '/dashboard' }: { next?: string }) {
  const router = useRouter();

  useEffect(() => {
    if (!configured || typeof window === 'undefined' || !window.location.hash) return;
    const raw = window.location.hash.slice(1);
    if (!raw.includes('access_token=') && !raw.includes('error=')) return;

    const params = new URLSearchParams(raw);
    if (params.get('error') || params.get('error_description')) {
      router.replace('/login?message=link');
      return;
    }

    const access_token = params.get('access_token');
    const refresh_token = params.get('refresh_token');
    if (!access_token || !refresh_token) return;

    const type = params.get('type');
    const target = type === 'recovery' ? '/reset-password' : safeNext(next);

    let active = true;
    void browserClient()
      .auth.setSession({ access_token, refresh_token })
      .then(({ error }) => {
        if (!active) return;
        router.replace(error ? '/login?message=link' : target);
        router.refresh();
      });

    return () => {
      active = false;
    };
  }, [next, router]);

  return null;
}
