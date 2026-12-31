import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { PrefetchLink } from "@/components/prefetch-link";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { getPortfolio } from "@/lib/portfolio";
import { getPosts } from "@/lib/writing";

const blogTints = [
  { tint: "#e2e8f0", ink: "#7389a6" },
  { tint: "#dce9df", ink: "#6f9678" },
  { tint: "#e5e2ef", ink: "#8c82b2" },
];

const { writing } = getPortfolio();

export const metadata: Metadata = {
  title: "Blog",
  description: writing.blogIntro,
  alternates: { canonical: "/blog" },
  openGraph: { title: "Blog", description: writing.blogIntro, url: "/blog" },
};

export default function BlogIndex() {
  const content = getPortfolio();

  return (
    <>
      <SiteHeader content={content} />
      <main id="main-content" tabIndex={-1}>
        <section className="page-intro shell"><p className="kicker">Blog</p><h1>{content.writing.blogTitle}</h1><p>{content.writing.blogIntro}</p></section>
        <section className="entry-list writing-grid shell">{getPosts().map((post, index) => { const palette = blogTints[index % blogTints.length]; return <PrefetchLink key={post.slug} href={`/blog/${post.slug}`} className="project-link writing-card entry-row"><div className={`tile-art${post.image ? " has-image" : ""}`} style={{ "--project-tint": palette.tint, "--project-ink": palette.ink, backgroundImage: post.image ? `url(${post.image})` : undefined } as CSSProperties}><span className="project-word" aria-hidden="true">{post.title}</span></div><div className="tile-copy"><h2>{post.title}</h2></div></PrefetchLink>; })}</section>
      </main>
      <SiteFooter content={content} />
    </>
  );
}
