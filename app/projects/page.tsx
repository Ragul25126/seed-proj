import { getProjectsSummary } from '@/lib/projects';
import ProjectsContentWrapper from './ProjectsContent';
import LiveRefresh from '@/components/realtime/LiveRefresh';

// Rendered per request so a CMS save is never hidden behind cached HTML. The data
// itself stays in the tagged Data Cache (getProjectsSummary), which every project
// mutation invalidates, so rendering remains fast.
export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Projects Portfolio',
  description:
    "Explore SEED Engineering's portfolio of landmark projects across hospitality, residential, commercial, healthcare, and infrastructure sectors.",
  alternates: {
    canonical: '/projects',
  },
  openGraph: {
    title: 'Projects Portfolio — SEED Engineering',
    description:
      "Explore SEED Engineering's portfolio of landmark projects across hospitality, residential, commercial, healthcare, and infrastructure sectors.",
    images: ['/seedlogo.png'],
  },
};

/**
 * /projects — Server Component
 *
 * Fetches lightweight project summaries ordered by display_order ASC.
 * Secondary gallery images are loaded on-demand via /api/project-images when
 * a project modal is opened, drastically reducing initial RSC payload size.
 */
export default async function ProjectsPage() {
  const projects = await getProjectsSummary();

  return (
    <>
      <ProjectsContentWrapper projects={projects as any} />
      <LiveRefresh tables={['projects', 'project_images']} />
    </>
  );
}

