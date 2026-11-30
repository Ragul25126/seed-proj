import type { Metadata } from 'next';
import { PeopleClient } from '@/components/people/PeopleClient';

export const metadata: Metadata = {
  title: 'People',
  description:
    'Meet the engineering directors, technical leads, and specialists at SEED Engineering Consultants.',
};

export default function PeoplePage() {
  return <PeopleClient />;
}
