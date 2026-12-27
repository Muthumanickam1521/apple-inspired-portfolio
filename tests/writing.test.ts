import { describe, expect, it } from "vitest";
import { formatDate, getPost, getPosts, highlightCode, sanitizeHtml } from "@/lib/writing";

const posts = getPosts();

describe("blog posts (content/blog)", () => {
  it("loads at least one post with every field the blog renders", () => {
    expect(posts.length).toBeGreaterThan(0);
    for (const post of posts) {
      expect(post.title, `${post.slug}: title`).toBeTruthy();
      expect(post.summary, `${post.slug}: summary`).toBeTruthy();
      expect(post.html, `${post.slug}: body`).toContain("<");
    }
  });

  it("uses url-safe slugs and ISO dates", () => {
    for (const post of posts) {
      expect(post.slug).toMatch(/^[a-z0-9-]+$/);
      expect(post.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(post.date)), `${post.slug}: date`).toBe(false);
    }
    expect(new Set(posts.map((p) => p.slug)).size).toBe(posts.length);
  });

  it("sorts newest first", () => {
    const dates = posts.map((p) => p.date);
    expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)));
  });

  it("finds a post by slug and returns undefined for unknown slugs", () => {
    expect(getPost(posts[0].slug)?.title).toBe(posts[0].title);
    expect(getPost("does-not-exist")).toBeUndefined();
  });

  it("renders fenced code blocks in minimal Carbon-style windows with theme-ready syntax tokens", () => {
    const playbook = getPost("good-practices-in-data-science");
    expect(playbook).toBeDefined();
    expect(playbook?.html).toContain('class="carbon-window"');
    expect(playbook?.html).toContain('class="carbon-dots"');
    expect(playbook?.html).toContain('class="carbon-copy"');
    expect(playbook?.html).toContain('class="tok-kw"');
    expect(highlightCode('import pandas as pd\nprint("hi") # note', "python")).toContain('class="tok-cmt"');
  });
});

describe("formatDate", () => {
  it("formats ISO dates in UTC regardless of the machine time zone", () => {
    expect(formatDate("2026-08-02")).toBe("August 2, 2026");
    expect(formatDate("2026-01-01")).toBe("January 1, 2026");
  });
});

