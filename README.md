<div align="center">

# Lumina AI

**Multi-Source RAG Study & Research Agent**

[![Live Demo](https://img.shields.io/badge/Live_Demo-lumina--ai-6366f1?style=for-the-badge&logo=vercel&logoColor=white)](https://lumina-ai-rho-tawny.vercel.app)
[![CI](https://github.com/VaradHajare/Lumina-AI-Multi-Source-RAG-Chat-Agent/actions/workflows/ci.yml/badge.svg?style=for-the-badge)](https://github.com/VaradHajare/Lumina-AI-Multi-Source-RAG-Chat-Agent/actions/workflows/ci.yml)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![OpenRouter](https://img.shields.io/badge/Powered_by-OpenRouter-111827?style=for-the-badge)](https://openrouter.ai/)

*Add PDFs, web articles, or YouTube videos — ask citation-backed questions through an in-browser hybrid RAG pipeline, inspect highlighted source passages, and generate flashcards & quizzes in one click.*

[**Try Live App →**](https://lumina-ai-rho-tawny.vercel.app) · [**Retrieval Architecture**](#retrieval-pipeline) · [**Quick Start**](#quick-start) · [**Evaluation**](#evaluation)

<br />

<img width="1900" height="917" alt="Lumina AI workspace screenshot" src="https://github.com/user-attachments/assets/f4e1bf9b-4826-4700-a9dd-d4c8ec4c04ba" />

</div>

---

## Overview

**Lumina AI** is a citation-backed research and study workspace powered by [OpenRouter](https://openrouter.ai/) and deployed on [Vercel](https://vercel.com/). Document parsing, chunking, BM25 scoring, cosine similarity, and Reciprocal Rank Fusion run directly in the browser — **no external vector database required** — while OpenRouter chat streaming and embeddings are securely routed through Vercel Serverless Functions.

---

## Features

### Research & Multi-Source RAG
- **Multi-modal source ingestion**: Upload PDFs (parsed locally via `pdf.js` with a dedicated static `/pdf.worker.min.js`), paste web article URLs, or add YouTube videos (metadata + timed transcripts).
- **Hybrid retrieval (Dense + Sparse)**: Combines `openai/text-embedding-3-small` semantic search with BM25 lexical matching via **Reciprocal Rank Fusion (RRF)**.
- **Streaming answers with Stop control**: Real-time SSE token streaming with end-to-end `AbortController` cancellation (both browser and Vercel Fluid Compute upstream).
- **Clickable citations & Source Viewer**: Inline superscript `[n]` citations link directly to the cited excerpt inside the Source Viewer drawer with `<mark>` passage highlighting.
- **Per-source focus**: Scope questions to a single document or query across all attached sources.

### Study Studio
- **AI Flashcards**: Generates interactive front/back study decks straight from your sources.
- **Scored Quizzes**: Multiple-choice quizzes with instant grading, per-question explanations, and retry support.
- **Structured Analysis & Suggested Questions**: Auto-summarizes each added source with an audio overview (`SpeechSynthesis`) and starter questions.

### Product Polish & Security
- **Zero-key production UX + BYOK fallback**: Uses server-side Vercel Functions (`/api/chat`, `/api/embeddings`, `/api/config`) with an encrypted `OPENROUTER_API_KEY` secret in production; falls back seamlessly to local BYOK (`localStorage` or `.env`) during local development.
- **Curated model switcher**: Switch models on the fly in Settings (`GPT-4o mini` default, `Gemini 3.8 Flash`, `GPT-4o`, `Claude Sonnet 4.6`, `Llama 3.3 70B`), enforced by a server-side allowlist and `max_tokens` cap.
- **Rich rendering**: GitHub Flavored Markdown, KaTeX math (`remark-math` + `rehype-katex`), VS Code Dark Plus syntax-highlighted code blocks with one-click copy, light/dark themes, Markdown conversation export, temporary in-memory chat, and focus-trapped accessible modals.
- **Production hardening**: Exponential backoff on `429`/`5xx` respecting `Retry-After`, `localStorage` quota detection, embedding cache on re-open, and code-split `pdf.js` + syntax highlighter bundles.

---

## Retrieval Pipeline

Document parsing, chunking, indexing, and rank fusion execute client-side; embedding and chat completion requests route through the Vercel serverless proxy (or directly to OpenRouter in local BYOK mode):

```text
Sources (PDF / Web Article / YouTube)
        │
        ▼
1. Chunking            overlapping chunks with [Page N] / [M:SS] metadata
        │
        ▼
2. Hybrid retrieval    ┌─ Dense   → text-embedding-3-small + cosine similarity
                       └─ Sparse  → BM25 over tokenized chunks
        │
        ▼
3. Rank fusion         Reciprocal Rank Fusion (RRF, k = 60)
        │
        ▼
4. Condense & dedupe   follow-ups rewritten to standalone queries;
                       near-duplicate overlapping passages collapsed (Jaccard)
        │
        ▼
5. Generation          SSE-streamed answer with inline [n] citations,
                       renumbered in order of appearance & code-span safe
```

### Design Decisions
- **Hybrid beats dense-only**: Dense embeddings capture paraphrases and concepts but miss exact identifiers (names, acronyms, error codes); BM25 nails lexical matches. Rank-based RRF fuses both lists cleanly without needing score-scale calibration.
- **Heuristic-gated query condensation**: Follow-ups like *"explain the second one"* are rewritten into standalone queries using recent conversation turns. A lightweight heuristic gate (anaphora/ellipsis/length checks) skips the extra LLM call whenever a question is already self-contained.
- **Overlap deduplication**: Overlapping chunk windows frequently retrieve adjacent near-duplicates. Collapsing passages above a Jaccard threshold before the top-K cut keeps citations diverse.
- **Citation integrity**: After generation, citations are renumbered to order of first appearance, uncited passages are pruned, and code spans/blocks are protected so array syntax like `arr[1]` is never rewritten into a citation link.

---

## Project Structure

```text
├── api/                          # Vercel Functions (Node.js / Fluid Compute)
│   ├── config.js                 # GET  /api/config     — reports server key availability
│   ├── chat.js                   # POST /api/chat       — allowlisted chat + SSE streaming proxy
│   └── embeddings.js             # POST /api/embeddings — batched embedding proxy
├── src/
│   ├── components/               # ChatApp, ChatMessage, SourcesPanel, SourceViewer, StudioPanel, ...
│   ├── hooks/                    # useApiKey, useTheme, useSpeech, useFocusTrap
│   ├── lib/chatStore.js          # Observable localStorage store with quota handling
│   └── utils/
│       ├── analysis.js           # PDF (pdf.js), article URL, and YouTube ingestion + analysis
│       ├── rag.js                # Chunking, BM25, RRF, deduplication, citation renumbering
│       ├── condense.js           # Conversational query condensation
│       ├── embeddings.js         # Batched OpenRouter embeddings
│       ├── openrouter.js         # Client + SSE parser + exponential backoff retry
│       ├── studio.js             # Flashcard & quiz generation
│       └── settings.js           # Curated OpenRouter model catalog
├── eval/                         # Quantitative RAG evaluation harness (hit@k + citation judge)
├── vite.config.js                # Vite + Vitest config + static pdf.js worker plugin
└── vercel.json                   # Vercel Functions config (stream cancellation enabled)
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 5, Vanilla CSS (CSS custom properties + `[data-theme]`) |
| **Backend Proxy** | Vercel Functions (Node.js / Fluid Compute, SSE streaming, `supportsCancellation`) |
| **LLM & Embeddings** | OpenRouter (`openai/gpt-4o-mini`, `google/gemini-3.8-flash`, `openai/gpt-4o`, `anthropic/claude-sonnet-4.6`, `meta-llama/llama-3.3-70b-instruct`, `openai/text-embedding-3-small`) |
| **Parsing & Rendering** | `pdfjs-dist`, `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `react-syntax-highlighter` |
| **Quality & CI** | Vitest (40 unit tests), ESLint 9, GitHub Actions CI (`lint` + `test` + `build`) |

---

## Quick Start

### Prerequisites
- **Node.js 18+**
- An [OpenRouter API key](https://openrouter.ai/keys)

### Local Development

```bash
git clone https://github.com/VaradHajare/Lumina-AI-Multi-Source-RAG-Chat-Agent.git
cd Lumina-AI-Multi-Source-RAG-Chat-Agent
npm install
npm run dev
```

Open `http://localhost:5173` and enter your OpenRouter API key in the UI (stored locally in `localStorage`), or copy `.env.example` to `.env` for local development.

### Deploying to Vercel (Zero-Key UX)
1. Import the repository into Vercel (auto-detects Vite + `/api/*` functions).
2. Add **`OPENROUTER_API_KEY`** under **Project Settings → Environment Variables** as a **Secret** (never use a `VITE_` prefix for production secrets).
3. Deploy — the frontend automatically detects `/api/config`, hides the API key prompt, and routes all AI requests through the server-side proxy.

### Scripts

```bash
npm run dev        # Start Vite dev server (serves /pdf.worker.min.js)
npm run build      # Production build (emits dist/ + dist/pdf.worker.min.js)
npm run preview    # Preview production build locally
npm run lint       # Run ESLint across src/, api/, and eval/
npm test           # Run Vitest unit test suite (40 tests)
```

---

## Evaluation

Retrieval and citation quality are benchmarked on a fixed dataset rather than eyeballed. See [`eval/README.md`](eval/README.md) for full instructions:

```bash
OPENROUTER_API_KEY=sk-or-... node eval/run-eval.js eval/dataset.example.json

# Retrieval-only benchmark (no generation/judge calls):
OPENROUTER_API_KEY=sk-or-... node eval/run-eval.js --skip-judge
```

The harness reports **Hit Rate @ k** separately for BM25-only, dense-only, and hybrid RRF (highlighting the fusion gain) alongside **citation precision** via an LLM judge that checks whether each cited excerpt actually supports the claim citing it.

---

## Known Limitations

- **URL & YouTube ingestion rely on third-party services**: Article extraction (Jina Reader / AllOrigins) and transcript proxies can rate-limit or fail on protected pages; PDF upload runs 100% locally in-browser and is the most reliable path.
- **Session-scoped embedding cache**: Embeddings are cached in memory per session, so a hard refresh re-embeds attached sources. Persisting chunks and embeddings in IndexedDB keyed by content hash is a natural next step.
- **Large document cap**: Chunking caps at `250` chunks per source (`~100k` characters extracted) to keep embedding latency and browser memory predictable.
