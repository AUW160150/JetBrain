import "dotenv/config";
import express from "express";
import cors from "cors";
import { runBioTraceAgent } from "./agents/biotrace.js";
import { runDiagnosticAgent } from "./agents/diagnostic.js";
import { runFixAgent } from "./agents/fix.js";
import type { BioTraceResult, DiagnosticResult } from "./types.js";

const app = express();
app.use(express.json());
app.use(cors({ origin: "http://localhost:5173" }));

/** Write a single SSE event block */
function sse(
  res: express.Response,
  event: string,
  data: unknown
): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

app.post("/api/analyze", async (req, res) => {
  const { query } = req.body as { query?: string };

  if (!query || typeof query !== "string" || query.trim().length < 10) {
    res.status(400).json({ error: "query must be a non-empty string (min 10 chars)" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  let biotraceResult: BioTraceResult | null = null;
  let diagnosticResult: DiagnosticResult | null = null;

  try {
    // ── Phase 1: BioTrace reasoning ──────────────────────────────────────────
    sse(res, "status", { phase: "reasoning", message: "BioTrace is analyzing your problem…" });

    for await (const event of runBioTraceAgent(query)) {
      if (event.type === "chunk") {
        sse(res, "reasoning_chunk", { content: event.content });
      } else if (event.type === "complete") {
        biotraceResult = event.data;
        sse(res, "reasoning_complete", event.data);
      } else if (event.type === "error") {
        sse(res, "error", {
          message: "Reasoning agent failed",
          detail: event.message,
        });
        res.end();
        return;
      }
    }

    if (!biotraceResult) {
      sse(res, "error", { message: "BioTrace returned no data" });
      res.end();
      return;
    }

    // ── Phase 2: Diagnostic root cause ───────────────────────────────────────
    sse(res, "status", { phase: "diagnostic", message: "DiagnosticAgent is identifying root cause…" });

    for await (const event of runDiagnosticAgent(biotraceResult, query)) {
      if (event.type === "chunk") {
        sse(res, "diagnostic_chunk", { content: event.content });
      } else if (event.type === "complete") {
        diagnosticResult = event.data;
        sse(res, "diagnostic_complete", event.data);
      } else if (event.type === "error") {
        sse(res, "error", {
          message: "Diagnostic agent failed",
          detail: event.message,
        });
        res.end();
        return;
      }
    }

    if (!diagnosticResult) {
      sse(res, "error", { message: "DiagnosticAgent returned no data" });
      res.end();
      return;
    }

    // ── Phase 3: Fix generation ───────────────────────────────────────────────
    sse(res, "status", { phase: "fix", message: "FixAgent is generating the solution…" });

    for await (const event of runFixAgent(diagnosticResult, query)) {
      if (event.type === "chunk") {
        sse(res, "fix_chunk", { content: event.content });
      } else if (event.type === "complete") {
        sse(res, "fix_complete", event.data);
      } else if (event.type === "error") {
        sse(res, "error", {
          message: "Fix agent failed",
          detail: event.message,
        });
        res.end();
        return;
      }
    }

    sse(res, "done", {});
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error";
    sse(res, "error", { message, detail: String(err) });
  } finally {
    res.end();
  }
});

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: process.env.OPENROUTER_MODEL ?? "anthropic/claude-3-haiku" });
});

const PORT = Number(process.env.PORT ?? 3001);
app.listen(PORT, () => {
  console.log(`[server] BioTrace API listening on http://localhost:${PORT}`);
  console.log(`[server] Model: ${process.env.OPENROUTER_MODEL ?? "anthropic/claude-3-haiku"}`);
});
