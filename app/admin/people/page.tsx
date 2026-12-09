import { redirect } from 'next/navigation';

// Convenience alias: the CMS modules live under /admin/dashboard/*.
export default function AdminPeopleAlias() {
  redirect('/admin/dashboard/people');
}
