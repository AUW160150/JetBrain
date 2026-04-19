import { getClient, getModel, extractJSON } from "../utils/openrouter.js";
import type { BioTraceResult, DiagnosticResult } from "../types.js";

const SYSTEM_PROMPT = `You are DiagnosticAgent, a specialist in distilling bioinformatics debugging evidence into a single, precise root cause.

Given a set of reasoning steps, you identify the ONE most likely root cause of the analysis failure.

Return ONLY a raw JSON object — no markdown, no code fences, no prose. Schema:

{
  "root_cause": {
    "title": "<short root cause title, max 10 words>",
    "description": "<2-3 sentence technical explanation of why this is the root cause and how it causes the observed symptoms>",
    "confidence": <float 0.0-1.0>,
    "evidence": [
      "<specific evidence string from the reasoning steps>",
      "<another evidence string>",
      "<at least 3 evidence strings>"
    ]
  }
}

Be technically precise. Reference specific DESeq2 functions, statistical concepts, or experimental design principles as appropriate.`;

export async function* runDiagnosticAgent(
  reasoning: BioTraceResult,
  originalQuery: string
): AsyncGenerator<
  | { type: "chunk"; content: string }
  | { type: "complete"; data: DiagnosticResult }
  | { type: "error"; message: string }
> {
  const client = getClient();
  let fullText = "";

  const stepsText = reasoning.steps
    .map(
      (s) =>
        `Step ${s.step} — ${s.title}\n  Observation: ${s.observation}\n  Inference: ${s.inference}`
    )
    .join("\n\n");

  try {
    const stream = await client.chat.completions.create({
      model: getModel(),
      stream: true,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Original problem:\n${originalQuery}\n\nReasoning steps:\n${stepsText}\n\nIdentify the single root cause.`,
        },
      ],
      temperature: 0.1,
      max_tokens: 800,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? "";
      if (delta) {
        fullText += delta;
        yield { type: "chunk", content: delta };
      }
    }

    const jsonStr = extractJSON(fullText);
    const parsed = JSON.parse(jsonStr) as DiagnosticResult;

    if (!parsed.root_cause?.title) {
      throw new Error("DiagnosticAgent returned invalid root_cause structure");
    }

    yield { type: "complete", data: parsed };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "DiagnosticAgent failed";
    yield { type: "error", message };
  }
}
