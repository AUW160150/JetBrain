import { getClient, getModel, extractJSON } from "../utils/openrouter.js";
import type { BioTraceResult, ReasoningStep } from "../types.js";

const SYSTEM_PROMPT = `You are BioTrace, an expert bioinformatics debugging agent specializing in RNA-seq differential expression analysis (DESeq2, edgeR, limma-voom), single-cell analysis, and statistical genomics.

Your job is to perform systematic root-cause reasoning through EXACTLY 5 steps. Each step investigates a specific hypothesis about why the user's analysis failed.

You must return ONLY a raw JSON object — no markdown, no code fences, no prose before or after. The JSON must strictly follow this schema:

{
  "steps": [
    {
      "step": 1,
      "title": "<concise hypothesis being tested>",
      "observation": "<what the symptom/data tells you about this hypothesis>",
      "inference": "<logical conclusion drawn from the observation>"
    },
    { "step": 2, ... },
    { "step": 3, ... },
    { "step": 4, ... },
    { "step": 5, ... }
  ]
}

Reasoning order for DESeq2 / differential expression failures:
1. Interpret the reported symptoms (volcano shape, p-value distribution)
2. Check dispersion estimation (shrinkage curves, Cook's distance)
3. Evaluate design matrix validity (collinearity, intercept, factor encoding)
4. Audit sample metadata (sample swaps, mislabeling, n per group)
5. Assess confounding/batch effects (unmodeled technical variation)

Be specific about DESeq2 internals. Reference estimateDispersions, nbinomWaldTest, size factors where relevant.`;

export async function* runBioTraceAgent(
  query: string
): AsyncGenerator<
  | { type: "chunk"; content: string }
  | { type: "complete"; data: BioTraceResult }
  | { type: "error"; message: string }
> {
  const client = getClient();
  let fullText = "";

  try {
    const stream = await client.chat.completions.create({
      model: getModel(),
      stream: true,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Debug this bioinformatics problem with exactly 5 reasoning steps:\n\n${query}`,
        },
      ],
      temperature: 0.2,
      max_tokens: 2000,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? "";
      if (delta) {
        fullText += delta;
        yield { type: "chunk", content: delta };
      }
    }

    const jsonStr = extractJSON(fullText);
    const parsed = JSON.parse(jsonStr) as BioTraceResult;

    // Validate structure
    if (!Array.isArray(parsed.steps) || parsed.steps.length < 5) {
      throw new Error(
        `Expected 5 reasoning steps, got ${parsed.steps?.length ?? 0}`
      );
    }

    // Ensure step numbers are sequential
    const steps: ReasoningStep[] = parsed.steps.slice(0, 5).map((s, i) => ({
      step: i + 1,
      title: s.title ?? `Step ${i + 1}`,
      observation: s.observation ?? "",
      inference: s.inference ?? "",
    }));

    yield { type: "complete", data: { steps } };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "BioTrace agent failed";
    yield { type: "error", message };
  }
}
