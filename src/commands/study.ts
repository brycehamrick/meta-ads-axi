import { AxiError } from "axi-sdk-js";
import type { CommandContext } from "../context.js";
import {
  forbidExtraPositionals,
  oneOf,
  optionalEnumCsv,
  optionalInt,
  optionalString,
  parseFlags,
} from "../lib/args.js";
import { extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult, type AxiRenderable } from "../lib/output.js";
import {
  COMMON_FLAGS,
  STUDY_OBJECTIVE_TYPES,
  STUDY_STATUSES,
  STUDY_TYPES,
  pushFlag,
  runOptionsFromFlags,
} from "./shared.js";

export const STUDY_HELP = `meta-ads-axi study - list ad studies (experiments / lift studies)

usage:
  meta-ads-axi study list [options]

options:
  --fields <csv>                   Fields to return
  --limit, -l <n>                  Max studies (default: 25)
  --study-types <csv>              ${STUDY_TYPES.join(", ")}
  --study-status <status>          ${STUDY_STATUSES.join("|")}
  --name-query <text>              Substring match on study name
  --objective-types <csv>          ${STUDY_OBJECTIVE_TYPES.join(", ")}
  --max-creation-time <dt>         UTC date (YYYY-MM-DD) or ISO datetime
  --min-cooldown-start-time <dt>   UTC date (YYYY-MM-DD) or ISO datetime
  --max-observation-end-time <dt>  UTC date (YYYY-MM-DD) or ISO datetime
  --json                           Raw JSON output`;

export async function studyCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  const [sub, ...rest] = args;
  if (!sub) return STUDY_HELP;
  if (sub !== "list") {
    throw new AxiError(`Unknown study subcommand: ${sub}`, "VALIDATION_ERROR", [
      "Valid subcommands: list",
    ]);
  }
  const cmd = "meta-ads-axi study list";
  const { values, positionals } = parseFlags(rest, cmd, {
    ...COMMON_FLAGS,
    fields: { type: "string" },
    limit: { type: "string", short: "l" },
    "study-types": { type: "string" },
    "study-status": { type: "string" },
    "name-query": { type: "string" },
    "objective-types": { type: "string" },
    "max-creation-time": { type: "string" },
    "min-cooldown-start-time": { type: "string" },
    "max-observation-end-time": { type: "string" },
  });
  forbidExtraPositionals(positionals, 0, cmd);

  const studyTypes = optionalEnumCsv(values, "study-types", STUDY_TYPES);
  const objectiveTypes = optionalEnumCsv(values, "objective-types", STUDY_OBJECTIVE_TYPES);

  const metaArgs = ["study", "list"];
  pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
  pushFlag(metaArgs, "--limit", optionalInt(values, "limit", { min: 1, max: 500 }));
  if (studyTypes.length > 0) pushFlag(metaArgs, "--study-types", studyTypes.join(","));
  pushFlag(metaArgs, "--study-status", oneOf(values, "study-status", STUDY_STATUSES));
  pushFlag(metaArgs, "--name-query", optionalString(values, "name-query", cmd));
  if (objectiveTypes.length > 0) pushFlag(metaArgs, "--objective-types", objectiveTypes.join(","));
  pushFlag(metaArgs, "--max-creation-time", optionalString(values, "max-creation-time", cmd));
  pushFlag(metaArgs, "--min-cooldown-start-time", optionalString(values, "min-cooldown-start-time", cmd));
  pushFlag(metaArgs, "--max-observation-end-time", optionalString(values, "max-observation-end-time", cmd));

  const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
  if (values["json"] === true) return renderResult({}, true, raw);
  const rows = extractRows(raw);
  if (rows.length === 0) {
    return renderResult(
      { ...emptyState("0 ad studies found"), help: ["Try removing --study-status or --study-types filters"] },
      false,
    );
  }
  return renderResult(
    {
      count: rows.length,
      studies: stableRows(rows),
      help: ["Run `meta-ads-axi study list --study-status ACTIVE` to filter active studies"],
    },
    false,
  );
}
