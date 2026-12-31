import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { getPortfolio } from "@/lib/portfolio";

export default function NotFound() {
  const content = getPortfolio();

  return (
    <>
      <SiteHeader content={content} />
      <main id="main-content" tabIndex={-1}>
        <section className="page-intro shell">
          <p className="kicker">404</p>
          <h1>Page not found.</h1>
          <p>The page you&apos;re looking for doesn&apos;t exist or may have moved.</p>
          <div className="hero-actions" style={{ justifyContent: "flex-start" }}>
            <Link href="/" className="button primary">
              Back to home <b>›</b>
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter content={content} />
    </>
  );
}
