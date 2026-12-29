import { AxiError } from "axi-sdk-js";
import { forbidExtraPositionals, optionalInt, parseFlags, } from "../lib/args.js";
import { asRecord, asString, compact, extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult } from "../lib/output.js";
import { COMMON_FLAGS, pushFlag, runOptionsFromFlags } from "./shared.js";
export const ADACCOUNT_HELP = `meta-ads-axi adaccount - inspect accessible Meta ad accounts

usage:
  meta-ads-axi adaccount list [--limit <n>] [--json]
  meta-ads-axi adaccount get [account-id] [--json]
  meta-ads-axi adaccount current [--json]

notes:
  Uses META_ADS_AD_ACCOUNT_ID (mapped to AD_ACCOUNT_ID) by default.
  Override per call with --ad-account-id <act_...>.`;
export async function adaccountCommand(args, ctx) {
    const [sub, ...rest] = args;
    if (!sub)
        return ADACCOUNT_HELP;
    if (sub === "list") {
        const { values, positionals } = parseFlags(rest, "meta-ads-axi adaccount list", {
            ...COMMON_FLAGS,
            limit: { type: "string", short: "l" },
        });
        forbidExtraPositionals(positionals, 0, "meta-ads-axi adaccount list");
        const limit = optionalInt(values, "limit", { min: 1, max: 500 });
        const metaArgs = ["adaccount", "list"];
        pushFlag(metaArgs, "--limit", limit);
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, "meta-ads-axi adaccount list"));
        const json = values["json"] === true;
        const full = values["full"] === true;
        if (json)
            return renderResult({}, true, raw);
        const rows = extractRows(raw);
        if (rows.length === 0) {
            return renderResult({ ...emptyState("0 ad accounts found"), help: ["Check META_ADS_ACCESS_TOKEN permissions"] }, false);
        }
        const items = full
            ? stableRows(rows)
            : stableRows(rows.map((r) => ({
                id: r["id"] ?? r["account_id"],
                name: r["name"],
                currency: r["currency"],
                status: r["account_status"],
            })));
        const firstId = asString(rows[0]?.["id"]) ?? asString(rows[0]?.["account_id"]);
        return renderResult({
            count: rows.length,
            ad_accounts: items,
            help: [
                firstId ? `Run \`meta-ads-axi adaccount get ${firstId}\` for details` : "Run `meta-ads-axi adaccount current`",
                "Run `meta-ads-axi campaign list` to inspect campaigns",
            ],
        }, false);
    }
    if (sub === "get") {
        const { values, positionals } = parseFlags(rest, "meta-ads-axi adaccount get", COMMON_FLAGS);
        forbidExtraPositionals(positionals, 1, "meta-ads-axi adaccount get");
        const accountId = positionals[0];
        const metaArgs = ["adaccount", "get"];
        if (accountId)
            metaArgs.push(accountId);
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, "meta-ads-axi adaccount get"));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({
            ...rec,
            help: [
                "Run `meta-ads-axi campaign list` to list campaigns in this account",
                "Run `meta-ads-axi insights get --date-preset last_30d` for performance insights",
            ],
        }), values["json"] === true, raw);
    }
    if (sub === "current") {
        const { values, positionals } = parseFlags(rest, "meta-ads-axi adaccount current", COMMON_FLAGS);
        forbidExtraPositionals(positionals, 0, "meta-ads-axi adaccount current");
        const raw = await ctx.client.ads(["adaccount", "current"], runOptionsFromFlags(values, "meta-ads-axi adaccount current"));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({
            ...rec,
            help: [
                "Run `meta-ads-axi adaccount list` to see all accessible accounts",
                "Run `meta-ads-axi campaign list` to inspect campaigns",
            ],
        }), values["json"] === true, raw);
    }
    throw new AxiError(`Unknown adaccount subcommand: ${sub}`, "VALIDATION_ERROR", [
        "Valid subcommands: list, get, current",
    ]);
}
