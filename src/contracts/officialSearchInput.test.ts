import { describe, expect, it } from "vitest";

import { normalizeNativeSearchParameters } from "../domain/native/nativeSearch.js";
import { OFFICIAL_TOOL_CONTRACTS } from "./officialToolContracts.js";

const searchContract = (name: "search_procedures" | "search_strings") => {
  const contract = OFFICIAL_TOOL_CONTRACTS.find(
    (candidate) => candidate.name === name,
  );
  if (contract === undefined) throw new Error(`Missing ${name}`);
  return contract;
};

describe("native search argument aliases", () => {
  it.each(["search_procedures", "search_strings"] as const)(
    "%s accepts pattern and the query alias",
    (name) => {
      const schema = searchContract(name).inputSchema;
      expect(schema.parse({ pattern: "main" })).toMatchObject({
        pattern: "main",
      });
      expect(schema.parse({ query: "main" })).toMatchObject({
        query: "main",
      });
    },
  );

  it.each(["search_procedures", "search_strings"] as const)(
    "%s rejects neither and both spellings at the normalization boundary",
    (name) => {
      expect(() => normalizeNativeSearchParameters(name, {})).toThrow();
      expect(() =>
        normalizeNativeSearchParameters(name, { pattern: "a", query: "b" }),
      ).toThrow();
    },
  );

  it("normalizes query to the provider's pattern spelling", () => {
    expect(
      normalizeNativeSearchParameters("search_procedures", { query: "main" }),
    ).toEqual({ pattern: "main" });
    expect(
      normalizeNativeSearchParameters("search_procedures", {
        pattern: "main",
      }),
    ).toEqual({ pattern: "main" });
  });
});
