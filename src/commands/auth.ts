import { AxiError } from "axi-sdk-js";
import type { CommandContext } from "../context.js";
import { forbidExtraPositionals, parseFlags } from "../lib/args.js";
import { asRecord, compact } from "../lib/coerce.js";
import { META_ENV_MAP } from "../lib/env.js";
import { renderResult, type AxiRenderable } from "../lib/output.js";

export const AUTH_HELP = `meta-ads-axi auth - manage and inspect Meta Ads CLI authentication

usage:
  meta-ads-axi auth status [--json]

environment mapping (set META_ADS_*; mapped inline to meta's unprefixed vars):
  META_ADS_ACCESS_TOKEN  -> ACCESS_TOKEN
  META_ADS_APP_SECRET    -> APP_SECRET
  META_ADS_APP_ID        -> APP_ID
  META_ADS_AD_ACCOUNT_ID -> AD_ACCOUNT_ID
  META_ADS_BUSINESS_ID   -> BUSINESS_ID`;

export async function authCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  const [sub, ...rest] = args;
  if (!sub) return AUTH_HELP;
  if (sub !== "status") {
    throw new AxiError(`Unknown auth subcommand: ${sub}`, "VALIDATION_ERROR", [
      "Valid subcommands: status",
    ]);
  }
  const { values, positionals } = parseFlags(rest, "meta-ads-axi auth status", {
    json: { type: "boolean" },
    full: { type: "boolean" },
  });
  forbidExtraPositionals(positionals, 0, "meta-ads-axi auth status");
  const json = values["json"] === true;

  const raw = await ctx.client.auth(["status"]);
  const rec = asRecord(raw) ?? { result: raw };

  const configuredVars = META_ENV_MAP.filter(([src]) => Boolean(process.env[src]?.trim())).map(
    ([src, dst]) => `${src}->${dst}`,
  );

  return renderResult(
    compact({
      ...rec,
      mapped_env_vars: configuredVars.length > 0 ? configuredVars : "none set in current env",
      help: [
        "Run `meta-ads-axi adaccount list` to list accessible ad accounts",
        "Run `meta-ads-axi adaccount current` to verify the active ad account",
      ],
    }),
    json,
    raw,
  );
}
