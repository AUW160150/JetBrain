import { useState } from "react";
import type { Fix } from "../types.ts";

interface Props { fix: Fix }

export function FixCard({ fix }: Props) {
  const [copied, setCopied] = useState(false);

  function copyCode() {
    navigator.clipboard.writeText(fix.code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const codeLines = fix.code.split("\n");

  return (
    <div className="flex flex-col animate-jb-in">
      {/* Suggestion-panel style header */}
      <div className="jb-panel-header" style={{ background: "rgba(87,166,74,.1)", borderBottom: `1px solid rgba(87,166,74,.25)` }}>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="#57a64a">
          <path d="M6.5 12.5L1.5 7.5l1.06-1.06 3.94 3.94 7.44-7.44L15 4l-8.5 8.5z"/>
        </svg>
        <span style={{ color: "#7dc97a" }}>Fix</span>
        <span className="ml-2 text-xs" style={{ color: "var(--jb-muted)" }}>{fix.title}</span>
        <button
          onClick={copyCode}
          className="ml-auto text-xs px-2 py-0.5 rounded transition-colors"
          style={{ color: copied ? "#57a64a" : "var(--jb-muted)", background: "rgba(87,166,74,.1)" }}
        >
          {copied ? "Copied ✓" : "Copy code"}
        </button>
      </div>

      <div style={{ background: "var(--jb-editor)" }}>
        {/* Description */}
        <div className="gutter-line pt-3 pb-1">
          <div className="gutter-num">1</div>
          <div className="gutter-content pr-4">
            <span className="step-comment text-xs">// {fix.description}</span>
          </div>
        </div>

        {/* Code block with real gutter */}
        <div className="gutter-line pb-1">
          <div className="gutter-num">2</div>
          <div className="gutter-content pr-4">
            <span className="step-keyword text-xs">fix </span>
            <span className="text-xs" style={{ color: "var(--jb-muted)" }}>{"{"}</span>
          </div>
        </div>

        {codeLines.map((line, i) => (
          <div key={i} className="gutter-line">
            <div className="gutter-num">{3 + i}</div>
            <div className="gutter-content pr-4 pb-0.5">
              <span className="text-xs" style={{ color: "var(--jb-green)", fontFamily: "inherit" }}>
                {"  "}{line}
              </span>
            </div>
          </div>
        ))}

        <div className="gutter-line pb-1">
          <div className="gutter-num">{3 + codeLines.length}</div>
          <div className="gutter-content pr-4">
            <span className="text-xs" style={{ color: "var(--jb-muted)" }}>{"}"}</span>
          </div>
        </div>

        {/* Steps */}
        {fix.steps.length > 0 && (
          <>
            <div className="gutter-line pt-2 pb-1">
              <div className="gutter-num">{4 + codeLines.length}</div>
              <div className="gutter-content pr-4">
                <span className="step-keyword text-xs">steps </span>
                <span className="text-xs" style={{ color: "var(--jb-muted)" }}>[{fix.steps.length}]</span>
              </div>
            </div>
            {fix.steps.map((step, i) => (
              <div key={step.order} className="gutter-line">
                <div className="gutter-num">{5 + codeLines.length + i}</div>
                <div className="gutter-content pr-4 pb-0.5 flex items-start gap-2">
                  <span className="step-number text-xs shrink-0">{step.order}.</span>
                  <span className="text-xs" style={{ color: "var(--jb-text)" }}>{step.action}</span>
                </div>
              </div>
            ))}
          </>
        )}
        <div className="h-3" />
      </div>
    </div>
  );
}
