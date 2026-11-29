import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export type DesignConfig = {
  defaultTheme: "system" | "light" | "dark";
  fontPreset: "inter" | "system" | "editorial";
  fontScale: "compact" | "default" | "large";
  density: "compact" | "comfortable" | "spacious";
  radius: "sharp" | "rounded" | "soft";
  accent: string;
  accentDark: string;
};

export const defaultDesign: DesignConfig = {
  defaultTheme: "system",
  fontPreset: "inter",
  fontScale: "default",
  density: "comfortable",
  radius: "rounded",
  accent: "#0071e3",
  accentDark: "#2997ff",
};

export type Portfolio = {
  design?: Partial<DesignConfig>;
  profile: { firstName: string; name: string; role: string; location: string; intro: string; stats?: { value?: string; label: string }[]; availability: string; email: string; resume: string };
  navigation: { label: string; href: string }[];
  projects: { title: string; category: string; year: string; description: string; tags: string[]; accent: string; accentDeep: string; image?: string; slug: string }[];
  skills: { group: string; items: string[] }[];
  about: { eyebrow: string; title: string; body: string; note: string };
  experience: { company: string; role: string; period: string; description: string }[];
  education: { institution: string; degree: string; period: string }[];
  interests: { title: string; intro: string; items: { name: string; detail: string; symbol: string }[] };
  writing: { eyebrow: string; title: string; blogTitle: string; blogIntro: string };
  socials: { label: string; url: string }[];
  footer: { credit: string };
};

export const siteUrl = "https://www.muthumanickam.tech";

export function getPortfolio(): Portfolio {
  const source = readFileSync(join(process.cwd(), "content", "portfolio.yml"), "utf8");
  return parse(source) as Portfolio;
}

export function getDesign(): DesignConfig {
  return { ...defaultDesign, ...getPortfolio().design };
}
