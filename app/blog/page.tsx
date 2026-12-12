import BlogPageClient, { type ArticleItem, type AwardGroupCard } from '@/components/blog/BlogPageClient';
import { getMediaContentCached } from '@/lib/supabase/cached-queries';
import { formatCardDate, type MediaItem } from '@/lib/media';

// Cached HTML, refreshed at most every 60s; CMS edits revalidate /blog immediately.
export const revalidate = 60;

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
    <BlogPageClient
      mediaCoverages={mediaCoverages}
      awardsRecognition={awardsRecognition}
      awards={awards}
    />
  );
}
