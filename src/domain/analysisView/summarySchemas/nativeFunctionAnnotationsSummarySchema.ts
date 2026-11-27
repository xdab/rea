import { z } from "zod";
import { summaryViewResultBase } from "../analysisViewBase.js";

/** Annotation readback and effects without the refreshed complete dossier. */
export const nativeFunctionAnnotationsSummaryViewResultSchema = z.strictObject({
  ...summaryViewResultBase,
  parent_operation: z.literal("annotate_native_function"),
  summary: z.strictObject({
    procedure: z.string().min(1),
    annotations: z.strictObject({
      address: z.string().min(1),
      name: z.string().min(1),
      comment: z.string().nullable(),
      inline_comment: z.string().nullable(),
    }),
    effects: z.strictObject({
      scope: z.literal("session-analysis-database"),
      source_bytes_modified: z.literal(false),
      persists_after_close: z.literal(false),
    }),
  }),
});
