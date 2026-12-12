import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { BlogBackButton } from '@/components/blog/BlogBackButton';
import { BlogImageSlider } from '@/components/blog/BlogImageSlider';
import { fallbackPosts, type BlogPostItem } from '@/lib/blog';
import { toBlogPost } from '@/lib/media';
import { getMediaContentCached } from '@/lib/supabase/cached-queries';
import { formatPerformanceText } from '@/lib/typography';

// Cached per slug, refreshed at most every 60s; CMS edits revalidate immediately.
// Slugs added later in the CMS render on first request (dynamicParams defaults to true).
export const revalidate = 60;

/** All posts from the Media CMS (or the static fallback), existing posts in their original order. */
async function getAllPosts(): Promise<BlogPostItem[]> {
  const { items, itemsFromDb } = await getMediaContentCached();
  if (!itemsFromDb) return fallbackPosts;
  const legacyOrder = new Map(fallbackPosts.map((p, idx) => [p.slug, idx]));
  return items
    .map((item, idx) => ({ post: toBlogPost(item), rank: legacyOrder.get(item.slug) ?? fallbackPosts.length + idx }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ post }) => post);
}

function escapeHtml(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatDate(iso?: string) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export async function generateStaticParams() {
  const allPosts = await getAllPosts();
  return allPosts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const allPosts = await getAllPosts();
  const post = allPosts.find((p) => p.slug === params.slug);
  if (!post) {
    return {
      title: 'Article Not Found | SEED Engineering',
      description: 'The requested article could not be found.',
    };
  }
  return {
    title: post.title,
    description: post.excerpt || `Read ${post.title} by SEED Engineering.`,
    alternates: {
      canonical: `/blog/${encodeURIComponent(post.slug.trim())}`,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt || `Read ${post.title} by SEED Engineering.`,
      images: post.image ? [{ url: post.image }] : ['/seedlogo.png'],
    },
  };
}

export default async function BlogPost({ params }: { params: { slug: string } }) {
  const allPosts = await getAllPosts();
  const post = allPosts.find((p) => p.slug === params.slug);

  if (!post) {
    notFound();
  }

  const sameCategoryPosts = allPosts.filter((p) => p.slug !== params.slug && p.category?.toLowerCase() === post.category?.toLowerCase());
  const otherCategoryPosts = allPosts.filter((p) => p.slug !== params.slug && p.category?.toLowerCase() !== post.category?.toLowerCase());
  const relatedPosts = [...sameCategoryPosts, ...otherCategoryPosts].slice(0, 3);

  return (
    <div className="bg-[#0b0f19] min-h-screen text-white pt-40 pb-24">
      <div className="container mx-auto px-6 lg:px-12">
        
        {/* Back Link */}
        <div className="mb-8 max-w-4xl mx-auto">
          <BlogBackButton 
            className="text-gold text-xs font-bold tracking-[0.15em] uppercase hover:underline inline-flex items-center gap-2"
          >
            {post.category?.toLowerCase() === 'media coverage'
              ? '← BACK TO MEDIA & COVERAGES'
              : post.slug === 'wasl-tower-mixed-use-project-of-the-year'
                ? '← Back to Industry Recognition'
                : '← Back to Insights'}
          </BlogBackButton>
        </div>

        {/* Article Title & Header */}
        <div className="max-w-4xl mx-auto mb-10">
          <p className="text-gold text-xs font-bold tracking-[0.2em] uppercase mb-4">
            {post.category} <span className="text-white/30 mx-2">·</span> {formatDate(post.publishedAt)}
          </p>
          <h1 className="text-3xl md:text-5xl font-sans font-bold text-white mb-6 leading-tight">
            {formatPerformanceText(post.title)}
          </h1>
          <p className="text-lg md:text-xl text-slate-300 font-light leading-relaxed">
            {formatPerformanceText(post.excerpt)}
          </p>
        </div>

        {/* High Resolution Full Picture Display */}
        {'images' in post && Array.isArray(post.images) && post.images.length > 1 ? (
          <BlogImageSlider images={post.images} alt={post.title} />
        ) : post.image ? (
          <div className="max-w-4xl mx-auto mb-12 overflow-hidden rounded-sm border border-white/10 shadow-2xl bg-[#060e25]">
            <img 
              src={post.image} 
              alt={post.title} 
              className="w-full h-auto object-cover block"
            />
          </div>
        ) : null}

        {/* Article Body Content */}
        <section className="pt-0">
          <div className="max-w-3xl mx-auto text-slate-300 font-light leading-relaxed text-base md:text-lg space-y-6">
            {post.content ? (
              <div
                dangerouslySetInnerHTML={{
                  __html: escapeHtml(post.content)
                    .replace(/\n\n/g, '<br/><br/>')
                    .replace(/(pe)(r)(formance)/gi, '<span class="word-performance">$1<span class="rf-fix">$2</span>$3</span>'),
                }}
              />
            ) : (
              <p className="text-slate-400 italic">Full article content is not available yet.</p>
            )}
          </div>
        </section>

        {/* More Like This Section */}
        {relatedPosts.length > 0 && (
          <div className="max-w-5xl mx-auto pt-16 border-t border-white/10 mt-16">
            <div className="mb-12">
              <span className="text-gold text-[10px] font-semibold tracking-[0.2em] uppercase mb-3 block">RELATED CONTENT</span>
              <h2 className="text-2xl md:text-3xl font-sans font-bold text-white">More Like This</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {relatedPosts.map((news, idx) => (
                <div
                  key={idx}
                  className="bg-[#0f172a] border border-white/8 p-6 rounded-sm h-full flex flex-col justify-between group hover:border-gold/40 transition-colors cursor-pointer"
                >
                  <div>
                    <Link href={`/blog/${news.slug}`} className="block relative aspect-[16/9] w-full mb-6 overflow-hidden rounded-sm bg-[#060e25]">
                      <img
                        src={news.image}
                        alt={news.title}
                        className="object-cover w-full h-full object-top transition-transform duration-700 group-hover:scale-105"
                      />
                    </Link>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-gold text-[10px] font-semibold tracking-[0.1em] uppercase">{news.category}</span>
                      <span className="text-slate-500 text-[11px]">{formatDate(news.publishedAt)}</span>
                    </div>
                    <Link href={`/blog/${news.slug}`}>
                      <h3 className="font-sans text-base font-bold text-white mb-2 group-hover:text-gold transition-colors line-clamp-2">{news.title}</h3>
                    </Link>
                    <p className="text-slate-400 text-[12px] font-light leading-relaxed mb-4 line-clamp-3">{news.excerpt}</p>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-white/5 mt-auto">
                    <Link
                      href={`/blog/${news.slug}`}
                      className="text-gold text-[11px] font-bold tracking-wider uppercase inline-flex items-center gap-1 hover:underline"
                    >
                      Read Full Article →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="max-w-3xl mx-auto pt-12 border-t border-white/10 mt-16 text-center">
          <BlogBackButton 
            className="inline-flex items-center justify-center px-10 py-5 bg-gold hover:bg-yellow-500 text-[#0b0f19] font-sans text-xs font-bold tracking-[0.15em] uppercase transition-colors duration-300 rounded-sm shadow-lg"
          >
            ← Return to All Insights
          </BlogBackButton>
        </div>

      </div>
    </div>
  );
}
