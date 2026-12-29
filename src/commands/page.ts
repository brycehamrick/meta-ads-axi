import { AxiError } from "axi-sdk-js";
import type { CommandContext } from "../context.js";
import { forbidExtraPositionals, optionalInt, parseFlags, requirePositional } from "../lib/args.js";
import { asRecord, asString, compact, extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult, type AxiRenderable } from "../lib/output.js";
import { COMMON_FLAGS, pushFlag, runOptionsFromFlags } from "./shared.js";

export const PAGE_HELP = `meta-ads-axi page - list and inspect Facebook Pages

usage:
  meta-ads-axi page list [--limit <n>] [--json] [--full]
  meta-ads-axi page get <page-id> [--json]`;

export async function pageCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  const [sub, ...rest] = args;
  if (!sub) return PAGE_HELP;

  if (sub === "list") {
    const cmd = "meta-ads-axi page list";
    const { values, positionals } = parseFlags(rest, cmd, {
      ...COMMON_FLAGS,
      limit: { type: "string", short: "l" },
    });
    forbidExtraPositionals(positionals, 0, cmd);
    const metaArgs = ["page", "list"];
    pushFlag(metaArgs, "--limit", optionalInt(values, "limit", { min: 1, max: 500 }));
    const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
    if (values["json"] === true) return renderResult({}, true, raw);
    const rows = extractRows(raw);
    if (rows.length === 0) {
      return renderResult(
        { ...emptyState("0 pages found"), help: ["Verify META_ADS_ACCESS_TOKEN includes pages_show_list"] },
        false,
      );
    }
    const items =
      values["full"] === true
        ? stableRows(rows)
        : stableRows(
            rows.map((r) => ({
              id: r["id"],
              name: r["name"],
              category: r["category"],
            })),
          );
    const firstId = asString(rows[0]?.["id"]);
    return renderResult(
      {
        count: rows.length,
        pages: items,
        help: firstId
          ? [`Run \`meta-ads-axi page get ${firstId}\` for details`]
          : ["Run `meta-ads-axi page list --full`"],
      },
      false,
    );
  }

  if (sub === "get") {
    const cmd = "meta-ads-axi page get";
    const { values, positionals } = parseFlags(rest, cmd, COMMON_FLAGS);
    forbidExtraPositionals(positionals, 1, cmd);
    const pageId = requirePositional(positionals, 0, "page-id", cmd);
    const raw = await ctx.client.ads(["page", "get", pageId], runOptionsFromFlags(values, cmd));
    const rec = asRecord(raw) ?? { result: raw };
    return renderResult(
      compact({ ...rec, help: [`Use --page-id ${pageId} when creating creatives`] }),
      values["json"] === true,
      raw,
    );
  }

  throw new AxiError(`Unknown page subcommand: ${sub}`, "VALIDATION_ERROR", [
    "Valid subcommands: list, get",
  ]);
}
