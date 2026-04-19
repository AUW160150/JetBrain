import { useState, useCallback } from "react";
import type { AnalysisState, BioTraceResult, DiagnosticResult, FixResult } from "./types.ts";
import { DebugConsole } from "./components/DebugConsole.tsx";
import { ReasoningChain } from "./components/ReasoningChain.tsx";
import { RootCauseCard } from "./components/RootCauseCard.tsx";
import { FixCard } from "./components/FixCard.tsx";

const INITIAL: AnalysisState = {
  phase: "idle", statusMessage: "", reasoningSteps: [],
  rootCause: null, fix: null, errorMessage: null, streamingText: "",
};

function parseSSEBlock(block: string): { event: string; data: unknown } | null {
  let event = "", dataStr = "";
  for (const line of block.split("\n")) {
    if (line.startsWith("event: ")) event = line.slice(7).trim();
    if (line.startsWith("data: "))  dataStr = line.slice(6).trim();
  }
  if (!event || !dataStr) return null;
  try { return { event, data: JSON.parse(dataStr) }; }
  catch { return null; }
}

// ── Sidebar icons ─────────────────────────────────────────────────────────────
function SidebarIcon({ icon, label, active }: { icon: React.ReactNode; label: string; active?: boolean }) {
  return (
    <div className={`jb-icon-btn${active ? " active" : ""}`} title={label}>
      {icon}
    </div>
  );
}

// ── Phase badge ──────────────────────────────────────────────────────────────
const PHASE_COLOR: Record<string, string> = {
  reasoning: "var(--jb-accent)",
  diagnostic: "var(--jb-orange)",
  fix: "var(--jb-green)",
  done: "var(--jb-green)",
  error: "var(--jb-red)",
};

