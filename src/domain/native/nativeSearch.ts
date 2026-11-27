import { z } from "zod";

import { AnalysisInputError } from "../analysisErrorCore.js";
import type { JsonValue } from "../jsonValue.js";

/** Provider-neutral native text search semantics, independent of document selection. */
export const nativeSearchFields = {
  pattern: z
    .string()
    .min(1)
    .describe("The literal text or regex pattern to search for"),
  mode: z.enum(["literal", "regex"]).default("literal"),
  case_sensitive: z
    .boolean()
    .default(false)
    .describe(
      "Whether to match case; case-insensitive literal matching uses Unicode simple case folding, one character at a time, except Hopper, which retains Python Unicode full case folding and can expand characters into sequences. Regex case handling follows the provider's advertised regex dialect",
    ),
};

/** Public native search inputs retain an omitted document selection. */
export const nativeSearchInput = {
  ...nativeSearchFields,
  document: z.string().optional().describe("The document name"),
};

/**
 * Hand a provider the one search spelling it consumes. The public contract
 * accepts `query` as an alias for `pattern`; the alias is dropped here so
 * provider input schemas and Evidence parameters keep their established shape.
 * Exactly one spelling is required, and the refusal belongs to this boundary
 * rather than the advertised schema, which cannot express the alternation.
 */
export const normalizeNativeSearchParameters = (
  operation: string,
  parameters: Readonly<Record<string, JsonValue>>,
): Readonly<Record<string, JsonValue>> => {
  const { pattern, query, ...rest } = parameters;
  const selected = pattern ?? query;
  if (selected === undefined || (pattern !== undefined && query !== undefined))
    throw new AnalysisInputError(
      operation,
      { userMessage: "Provide exactly one of pattern or query." },
      [
        {
          path: [selected === undefined ? "pattern" : "query"],
          reason: selected === undefined ? "missing_argument" : "invalid_value",
          message:
            "pattern and its query alias are alternatives; pass only one.",
        },
      ],
    );
  return { ...rest, pattern: selected };
};
