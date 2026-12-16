'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

export type LiveTable = 'projects' | 'project_images' | 'people' | 'media_items' | 'award_groups' | 'vacancies';

/**
 * Keeps an open public page in sync with the CMS without a manual reload.
 *
 * Subscribes to Supabase Realtime changes on the given tables and, when one
 * arrives, calls router.refresh(): the server components re-render with fresh
 * data while client state (active filters, tabs, open modals, scroll position)
 * is preserved. Renders nothing, so page layout is unaffected.
 *
 * Fallback: also refreshes (throttled) when the tab regains focus, which covers
 * changes Realtime cannot deliver to anonymous visitors (e.g. a vacancy being
 * deactivated is hidden by RLS) or tables not yet in the realtime publication.
 */
export default function LiveRefresh({ tables }: { tables: LiveTable[] }) {
  const router = useRouter();
  const tableKey = tables.join(',');

  useEffect(() => {
    let cancelled = false;
    let lastRefresh = Date.now();
    const timers: ReturnType<typeof setTimeout>[] = [];
    let supabase: SupabaseClient | null = null;
    let channel: RealtimeChannel | null = null;

    const refreshNow = () => {
      lastRefresh = Date.now();
      router.refresh();
    };

    // The CMS action writes the row first and revalidates the server cache right
    // after, so give it a moment before re-fetching; the second pass is a safety
    // net in case that revalidation was slow.
    const scheduleRefresh = () => {
      timers.forEach(clearTimeout);
      timers.length = 0;
      timers.push(setTimeout(refreshNow, 1000), setTimeout(refreshNow, 4000));
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastRefresh > 15000) {
        refreshNow();
      }
    };

    // Load the Supabase client only after the page has settled so it never
    // competes with first paint.
    const startTimer = setTimeout(async () => {
      const { createClient } = await import('@/lib/supabase/client');
      if (cancelled) return;
      const client = createClient();
      supabase = client;
      const ch = client.channel(`live-refresh:${tableKey}:${Math.random().toString(36).slice(2)}`);
      for (const table of tableKey.split(',')) {
        ch.on('postgres_changes', { event: '*', schema: 'public', table }, scheduleRefresh);
      }
      channel = ch.subscribe();
    }, 2000);

    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      clearTimeout(startTimer);
      timers.forEach(clearTimeout);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
      if (supabase && channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [router, tableKey]);

  return null;
}
