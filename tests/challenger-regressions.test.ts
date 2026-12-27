import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";
import { describe, expect, it } from "vitest";
import { sanitizeHtml } from "@/lib/writing";

function runSanitizeWithTimeout(input: string, timeoutMs = 500): Promise<{ completed: boolean; out?: string; error?: string }> {
  const modUrl = pathToFileURL(join(process.cwd(), "lib", "writing.ts")).href;
  const code = `
    import { parentPort, workerData } from "node:worker_threads";
    const mod = await import(workerData.modUrl);
    parentPort.postMessage({ ready: true });
    const out = mod.sanitizeHtml(workerData.input);
    parentPort.postMessage({ completed: true, out });
  `;

  return new Promise((resolve) => {
    const worker = new Worker(code, {
      eval: true,
      workerData: { modUrl, input },
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startupTimer = setTimeout(() => {
      void worker.terminate();
      resolve({ completed: false, error: "Worker startup timed out after 5000ms" });
    }, 5000);

    worker.on("message", (msg: { ready?: boolean; completed?: boolean; out?: string }) => {
      if (msg.ready) {
        clearTimeout(startupTimer);
        timer = setTimeout(() => {
          void worker.terminate();
          resolve({ completed: false, error: `Timed out after ${timeoutMs}ms` });
        }, timeoutMs);
        return;
      }
      clearTimeout(startupTimer);
      if (timer) clearTimeout(timer);
      resolve({ completed: Boolean(msg.completed), out: msg.out });
    });
    worker.on("error", (err) => {
      clearTimeout(startupTimer);
      if (timer) clearTimeout(timer);
      resolve({ completed: false, error: err instanceof Error ? err.message : String(err) });
    });
  });
}

describe("challenger regressions: sanitizeHtml adversarial fuzzing", () => {
  it("terminates without hanging on unquoted attributes containing quotes and '>' (parseAttributes DoS)", async () => {
    const payloads = [
      '<p title=a"b>">',
      '<a href="https://example.com" title=a"b><img src=/a.png onerror=alert(1)>">',
    ];

    for (const payload of payloads) {
      const res = await runSanitizeWithTimeout(payload, 500);
      expect(res.completed, `sanitizeHtml hung on ${payload}: ${res.error ?? ""}`).toBe(true);
      expect(res.out).not.toMatch(/onerror\s*=/i);
    }
  });

  it("neutralizes unclosed tags, malformed entities, mXSS, backtick/unquoted attrs, and disallowed classes/styles", () => {
    const cases: Array<[string, RegExp[]]> = [
      ["<script>alert(1)", [/<script/i, /alert/i]],
      ['<img src="/a.png" onerror="alert(1)"', [/<img/i, /onerror/i]],
      ['<a href="javascript&#x3A;alert(1)">x</a>', [/javascript/i, /href=/i]],
      ['<a href="java&#x09;script:alert(1)">x</a>', [/javascript/i, /href=/i]],
      ['<a href="&#0000106avascript:alert(1)">x</a>', [/javascript/i, /href=/i]],
      ['<a href="&#X6A;avascript:alert(1)">x</a>', [/javascript/i, /href=/i]],
      ['<a href="&#X6A&#X61&#X76&#X61&#X73&#X63&#X72&#X69&#X70&#X74&#X3Aalert(1)">x</a>', [/javascript/i, /href=/i]],
      ['<a href="/&#X2f;evil.com">y</a>', [/evil\.com/i, /href=/i]],
      ['<a href =   "javascript:alert(1)" title = \t "ok">x</a>', [/javascript:/i, /href=/i]],
      ['<p title=><img src=/a.png onerror=alert(1)>>', [/onerror/i]],
      ['<a href="https://example.com title="x>hello</a>', [/onerror/i]],
      ["<img src=//evil.com/x.png>", [/evil\.com/i, /<img/i]],
      ['<a href="https://example.com" onclick=alert(1)>x</a>', [/onclick/i]],
      ["<svg><onload=alert(1)>", [/<svg/i, /onload/i]],
      ["<svg><script>alert(1)</script></svg>", [/<svg/i, /<script/i, /alert/i]],
      ['<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=x onerror=alert(1)&gt;">', [/<math/i, /<style/i, /onerror/i]],
      ["<script><script></script>alert(1)</script>", [/<script/i]],
      ['<button class="carbon-copy evil" formaction="javascript:alert(1)">Copy</button>', [/<button/i, /formaction/i, /javascript/i]],
      ['<button class="carbon-copy" onclick="alert(1)">Copy</button>', [/onclick/i]],
      ['<a href="data:text/html,<script>alert(1)</script>">x</a>', [/data:/i, /<script/i, /href=/i]],
      ["<a href=javascript:alert(1) onclick=alert(1)>x</a><img src=/x.png onerror=alert(1)>", [/javascript:/i, /onclick/i, /onerror/i]],
      ['<a href=`javascript:alert(1)`>x</a><img src=/a.png alt=`x onerror=alert(1)`>', [/javascript:/i, /onerror/i]],
      ['<p style="background:url(javascript:alert(1))" class="evil"><span class="tok-kw evil">z</span></p>', [/style=/i, /evil/i]],
    ];

    for (const [input, forbidden] of cases) {
      const out = sanitizeHtml(input);
      for (const pattern of forbidden) {
        expect(out, `input=${input} -> out=${out}`).not.toMatch(pattern);
      }
      expect(sanitizeHtml(out)).toBe(out);
    }

    expect(sanitizeHtml("<>")).toBe("&lt;>");
    expect(sanitizeHtml('<button class="carbon-copy" onclick="alert(1)">Copy</button>')).toBe(
      '<button type="button" class="carbon-copy">Copy</button>',
    );
  });
});
