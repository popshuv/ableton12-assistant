import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { parse as parseYaml } from "yaml";

const CONTENT_ROOT = join(process.cwd(), "content");
const DEVICES_DIR = join(CONTENT_ROOT, "devices");
const TOPICS_DIR = join(CONTENT_ROOT, "topics");

export interface DeviceParameter {
  name: string;
  unit?: string;
  range?: [number | string, number | string] | string;
  default?: string | number;
  description: string;
}

export interface DeviceSpec {
  slug: string;
  name: string;
  category: string;
  edition: "standard" | "intro" | "suite";
  summary: string;
  parameters: DeviceParameter[];
  use_cases?: string[];
  tips?: string[];
}

export interface TopicDoc {
  slug: string;
  title: string;
  body: string;
}

export interface IngestDoc {
  slug: string;
  title: string;
  kind: "device" | "topic";
  category?: string;
  edition?: string;
  chunks: { heading?: string; content: string }[];
}

async function walk(dir: string, ext: string): Promise<string[]> {
  const files: string[] = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full, ext)));
    } else if (entry.name.endsWith(ext)) {
      files.push(full);
    }
  }
  return files;
}

export async function loadDevices(): Promise<DeviceSpec[]> {
  const files = [
    ...(await walk(DEVICES_DIR, ".yaml")),
    ...(await walk(DEVICES_DIR, ".yml")),
  ];
  const devices: DeviceSpec[] = [];
  for (const file of files) {
    const raw = await readFile(file, "utf8");
    const data = parseYaml(raw) as DeviceSpec;
    if (!data?.slug) {
      throw new Error(`Device file missing 'slug': ${file}`);
    }
    devices.push({
      ...data,
      edition: data.edition ?? "standard",
      parameters: data.parameters ?? [],
    });
  }
  devices.sort((a, b) => a.name.localeCompare(b.name));
  return devices;
}

export async function loadDevice(slug: string): Promise<DeviceSpec | null> {
  const devices = await loadDevices();
  return devices.find((d) => d.slug === slug) ?? null;
}

function parseFrontmatter(raw: string): { title?: string; body: string } {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return { body: raw };
  const meta = parseYaml(match[1]) as { title?: string } | null;
  return { title: meta?.title, body: match[2] };
}

function slugFromPath(file: string, base: string): string {
  return relative(base, file)
    .replace(/\.(md|mdx)$/i, "")
    .split(sep)
    .join("/");
}

export async function loadTopics(): Promise<TopicDoc[]> {
  const files = [
    ...(await walk(TOPICS_DIR, ".md")),
    ...(await walk(TOPICS_DIR, ".mdx")),
  ];
  const topics: TopicDoc[] = [];
  for (const file of files) {
    const raw = await readFile(file, "utf8");
    const { title, body } = parseFrontmatter(raw);
    const slug = slugFromPath(file, TOPICS_DIR);
    const heading = body.match(/^#\s+(.+)$/m)?.[1];
    topics.push({ slug, title: title || heading || slug, body: body.trim() });
  }
  topics.sort((a, b) => a.title.localeCompare(b.title));
  return topics;
}

/** Render a device spec to a single readable text block (used for chunking). */
export function deviceToText(d: DeviceSpec): string {
  const lines: string[] = [];
  lines.push(`# ${d.name} (${d.category})`);
  lines.push(`Edition: ${d.edition}`);
  lines.push("");
  lines.push(d.summary);
  if (d.parameters?.length) {
    lines.push("");
    lines.push("## Parameters");
    for (const p of d.parameters) {
      const bits = [p.name];
      if (p.range)
        bits.push(
          `range ${Array.isArray(p.range) ? `${p.range[0]}-${p.range[1]}` : p.range}`
        );
      if (p.unit) bits.push(`unit ${p.unit}`);
      if (p.default !== undefined) bits.push(`default ${p.default}`);
      lines.push(`- ${bits.join(", ")}: ${p.description}`);
    }
  }
  if (d.use_cases?.length) {
    lines.push("");
    lines.push("## Use cases");
    for (const u of d.use_cases) lines.push(`- ${u}`);
  }
  if (d.tips?.length) {
    lines.push("");
    lines.push("## Tips");
    for (const t of d.tips) lines.push(`- ${t}`);
  }
  return lines.join("\n");
}

/** Split markdown-ish text into chunks at H2 (##) boundaries, with a size cap. */
export function chunkText(
  text: string,
  maxChars = 1200
): { heading?: string; content: string }[] {
  const sections = text.split(/\n(?=##\s)/g);
  const chunks: { heading?: string; content: string }[] = [];
  for (const section of sections) {
    const heading = section.match(/^#{1,2}\s+(.+)$/m)?.[1];
    const trimmed = section.trim();
    if (!trimmed) continue;
    if (trimmed.length <= maxChars) {
      chunks.push({ heading, content: trimmed });
      continue;
    }
    // Further split overly long sections by paragraphs.
    let buf = "";
    for (const para of trimmed.split(/\n\n+/)) {
      if ((buf + "\n\n" + para).length > maxChars && buf) {
        chunks.push({ heading, content: buf.trim() });
        buf = para;
      } else {
        buf = buf ? `${buf}\n\n${para}` : para;
      }
    }
    if (buf.trim()) chunks.push({ heading, content: buf.trim() });
  }
  return chunks;
}

export async function loadIngestDocs(): Promise<IngestDoc[]> {
  const [devices, topics] = await Promise.all([loadDevices(), loadTopics()]);
  const docs: IngestDoc[] = [];

  for (const d of devices) {
    docs.push({
      slug: `device/${d.slug}`,
      title: d.name,
      kind: "device",
      category: d.category,
      edition: d.edition,
      chunks: chunkText(deviceToText(d)),
    });
  }

  for (const t of topics) {
    docs.push({
      slug: `topic/${t.slug}`,
      title: t.title,
      kind: "topic",
      category: "topic",
      chunks: chunkText(`# ${t.title}\n\n${t.body}`),
    });
  }

  return docs;
}
