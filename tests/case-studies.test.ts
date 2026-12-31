import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getCaseStudies } from "@/lib/case-studies";
import { getPortfolio } from "@/lib/portfolio";
import nextConfig from "@/next.config";

const content = getPortfolio();
const studies = getCaseStudies();

describe("case studies", () => {
  it("has a case study in content/work for every project tile", () => {
    expect(studies.map((s) => s.slug)).toEqual(content.projects.map((p) => p.slug));
  });

  it("covers the problem, role, decisions and outcome", () => {
    for (const study of studies) {
      for (const heading of ["The problem", "My role", "Key decisions", "Outcome"]) {
        expect(study.html, `${study.slug}: "${heading}"`).toContain(`<h2>${heading}</h2>`);
      }
      expect(study.role, `${study.slug}: role`).toBeTruthy();
    }
  });

  it("points images at files in public/", () => {
    for (const study of studies.filter((s) => s.image)) {
      expect(existsSync(join(process.cwd(), "public", study.image!)), study.image).toBe(true);
    }
  });
});

describe("résumé", () => {
  it("points to the public Reactive Resume URL and configures /resume and /resume.pdf redirects", async () => {
    expect(content.profile.resume).toBe("https://rx.cv/muthumanickam1521");
    expect(() => new URL(content.profile.resume)).not.toThrow();
    expect(new URL(content.profile.resume).protocol).toBe("https:");

    const redirects = (await nextConfig.redirects?.()) ?? [];
    expect(redirects).toEqual(
      expect.arrayContaining([
        {
          source: "/resume",
          destination: content.profile.resume,
          permanent: false,
        },
        {
          source: "/resume.pdf",
          destination: content.profile.resume,
          permanent: false,
        },
      ]),
    );
  });
});
