/**
 * Media page (/blog) content model shared by the public pages, the admin CMS
 * (/admin/dashboard/media) and the seed migration.
 *
 * Supabase tables (see supabase/migrations/20261212_create_media.sql):
 *   - media_items   → "In the Media" + "Industry Recognition" cards and their /blog/[slug] pages
 *   - award_groups  → "Award-winning engineering excellence" cards with their entries
 *
 * The static data below mirrors what /blog rendered before the CMS existed and is
 * used as a fallback whenever the tables are missing or unreachable.
 */
import { fallbackPosts, type BlogPostItem } from './blog';

export type MediaSection = 'media' | 'recognition';

export interface MediaItem {
  id: string;
  slug: string;
  section: MediaSection;
  title: string;
  /** Category label shown on the detail page header (e.g. "Media Coverage", "Awards & Recognition"). */
  category: string;
  /** Short text on the /blog card and in the preview pop-up. */
  summary: string;
  /** Lead paragraph under the title on the detail page (falls back to summary). */
  excerpt: string | null;
  /** Full article / award description (paragraphs separated by a blank line). */
  content: string;
  /** Publication / award date, YYYY-MM-DD. */
  published_on: string;
  /** First image is the cover; 2+ images turn the detail page into a slider. */
  images: string[];
  display_order: number;
}

export interface AwardEntry {
  category: string;
  details: string;
}

export interface AwardGroup {
  id: string;
  organization: string;
  entries: AwardEntry[];
  display_order: number;
}

export const DEFAULT_CATEGORY: Record<MediaSection, string> = {
  media: 'Media Coverage',
  recognition: 'Awards & Recognition',
};

/** Card layout of /blog before the CMS: section, order and (where it differed) the card text. */
const FALLBACK_LAYOUT: { slug: string; section: MediaSection; summary?: string }[] = [
  {
    slug: 'seed-engineering-latest-news',
    section: 'media',
    summary:
      'SEED Engineering has been featured in MEP Middle East’s Top MEP Consultants Powerlist 2026, recognising the firm’s presence and contribution to the region’s MEP engineering industry.',
  },
  { slug: 'sustainable-mep-solutions-wasl-tower', section: 'media' },
  { slug: 'east-africa-improves-ease-of-doing-business-2022', section: 'media' },
  { slug: 'delivering-efficiency-in-conversation-with-sanu-mathew', section: 'media' },
  { slug: 'sanu-mathew-executive-of-the-year', section: 'recognition' },
  { slug: 'st-regis-branded-residences-honourable-achievement', section: 'recognition' },
  { slug: 'wasl-tower-mep-project-of-the-year', section: 'recognition' },
  { slug: 'wasl-tower-mixed-use-project-of-the-year', section: 'recognition' },
];

export const fallbackMediaItems: MediaItem[] = FALLBACK_LAYOUT.map((entry) => {
  const post = fallbackPosts.find((p) => p.slug === entry.slug)!;
  const order = FALLBACK_LAYOUT.filter((e) => e.section === entry.section).indexOf(entry) + 1;
  return {
    id: post._id,
    slug: post.slug,
    section: entry.section,
    title: post.title,
    category: post.category,
    summary: entry.summary ?? post.excerpt,
    excerpt: entry.summary ? post.excerpt : null,
    content: post.content,
    published_on: post.publishedAt.slice(0, 10),
    images: post.images && post.images.length > 0 ? post.images : [post.image],
    display_order: order,
  };
});

export const fallbackAwardGroups: AwardGroup[] = [
  {
    organization: 'Big Project Middle East Awards 2026',
    entries: [
      { category: 'MEP Project of the Year', details: 'Winner – Wasl Tower' },
      { category: 'Project of the Year (Residential)', details: 'Honourable Achievement – The St. Regis Branded Residences' },
    ],
  },
  {
    organization: 'ISHRAE UAE MEERA Awards',
    entries: [
      { category: '2026 – MEP Project of the Year', details: 'Highly Commended – Hilton & Holiday Inn' },
      { category: '2025 – Project of the Year', details: 'Highly Commended – Wasl Tower' },
    ],
  },
  {
    organization: 'MEP Middle East Awards 2026',
    entries: [{ category: 'Mechanical Project of the Year', details: 'Highly Commended – Wasl Tower' }],
  },
  {
    organization: 'Middle East Consultant Awards 2025',
    entries: [{ category: 'Executive of the Year – Male', details: 'Honourable Achievement – Sanu Mathew' }],
  },
  {
    organization: 'Construction Week Awards 2026',
    entries: [{ category: 'Mixed use project of the year', details: 'Winner - wasl Tower' }],
  },
].map((g, idx) => ({ id: `fallback-award-${idx + 1}`, display_order: idx + 1, ...g }));

/** "9 Dec 2025" — the card date format used on /blog. */
export function formatCardDate(isoDate: string): string {
  const d = new Date(`${isoDate}T09:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** Adapt a media item to the shape the /blog/[slug] detail page renders. */
export function toBlogPost(item: MediaItem): BlogPostItem {
  return {
    _id: item.id,
    slug: item.slug,
    title: item.title,
    category: item.category,
    excerpt: item.excerpt || item.summary,
    publishedAt: `${item.published_on}T09:00:00Z`,
    image: item.images[0] || '',
    images: item.images.length > 1 ? item.images : undefined,
    content: item.content,
  };
}

/**
 * Convert Windows/old-Mac line endings to "\n". Text pasted through Windows tools
 * (e.g. the SQL editor or a textarea) arrives as "\r\n", which would break the
 * blank-line paragraph splitting on the detail page.
 */
export function normaliseNewlines(text: string): string {
  return text.replace(/\r\n?/g, '\n');
}

/** Normalise a DB row (jsonb columns, nullable text, line endings) into a MediaItem. */
export function normaliseMediaRow(row: any): MediaItem {
  const images = Array.isArray(row.images) ? row.images.filter((s: unknown) => typeof s === 'string' && s) : [];
  return {
    id: row.id,
    slug: row.slug,
    section: row.section === 'recognition' ? 'recognition' : 'media',
    title: row.title || '',
    category: row.category || DEFAULT_CATEGORY[row.section === 'recognition' ? 'recognition' : 'media'],
    summary: normaliseNewlines(row.summary || ''),
    excerpt: row.excerpt ? normaliseNewlines(row.excerpt) : null,
    content: normaliseNewlines(row.content || ''),
    published_on: typeof row.published_on === 'string' ? row.published_on.slice(0, 10) : '',
    images,
    display_order: Number(row.display_order) || 0,
  };
}

export function normaliseAwardGroupRow(row: any): AwardGroup {
  const entries = Array.isArray(row.entries)
    ? row.entries
        .filter((e: any) => e && (e.category || e.details))
        .map((e: any) => ({ category: String(e.category || ''), details: String(e.details || '') }))
    : [];
  return {
    id: row.id,
    organization: row.organization || '',
    entries,
    display_order: Number(row.display_order) || 0,
  };
}