export default function App() {
  const [state, setState] = useState<AnalysisState>(INITIAL);
  const [activeTab, setActiveTab] = useState<"console" | "output">("console");

  const analyze = useCallback(async (query: string) => {
    setState({ ...INITIAL, phase: "reasoning", statusMessage: "BioTrace is analyzing…" });
    setActiveTab("output");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: response.statusText }));
        setState(s => ({ ...s, phase: "error", errorMessage: `${response.status}: ${err.error ?? response.statusText}` }));
        return;
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() ?? "";

        for (const block of blocks) {
          if (!block.trim()) continue;
          const parsed = parseSSEBlock(block);
          if (!parsed) continue;
          const { event, data } = parsed;

          setState(s => {
            switch (event) {
              case "status":          return { ...s, phase: (data as { phase: AnalysisState["phase"] }).phase, statusMessage: (data as { message: string }).message, streamingText: "" };
              case "reasoning_chunk": return { ...s, streamingText: s.streamingText + (data as { content: string }).content };
              case "reasoning_complete": return { ...s, reasoningSteps: (data as BioTraceResult).steps, streamingText: "" };
              case "diagnostic_chunk": return { ...s, streamingText: s.streamingText + (data as { content: string }).content };
              case "diagnostic_complete": return { ...s, rootCause: (data as DiagnosticResult).root_cause, streamingText: "" };
              case "fix_chunk":       return { ...s, streamingText: s.streamingText + (data as { content: string }).content };
              case "fix_complete":    return { ...s, fix: (data as FixResult).fix, streamingText: "" };
              case "done":            return { ...s, phase: "done", statusMessage: "Analysis complete", streamingText: "" };
              case "error":           return { ...s, phase: "error", errorMessage: `${(data as { message: string }).message}${(data as { detail?: string }).detail ? " — " + (data as { detail: string }).detail : ""}`, streamingText: "" };
              default: return s;
            }
          });
        }
      }
    } catch (err) {
      setState(s => ({ ...s, phase: "error", errorMessage: `Network error: ${err instanceof Error ? err.message : String(err)}. Is the backend running on :3001?` }));
    }
  }, []);

  const isLoading = ["reasoning", "diagnostic", "fix"].includes(state.phase);
  const phaseColor = PHASE_COLOR[state.phase] ?? "var(--jb-dim)";
  const hasOutput = state.reasoningSteps.length > 0 || state.rootCause || state.fix;

  return (
    <div className="flex flex-col h-screen" style={{ background: "var(--jb-bg)", fontFamily: "'JetBrains Mono', monospace" }}>

      {/* ── Title bar ─────────────────────────────────────────────────────── */}
      <div className="flex items-center h-9 px-3 shrink-0 select-none"
           style={{ background: "var(--jb-gutter)", borderBottom: "1px solid var(--jb-border)" }}>
        <div className="flex items-center gap-1.5 mr-4">
          <span className="w-3 h-3 rounded-full" style={{ background: "#ff5f57" }} />
          <span className="w-3 h-3 rounded-full" style={{ background: "#febc2e" }} />
          <span className="w-3 h-3 rounded-full" style={{ background: "#28c840" }} />
        </div>
        {/* Breadcrumb */}
        <div className="flex items-center gap-1 text-xs" style={{ color: "var(--jb-muted)" }}>
          <span style={{ color: "var(--jb-text)" }}>JetBio</span>
          <span>/</span>
          <span>BioTrace</span>
          <span>/</span>
          <span style={{ color: "var(--jb-accent)" }}>debug.session</span>
        </div>
        {/* Right: model pill */}
        <div className="ml-auto flex items-center gap-2 text-xs" style={{ color: "var(--jb-dim)" }}>
          <span className="px-2 py-0.5 rounded" style={{ background: "var(--jb-raised)", color: "var(--jb-muted)" }}>
            {"openai/gpt-4o-mini"}
          </span>
        </div>
      </div>

      {/* ── Main body ─────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar */}
        <div className="flex flex-col items-center py-2 gap-1 shrink-0"
             style={{ width: 36, background: "var(--jb-gutter)", borderRight: "1px solid var(--jb-border)" }}>
          <SidebarIcon active label="BioTrace" icon={
            <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 2a6 6 0 100 12A6 6 0 008 2zm0 1.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9zm0 2a.75.75 0 00-.75.75v2.5l1.75 1.05a.75.75 0 00.75-1.3L8.75 7.4V6.25A.75.75 0 008 5.5z"/>
            </svg>
          } />
          <SidebarIcon label="Structure" icon={
            <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
              <path d="M2 3h12v1.5H2zm0 4h8v1.5H2zm0 4h5v1.5H2z"/>
            </svg>
          } />
          <div className="flex-1" />
          <SidebarIcon label="Settings" icon={
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 5a3 3 0 100 6A3 3 0 008 5zm0 1.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3z"/>
              <path d="M13.5 7.25h-1.1a4.6 4.6 0 00-.4-1l.78-.78-1.77-1.77-.78.78a4.6 4.6 0 00-1-.4V2.5h-2.5v1.1a4.6 4.6 0 00-1 .4l-.78-.78L3.17 5l.78.78a4.6 4.6 0 00-.4 1H2.5v2.5h1.1a4.6 4.6 0 00.4 1l-.78.78 1.77 1.77.78-.78a4.6 4.6 0 001 .4v1.1h2.5v-1.1a4.6 4.6 0 001-.4l.78.78 1.77-1.77-.78-.78a4.6 4.6 0 00.4-1h1.1V7.25z"/>
            </svg>
          } />
        </div>

        {/* Editor + bottom panel split */}
        <div className="flex flex-col flex-1 overflow-hidden">

          {/* Tab bar */}
          <div className="flex items-end shrink-0 h-8"
               style={{ background: "var(--jb-gutter)", borderBottom: "1px solid var(--jb-border)" }}>
            <button className={`jb-tab${activeTab === "console" ? " active" : ""}`}
                    onClick={() => setActiveTab("console")}>
              <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" className="opacity-70">
                <path d="M2 3h12v1.5H2zm0 4h12v1.5H2zm0 4h12v1.5H2z"/>
              </svg>
              debug.console
            </button>
            <button className={`jb-tab${activeTab === "output" ? " active" : ""}`}
                    onClick={() => setActiveTab("output")}>
              <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" className="opacity-70">
                <path d="M8 2a6 6 0 100 12A6 6 0 008 2z"/>
              </svg>
              analysis.output
              {hasOutput && (
                <span className="w-1.5 h-1.5 rounded-full ml-1" style={{ background: "var(--jb-accent)" }} />
              )}
            </button>
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-hidden flex flex-col">

            {activeTab === "console" && (
              <div className="flex-1 overflow-hidden">
                <DebugConsole onSubmit={analyze} isLoading={isLoading} />
              </div>
            )}

            {activeTab === "output" && (
              <div className="flex-1 overflow-y-auto" style={{ background: "var(--jb-editor)" }}>
                {/* Empty state */}
                {!hasOutput && state.phase === "idle" && (
                  <div className="p-6 text-xs" style={{ color: "var(--jb-dim)" }}>
                    <p>// No analysis yet.</p>
                    <p className="mt-1">// Switch to <span style={{ color: "var(--jb-accent)" }}>debug.console</span> and run a query.</p>
                  </div>
                )}

                {/* Error */}
                {state.phase === "error" && state.errorMessage && (
                  <div className="m-4 rounded p-3 text-xs animate-jb-in"
                       style={{ background: "rgba(199,84,80,.12)", border: "1px solid rgba(199,84,80,.3)", color: "#e07070" }}>
                    <span style={{ color: "var(--jb-red)" }}>Error: </span>
                    {state.errorMessage}
                  </div>
                )}

                {/* Reasoning chain */}
                {(state.reasoningSteps.length > 0 || state.phase === "reasoning") && (
                  <ReasoningChain
                    steps={state.reasoningSteps}
                    isStreaming={state.phase === "reasoning"}
                    streamingText={state.phase === "reasoning" ? state.streamingText : ""}
                  />
                )}

                {/* Diagnostic streaming */}
                {state.phase === "diagnostic" && state.streamingText && (
                  <div style={{ borderBottom: "1px solid var(--jb-border)" }}>
                    <div className="jb-panel-header" style={{ background: "rgba(204,120,50,.08)" }}>
                      <span style={{ color: "var(--jb-orange)" }}>Diagnosing root cause…</span>
                    </div>
                    <div className="gutter-line py-2">
                      <div className="gutter-num">…</div>
                      <div className="gutter-content pr-4">
                        <span className="step-comment text-xs whitespace-pre-wrap">{state.streamingText}</span>
                        <span className="cursor-blink" />
                      </div>
                    </div>
                  </div>
                )}

                {/* Root cause */}
                {state.rootCause && <RootCauseCard rootCause={state.rootCause} />}

                {/* Fix streaming */}
                {state.phase === "fix" && state.streamingText && (
                  <div style={{ borderBottom: "1px solid var(--jb-border)" }}>
                    <div className="jb-panel-header" style={{ background: "rgba(87,166,74,.08)" }}>
                      <span style={{ color: "var(--jb-green)" }}>Generating fix…</span>
                    </div>
                    <div className="gutter-line py-2">
                      <div className="gutter-num">…</div>
                      <div className="gutter-content pr-4">
                        <span className="step-comment text-xs whitespace-pre-wrap">{state.streamingText}</span>
                        <span className="cursor-blink" />
                      </div>
                    </div>
                  </div>
                )}

                {/* Fix */}
                {state.fix && <FixCard fix={state.fix} />}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Status bar ────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-3 h-6 shrink-0 text-xs select-none"
           style={{ background: "var(--jb-accent)", color: "#fff" }}>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            {isLoading && (
              <span className="inline-block w-2.5 h-2.5 border-2 rounded-full animate-spin"
                    style={{ borderColor: "rgba(255,255,255,.3)", borderTopColor: "#fff" }} />
            )}
            <span style={{ color: phaseColor === "var(--jb-accent)" ? "#fff" : phaseColor }}>
              {state.phase === "idle" ? "Ready" : state.statusMessage || state.phase}
            </span>
          </span>
        </div>
        <div className="flex items-center gap-4" style={{ color: "rgba(255,255,255,.7)" }}>
          {state.reasoningSteps.length > 0 && (
            <span>{state.reasoningSteps.length} steps</span>
          )}
          <span>BioTrace v1.0</span>
        </div>
      </div>
    </div>
  );
}
