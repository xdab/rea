import { homedir } from "node:os";
import { isAbsolute, join, relative, sep } from "node:path";
import { z } from "zod";

import { rejectUnpairedSurrogates } from "./stringPatterns.js";

/**
 * Reject OS-invalid NUL bytes in a local filesystem name. This is not a path
 * shape check: an empty or relative value is admitted here and narrowed by the
 * callers that need a nonempty or absolute path.
 *
 * The pattern spells NUL as `\x00` rather than `\u0000`. Both accept exactly the
 * same strings. The hex form also avoids the short `\0` spelling rejected by
 * strict schema consumers. A client can reject its entire tool request when
 * one advertised pattern cannot compile. See `offsetDateTimeSchema` for the
 * same hex-escape convention.
 */
export const nulFreeStringSchema = z
  .string()
  .regex(/^[^\x00]*$/u, "Local filesystem paths cannot contain NUL");

/**
 * A selected local filesystem path: nonempty, NUL-free, and representable
 * without replacement. The well-formed Unicode rule is enforced but not
 * advertised; see `rejectUnpairedSurrogates`.
 */
export const localPathStringSchema = rejectUnpairedSurrogates(
  nulFreeStringSchema.min(1),
  "Local filesystem paths must contain well-formed Unicode",
);

/**
 * Expand a leading `~` to the current user's home directory. Both separators
 * are accepted so a Windows-style selection also works; an ordinary path is
 * returned unchanged. Expansion happens after schema admission so the
 * advertised absolute-path pattern can name `~` as an accepted spelling
 * without baking this host's home directory into the catalog.
 */
export const expandHomePath = (value: string): string => {
  if (value === "~") return homedir();
  if (value.startsWith("~/") || value.startsWith("~\\"))
    return join(homedir(), value.slice(2));
  return value;
};

/**
 * A Windows absolute path: rooted, UNC, or drive-qualified. The classes spell
 * backslash and slash as `\x5C` and `\x2F` because `v` mode rejects an
 * unescaped `/` inside a class. This also admits every POSIX absolute path,
 * so it is a portable envelope for catalogs built once and shipped to any host.
 */
export const windowsAbsolutePathPattern =
  /^(?:[\x5C\x2F]|[A-Za-z]:[\x5C\x2F])/u;

/**
 * A caller-selected path that is absolute on the host running REA.
 * Advertise the host-independent envelope: choosing a regex on the build host
 * bakes that host's rules into the recorded CLI/MCP catalogs. Runtime admission
 * still uses the executing host's path rules, without serializing that choice.
 */
export const absoluteLocalPathStringSchema = localPathStringSchema
  .regex(windowsAbsolutePathPattern, {
    message: "must be an absolute local filesystem path",
    abort: true,
  })
  .superRefine((value, context) => {
    if (!isAbsolute(value))
      context.addIssue({
        code: "invalid_format",
        format: "regex",
        message: "must be an absolute local filesystem path",
        input: value,
      });
  });

/**
 * An absolute path that also accepts a leading `~` home selection. The
 * advertised pattern names the tilde spelling so a client-side schema check
 * does not reject it, while the host's absolute-path rule is applied to the
 * expanded value at runtime. The value stays a string; the owner that opens
 * the resource calls expandHomePath so CLI and MCP paths agree.
 */
export const homeSelectableAbsoluteLocalPathStringSchema = localPathStringSchema
  .regex(/^(?:~$|~[\x5C\x2F]|[\x5C\x2F]|[A-Za-z]:[\x5C\x2F])/u, {
    message:
      "must be an absolute local filesystem path, or start with ~ for the home directory",
    abort: true,
  })
  .superRefine((value, context) => {
    if (!isAbsolute(expandHomePath(value)))
      context.addIssue({
        code: "invalid_format",
        format: "regex",
        message:
          "must be an absolute local filesystem path, or start with ~ for the home directory",
        input: value,
      });
  });

/** Test lexical containment on the host platform; callers must resolve symlinks first. */
export const isPathWithinRoot = (root: string, path: string): boolean => {
  const value = relative(root, path);
  return (
    value === "" ||
    (value !== ".." && !value.startsWith(`..${sep}`) && !isAbsolute(value))
  );
};
