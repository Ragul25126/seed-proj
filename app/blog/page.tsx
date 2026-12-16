import BlogPageClient, { type ArticleItem, type AwardGroupCard } from '@/components/blog/BlogPageClient';
import { getMediaContentCached } from '@/lib/supabase/cached-queries';
import { formatCardDate, type MediaItem } from '@/lib/media';
import LiveRefresh from '@/components/realtime/LiveRefresh';

// Rendered per request so CMS edits show up on the very next load.
export const dynamic = 'force-dynamic';

function toCard(item: MediaItem): ArticleItem {
  return {
    slug: item.slug,
    headline: item.title,
    // Card pop-up button label keys off this; all /blog cards used "Media Coverage".
    category: 'Media Coverage',
    date: formatCardDate(item.published_on),
    desc: item.summary,
    image: item.images[0] || '/seedlogo.png',
    secondaryImage: item.images[1],
  };
}

export default async function BlogPage() {
  const { items, awardGroups } = await getMediaContentCached();

  const mediaCoverages = items.filter((i) => i.section === 'media').map(toCard);
  const awardsRecognition = items.filter((i) => i.section === 'recognition').map(toCard);
  const awards: AwardGroupCard[] = awardGroups.map((g) => ({ organization: g.organization, items: g.entries }));

  return (
    <>
      <BlogPageClient
        mediaCoverages={mediaCoverages}
        awardsRecognition={awardsRecognition}
        awards={awards}
      />
      <LiveRefresh tables={['media_items', 'award_groups']} />
    </>
  );
}
