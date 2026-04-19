import type { ReasoningStep } from "../types.ts";

interface Props {
  steps: ReasoningStep[];
  isStreaming: boolean;
  streamingText: string;
}

const STEP_COLORS = [
  "#9676ac", // purple
  "#4d9fe0", // blue
  "#6a8759", // teal
  "#bbb529", // yellow
  "#57a64a", // green
];

export function ReasoningChain({ steps, isStreaming, streamingText }: Props) {
  return (
    <div className="flex flex-col h-full">
      <div className="jb-panel-header">
        <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" className="opacity-60">
          <path d="M2 4h12v1.5H2zm0 3h9v1.5H2zm0 3h7v1.5H2z"/>
        </svg>
        <span>BioTrace — Reasoning Chain</span>
        {isStreaming && (
          <span className="ml-auto text-xs flex items-center gap-1.5" style={{ color: "var(--jb-accent)" }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "var(--jb-accent)" }} />
            thinking
          </span>
        )}
        {!isStreaming && steps.length > 0 && (
          <span className="ml-auto text-xs" style={{ color: "var(--jb-green)" }}>
            {steps.length} steps ✓
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto" style={{ background: "var(--jb-editor)" }}>
        {steps.length === 0 && !isStreaming && (
          <div className="p-4 text-xs" style={{ color: "var(--jb-dim)" }}>
            // Reasoning steps will appear here
          </div>
        )}

        {/* Completed steps */}
        {steps.map((step, idx) => (
          <div key={step.step} className="animate-jb-in"
               style={{ borderBottom: "1px solid var(--jb-border)", animationDelay: `${idx * 60}ms` }}>
            {/* Step header line */}
            <div className="gutter-line px-0 py-1.5" style={{ background: "var(--jb-raised)" }}>
              <div className="gutter-num">{String(step.step).padStart(2, "0")}</div>
              <div className="gutter-content pr-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: STEP_COLORS[idx % STEP_COLORS.length] }} />
                <span className="step-keyword text-xs">step</span>
                <span className="step-number text-xs">{step.step}</span>
                <span className="text-xs font-medium ml-1" style={{ color: "var(--jb-text)" }}>{step.title}</span>
              </div>
            </div>

            {/* Observation */}
            <div className="gutter-line py-0.5" style={{ background: "var(--jb-editor)" }}>
              <div className="gutter-num" />
              <div className="gutter-content pr-4 pb-1 pt-1">
                <span className="step-comment text-xs">// OBS: {step.observation}</span>
              </div>
            </div>

            {/* Inference */}
            <div className="gutter-line py-0.5 pb-2" style={{ background: "var(--jb-editor)" }}>
              <div className="gutter-num" />
              <div className="gutter-content pr-4">
                <span className="step-label text-xs">INF</span>
                <span className="text-xs ml-2" style={{ color: "var(--jb-text)" }}>{step.inference}</span>
              </div>
            </div>
          </div>
        ))}

        {/* Live streaming text */}
        {isStreaming && streamingText && (
          <div style={{ borderBottom: "1px solid var(--jb-border)" }}>
            <div className="gutter-line py-1.5" style={{ background: "var(--jb-raised)" }}>
              <div className="gutter-num">…</div>
              <div className="gutter-content pr-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-sm shrink-0 animate-pulse" style={{ background: "var(--jb-dim)" }} />
                <span className="step-keyword text-xs">analyzing</span>
              </div>
            </div>
            <div className="gutter-line py-1 pb-2">
              <div className="gutter-num" />
              <div className="gutter-content pr-4">
                <span className="step-comment text-xs whitespace-pre-wrap">{streamingText}</span>
                <span className="cursor-blink" />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
