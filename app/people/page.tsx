import type { Metadata } from 'next';
import { PeopleClient } from '@/components/people/PeopleClient';
import { getAllPeopleCached } from '@/lib/supabase/cached-queries';
import LiveRefresh from '@/components/realtime/LiveRefresh';
import { peopleData, type PersonMember } from '@/src/data/people';

// Rendered per request so CMS edits show up on the very next load.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'People',
  description:
    'Meet the engineering directors, technical leads, and specialists at SEED Engineering Consultants.',
};

const PLACEHOLDER_PHOTO = '/seedlogo.png';

export default async function PeoplePage() {
  const { people: rows, error } = await getAllPeopleCached();

  // Fall back to the built-in list if the CMS table is missing or unreachable.
  // An empty (but reachable) table is respected, so deletions in the CMS stick.
  const people: PersonMember[] = error
    ? peopleData
    : rows.map((row) => ({
        id: row.id,
        name: row.name,
        designation: row.designation,
        photo: row.photo || PLACEHOLDER_PHOTO,
        department: row.department || undefined,
        bio: row.bio || undefined,
        linkedin: row.linkedin || undefined,
      }));

  return (
    <>
      <PeopleClient people={people} />
      <LiveRefresh tables={['people']} />
    </>
  );
}
