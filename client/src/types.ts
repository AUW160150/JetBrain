// Mirror of server src/types.ts — keep in sync

export interface ReasoningStep {
  step: number;
  title: string;
  observation: string;
  inference: string;
}

export interface BioTraceResult {
  steps: ReasoningStep[];
}

export interface RootCause {
  title: string;
  description: string;
  confidence: number;
  evidence: string[];
}

export interface DiagnosticResult {
  root_cause: RootCause;
}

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

export type Phase = "idle" | "reasoning" | "diagnostic" | "fix" | "done" | "error";

export interface AnalysisState {
  phase: Phase;
  statusMessage: string;
  reasoningSteps: ReasoningStep[];
  rootCause: RootCause | null;
  fix: Fix | null;
  errorMessage: string | null;
  // Raw streaming text for each active phase (for typing effect)
  streamingText: string;
}
