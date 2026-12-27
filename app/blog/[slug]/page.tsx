import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrefetchLink } from "@/components/prefetch-link";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { getPortfolio, siteUrl } from "@/lib/portfolio";
import { formatDate, getPost, getPosts, sanitizeHtml } from "@/lib/writing";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getPost((await params).slug);
  return post
    ? {
        title: post.title,
        description: post.summary,
        alternates: { canonical: `/blog/${post.slug}` },
        openGraph: {
          type: "article",
          title: post.title,
          description: post.summary,
          url: `/blog/${post.slug}`,
          publishedTime: post.date,
        },
      }
    : {};
}

export default async function BlogPost({ params }: Props) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const content = getPortfolio();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    url: `${siteUrl}/blog/${post.slug}`,
    author: {
      "@type": "Person",
      name: content.profile.name,
      url: siteUrl,
    },
  };

  return (
    <>
      <SiteHeader content={content} />
      <main id="main-content" tabIndex={-1}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <article className="post shell">
          <PrefetchLink href="/blog" className="back-link"><b>‹</b> Blog</PrefetchLink>
          <time dateTime={post.date}>{formatDate(post.date)}</time>
          <h1>{post.title}</h1>
          <p className="post-summary">{post.summary}</p>
          <div className="prose" dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.html) }} />
        </article>
      </main>
      <SiteFooter content={content} />
    </>
  );
}
