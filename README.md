# JetBio — BioTrace Debug Agent

> AI-powered bioinformatics debugging. Paste your broken DESeq2 / RNA-seq / scRNA-seq analysis, get structured root-cause reasoning and a concrete, runnable fix.

![JetBrains-style dark UI](https://img.shields.io/badge/UI-JetBrains%20style-4D9FE0?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?style=flat-square&logo=typescript)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![OpenRouter](https://img.shields.io/badge/LLM-OpenRouter-FF6B35?style=flat-square)

---

## Demo

Paste this into the Debug Console:

```
My DESeq2 analysis returned 0 significant genes. Volcano plot is flat.
I ran: DESeq2 with design = ~ condition, comparing treated vs control, n=6 samples per group.
```

**What happens:**

1. **BioTraceAgent** runs 5 systematic reasoning steps (symptoms → dispersion → design matrix → metadata → batch effects)
2. **DiagnosticAgent** distills those steps into a single root cause with confidence score + evidence
3. **FixAgent** generates a concrete, runnable R fix

**Expected output:**

| Panel | Content |
|---|---|
| Reasoning Chain | 5 gutter-annotated steps with observations + inferences |
| Root Cause (red) | "Design formula missing batch covariate" — 92% confidence |
| Fix (green) | `design = ~ batch + condition` with full R code + ordered steps |

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                   Browser  :5173  (Vite + React)             │
│                                                              │
│  ┌─────────────┐  ┌──────────────────┐  ┌────────────────┐  │
│  │debug.console│  │ Reasoning Chain  │  │  Root Cause    │  │
│  │  (editor +  │  │  (5 gutter steps │  │  Card (red)    │  │
│  │   gutter)   │  │   streaming)     │  │                │  │
│  │             │  │                  │  │  Fix Card      │  │
│  │  [Run ▶]    │  │                  │  │  (green)       │  │
│  └──────┬──────┘  └──────────────────┘  └────────────────┘  │
│         │         POST /api/analyze  (SSE stream)            │
└─────────┼────────────────────────────────────────────────────┘
          │
┌─────────▼──────────────────────────────────────────────────┐
│                  Express Server  :3001                      │
│                                                            │
│  /api/analyze  ──►  BioTraceAgent   (5 reasoning steps)   │
│                           │                               │
│                           ▼                               │
│                    DiagnosticAgent   (root cause)         │
│                           │                               │
│                           ▼                               │
│                      FixAgent       (runnable fix)        │
│                           │                               │
│                    SSE stream  ──►  browser               │
└─────────────────────────┬──────────────────────────────────┘
                          │   streaming (openai SDK)
               ┌──────────▼──────────┐
               │   OpenRouter API    │
               │  (gpt-4o-mini etc.) │
               └─────────────────────┘
```

### SSE event stream (server → client)

```
status              → phase announcement
reasoning_chunk     → raw token stream (typing effect)
reasoning_complete  → full 5-step JSON
diagnostic_chunk    → raw token stream
diagnostic_complete → root cause JSON
fix_chunk           → raw token stream
fix_complete        → fix JSON
done                → pipeline finished
error               → { message, detail }
```

---

## Stack

| Layer | Tech |
|---|---|
| Backend | Node.js + Express + TypeScript (tsx) |
| Frontend | React 18 + Vite + Tailwind CSS v3 |
| LLM API | OpenRouter (OpenAI-compatible, streaming) |
| UI theme | JetBrains New UI — `#1e1f22` bg, `#4d9fe0` accent |
| Fonts | JetBrains Mono |

---

## Setup

### 1. Prerequisites

- Node.js ≥ 18
- An [OpenRouter](https://openrouter.ai) API key

### 2. Clone & install

```bash
git clone https://github.com/AUW160150/JetBrain.git
cd JetBrain

# Backend deps (local, not global)
npm install

# Frontend deps (local, not global)
cd client && npm install && cd ..
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
OPENROUTER_API_KEY=sk-or-v1-your-key-here
OPENROUTER_MODEL=openai/gpt-4o-mini   # or anthropic/claude-3.5-haiku etc.
PORT=3001
```

### 4. Run

Open two terminals:

```bash
# Terminal 1 — backend API
npm run dev
# → http://localhost:3001

# Terminal 2 — frontend
cd client && npm run dev
# → http://localhost:5173
```

Open **http://localhost:5173**, click **Load demo**, click **Run ▶**.

---

## Agent prompts

### BioTraceAgent
Guides the LLM through 5 ordered hypotheses about the failure:
1. Symptom interpretation (volcano shape, p-value distribution)
2. Dispersion estimation (DESeq2 `estimateDispersions`, shrinkage curves)
3. Design matrix validity (collinearity, factor encoding, intercept)
4. Sample metadata audit (swaps, mislabeling, n per group)
5. Batch / confounding effects (unmodeled technical variation)

### DiagnosticAgent
Given the 5 steps, distills to a single root cause with `confidence` (0–1) and `evidence[]`.

### FixAgent
Given the root cause, returns a runnable R/Python snippet + ordered action steps.

---

## Configuration

| Variable | Default | Description |
|---|---|---|
| `OPENROUTER_API_KEY` | required | Your OpenRouter key |
| `OPENROUTER_MODEL` | `openai/gpt-4o-mini` | Any OpenRouter model ID |
| `PORT` | `3001` | Backend port |

**Recommended models:**

| Model | Cost | Quality |
|---|---|---|
| `openai/gpt-4o-mini` | $ | Good JSON, fast |
| `anthropic/claude-3.5-haiku` | $$ | Better bioinformatics reasoning |
| `openai/gpt-4o` | $$$ | Best for complex cases |

---

## Project structure

```
JetBio/
├── src/
│   ├── types.ts              # All shared I/O types
│   ├── agents/
│   │   ├── biotrace.ts       # 5-step reasoning agent
│   │   ├── diagnostic.ts     # Root cause distillation
│   │   └── fix.ts            # Fix generation
│   ├── server.ts             # Express SSE endpoint
│   └── utils/openrouter.ts   # OpenRouter client
├── client/
│   ├── src/
│   │   ├── App.tsx           # Layout + SSE state machine
│   │   ├── types.ts          # Frontend types
│   │   └── components/
│   │       ├── DebugConsole.tsx
│   │       ├── ReasoningChain.tsx
│   │       ├── RootCauseCard.tsx
│   │       └── FixCard.tsx
│   ├── tailwind.config.js
│   └── vite.config.ts
├── SKILL.md                  # Agent skill documentation
├── .env.example
└── README.md
```

---

## What's not included

- Authentication / user accounts
- Database persistence
- OpenClaw channel integration (Slack, Telegram, etc.)

---

## License

MIT
