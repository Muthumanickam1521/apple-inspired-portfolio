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

const DROP_CONTENT_CONTAINER_TAGS = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "svg",
  "math",
  "noscript",
  "template",
  "textarea",
  "title",
  "form",
  "select",
]);

const DROP_VOID_TAGS = new Set(["input", "embed"]);

const ALLOWED_TAGS = new Set([
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "br",
  "hr",
  "strong",
  "b",
  "em",
  "i",
  "del",
  "s",
  "blockquote",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "code",
  "pre",
  "span",
  "figure",
  "figcaption",
  "button",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "sup",
  "sub",
]);

const VOID_ALLOWED_TAGS = new Set(["br", "hr", "img"]);

const RAW_TEXT_DROP_TAGS = new Set(["script", "style", "textarea", "title"]);

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
  colon: ":",
  tab: "\t",
  newline: "\n",
  sol: "/",
  lpar: "(",
  rpar: ")",
};

function decodeHtmlEntities(raw: string): string {
  return raw.replace(/&(?:#[xX]([0-9a-fA-F]+);?|#([0-9]+);?|([a-zA-Z]+);)/g, (full, hex, dec, name) => {
    if (hex !== undefined) {
      const cp = Number.parseInt(hex, 16);
      if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return "\uFFFD";
      return String.fromCodePoint(cp);
    }
    if (dec !== undefined) {
      const cp = Number.parseInt(dec, 10);
      if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return "\uFFFD";
      return String.fromCodePoint(cp);
    }
    if (name !== undefined) {
      const mapped = NAMED_ENTITIES[name.toLowerCase()];
      if (mapped !== undefined) return mapped;
    }
    return full;
  });
}

function escapeAttr(raw: string): string {
  return decodeHtmlEntities(raw)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function isSafeUrl(rawUrl: string, allowMailto: boolean): boolean {
  const decoded = decodeHtmlEntities(rawUrl);
  const cleaned = decoded.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!cleaned) return false;
  const compact = cleaned.replace(/\s+/g, "");
  if (
    cleaned.startsWith("//") ||
    compact.startsWith("//") ||
    cleaned.startsWith("/\\") ||
    cleaned.startsWith("\\")
  ) {
    return false;
  }
  if (cleaned.startsWith("#")) return true;
  if (cleaned.startsWith("/")) return true;
  if (cleaned.startsWith("./") || cleaned.startsWith("../")) return true;
  const lower = compact.toLowerCase();
  if (lower.startsWith("https://") || lower.startsWith("http://")) return true;
  if (allowMailto && lower.startsWith("mailto:")) return true;
  return false;
}

type ParsedAttr = { name: string; value: string };

function parseAttributes(rawAttrs: string): ParsedAttr[] {
  const attrs: ParsedAttr[] = [];
  let i = 0;
  const len = rawAttrs.length;
  while (i < len) {
    const loopStart = i;
    while (i < len && /[\s/>]/.test(rawAttrs[i])) i++;
    if (i >= len) break;
    const nameStart = i;
    while (i < len && !/[\s=/>]/.test(rawAttrs[i])) i++;
    const name = rawAttrs.slice(nameStart, i).toLowerCase();
    while (i < len && /\s/.test(rawAttrs[i])) i++;
    let value = "";
    if (i < len && rawAttrs[i] === "=") {
      i++;
      while (i < len && /\s/.test(rawAttrs[i])) i++;
      if (i < len && (rawAttrs[i] === '"' || rawAttrs[i] === "'")) {
        const quote = rawAttrs[i++];
        const valStart = i;
        while (i < len && rawAttrs[i] !== quote) i++;
        value = rawAttrs.slice(valStart, i);
        if (i < len && rawAttrs[i] === quote) i++;
      } else {
        const valStart = i;
        while (i < len && !/[\s>]/.test(rawAttrs[i])) i++;
        value = rawAttrs.slice(valStart, i);
      }
    }
    if (name) attrs.push({ name, value });
    if (i === loopStart) i++;
  }
  return attrs;
}

function getAttrMap(attrs: ParsedAttr[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const attr of attrs) {
    if (!map.has(attr.name)) map.set(attr.name, attr.value);
  }
  return map;
}

