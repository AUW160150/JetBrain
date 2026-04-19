import type { RootCause } from "../types.ts";

interface Props { rootCause: RootCause }

export function RootCauseCard({ rootCause }: Props) {
  const pct = Math.round(rootCause.confidence * 100);

  return (
    <div className="flex flex-col animate-jb-in" style={{ borderBottom: "1px solid var(--jb-border)" }}>
      {/* Problems-panel style header */}
      <div className="jb-panel-header" style={{ background: "rgba(199,84,80,.12)", borderBottom: `1px solid rgba(199,84,80,.3)` }}>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="#c75450">
          <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm0 10.5a.75.75 0 110-1.5.75.75 0 010 1.5zM8 9V4.5h1V9H8z"/>
        </svg>
        <span style={{ color: "#e07070" }}>Root Cause</span>
        <span className="ml-auto text-xs px-1.5 py-0.5 rounded"
              style={{ background: "rgba(199,84,80,.2)", color: "#e07070" }}>
          {pct}% confidence
        </span>
      </div>

      <div className="p-0" style={{ background: "var(--jb-editor)" }}>
        {/* Title line */}
        <div className="gutter-line pt-3 pb-1">
          <div className="gutter-num">1</div>
          <div className="gutter-content pr-4">
            <span className="step-keyword text-xs">error </span>
            <span className="text-xs font-semibold" style={{ color: "#e07070" }}>{rootCause.title}</span>
          </div>
        </div>

        {/* Confidence bar */}
        <div className="gutter-line pb-2">
          <div className="gutter-num" />
          <div className="gutter-content pr-4">
            <div className="flex items-center gap-2 mt-0.5">
              <div className="h-1 rounded-full flex-1" style={{ background: "var(--jb-raised)" }}>
                <div className="h-full rounded-full transition-all duration-700"
                     style={{ width: `${pct}%`, background: "#c75450" }} />
              </div>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="gutter-line pb-1">
          <div className="gutter-num">2</div>
          <div className="gutter-content pr-4">
            <span className="step-comment text-xs leading-relaxed">// {rootCause.description}</span>
          </div>
        </div>

        {/* Evidence */}
        <div className="gutter-line pb-1">
          <div className="gutter-num">3</div>
          <div className="gutter-content pr-4">
            <span className="step-keyword text-xs">evidence </span>
            <span className="text-xs" style={{ color: "var(--jb-muted)" }}>[{rootCause.evidence.length}]</span>
          </div>
        </div>

        {rootCause.evidence.map((e, i) => (
          <div key={i} className="gutter-line">
            <div className="gutter-num">{4 + i}</div>
            <div className="gutter-content pr-4 pb-0.5">
              <span className="text-xs" style={{ color: "var(--jb-dim)" }}>  [{i}] </span>
              <span className="step-string text-xs">"{e}"</span>
            </div>
          </div>
        ))}
        <div className="h-3" />
      </div>
    </div>
  );
}
