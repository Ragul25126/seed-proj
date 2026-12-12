import React from 'react';
import { requireAdmin } from '../../../../lib/supabase/server';
import { getMediaContentCached } from '../../../../lib/supabase/cached-queries';
import MediaAdminClient from './MediaAdminClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Media | SEED Admin Dashboard',
  description: 'Manage In the Media, Industry Recognition and award cards on the public Media page.',
};

export default async function MediaAdminPage() {
  await requireAdmin();
  const { items, awardGroups, itemsFromDb, groupsFromDb, tablesMissing, error } = await getMediaContentCached();

  return (
    <div className="space-y-6">
      <MediaAdminClient
        initialItems={itemsFromDb ? items : []}
        initialGroups={groupsFromDb ? awardGroups : []}
        editable={itemsFromDb && groupsFromDb}
        tablesMissing={tablesMissing}
        loadError={error}
      />
    </div>
  );
}