describe("sanitizeHtml", () => {
  it("drops dangerous container tags and their inner content", () => {
    const dirty = [
      '<script>alert("xss")</script>',
      "<style>body{background:url(javascript:alert(1))}</style>",
      '<iframe src="https://evil.com">fallback</iframe>',
      '<object data="evil.swf">bad</object>',
      '<embed src="evil.swf">',
      '<svg onload="alert(1)"><svg></svg><script>alert(2)</script></svg>',
      "<math><mtext>bad</mtext></math>",
      '<noscript><img src="https://evil.com/x.png" onerror="alert(1)"></noscript>',
      "<template><script>alert(3)</script></template>",
      "<textarea><script>alert(4)</script></textarea>",
      "<title>Hijack</title>",
      '<form action="https://evil.com"><input type="text" value="x"><select><option>a</option></select></form>',
      "<scr<script>ipt>alert(5)</script>",
      "<p>Safe content</p>",
    ].join("");

    const clean = sanitizeHtml(dirty);
    expect(clean).toBe("<p>Safe content</p>");
  });

  it("drops non-carbon buttons while preserving Carbon copy buttons with forced type=button", () => {
    const dirty = [
      '<button onclick="alert(1)">Evil</button>',
      '<button class="carbon-copy extra" onclick="alert(2)">Sneaky</button>',
      '<button type="submit" formaction="https://evil.com" class="carbon-copy" onclick="alert(3)" aria-label="Copy code">Copy</button>',
    ].join("");

    const clean = sanitizeHtml(dirty);
    expect(clean).toBe('<button type="button" class="carbon-copy" aria-label="Copy code">Copy</button>');
  });

  it("strips disallowed tags, comments, event handlers, and inline styles while keeping safe text", () => {
    const dirty =
      '<!-- secret --><div onclick="alert(1)" style="color:red"><p data-track="1" onmouseover="alert(2)">Hello <b>world</b><br/><code>&lt;package&gt;</code></p></div>';
    const clean = sanitizeHtml(dirty);
    expect(clean).toBe("<p>Hello <b>world</b><br><code>&lt;package&gt;</code></p>");
  });

  it("blocks javascript:, vbscript:, data:, entity-obfuscated, and protocol-relative // URLs", () => {
    const dirty = [
      '<a href="javascript:alert(1)">js</a>',
      '<a href="&#106;avascript:alert(1)">dec</a>',
      '<a href="java&#x09;script:alert(1)">tab</a>',
      '<a href="javascript&colon;alert(1)">colon</a>',
      '<a href="vbscript:msgbox(1)">vbs</a>',
      '<a href="data:text/html,<script>alert(1)</script>">data</a>',
      '<a href="//evil.com/phish">proto</a>',
      '<a href="&#x2f;&#x2f;evil.com/phish">proto-ent</a>',
      '<a href="/\\evil.com">backslash</a>',
      '<img src="javascript:alert(1)" alt="bad">',
      '<img src="data:image/svg+xml,<svg onload=alert(1)>" alt="bad">',
      '<img src="mailto:user@example.com" alt="bad">',
      '<img src="//evil.com/x.png" alt="bad">',
    ].join("");

    const clean = sanitizeHtml(dirty);
    expect(clean).not.toContain("javascript:");
    expect(clean).not.toContain("vbscript:");
    expect(clean).not.toContain("data:");
    expect(clean).not.toContain("evil.com");
    expect(clean).not.toContain("<img");
    expect(clean).toBe("<a>js</a><a>dec</a><a>tab</a><a>colon</a><a>vbs</a><a>data</a><a>proto</a><a>proto-ent</a><a>backslash</a>");
  });

  it("allows safe relative, http(s), and mailto links and enforces rel=noopener noreferrer on target=_blank", () => {
    const input = [
      '<a href="https://example.com/?a=1&b=2" target="_blank">ext</a>',
      '<a href="/blog/post" target="_self">internal</a>',
      '<a href="./guide">rel</a>',
      '<a href="../work">parent</a>',
      '<a href="#section">hash</a>',
      '<a href="mailto:test@example.com">mail</a>',
      '<img src="/images/demo.png" alt="Demo" width="800" height="600" loading="lazy">',
    ].join("");

    const clean = sanitizeHtml(input);
    expect(clean).toContain('<a href="https://example.com/?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">ext</a>');
    expect(clean).toContain('<a href="/blog/post" target="_self">internal</a>');
    expect(clean).toContain('<a href="./guide">rel</a>');
    expect(clean).toContain('<a href="../work">parent</a>');
    expect(clean).toContain('<a href="#section">hash</a>');
    expect(clean).toContain('<a href="mailto:test@example.com">mail</a>');
    expect(clean).toContain('<img src="/images/demo.png" alt="Demo" width="800" height="600" loading="lazy">');
  });

  it("preserves Carbon-style code window markup and is idempotent", () => {
    const carbon =
      '<figure class="carbon-window"><figcaption class="carbon-bar"><span class="carbon-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="carbon-lang">python</span><button type="button" class="carbon-copy" aria-label="Copy code">Copy</button></figcaption><pre><code class="language-python"><span class="tok-kw">import</span> pandas</code></pre></figure>';

    expect(sanitizeHtml(carbon)).toBe(carbon);

    const mixed = '<div onclick="x"><p>Hi <a href="https://example.com/?a=1&b=2" target="_blank">link</a></p><script>alert(1)</script></div>';
    const once = sanitizeHtml(mixed);
    const twice = sanitizeHtml(once);
    expect(twice).toBe(once);

    for (const post of posts) {
      expect(sanitizeHtml(post.html)).toBe(post.html);
    }
  });
});
