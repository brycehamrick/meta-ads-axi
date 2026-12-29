import { AxiError } from "axi-sdk-js";
import type { CommandContext } from "../context.js";
import {
  forbidExtraPositionals,
  oneOf,
  optionalInt,
  optionalString,
  optionalStringArray,
  parseFlags,
} from "../lib/args.js";
import { extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult, type AxiRenderable } from "../lib/output.js";
import {
  BREAKDOWNS,
  COMMON_FLAGS,
  DATE_PRESETS,
  TIME_INCREMENTS,
  pushFlag,
  pushRepeatedFlag,
  runOptionsFromFlags,
} from "./shared.js";

export const INSIGHTS_HELP = `meta-ads-axi insights - query ad performance insights

usage:
  meta-ads-axi insights get [options]

options:
  --date-preset <preset>     ${DATE_PRESETS.join("|")} (default: last_30d)
  --since <YYYY-MM-DD>       Start date (overrides --date-preset)
  --until <YYYY-MM-DD>       End date (overrides --date-preset)
  --time-increment <inc>     ${TIME_INCREMENTS.join("|")} (default: all_days)
  --breakdown <dim>          Repeatable: ${BREAKDOWNS.join("|")}
  --fields <csv>             Metrics (default: spend,impressions,clicks,ctr,cpc,reach)
  --campaign-id <id>         Filter to a campaign
  --adset-id <id>            Filter to an ad set
  --ad-id <id>               Filter to an ad
  --sort <expr>              e.g. spend_descending
  --limit, -l <n>            Max rows (default: 50)
  --json                     Raw JSON output`;

export async function insightsCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  const [sub, ...rest] = args;
  if (!sub) return INSIGHTS_HELP;
  if (sub !== "get") {
    throw new AxiError(`Unknown insights subcommand: ${sub}`, "VALIDATION_ERROR", [
      "Valid subcommands: get",
    ]);
  }
  const cmd = "meta-ads-axi insights get";
  const { values, positionals } = parseFlags(rest, cmd, {
    ...COMMON_FLAGS,
    "date-preset": { type: "string" },
    since: { type: "string" },
    until: { type: "string" },
    "time-increment": { type: "string" },
    breakdown: { type: "string", multiple: true },
    fields: { type: "string" },
    "campaign-id": { type: "string" },
    "adset-id": { type: "string" },
    "ad-id": { type: "string" },
    sort: { type: "string" },
    limit: { type: "string", short: "l" },
  });
  forbidExtraPositionals(positionals, 0, cmd);

  const breakdowns = optionalStringArray(values, "breakdown");
  for (const b of breakdowns) {
    if (!BREAKDOWNS.includes(b as (typeof BREAKDOWNS)[number])) {
      throw new AxiError(
        `--breakdown contains invalid value "${b}". Allowed: ${BREAKDOWNS.join(", ")}`,
        "VALIDATION_ERROR",
      );
    }
  }

  const metaArgs = ["insights", "get"];
  pushFlag(metaArgs, "--date-preset", oneOf(values, "date-preset", DATE_PRESETS));
  pushFlag(metaArgs, "--since", optionalString(values, "since", cmd));
  pushFlag(metaArgs, "--until", optionalString(values, "until", cmd));
  pushFlag(metaArgs, "--time-increment", oneOf(values, "time-increment", TIME_INCREMENTS));
  pushRepeatedFlag(metaArgs, "--breakdown", breakdowns);
  pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
  pushFlag(metaArgs, "--campaign-id", optionalString(values, "campaign-id", cmd));
  pushFlag(metaArgs, "--adset-id", optionalString(values, "adset-id", cmd));
  pushFlag(metaArgs, "--ad-id", optionalString(values, "ad-id", cmd));
  pushFlag(metaArgs, "--sort", optionalString(values, "sort", cmd));
  pushFlag(metaArgs, "--limit", optionalInt(values, "limit", { min: 1, max: 1000 }));

  const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
  if (values["json"] === true) return renderResult({}, true, raw);

  const rows = extractRows(raw);
  if (rows.length === 0) {
    return renderResult(
      {
        ...emptyState("0 insight rows returned"),
        help: ["Try widening --date-preset last_90d or removing filters"],
      },
      false,
    );
  }
  return renderResult(
    {
      count: rows.length,
      insights: stableRows(rows),
      help: [
        "Add --time-increment daily for daily trends",
        "Add --breakdown age --breakdown gender for demographic splits",
      ],
    },
    false,
  );
}
