import Image from "next/image";
import { PrefetchLink } from "@/components/prefetch-link";
import { Reveal } from "@/components/reveal";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { UpdateBanner } from "@/components/update-banner";
import { getPortfolio, siteUrl } from "@/lib/portfolio";
import { getPosts } from "@/lib/writing";
import type { CSSProperties } from "react";

const blogTints = [
  { tint: "#e2e8f0", ink: "#7389a6" },
  { tint: "#dce9df", ink: "#6f9678" },
  { tint: "#e5e2ef", ink: "#8c82b2" },
];

export default function Home() {
  const content = getPortfolio();
  const { profile } = content;
  const allPosts = getPosts();
  const confessions = allPosts.find((post) => post.slug === "machine-learning-confessions");
  const posts = [...allPosts.filter((post) => post !== confessions).slice(0, 3), ...(confessions ? [confessions] : [])];
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.role,
    url: siteUrl,
    email: `mailto:${profile.email}`,
    sameAs: content.socials.map((s) => s.url),
  };

  return (
    <>
      <div id="top" />
      <SiteHeader content={content} home />
      <main id="main-content" tabIndex={-1}>
        <UpdateBanner />

        <section className="apple-hero shell">
          <h1>{profile.role}.</h1>
          <p className="hero-lede">{profile.intro}</p>
          <div className="hero-actions"><a className="button primary" href="#work">View work <b>›</b></a><a className="button text-button" href={`mailto:${profile.email}`}>Contact <b>↗</b></a></div>
          {profile.stats && <dl className="hero-stats">{profile.stats.map((stat) => <div key={stat.label}>{stat.value && <dt>{stat.value}</dt>}<dd>{stat.label}</dd></div>)}</dl>}
          <div className="hero-banner">
            <Image
              src="/images/hero-banner.jpg"
              alt={`${profile.name} triple-monitor workstation`}
              fill
              sizes="(max-width: 720px) 100vw, 1320px"
              priority
            />
          </div>
        </section>

        <section className="work-block" id="work"><div className="shell"><Reveal className="headline-row"><div><p className="kicker">Selected work</p><h2>Work that <span>shipped.</span></h2></div></Reveal></div><div className="project-rail shell">
          {content.projects.map((project, index) => <Reveal key={project.title} delay={index * 0.08} className={`project-tile tile-${index + 1}`}><PrefetchLink href={`/work/${project.slug}`} className="project-link"><div className={`tile-art${project.image ? " has-image" : ""}`} style={{ "--project-tint": project.accent, "--project-ink": project.accentDeep, backgroundImage: project.image ? `url(${project.image})` : undefined } as CSSProperties}><span className="project-word" aria-hidden="true">{project.title}</span></div><div className="tile-copy"><h3>{project.title}</h3>{project.tags.length > 0 && <div className="tile-tags">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}</div></PrefetchLink></Reveal>)}
        </div></section>

      <section className="about-apple" id="about"><div className="shell"><Reveal><div className="about-layout"><div className="about-avatar"><Image src="/images/avatar.jpg" alt={`${profile.name} portrait`} width={240} height={240} /></div><div className="about-copy"><p className="kicker">{content.about.eyebrow}</p><h2>{content.about.title}</h2><p>{content.about.body}</p><div className="availability-strip"><span>✦</span>{content.about.note}</div></div></div></Reveal></div></section>

      <section className="history shell" id="experience"><Reveal><p className="kicker">Experience</p><h2>Where I&apos;ve <span>built.</span></h2></Reveal><div className="history-list">{content.experience.map((item, index) => <Reveal key={item.company} delay={index*.06}><article className="history-row"><p>{item.period}</p><div><h3>{item.role}</h3><h4>{item.company}</h4></div><p>{item.description}</p></article></Reveal>)}</div><Reveal><div className="education-row"><p>Education</p><div>{content.education.map((item) => <p key={item.institution}><strong>{item.degree}</strong><br />{item.institution} <span>· {item.period}</span></p>)}</div></div></Reveal></section>

      {content.openSource && content.openSource.length > 0 && (
        <section className="open-source shell" id="open-source">
          <Reveal>
            <p className="kicker">Open source</p>
            <h2>Fixes merged<br /><span>upstream.</span></h2>
          </Reveal>
          <div className="open-source-list">
            {content.openSource.map((item, index) => (
              <Reveal key={`${item.repo}-${item.prLabel}`} delay={index * 0.06}>
                <article className="open-source-row">
                  <div className="open-source-meta">
                    <p className="open-source-repo">{item.repo}</p>
                    <span className="open-source-badge">{item.prLabel}</span>
                  </div>
                  <div className="open-source-body">
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    {item.tags && item.tags.length > 0 && (
                      <div className="tile-tags">
                        {item.tags.map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="open-source-links">
                    <a href={item.prUrl} target="_blank" rel="noreferrer" className="open-source-link">
                      View PR <span aria-hidden="true">↗</span>
                    </a>
                    {item.issueUrl && item.issueLabel && (
                      <a href={item.issueUrl} target="_blank" rel="noreferrer" className="open-source-link secondary">
                        {item.issueLabel} <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <section className="writing shell" id="writing"><Reveal><p className="kicker">{content.writing.eyebrow}</p><h2>{content.writing.title}</h2></Reveal><Reveal><div className="writing-col"><div className="writing-head"><h3>Latest posts</h3><PrefetchLink href="/blog">All posts</PrefetchLink></div><div className="writing-grid">{posts.map((post, index) => { const palette = blogTints[index % blogTints.length]; return <PrefetchLink key={post.slug} href={`/blog/${post.slug}`} className="project-link writing-card"><div className={`tile-art${post.image ? " has-image" : ""}`} style={{ "--project-tint": palette.tint, "--project-ink": palette.ink, backgroundImage: post.image ? `url(${post.image})` : undefined } as CSSProperties}><span className="project-word" aria-hidden="true">{post.title}</span></div><div className="tile-copy"><h3>{post.title}</h3></div></PrefetchLink>; })}</div></div></Reveal></section>
      </main>

      <SiteFooter content={content} id="contact"><div className="shell footer-main"><Reveal><p className="kicker">Open to new roles and projects?</p><h2>Let&apos;s make something<br /><span>remarkable.</span></h2><div className="footer-actions"><a href={`mailto:${profile.email}`} className="button primary">Start a conversation <b>↗</b></a><a href={profile.resume} className="button text-button" target="_blank" rel="noreferrer">Download resume <b>↓</b></a></div><div className="contact-socials" aria-label="Social profiles">{[
        { label: "GitHub", url: content.socials.find((s) => s.label === "GitHub")?.url ?? "https://github.com/Muthumanickam1521", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" /></svg> },
        { label: "LinkedIn", url: content.socials.find((s) => s.label === "LinkedIn")?.url ?? "https://www.linkedin.com/in/muthumanickamv/", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.64h.05c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.6c0-1.34-.02-3.06-1.86-3.06-1.86 0-2.14 1.45-2.14 2.96V21h-4V9Z" /></svg> },
        { label: "Medium", url: content.socials.find((s) => s.label === "Medium")?.url ?? "https://medium.com/@pearlrubymv", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.54 12a6.8 6.8 0 0 1-6.77 6.82A6.8 6.8 0 0 1 0 12a6.8 6.8 0 0 1 6.77-6.82A6.8 6.8 0 0 1 13.54 12Zm7.42 0c0 3.54-1.51 6.42-3.38 6.42S14.2 15.54 14.2 12s1.52-6.42 3.38-6.42 3.38 2.88 3.38 6.42ZM24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12Z" /></svg> },
        { label: "Twitter", url: content.socials.find((s) => s.label === "Twitter")?.url ?? "https://x.com/", icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" /></svg> },
      ].map((social) => <a key={social.label} className="contact-social-link" href={social.url} target="_blank" rel="noreferrer" aria-label={social.label} title={social.label}>{social.icon}</a>)}</div></Reveal></div></SiteFooter>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
