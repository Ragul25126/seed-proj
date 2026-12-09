import React from 'react';
import { requireAdmin } from '../../../../lib/supabase/server';
import { getAllPeopleCached } from '../../../../lib/supabase/cached-queries';
import PeopleAdminClient from './PeopleAdminClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'People | SEED Admin Dashboard',
  description: 'Manage team members shown on the public People page.',
};

export default async function PeopleAdminPage() {
  await requireAdmin();
  const { people, tableMissing, error } = await getAllPeopleCached();

  return (
    <div className="space-y-6">
      <PeopleAdminClient initialPeople={people} tableMissing={tableMissing} loadError={tableMissing ? null : error} />
    </div>
  );
}
