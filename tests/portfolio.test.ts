import { describe, expect, it } from "vitest";
import { getDesign, getPortfolio } from "@/lib/portfolio";

const content = getPortfolio();

describe("content/portfolio.yml", () => {
  it("has a complete profile", () => {
    for (const key of ["firstName", "name", "role", "location", "intro", "email"] as const) {
      expect(content.profile[key], `profile.${key}`).toBeTruthy();
    }
    expect(content.profile.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  });

  it("only links navigation to sections that exist on the page", () => {
    const sectionIds = ["#top", "#work", "#about", "#experience", "#writing", "#contact"];
    for (const item of content.navigation) {
      expect(sectionIds, `navigation "${item.label}"`).toContain(item.href);
    }
  });

  it("gives every project the fields the page renders", () => {
    expect(content.projects.length).toBeGreaterThan(0);
    for (const project of content.projects) {
      expect(project.title).toBeTruthy();
      expect(project.description).toBeTruthy();
      expect(project.year).toMatch(/^\d{4}$/);
      expect(project.accent).toMatch(/^#[0-9a-f]{3,8}$/i);
      expect(project.accentDeep).toMatch(/^#[0-9a-f]{3,8}$/i);
      expect(Array.isArray(project.tags)).toBe(true);
      expect(project.slug).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it("uses unique titles and names where they are React keys", () => {
    const unique = (values: string[]) => new Set(values).size === values.length;
    expect(unique(content.projects.map((p) => p.title))).toBe(true);
    expect(unique(content.projects.map((p) => p.slug))).toBe(true);
    expect(unique(content.skills.map((s) => s.group))).toBe(true);
    expect(unique(content.experience.map((e) => e.company))).toBe(true);
    expect(unique(content.interests.items.map((i) => i.name))).toBe(true);
    expect(unique(content.socials.map((s) => s.label))).toBe(true);
  });

  it("uses absolute https URLs for social links", () => {
    for (const social of content.socials) {
      expect(social.url, social.label).toMatch(/^https:\/\//);
    }
  });

  it("gives every open-source contribution valid metadata and https links", () => {
    for (const item of content.openSource ?? []) {
      expect(item.repo).toBeTruthy();
      expect(item.prLabel).toBeTruthy();
      expect(item.prUrl).toMatch(/^https:\/\//);
      if (item.issueUrl) expect(item.issueUrl).toMatch(/^https:\/\//);
      expect(item.title).toBeTruthy();
      expect(item.description).toBeTruthy();
    }
  });

  it("has a valid pre-deployment design preset", () => {
    const design = getDesign();
    expect(["system", "light", "dark"]).toContain(design.defaultTheme);
    expect(["inter", "system", "editorial"]).toContain(design.fontPreset);
    expect(["compact", "default", "large"]).toContain(design.fontScale);
    expect(["compact", "comfortable", "spacious"]).toContain(design.density);
    expect(["sharp", "rounded", "soft"]).toContain(design.radius);
    expect(design.accent).toMatch(/^#[0-9a-f]{3,8}$/i);
    expect(design.accentDark).toMatch(/^#[0-9a-f]{3,8}$/i);
  });
});
