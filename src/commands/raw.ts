import { AxiError } from "axi-sdk-js";
import type { CommandContext } from "../context.js";
import { asRecord, compact } from "../lib/coerce.js";
import { renderResult, type AxiRenderable } from "../lib/output.js";

export const RAW_HELP = `meta-ads-axi raw - direct escape hatch to the underlying \`meta\` CLI

usage:
  meta-ads-axi raw <meta-args...>

examples:
  meta-ads-axi raw --version
  meta-ads-axi raw ads campaign list --limit 5 --output json

notes:
  Forwards all arguments directly to \`meta\` with META_ADS_* environment
  variables mapped to Meta's expected unprefixed variables.`;

export async function rawCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  if (args.length === 0) return RAW_HELP;
  if (args.some((arg) => arg.includes("\0"))) {
    throw new AxiError("meta-ads-axi raw: argument contains invalid null byte", "VALIDATION_ERROR");
  }
  const raw = await ctx.client.raw(args, { raw: true });
  const rec = asRecord(raw) ?? { result: raw };
  return renderResult(compact(rec), args.includes("json"), raw);
}
