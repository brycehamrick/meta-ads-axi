import { parseArgs } from "node:util";
import { AxiError } from "axi-sdk-js";

/**
 * Shared strict flag parsing built on node:util parseArgs.
 *
 * AXI principle 6: unknown flags fail loud as VALIDATION_ERROR (exit 2) with
 * the valid flag set for the command, and nothing ever prompts.
 */

export interface FlagDefinition {
  type: "string" | "boolean";
  /** Collect repeated occurrences into an array. string type only. */
  multiple?: boolean;
  short?: string;
}

export type FlagValues = Record<string, string | boolean | string[] | undefined>;

export interface ParsedFlags {
  values: FlagValues;
  positionals: string[];
}

function buildOptions(
  flags: Record<string, FlagDefinition>,
): Record<string, { type: "string" | "boolean"; multiple?: boolean; short?: string }> {
  const options: Record<string, { type: "string" | "boolean"; multiple?: boolean; short?: string }> =
    {};
  for (const [name, def] of Object.entries(flags)) {
    if (def.short && name.length === 1) {
      throw new Error(`internal: long flag ${name} must not be single-char`);
    }
    if (def.short) {
      if (flags[def.short]) {
        throw new Error(`internal: short flag -${def.short} collides with --${def.short}`);
      }
      const short: { type: "string" | "boolean"; multiple?: boolean } = { type: def.type };
      if (def.multiple) short.multiple = true;
      options[def.short] = short;
    }
    const option: { type: "string" | "boolean"; multiple?: boolean } = { type: def.type };
    if (def.multiple) option.multiple = true;
    options[name] = option;
  }
  return options;
}

export function parseFlags(
  argv: string[],
  commandPath: string,
  flags: Record<string, FlagDefinition>,
): ParsedFlags {
  try {
    const parsed = parseArgs({
      args: argv,
      options: buildOptions(flags),
      strict: true,
      allowPositionals: true,
    });
    const values: FlagValues = {};
    for (const [key, value] of Object.entries(parsed.values)) {
      values[key] = value as string | boolean | string[] | undefined;
    }
    return { values, positionals: parsed.positionals };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes("Unknown option") ||
      codeOf(error) === "ERR_PARSE_ARGS_UNKNOWN_OPTION" ||
      codeOf(error) === "ERR_PARSE_ARGS_INVALID_OPTION_VALUE"
    ) {
      const valid = Object.entries(flags)
        .map(([name, def]) => (def.type === "boolean" ? `--${name}` : `--${name} <${name}>`))
        .sort()
        .join(", ");
      throw new AxiError(
        `${commandPath}: ${message}`,
        "VALIDATION_ERROR",
        [`Valid flags for ${commandPath}: ${valid || "(none)"}`],
      );
    }
    throw new AxiError(`${commandPath}: ${message}`, "VALIDATION_ERROR");
  }
}

function codeOf(error: unknown): string | undefined {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

export function optionalString(
  values: FlagValues,
  name: string,
  commandPath: string,
): string | undefined {
  const value = values[name];
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new AxiError(`--${name} requires a non-empty value`, "VALIDATION_ERROR", [
      `Run \`${commandPath} --help\` for usage`,
    ]);
  }
  return value.trim();
}

export function requiredString(
  values: FlagValues,
  name: string,
  commandPath: string,
): string {
  const value = optionalString(values, name, commandPath);
  if (value === undefined) {
    throw new AxiError(`--${name} is required`, "VALIDATION_ERROR", [
      `Run \`${commandPath} --help\` for usage`,
    ]);
  }
  return value;
}

export function optionalStringArray(
  values: FlagValues,
  name: string,
): string[] {
  const value = values[name];
  if (value === undefined) return [];
  if (Array.isArray(value)) {
    return value.map((v) => v.trim()).filter((v) => v.length > 0);
  }
  if (typeof value === "string" && value.trim().length > 0) {
    return [value.trim()];
  }
  return [];
}

