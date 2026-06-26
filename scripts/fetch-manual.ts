import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import * as cheerio from "cheerio";
import TurndownService from "turndown";

// Scrapes the official Ableton Live 12 reference manual and saves each chapter
// as a Markdown file under content/topics/manual/ so the normal ingest pipeline
// (npm run ingest) picks it up. For personal/local use - do not redistribute.

const BASE = "https://www.ableton.com/en/live-manual/12";
const OUT_DIR = join(process.cwd(), "content", "topics", "manual");
const USER_AGENT = "Mozilla/5.0 (ableton-knowledge-assistant manual ingest)";
const DELAY_MS = 400;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.text();
}

async function discoverChapters(): Promise<string[]> {
  const html = await fetchHtml(`${BASE}/`);
  const $ = cheerio.load(html);
  const slugs: string[] = [];
  const seen = new Set<string>();
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") || "";
    const m = href.match(/\/en\/live-manual\/12\/([a-z0-9-]+)\/?(?:#|$)/);
    if (m && !seen.has(m[1])) {
      seen.add(m[1]);
      slugs.push(m[1]);
    }
  });
  return slugs;
}

function makeTurndown(): TurndownService {
  const td = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
  });
  // Render links as plain text (URLs add noise to embeddings).
  td.addRule("plainLinks", {
    filter: "a",
    replacement: (content) => content,
  });
  // Replace images with their alt text (or drop them).
  td.addRule("imageAlt", {
    filter: "img",
    replacement: (_content, node) =>
      (node as HTMLElement).getAttribute("alt")?.trim() || "",
  });
  return td;
}

function extractContent(
  html: string,
  td: TurndownService
): { title: string; markdown: string } {
  const $ = cheerio.load(html);
  const content = $(".js-manual-content").first();
  const root = content.length ? content : $("main").first();

  // Strip non-content noise.
  root
    .find("script, style, nav, aside, form, button, .js-manual-nav, figure figcaption")
    .remove();

  const title =
    root.find("h1").first().text().trim() ||
    $("h1").first().text().trim() ||
    "Untitled";

  const markdown = td
    .turndown(root.html() || "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { title, markdown };
}

async function main() {
  const td = makeTurndown();

  console.log("Discovering chapters...");
  const slugs = await discoverChapters();
  console.log(`Found ${slugs.length} chapters.`);

  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  let n = 0;
  for (const slug of slugs) {
    n++;
    const url = `${BASE}/${slug}/`;
    try {
      const html = await fetchHtml(url);
      const { title, markdown } = extractContent(html, td);
      if (!markdown || markdown.length < 40) {
        console.warn(`  ! ${slug}: little/no content extracted, skipping`);
        continue;
      }
      const num = String(n).padStart(2, "0");
      const file = join(OUT_DIR, `${num}-${slug}.md`);
      const frontmatter = `---\ntitle: ${JSON.stringify(
        title
      )}\nsource: ${url}\n---\n\n`;
      await writeFile(file, frontmatter + markdown + "\n", "utf8");
      console.log(`  [${num}/${slugs.length}] ${slug} (${markdown.length} chars)`);
    } catch (err) {
      console.error(`  ! ${slug}: ${err instanceof Error ? err.message : err}`);
    }
    await sleep(DELAY_MS);
  }

  console.log(`\nDone. Saved manual chapters to ${OUT_DIR}`);
  console.log("Next: run `npm run ingest` to embed the new content.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
