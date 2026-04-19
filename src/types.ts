// ─── Agent I/O Types ────────────────────────────────────────────────────────

export interface DebugInput {
  query: string;
}

// Step produced by BioTrace reasoning agent
export interface ReasoningStep {
  step: number;
  title: string;
  observation: string;
  inference: string;
}

export interface BioTraceResult {
  steps: ReasoningStep[];
}

// Root cause produced by Diagnostic agent
export interface RootCause {
  title: string;
  description: string;
  confidence: number; // 0-1
  evidence: string[];
}

export interface DiagnosticResult {
  root_cause: RootCause;
}

// Fix produced by Fix agent
export interface FixStep {
  order: number;
  action: string;
}

export interface Fix {
  title: string;
  description: string;
  code: string;
  steps: FixStep[];
}

export interface FixResult {
  fix: Fix;
}

// ─── SSE Event Envelope ─────────────────────────────────────────────────────

export type SSEEventType =
  | "status"
  | "reasoning_chunk"
  | "reasoning_complete"
  | "diagnostic_chunk"
  | "diagnostic_complete"
  | "fix_chunk"
  | "fix_complete"
  | "error"
  | "done";

export interface StatusEvent {
  phase: "reasoning" | "diagnostic" | "fix";
  message: string;
}

export interface ChunkEvent {
  content: string;
}

export interface ErrorEvent {
  message: string;
  detail?: string;
}

// Discriminated union the frontend consumes
export type SSEPayload =
  | { event: "status"; data: StatusEvent }
  | { event: "reasoning_chunk"; data: ChunkEvent }
  | { event: "reasoning_complete"; data: BioTraceResult }
  | { event: "diagnostic_chunk"; data: ChunkEvent }
  | { event: "diagnostic_complete"; data: DiagnosticResult }
  | { event: "fix_chunk"; data: ChunkEvent }
  | { event: "fix_complete"; data: FixResult }
  | { event: "error"; data: ErrorEvent }
  | { event: "done"; data: Record<string, never> };
