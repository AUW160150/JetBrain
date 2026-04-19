import { useState, useRef } from "react";

const DEMO_INPUT = `My DESeq2 analysis returned 0 significant genes. Volcano plot is flat. I ran: DESeq2 with design = ~ condition, comparing treated vs control, n=6 samples per group.`;

interface Props {
  onSubmit: (query: string) => void;
  isLoading: boolean;
}

export function DebugConsole({ onSubmit, isLoading }: Props) {
  const [query, setQuery] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleSubmit() {
    const t = query.trim();
    if (!t || isLoading) return;
    onSubmit(t);
  }

  return (
    <div className="flex flex-col h-full" style={{ background: "var(--jb-panel)" }}>
      {/* Panel header — mimics JetBrains tool-window title */}
      <div className="jb-panel-header justify-between">
        <div className="flex items-center gap-2">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" className="opacity-70">
            <rect x="2" y="2" width="5" height="5" rx="1"/>
            <rect x="9" y="2" width="5" height="5" rx="1"/>
            <rect x="2" y="9" width="5" height="5" rx="1"/>
            <rect x="9" y="9" width="5" height="5" rx="1"/>
          </svg>
          <span>Debug Console</span>
        </div>
        <button
          onClick={() => { setQuery(DEMO_INPUT); textareaRef.current?.focus(); }}
          className="text-xs px-2 py-0.5 rounded transition-colors"
          style={{ color: "var(--jb-accent)", background: "rgba(77,159,224,.1)" }}
        >
          Load demo
        </button>
      </div>

      {/* Input area */}
      <div className="flex flex-1 overflow-hidden" style={{ background: "var(--jb-editor)" }}>
        {/* Gutter */}
        <div className="flex flex-col pt-2 px-2 text-xs leading-relaxed select-none shrink-0"
             style={{ background: "var(--jb-gutter)", color: "var(--jb-dim)", minWidth: "2.5rem", textAlign: "right" }}>
          {query.split("\n").map((_, i) => (
            <div key={i} className="pr-2">{i + 1}</div>
          ))}
          {query === "" && <div className="pr-2">1</div>}
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit(); }}
          disabled={isLoading}
          placeholder={`// Paste your bioinformatics debug query here\n// e.g. "My DESeq2 analysis returned 0 significant genes..."\n// Press ⌘↵ to analyze`}
          className="flex-1 p-2 resize-none outline-none text-xs leading-relaxed"
          style={{
            background: "var(--jb-editor)",
            color: "var(--jb-text)",
            caretColor: "var(--jb-accent)",
            fontFamily: "inherit",
            fontSize: "13px",
          }}
          spellCheck={false}
        />
      </div>

      {/* Run bar */}
      <div className="flex items-center justify-between px-3 py-1.5"
           style={{ background: "var(--jb-raised)", borderTop: "1px solid var(--jb-border)" }}>
        <span className="text-xs" style={{ color: "var(--jb-dim)" }}>⌘↵ run</span>
        <button
          onClick={handleSubmit}
          disabled={isLoading || !query.trim()}
          className="flex items-center gap-2 px-3 py-1 rounded text-xs font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: "var(--jb-accent)", color: "#fff" }}
        >
          {isLoading ? (
            <>
              <span className="inline-block w-3 h-3 border-2 rounded-full animate-spin"
                    style={{ borderColor: "rgba(255,255,255,.3)", borderTopColor: "#fff" }} />
              Analyzing…
            </>
          ) : (
            <>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
                <polygon points="2,1 9,5 2,9" />
              </svg>
              Run
            </>
          )}
        </button>
      </div>
    </div>
  );
}
