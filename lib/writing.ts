import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Marked } from "marked";
import { parse } from "yaml";

// Blog posts live in content/blog, one Markdown file each with a small YAML front matter block.

export type Post = { slug: string; title: string; date: string; summary: string; image?: string; html: string };

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function tokenizeWith(code: string, pattern: RegExp, classes: (string | null)[]): string {
  let out = "";
  let last = 0;
  let match: RegExpExecArray | null;
  pattern.lastIndex = 0;
  while ((match = pattern.exec(code)) !== null) {
    const idx = match.index;
    if (idx > last) out += escapeHtml(code.slice(last, idx));
    let cls: string | null = null;
    for (let i = 0; i < classes.length; i++) {
      if (match[i + 1] !== undefined) {
        cls = classes[i];
        break;
      }
    }
    const raw = match[0];
    if (cls && (raw[0] === " " || raw[0] === "\t" || raw[0] === "\n")) {
      out += `${escapeHtml(raw[0])}<span class="${cls}">${escapeHtml(raw.slice(1))}</span>`;
    } else {
      out += cls ? `<span class="${cls}">${escapeHtml(raw)}</span>` : escapeHtml(raw);
    }
    last = idx + raw.length;
  }
  if (last < code.length) out += escapeHtml(code.slice(last));
  return out;
}

export function highlightCode(code: string, rawLang?: string): string {
  const lang = (rawLang ?? "").trim().toLowerCase();

  if (lang === "python" || lang === "py") {
    const pyPattern =
      /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b(?:from|import|as|def|class|return|if|elif|else|for|while|in|not|and|or|with|try|except|finally|raise|True|False|None|async|await|yield|lambda)\b)|(\b[A-Za-z_]\w*(?=\s*\())|(\b\d+(?:\.\d+)?\b)/g;
    return tokenizeWith(code, pyPattern, ["tok-cmt", "tok-str", "tok-kw", "tok-fn", "tok-num"]);
  }

  if (["bash", "sh", "zsh", "shell", "powershell", "ps1"].includes(lang)) {
    const shPattern =
      /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'[^'\n]*')|((?:^|[ \t])--?[A-Za-z0-9][\w-]*)|(\b(?:uv|pip|git|python|cd|ls|dir|pwd|mkdir|cp|mv|grep|top|htop|df|nvidia-smi|Set-ExecutionPolicy|Select-String)\b)|(\b\d+(?:\.\d+)*\b)/gm;
    return tokenizeWith(code, shPattern, ["tok-cmt", "tok-str", "tok-fn", "tok-kw", "tok-num"]);
  }

  if (["ts", "tsx", "js", "jsx", "typescript", "javascript", "json"].includes(lang)) {
    const jsPattern =
      /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b(?:const|let|var|function|return|import|from|export|default|async|await|if|else|for|while|type|interface|new|true|false|null|undefined)\b)|(\b[A-Za-z_$][\w$]*(?=\s*\())|(\b\d+(?:\.\d+)?\b)/g;
    return tokenizeWith(code, jsPattern, ["tok-cmt", "tok-str", "tok-kw", "tok-fn", "tok-num"]);
  }

  // Plain text & project tree structures: softly mute `# ...` notes and highlight folder/config names.
  const textPattern = /(#[^\n]*)|(\b[\w.-]+\/|(?:^|[ \t])(?:\.env(?:\.example)?|\.gitignore|README\.md)\b)/gm;
  return tokenizeWith(code, textPattern, ["tok-cmt", "tok-num"]);
}

const markdown = new Marked({
  renderer: {
    code({ text, lang }) {
      const cleanLang = (lang ?? "").trim().split(/\s+/)[0]?.toLowerCase() ?? "";
      const label = cleanLang && cleanLang !== "text" && cleanLang !== "plaintext" ? cleanLang : "";
      const highlighted = highlightCode(text.replace(/\n$/, ""), cleanLang);
      const langClass = cleanLang ? ` class="language-${escapeHtml(cleanLang)}"` : "";
      return `<figure class="carbon-window"><figcaption class="carbon-bar"><span class="carbon-dots" aria-hidden="true"><i></i><i></i><i></i></span>${label ? `<span class="carbon-lang">${escapeHtml(label)}</span>` : `<span></span>`}<button type="button" class="carbon-copy" aria-label="Copy code">Copy</button></figcaption><pre><code${langClass}>${highlighted}</code></pre></figure>`;
    },
  },
});

type RawEntry = { slug: string; data: Record<string, unknown>; date: string; html: string };
const entryCache = new Map<string, RawEntry[]>();

export function readEntries(folder: string): RawEntry[] {
  if (process.env.NODE_ENV === "production") {
    const cached = entryCache.get(folder);
    if (cached) return cached;
  }
  const dir = join(process.cwd(), "content", folder);
  const entries = readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const source = readFileSync(join(dir, file), "utf8");
      const match = FRONT_MATTER.exec(source);
      if (!match) throw new Error(`content/${folder}/${file} is missing its front matter`);
      const data = (parse(match[1]) ?? {}) as Record<string, unknown>;
      const date = String(data.date ?? "");
      return { slug: file.replace(/\.md$/, ""), data, date, html: markdown.parse(match[2], { async: false }) };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
  if (process.env.NODE_ENV === "production") entryCache.set(folder, entries);
  return entries;
}

export function getPosts(): Post[] {
  return readEntries("blog").map(({ slug, data, date, html }) => ({
    slug,
    date,
    html,
    title: String(data.title ?? ""),
    summary: String(data.summary ?? ""),
    image: data.image ? String(data.image) : undefined,
  }));
}

export function getPost(slug: string): Post | undefined {
  return getPosts().find((post) => post.slug === slug);
}

export function formatDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}
