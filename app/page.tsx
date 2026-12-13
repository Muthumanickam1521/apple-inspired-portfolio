import { PrefetchLink } from "@/components/prefetch-link";
import { Reveal } from "@/components/reveal";
import { SiteHeader } from "@/components/site-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { getPortfolio } from "@/lib/portfolio";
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
  const posts = getPosts().slice(0, 3);

  return (
    <main id="top">
      <SiteHeader content={content} home />

      <section className="apple-hero shell">
        <Reveal>
          <h1>{profile.role}.</h1>
          <p className="hero-lede">{profile.intro}</p>
          <div className="hero-actions"><a className="button primary" href="#work">View case studies <b>›</b></a><a className="button text-button" href={`mailto:${profile.email}`}>Get in touch <b>↗</b></a></div>
          {profile.stats && <dl className="hero-stats">{profile.stats.map((stat) => <div key={stat.label}>{stat.value && <dt>{stat.value}</dt>}<dd>{stat.label}</dd></div>)}</dl>}
        </Reveal>
      </section>

      <section className="work-block" id="work"><div className="shell"><Reveal className="headline-row"><div><p className="kicker">Selected work</p><h2>Models that<br /><span>moved the numbers.</span></h2></div><p>Selected data science and machine learning projects, from problem to production.</p></Reveal></div><div className="project-rail shell">
        {content.projects.map((project, index) => <Reveal key={project.title} delay={index * 0.08} className={`project-tile tile-${index + 1}`}><PrefetchLink href={`/work/${project.slug}`} className="project-link"><div className={`tile-art${project.image ? " has-image" : ""}`} style={{ "--project-tint": project.accent, "--project-ink": project.accentDeep, backgroundImage: project.image ? `url(${project.image})` : undefined } as CSSProperties}><span className="project-word">{project.title}</span></div><div className="tile-copy"><h3>{project.title}</h3>{project.tags.length > 0 && <div className="tile-tags">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}</div></PrefetchLink></Reveal>)}
      </div></section>

      <section className="about-apple" id="about"><div className="shell"><Reveal><p className="kicker">{content.about.eyebrow}</p><h2>{content.about.title}</h2><p>{content.about.body}</p><div className="availability-strip"><span>✦</span>{content.about.note}</div></Reveal></div></section>

      <section className="history shell" id="experience"><Reveal><p className="kicker">Experience & education</p><h2>A few places that<br />shaped <span>my perspective.</span></h2></Reveal><div className="history-list">{content.experience.map((item, index) => <Reveal key={item.company} delay={index*.06}><article className="history-row"><p>{item.period}</p><div><h3>{item.role}</h3><h4>{item.company}</h4></div><p>{item.description}</p></article></Reveal>)}</div><Reveal><div className="education-row"><p>Education</p><div>{content.education.map((item) => <p key={item.institution}><strong>{item.degree}</strong><br />{item.institution} <span>· {item.period}</span></p>)}</div></div></Reveal></section>

      <section className="writing shell" id="writing"><Reveal><p className="kicker">{content.writing.eyebrow}</p><h2>{content.writing.title}</h2></Reveal><Reveal><div className="writing-col"><div className="writing-head"><h3>Latest posts</h3><PrefetchLink href="/blog">All posts</PrefetchLink></div><div className="writing-grid">{posts.map((post, index) => { const palette = blogTints[index % blogTints.length]; return <PrefetchLink key={post.slug} href={`/blog/${post.slug}`} className="project-link writing-card"><div className={`tile-art${post.image ? " has-image" : ""}`} style={{ "--project-tint": palette.tint, "--project-ink": palette.ink, backgroundImage: post.image ? `url(${post.image})` : undefined } as CSSProperties}><span className="project-word">{post.title}</span></div><div className="tile-copy"><h3>{post.title}</h3></div></PrefetchLink>; })}</div></div></Reveal></section>

      <footer id="contact"><div className="shell footer-main"><Reveal><p className="kicker">Open to new roles and projects?</p><h2>Let&apos;s make something<br /><span>remarkable.</span></h2><div className="footer-actions"><a href={`mailto:${profile.email}`} className="button primary">Start a conversation <b>↗</b></a><a href={profile.resume} className="button text-button" target="_blank" rel="noreferrer">Download resume <b>↓</b></a></div></Reveal></div><div className="shell footer-meta"><p>© {new Date().getFullYear()} {profile.name}</p><div>{content.socials.map((social) => <a key={social.label} href={social.url} target="_blank" rel="noreferrer">{social.label}</a>)}</div><div className="footer-end"><ThemeToggle /><p>{content.footer.credit}</p></div></div></footer>
    </main>
  );
}