function serializeAllowedAttrs(tag: string, attrs: ParsedAttr[]): { attrsText: string; dropTag?: boolean } {
  const map = getAttrMap(attrs);
  const out: string[] = [];

  if (tag === "a") {
    const href = map.get("href");
    if (href !== undefined && isSafeUrl(href, true)) {
      out.push(`href="${escapeAttr(href)}"`);
    }
    const title = map.get("title");
    if (title !== undefined) {
      out.push(`title="${escapeAttr(title)}"`);
    }
    const rawTarget = map.get("target")?.trim().toLowerCase();
    const target = rawTarget === "_blank" || rawTarget === "_self" ? rawTarget : undefined;
    if (target) {
      out.push(`target="${target}"`);
    }
    if (target === "_blank") {
      out.push('rel="noopener noreferrer"');
    } else {
      const rel = map.get("rel");
      if (rel !== undefined) {
        const safeRel = decodeHtmlEntities(rel)
          .trim()
          .split(/\s+/)
          .filter((token) => /^(noopener|noreferrer|nofollow)$/i.test(token))
          .map((token) => token.toLowerCase());
        if (safeRel.length > 0) out.push(`rel="${safeRel.join(" ")}"`);
      }
    }
  } else if (tag === "img") {
    const src = map.get("src");
    if (src === undefined || !isSafeUrl(src, false)) {
      return { attrsText: "", dropTag: true };
    }
    out.push(`src="${escapeAttr(src)}"`);
    const alt = map.get("alt");
    if (alt !== undefined) out.push(`alt="${escapeAttr(alt)}"`);
    const title = map.get("title");
    if (title !== undefined) out.push(`title="${escapeAttr(title)}"`);
    const width = map.get("width")?.trim();
    if (width && /^\d+$/.test(width)) out.push(`width="${width}"`);
    const height = map.get("height")?.trim();
    if (height && /^\d+$/.test(height)) out.push(`height="${height}"`);
    const loading = map.get("loading")?.trim().toLowerCase();
    if (loading === "lazy" || loading === "eager") out.push(`loading="${loading}"`);
  } else if (tag === "code") {
    const cls = map.get("class");
    if (cls !== undefined) {
      const tokens = decodeHtmlEntities(cls)
        .trim()
        .split(/\s+/)
        .filter((token) => /^language-[a-z0-9_-]+$/i.test(token));
      if (tokens.length > 0) out.push(`class="${escapeAttr(tokens.join(" "))}"`);
    }
  } else if (tag === "span") {
    const cls = map.get("class");
    if (cls !== undefined) {
      const tokens = decodeHtmlEntities(cls)
        .trim()
        .split(/\s+/)
        .filter((token) => /^(tok-(?:cmt|kw|str|fn|num)|carbon-(?:dots|lang))$/.test(token));
      if (tokens.length > 0) out.push(`class="${escapeAttr(tokens.join(" "))}"`);
    }
    const ariaHidden = map.get("aria-hidden")?.trim().toLowerCase();
    if (ariaHidden === "true") out.push('aria-hidden="true"');
  } else if (tag === "figure") {
    const cls = map.get("class")?.trim();
    if (cls === "carbon-window") out.push('class="carbon-window"');
  } else if (tag === "figcaption") {
    const cls = map.get("class")?.trim();
    if (cls === "carbon-bar") out.push('class="carbon-bar"');
  } else if (tag === "button") {
    const cls = map.get("class")?.trim();
    if (cls !== "carbon-copy") {
      return { attrsText: "", dropTag: true };
    }
    out.push('type="button"');
    out.push('class="carbon-copy"');
    const ariaLabel = map.get("aria-label");
    if (ariaLabel !== undefined) out.push(`aria-label="${escapeAttr(ariaLabel)}"`);
  } else if (tag === "th" || tag === "td") {
    const align = map.get("align")?.trim().toLowerCase();
    if (align === "left" || align === "center" || align === "right") {
      out.push(`align="${align}"`);
    }
  } else if (tag === "ol") {
    const start = map.get("start")?.trim();
    if (start && /^\d+$/.test(start)) out.push(`start="${start}"`);
  }

  return { attrsText: out.length > 0 ? ` ${out.join(" ")}` : "" };
}

