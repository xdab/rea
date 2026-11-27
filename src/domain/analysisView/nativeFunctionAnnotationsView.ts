import { analysisInputErrorFromIssues } from "../inputIssueProjection.js";
import { err, ok } from "../result.js";
import {
  parseAnalysisViewResult,
  type AnalysisViewParent,
} from "./analysisViewParent.js";
import {
  ownedView,
  type AdmittedView,
  type SummaryAnalysisView,
} from "./analysisViewShape.js";
import {
  analysisViewInputError,
  invalidAnalysisView,
} from "./analysisViewErrors.js";
import { completeWithinViewCoverage } from "./analysisViewCoverage.js";
import { nativeFunctionAnnotationsSchema } from "../native/nativeFunctionAnnotations.js";

/**
 * Project the annotation readback only. The refreshed complete dossier stays
 * in the retained parent Evidence; the readback is the caller-visible proof
 * that the edit landed.
 */
export const projectNativeFunctionAnnotationsView = (
  parent: AnalysisViewParent,
  request: AdmittedView,
) => {
  const view = ownedView<SummaryAnalysisView>(request, "summary");
  if (view === undefined)
    return invalidAnalysisView(
      "annotate_native_function Evidence supports summary views.",
    );
  if (parent.artifact == null)
    return err(
      analysisViewInputError([
        {
          path: ["source", "subject"],
          reason: "invalid_value",
          message: "Annotation Evidence requires an artifact-bound subject.",
        },
      ]),
    );
  const parsed = parseAnalysisViewResult(
    nativeFunctionAnnotationsSchema,
    parent,
  );
  if (!parsed.ok) return parsed;
  return ok({
    kind: "summary" as const,
    view,
    parent_evidence_id: parent.evidenceId,
    parent_operation: "annotate_native_function" as const,
    parent_digest: parent.evidenceId.slice(3),
    artifact: parent.artifact,
    limitations: [...parent.limitations],
    unknowns: [],
    summary: {
      procedure: parsed.value.dossier.procedure.address,
      annotations: parsed.value.annotations,
      effects: parsed.value.effects,
    },
    coverage: completeWithinViewCoverage(1),
  });
};
