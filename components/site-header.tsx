import type { ReactNode } from "react";
import { MainNav, type NavMenus } from "@/components/main-nav";
import { PrefetchLink } from "@/components/prefetch-link";
import { ReadingProgress } from "@/components/reading-progress";
import { ThemeToggle } from "@/components/theme-toggle";
import type { Portfolio } from "@/lib/portfolio";
import { getPosts } from "@/lib/writing";

function buildMenus(content: Portfolio): NavMenus {
  const { profile } = content;
  const links = content.socials.filter((s) => ["LinkedIn", "GitHub"].includes(s.label));
  return {
    "#work": {
      caption: "Selected work",
      items: content.projects.map((p) => ({ label: p.title, href: `/work/${p.slug}` })),
    },
    "#experience": {
      caption: "Experience",
      items: [
        ...content.experience.map((e) => ({ label: e.role, sub: e.company, href: "#experience" })),
        { label: "Education", href: "#experience" },
      ],
    },
    "#writing": {
      caption: "Latest posts",
      items: [
        ...getPosts().slice(0, 3).map((post) => ({ label: post.title, href: `/blog/${post.slug}` })),
        { label: "All posts", href: "/blog" },
      ],
    },
    "#contact": {
      caption: "Get in touch",
      items: [
        { label: "Email", href: `mailto:${profile.email}`, external: true },
        { label: "Resume", href: profile.resume, external: true },
        ...links.map((s) => ({ label: s.label, href: s.url, external: true })),
      ],
    },
  };
}

// On the homepage the nav scrolls to sections; on other pages it links back to them.
export function SiteHeader({ content, home = false }: { content: Portfolio; home?: boolean }) {
  const { profile } = content;

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="global-nav"><div className="nav-inner">
        <PrefetchLink href={home ? "#top" : "/"} className="mark" aria-label={`${profile.name} home`}>{profile.name}</PrefetchLink>
        <MainNav items={content.navigation} menus={buildMenus(content)} home={home} />
        <div className="nav-actions"><a className="nav-resume" href={profile.resume} target="_blank" rel="noreferrer">Resume</a><ThemeToggle /></div>
      </div>{!home && <ReadingProgress />}</header>
      <div className="nav-menu-backdrop" aria-hidden="true" />
    </>
  );
}

export function SiteFooter({ content, id, children }: { content: Portfolio; id?: string; children?: ReactNode }) {
  return (
    <footer id={id}>
      {children}
      <div className="shell footer-meta"><p>© {new Date().getFullYear()} {content.profile.name}</p><div className="footer-end"><p>{content.footer.credit}</p></div></div>
    </footer>
  );
}
