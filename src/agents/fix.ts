import { getClient, getModel, extractJSON } from "../utils/openrouter.js";
import type { DiagnosticResult, FixResult } from "../types.js";

const SYSTEM_PROMPT = `You are FixAgent, an expert bioinformatics engineer who provides precise, actionable fixes for diagnosed analysis failures.

Given a root cause, you provide a concrete fix with runnable R/Python code and ordered steps.

Return ONLY a raw JSON object — no markdown, no code fences, no prose. Schema:

{
  "fix": {
    "title": "<short fix title, max 10 words>",
    "description": "<1-2 sentences explaining what the fix does and why it works>",
    "code": "<complete, runnable R or Python code snippet that implements the fix>",
    "steps": [
      { "order": 1, "action": "<specific action the user must take>" },
      { "order": 2, "action": "<next action>" }
    ]
  }
}

The code must be complete and immediately runnable — no pseudocode, no TODO comments.
Steps must be ordered and specific enough to follow without ambiguity.
Provide at least 4 steps.`;

export async function* runFixAgent(
  diagnostic: DiagnosticResult,
  originalQuery: string
): AsyncGenerator<
  | { type: "chunk"; content: string }
  | { type: "complete"; data: FixResult }
  | { type: "error"; message: string }
> {
  const client = getClient();
  let fullText = "";

  const { root_cause } = diagnostic;

  try {
    const stream = await client.chat.completions.create({
      model: getModel(),
      stream: true,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Original problem:\n${originalQuery}\n\nDiagnosed root cause:\nTitle: ${root_cause.title}\nDescription: ${root_cause.description}\nEvidence: ${root_cause.evidence.join("; ")}\n\nProvide the fix.`,
        },
      ],
      temperature: 0.1,
      max_tokens: 1000,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? "";
      if (delta) {
        fullText += delta;
        yield { type: "chunk", content: delta };
      }
    }

    const jsonStr = extractJSON(fullText);
    const parsed = JSON.parse(jsonStr) as FixResult;

    if (!parsed.fix?.title) {
      throw new Error("FixAgent returned invalid fix structure");
    }

    // Normalize steps
    parsed.fix.steps = (parsed.fix.steps ?? []).map((s, i) => ({
      order: i + 1,
      action: s.action ?? "",
    }));

    yield { type: "complete", data: parsed };
  } catch (err) {
    const message = err instanceof Error ? err.message : "FixAgent failed";
    yield { type: "error", message };
  }
}