export function sanitizeHtml(html: string): string {
  if (!html) return "";
  let out = "";
  let i = 0;
  const len = html.length;
  const dropStack: string[] = [];
  let allowedButtonDepth = 0;

  while (i < len) {
    const topDrop = dropStack.length > 0 ? dropStack[dropStack.length - 1] : null;

    if (topDrop && RAW_TEXT_DROP_TAGS.has(topDrop)) {
      const nextLt = html.indexOf("<", i);
      if (nextLt === -1) {
        i = len;
        break;
      }
      const closePrefix = `</${topDrop}`;
      if (html.slice(nextLt, nextLt + closePrefix.length).toLowerCase() === closePrefix) {
        const afterName = nextLt + closePrefix.length;
        if (afterName < len && /[\s>]/.test(html[afterName])) {
          const closeGt = html.indexOf(">", afterName);
          if (closeGt !== -1) {
            dropStack.pop();
            i = closeGt + 1;
            continue;
          }
        }
      }
      i = nextLt + 1;
      continue;
    }

    const lt = html.indexOf("<", i);
    if (lt === -1) {
      if (dropStack.length === 0) out += html.slice(i);
      break;
    }

    if (lt > i) {
      if (dropStack.length === 0) out += html.slice(i, lt);
      i = lt;
    }

    // HTML comment <!-- ... -->
    if (html.startsWith("<!--", i)) {
      const endComment = html.indexOf("-->", i + 4);
      i = endComment === -1 ? len : endComment + 3;
      continue;
    }

    // Declaration / processing instruction (<!... or <?...)
    if (i + 1 < len && (html[i + 1] === "!" || html[i + 1] === "?")) {
      const endDecl = html.indexOf(">", i + 2);
      i = endDecl === -1 ? len : endDecl + 1;
      continue;
    }

    // Closing tag </tagName ...>
    if (i + 1 < len && html[i + 1] === "/") {
      const nameMatch = /^<\/([A-Za-z][A-Za-z0-9:-]*)/.exec(html.slice(i));
      if (!nameMatch) {
        if (dropStack.length === 0) out += "&lt;";
        i += 1;
        continue;
      }
      const tagName = nameMatch[1].toLowerCase();
      const closeGt = html.indexOf(">", i + nameMatch[0].length);
      if (closeGt === -1) {
        i = len;
        break;
      }
      i = closeGt + 1;

      if (dropStack.length > 0) {
        const stackIdx = dropStack.lastIndexOf(tagName);
        if (stackIdx !== -1) {
          dropStack.length = stackIdx;
        }
        continue;
      }

      if (tagName === "button") {
        if (allowedButtonDepth > 0) {
          allowedButtonDepth--;
          out += "</button>";
        }
        continue;
      }

      if (ALLOWED_TAGS.has(tagName) && !VOID_ALLOWED_TAGS.has(tagName)) {
        out += `</${tagName}>`;
      }
      continue;
    }

    // Opening tag <tagName ...>
    const openMatch = /^<([A-Za-z][A-Za-z0-9:-]*)/.exec(html.slice(i));
    if (!openMatch) {
      if (dropStack.length === 0) out += "&lt;";
      i += 1;
      continue;
    }

    const tagName = openMatch[1].toLowerCase();
    let j = i + openMatch[0].length;
    let tagEnd = -1;
    let abortToInnerLt = -1;

    while (j < len) {
      while (j < len && /[\s/]/.test(html[j])) j++;
      if (j >= len) break;
      const ch = html[j];
      if (ch === "<") {
        abortToInnerLt = j;
        break;
      }
      if (ch === ">") {
        tagEnd = j;
        break;
      }
      const attrStart = j;
      while (j < len && !/[\s=/>\<]/.test(html[j])) j++;
      while (j < len && /\s/.test(html[j])) j++;
      if (j < len && html[j] === "=") {
        j++;
        while (j < len && /\s/.test(html[j])) j++;
        if (j < len && (html[j] === '"' || html[j] === "'")) {
          const quote = html[j++];
          while (j < len && html[j] !== quote) j++;
          if (j < len && html[j] === quote) j++;
        } else {
          while (j < len && !/[\s><]/.test(html[j])) j++;
        }
      }
      if (j === attrStart) j++;
    }

    if (abortToInnerLt !== -1) {
      i = abortToInnerLt;
      continue;
    }

    if (tagEnd === -1) {
      i = len;
      break;
    }

    const rawTail = html.slice(i + openMatch[0].length, tagEnd);
    const selfClosing = /\/\s*$/.test(rawTail);
    const rawAttrs = selfClosing ? rawTail.replace(/\/\s*$/, "") : rawTail;
    i = tagEnd + 1;

    if (dropStack.length > 0) {
      if (
        (DROP_CONTENT_CONTAINER_TAGS.has(tagName) || tagName === "button") &&
        !selfClosing
      ) {
        dropStack.push(tagName);
      }
      continue;
    }

    if (DROP_VOID_TAGS.has(tagName)) {
      continue;
    }

    if (DROP_CONTENT_CONTAINER_TAGS.has(tagName)) {
      if (!selfClosing) dropStack.push(tagName);
      continue;
    }

    if (!ALLOWED_TAGS.has(tagName)) {
      continue;
    }

    const parsedAttrs = parseAttributes(rawAttrs);
    const { attrsText, dropTag } = serializeAllowedAttrs(tagName, parsedAttrs);

    if (dropTag) {
      if (tagName === "button" && !selfClosing) {
        dropStack.push("button");
      }
      continue;
    }

    if (tagName === "button" && !selfClosing) {
      allowedButtonDepth++;
    }

    out += `<${tagName}${attrsText}>`;
  }

  return out;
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
      const html = sanitizeHtml(markdown.parse(match[2], { async: false }));
      return { slug: file.replace(/\.md$/, ""), data, date, html };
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