export function optionalInt(
  values: FlagValues,
  name: string,
  opts: { min: number; max: number },
): number | undefined {
  const value = values[name];
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !/^\d+$/.test(value.trim())) {
    throw new AxiError(`--${name} requires an integer, got: ${value}`, "VALIDATION_ERROR");
  }
  const n = Number(value.trim());
  if (n < opts.min || n > opts.max) {
    throw new AxiError(
      `--${name} must be between ${opts.min} and ${opts.max}, got: ${n}`,
      "VALIDATION_ERROR",
    );
  }
  return n;
}

export function requiredInt(
  values: FlagValues,
  name: string,
  commandPath: string,
  opts: { min: number; max: number },
): number {
  const n = optionalInt(values, name, opts);
  if (n === undefined) {
    throw new AxiError(`--${name} is required`, "VALIDATION_ERROR", [
      `Run \`${commandPath} --help\` for usage`,
    ]);
  }
  return n;
}

export function oneOf<T extends string>(
  values: FlagValues,
  name: string,
  allowed: readonly T[],
): T | undefined {
  const value = values[name];
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw new AxiError(
      `--${name} must be one of: ${allowed.join(", ")} (got: ${value})`,
      "VALIDATION_ERROR",
    );
  }
  return value as T;
}

export function requiredOneOf<T extends string>(
  values: FlagValues,
  name: string,
  allowed: readonly T[],
  commandPath: string,
): T {
  const v = oneOf(values, name, allowed);
  if (v === undefined) {
    throw new AxiError(`--${name} is required (one of: ${allowed.join(", ")})`, "VALIDATION_ERROR", [
      `Run \`${commandPath} --help\` for usage`,
    ]);
  }
  return v;
}

export function requirePositional(
  positionals: string[],
  index: number,
  label: string,
  commandPath: string,
): string {
  const value = positionals[index];
  if (value === undefined || value.trim().length === 0) {
    throw new AxiError(`${commandPath}: missing <${label}>`, "VALIDATION_ERROR", [
      `Run \`${commandPath} --help\` for usage`,
    ]);
  }
  return value.trim();
}

export function forbidExtraPositionals(
  positionals: string[],
  expected: number,
  commandPath: string,
): void {
  if (positionals.length > expected) {
    throw new AxiError(
      `${commandPath}: unexpected argument${positionals.length - expected > 1 ? "s" : ""}: ${positionals.slice(expected).join(" ")}`,
      "VALIDATION_ERROR",
      [`Run \`${commandPath} --help\` for usage`],
    );
  }
}

/** Reject mutually exclusive positive/negative boolean flags set together. */
export function forbidBothBooleans(
  values: FlagValues,
  positive: string,
  negative: string,
): void {
  if (values[positive] === true && values[negative] === true) {
    throw new AxiError(
      `--${positive} and --${negative} are mutually exclusive`,
      "VALIDATION_ERROR",
    );
  }
}

/** Gate mutations behind an explicit --confirm (single invocation, no memory). */
export function requireConfirm(
  values: FlagValues,
  commandPath: string,
  preview: string,
): void {
  if (values["confirm"] !== true) {
    throw new AxiError(
      `${commandPath} requires --confirm to proceed`,
      "VALIDATION_ERROR",
      [`Would ${preview}`, `Rerun with --confirm to apply`],
    );
  }
}

/** Validate a CSV of enum values (e.g. --special-ad-categories or --study-types). */
export function optionalEnumCsv(
  values: FlagValues,
  name: string,
  allowed: readonly string[],
): string[] {
  const raw = values[name];
  if (raw === undefined) return [];
  const items = (Array.isArray(raw) ? raw : [String(raw)])
    .flatMap((entry) => entry.split(","))
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  for (const item of items) {
    if (!allowed.includes(item)) {
      throw new AxiError(
        `--${name} contains invalid value "${item}". Allowed: ${allowed.join(", ")}`,
        "VALIDATION_ERROR",
      );
    }
  }
  return items;
}
