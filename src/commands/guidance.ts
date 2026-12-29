import { AxiError } from "axi-sdk-js";
import type { CommandContext } from "../context.js";
import { forbidExtraPositionals, parseFlags } from "../lib/args.js";
import { extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult, type AxiRenderable } from "../lib/output.js";
import { COMMON_FLAGS, runOptionsFromFlags } from "./shared.js";

export const GUIDANCE_HELP = `meta-ads-axi guidance - account-level ad recommendations (UGP)

usage:
  meta-ads-axi guidance list [--json] [--full]`;

export async function guidanceCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  const [sub, ...rest] = args;
  if (!sub) return GUIDANCE_HELP;
  if (sub !== "list") {
    throw new AxiError(`Unknown guidance subcommand: ${sub}`, "VALIDATION_ERROR", [
      "Valid subcommands: list",
    ]);
  }
  const cmd = "meta-ads-axi guidance list";
  const { values, positionals } = parseFlags(rest, cmd, COMMON_FLAGS);
  forbidExtraPositionals(positionals, 0, cmd);

  const raw = await ctx.client.ads(["guidance", "list"], runOptionsFromFlags(values, cmd));
  if (values["json"] === true) return renderResult({}, true, raw);
  const rows = extractRows(raw);
  if (rows.length === 0) {
    return renderResult(
      { ...emptyState("0 guidance recommendations"), help: ["Run `meta-ads-axi campaign list` to review active campaigns"] },
      false,
    );
  }
  return renderResult(
    {
      count: rows.length,
      recommendations: stableRows(rows),
      help: ["Run `meta-ads-axi campaign list` to inspect referenced campaigns"],
    },
    false,
  );
}
