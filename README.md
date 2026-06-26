# Ableton 12 Knowledge Assistant

A web-based, RAG-powered chat assistant for **Ableton Live 12 (Standard edition)**. Ask it to explain audio effects, break down their parameters, describe instruments and workflows, or answer questions about what Live 12 can do. Every answer is grounded in a curated knowledge base and shows inline citations, so responses stay accurate and scoped to Ableton instead of hallucinating parameter values.

The only API key you need is a **Claude (Anthropic) API key**. Embeddings run locally on your machine, so there is no OpenAI or other embedding-provider key to manage.

---

## Table of contents

- [What it does](#what-it-does)
- [How it works (architecture)](#how-it-works-architecture)
- [Tech stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Quick start](#quick-start)
- [Configuration (.env)](#configuration-env)
- [Using the app](#using-the-app)
- [Extending the knowledge base](#extending-the-knowledge-base)
- [Project structure](#project-structure)
- [How retrieval and grounding work](#how-retrieval-and-grounding-work)
- [Evaluation](#evaluation)
- [Troubleshooting](#troubleshooting)
- [Design decisions & notes](#design-decisions--notes)

---

## What it does

- **Explains audio effects** - what a device does and what each parameter controls, with ranges and units (e.g. Reverb Decay Time, Compressor Ratio, EQ Eight bands).
- **Explains Live 12 capabilities** - Session vs Arrangement view, warping, the MIDI Transformations/Generators introduced in Live 12, signal flow, and more.
- **Edition-aware** - assumes you are on **Standard** and explicitly flags when a device or feature is **Suite-only** (e.g. Operator, Meld, Max for Live).
- **Grounded answers with citations** - responses cite the knowledge-base entries they came from, shown as chips under each answer.
- **Browsable Device Library** - a reference UI generated directly from structured device specs, with parameter tables, use cases, and tips.

## How it works (architecture)

This is a Retrieval-Augmented Generation (RAG) app. Instead of relying only on the model's memory, it retrieves relevant curated content and asks Claude to answer from it.

```mermaid
flowchart TD
    subgraph authoring [Authoring]
        content["content/: YAML device specs + Markdown topics"]
    end

    subgraph ingestion [Ingestion - npm run ingest]
        parse["Parse + chunk"] --> embed["Embed locally (Transformers.js)"]
        embed --> store[("Postgres + pgvector")]
    end
    content --> parse

    subgraph app [Next.js app]
        ui["Chat UI + Device Library"] --> api["/api/chat"]
        api --> retrieve["Embed query + similarity search"]
        retrieve --> store
        retrieve --> prompt["Build grounded prompt + citations"]
        prompt --> llm["Claude (streamed)"]
        llm --> ui
    end
```

**Query flow at runtime:**

1. You send a question from the chat UI.
2. The server embeds your question locally (no API call) into a 384-dim vector.
3. It runs a cosine-similarity search in pgvector to fetch the most relevant chunks.
4. It assembles those chunks into a numbered context block and builds a system prompt that tells Claude to answer from the context, stay scoped to Ableton, respect the Standard edition, and cite sources.
5. Claude's answer is streamed back to the UI, and the source list is attached as citation chips.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router) + TypeScript |
| Chat / streaming | Vercel AI SDK (`ai`, `@ai-sdk/anthropic`) |
| LLM (generation) | Anthropic Claude (default `claude-3-5-sonnet-latest`) |
| Embeddings | Local via `@huggingface/transformers` (`Xenova/all-MiniLM-L6-v2`, 384-dim) - no API key |
| Vector store | Postgres + `pgvector` (via Docker) |
| DB types | Drizzle ORM schema |
| Styling | Tailwind CSS v4 |
| Knowledge base | YAML device specs + Markdown topic pages |

## Prerequisites

- **Node.js 20.6+** (developed/tested on Node 25).
- **Docker** (for the Postgres + pgvector database).
- A **Claude API key** from <https://console.anthropic.com/>.

> First run note: the local embedding model (~90 MB) is downloaded and cached automatically the first time you run `npm run ingest` or send your first chat message.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Configure your Claude key
cp .env.example .env
#   then edit .env and set ANTHROPIC_API_KEY=your-key-here

# 3. Start the database (Postgres + pgvector)
docker compose up -d

# 4. Create the schema (enables pgvector, creates tables + index)
npm run db:setup

# 5. Ingest the knowledge base (chunks -> embeds locally -> stores)
npm run ingest

# 6. Run the app
npm run dev
```

Then open <http://localhost:3000>.

> On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

## Configuration (.env)

| Variable | Required | Description |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Yes | Your Claude API key. The only key the app needs. |
| `LLM_MODEL` | No | Override the Claude model. Defaults to `claude-3-5-sonnet-latest`. Try `claude-3-5-haiku-latest` for cheaper/faster responses. |
| `EMBEDDING_MODEL` | No | Local embedding model. Defaults to `Xenova/all-MiniLM-L6-v2` (384-dim). If you change this to a model with different dimensions, update `EMBEDDING_DIMS` in `lib/db/schema.ts` and re-run `db:setup` + `ingest`. |
| `DATABASE_URL` | Yes | Postgres connection string. The default matches `docker-compose.yml`. |

## Using the app

- **Chat tab** (`/`): ask anything about Live 12. Try the suggested prompts, or questions like:
  - "What does the Compressor's attack control do?"
  - "Explain the parameters of the Reverb."
  - "Which devices are Suite-only versus available in Standard?"
  - "What's the difference between Session and Arrangement view?"
  - Answers stream in and show citation chips linking back to the source entries.
- **Device Library tab** (`/library`): browse curated devices by category. Click any device for a full parameter breakdown, use cases, and tips. Suite/Intro-only devices are badged.

## Extending the knowledge base

All content lives under `content/` and is plain text you can edit.

**Add a device/effect** - create `content/devices/<category>/<slug>.yaml`:

```yaml
slug: my-device
name: My Device
category: audio-effect      # used to group in the Device Library
edition: standard           # standard | intro | suite
summary: >-
  One or two sentences on what the device does.
parameters:
  - name: Threshold
    unit: dB
    range: [-60, 0]
    description: What this parameter controls.
use_cases:
  - A practical scenario.
tips:
  - A helpful tip.
```

**Add a topic** - create `content/topics/<name>.md` with optional frontmatter:

```markdown
---
title: My Topic
---

# My Topic

Use `##` headings for sections - the ingester chunks on them.
```

After editing content, refresh the vector store:

```bash
npm run ingest
```

The Device Library reads YAML directly from disk, so device pages update without re-ingesting; only chat retrieval needs `ingest` to be re-run.

### Ingesting the official Ableton manual (optional)

You can pull the full **Ableton Live 12 reference manual** into the knowledge base:

```bash
npm run fetch-manual   # scrapes all ~42 chapters into content/topics/manual/*.md
npm run ingest         # embeds the new content
```

`scripts/fetch-manual.ts` discovers every chapter from <https://www.ableton.com/en/live-manual/12/>, extracts the main content, converts it to Markdown, and saves one file per chapter (each tagged with its `source:` URL in frontmatter). Re-running the scraper overwrites the `content/topics/manual/` folder.

> Copyright note: the manual is Ableton's copyrighted material. Use this for personal/local reference only - do not redistribute the scraped content.

## Project structure

```
app/
  page.tsx                 Chat UI (streaming, citations, suggestions)
  library/page.tsx         Device Library grid
  library/[slug]/page.tsx  Device detail page (parameters, tips)
  api/chat/route.ts        Retrieval + streamed Claude generation
lib/
  db/schema.ts             Drizzle schema + EMBEDDING_DIMS
  db/client.ts             Lazy Postgres pool / Drizzle client
  rag/retrieve.ts          Query embedding + pgvector similarity search
  rag/prompt.ts            System prompt (scope, edition, citation rules)
  content.ts               YAML/Markdown loaders + chunking
  embeddings.ts            Local Transformers.js embeddings
  llm.ts                   Claude model factory
  env.ts                   .env loader for CLI scripts
scripts/
  migrate.ts               Creates pgvector extension + tables + index
  ingest.ts                chunk -> embed -> upsert pipeline
content/
  devices/**               Curated device specs (YAML)
  topics/**                Curated topic pages (Markdown)
eval/qa.json               Smoke-test question set
docker-compose.yml         Postgres + pgvector
```

## How retrieval and grounding work

- **Chunking** (`lib/content.ts`): device specs are rendered to text and split on headings (with a size cap); topics are split on `##` sections. Each chunk keeps its document title and heading for citations.
- **Embeddings** (`lib/embeddings.ts`): chunks and queries are embedded with a local MiniLM model, producing normalized 384-dim vectors. No data leaves your machine for embedding.
- **Search** (`lib/rag/retrieve.ts`): top-k nearest chunks are found via pgvector cosine distance (`<=>`) using an HNSW index.
- **Prompting** (`lib/rag/prompt.ts`): the system prompt restricts scope to Ableton Live 12, assumes Standard (and flags Suite-only features), requires inline `[n]` citations matching the retrieved sources, and instructs the model to avoid inventing specific parameter values. If no relevant context is found, it says so and answers cautiously.

## Evaluation

`eval/qa.json` contains a small smoke-test set: questions plus key phrases a good grounded answer should include (parameter facts, edition scope, off-topic handling). Use it to sanity-check retrieval and prompting after editing content or prompts.

## Troubleshooting

- **"ANTHROPIC_API_KEY is not set"** - add your Claude key to `.env` and restart `npm run dev`.
- **Chat errors about the database / empty answers** - ensure `docker compose up -d` is running, then run `npm run db:setup` and `npm run ingest`.
- **`db:setup` fails to connect** - confirm the container is healthy (`docker ps`) and that `DATABASE_URL` matches `docker-compose.yml`.
- **First message or ingest is slow** - the embedding model downloads once (~90 MB) and is cached afterward.
- **Embedding dimension mismatch error** - you changed `EMBEDDING_MODEL` to a non-384-dim model. Update `EMBEDDING_DIMS` in `lib/db/schema.ts`, then re-run `npm run db:setup` and `npm run ingest`.

## Design decisions & notes

- **Local embeddings, Claude for generation.** Anthropic does not offer an embeddings API, so embeddings run locally via Transformers.js. This keeps the setup to a single API key (Claude) and keeps your content private.
- **Curated knowledge base.** Content is authored/public knowledge; the app does not ingest Ableton's copyrighted manual.
- **Grounded, not authoritative.** Parameter values are curated for guidance - always verify critical settings inside Live.
- **Markdown topics instead of MDX**, and **hand-built Tailwind UI instead of the shadcn CLI**, to keep the toolchain simple. Behavior and structure match the original plan.
