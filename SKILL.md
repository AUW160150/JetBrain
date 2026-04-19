# BioTrace Agent Skills

## What the agents do

### BioTraceAgent (`src/agents/biotrace.ts`)
Performs 5-step root-cause reasoning on bioinformatics analysis failures.
Each step tests a specific hypothesis (symptom interpretation → dispersion → design matrix → metadata → batch effects).
Returns structured JSON: `{ steps: ReasoningStep[] }`.

### DiagnosticAgent (`src/agents/diagnostic.ts`)
Receives the 5 reasoning steps and distills them into a single, high-confidence root cause.
Returns: `{ root_cause: { title, description, confidence, evidence[] } }`.

### FixAgent (`src/agents/fix.ts`)
Receives the root cause and generates a concrete, runnable fix with R/Python code and ordered steps.
Returns: `{ fix: { title, description, code, steps[] } }`.

## Streaming contract
All agents use the OpenRouter streaming API via the `openai` package.
Token chunks are yielded immediately (`{ type: "chunk", content: string }`).
A final `{ type: "complete", data: ... }` event is yielded once JSON is fully parsed.

## SSE event flow (server → client)
```
status          → phase announcement
reasoning_chunk → raw token stream (for typing effect)
reasoning_complete → full BioTraceResult JSON
diagnostic_chunk   → raw token stream
diagnostic_complete → full DiagnosticResult JSON
fix_chunk          → raw token stream
fix_complete       → full FixResult JSON
done               → pipeline finished
error              → { message, detail } on any failure
```

## Adding a new agent
1. Add new result types to `src/types.ts`
2. Create `src/agents/<name>.ts` — export an async generator following the chunk/complete/error pattern
3. Add a new phase in `src/server.ts` between existing agents
4. Add SSE handler cases in `client/src/App.tsx`
5. Add a new card component in `client/src/components/`
