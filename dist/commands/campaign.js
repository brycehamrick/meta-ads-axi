import { AxiError } from "axi-sdk-js";
import { forbidBothBooleans, forbidExtraPositionals, oneOf, optionalEnumCsv, optionalInt, optionalString, parseFlags, requiredOneOf, requiredString, requireConfirm, requirePositional, } from "../lib/args.js";
import { asRecord, asString, compact, extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult } from "../lib/output.js";
import { BID_STRATEGIES, BUYING_TYPES, CAMPAIGN_PACING_TYPES, COMMON_FLAGS, CONFIRM_FLAG, EXECUTION_OPTIONS, INITIAL_STATUSES, LIST_FLAGS, OBJECTIVES, SMART_PROMOTION_TYPES, SPECIAL_AD_CATEGORIES, UPDATE_STATUSES, pushFlag, pushRepeatedFlag, pushTriState, runOptionsFromFlags, } from "./shared.js";
export const CAMPAIGN_HELP = `meta-ads-axi campaign - manage Meta ad campaigns

usage:
  meta-ads-axi campaign list [--limit <n>] [--fields <csv>] [--json] [--full]
  meta-ads-axi campaign get <campaign-id> [--fields <csv>] [--json]
  meta-ads-axi campaign create --name <name> --objective <obj> [options] --confirm
  meta-ads-axi campaign update <campaign-id> [options] --confirm
  meta-ads-axi campaign delete <campaign-id> --confirm

notes:
  Mutations require --confirm. Exception: --execution-options validate_only
  runs a dry-run validation without creating or updating anything.
  Budgets are in cents (5000 = $50.00).`;
export async function campaignCommand(args, ctx) {
    const [sub, ...rest] = args;
    if (!sub)
        return CAMPAIGN_HELP;
    if (sub === "list") {
        const cmd = "meta-ads-axi campaign list";
        const { values, positionals } = parseFlags(rest, cmd, LIST_FLAGS);
        forbidExtraPositionals(positionals, 0, cmd);
        const limit = optionalInt(values, "limit", { min: 1, max: 1000 });
        const fields = optionalString(values, "fields", cmd);
        const metaArgs = ["campaign", "list"];
        pushFlag(metaArgs, "--limit", limit);
        pushFlag(metaArgs, "--fields", fields);
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        if (values["json"] === true)
            return renderResult({}, true, raw);
        const rows = extractRows(raw);
        if (rows.length === 0) {
            return renderResult({
                ...emptyState("0 campaigns found"),
                help: ["Run `meta-ads-axi campaign create --help` to create a campaign"],
            }, false);
        }
        const items = values["full"] === true
            ? stableRows(rows)
            : stableRows(rows.map((r) => ({
                id: r["id"],
                name: r["name"],
                status: r["effective_status"] ?? r["status"],
                objective: r["objective"],
            })));
        const firstId = asString(rows[0]?.["id"]);
        return renderResult({
            count: rows.length,
            campaigns: items,
            help: [
                firstId ? `Run \`meta-ads-axi campaign get ${firstId}\` for details` : "Run `meta-ads-axi campaign list --full`",
                firstId ? `Run \`meta-ads-axi adset list ${firstId}\` to inspect ad sets` : "Run `meta-ads-axi adset list`",
            ],
        }, false);
    }
    if (sub === "get") {
        const cmd = "meta-ads-axi campaign get";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            fields: { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const campaignId = requirePositional(positionals, 0, "campaign-id", cmd);
        const metaArgs = ["campaign", "get", campaignId];
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({
            ...rec,
            help: [
                `Run \`meta-ads-axi adset list ${campaignId}\` to list ad sets in this campaign`,
                `Run \`meta-ads-axi insights get --campaign-id ${campaignId}\` for performance`,
            ],
        }), values["json"] === true, raw);
    }
    if (sub === "create") {
        const cmd = "meta-ads-axi campaign create";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            name: { type: "string" },
            objective: { type: "string" },
            status: { type: "string" },
            "bid-strategy": { type: "string" },
            "buying-type": { type: "string" },
            "daily-budget": { type: "string" },
            "lifetime-budget": { type: "string" },
            "spend-cap": { type: "string" },
            "execution-options": { type: "string" },
            "adset-budget-sharing": { type: "boolean" },
            "no-adset-budget-sharing": { type: "boolean" },
            "skadnetwork-attribution": { type: "boolean" },
            "no-skadnetwork-attribution": { type: "boolean" },
            "pacing-type": { type: "string" },
            "smart-promotion-type": { type: "string" },
            "special-ad-categories": { type: "string", multiple: true },
            "start-time": { type: "string" },
            "stop-time": { type: "string" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        forbidBothBooleans(values, "adset-budget-sharing", "no-adset-budget-sharing");
        forbidBothBooleans(values, "skadnetwork-attribution", "no-skadnetwork-attribution");
        const name = requiredString(values, "name", cmd);
        const objective = requiredOneOf(values, "objective", OBJECTIVES, cmd);
        const status = oneOf(values, "status", INITIAL_STATUSES);
        const bidStrategy = oneOf(values, "bid-strategy", BID_STRATEGIES);
        const buyingType = oneOf(values, "buying-type", BUYING_TYPES);
        const dailyBudget = optionalInt(values, "daily-budget", { min: 1, max: 1_000_000_000 });
        const lifetimeBudget = optionalInt(values, "lifetime-budget", { min: 1, max: 1_000_000_000 });
        if (dailyBudget !== undefined && lifetimeBudget !== undefined) {
            throw new AxiError("--daily-budget and --lifetime-budget are mutually exclusive", "VALIDATION_ERROR");
        }
        const spendCap = optionalInt(values, "spend-cap", { min: 1, max: 1_000_000_000 });
        const executionOptions = oneOf(values, "execution-options", EXECUTION_OPTIONS);
        const pacingType = oneOf(values, "pacing-type", CAMPAIGN_PACING_TYPES);
        const smartPromotionType = oneOf(values, "smart-promotion-type", SMART_PROMOTION_TYPES);
        const specialAdCategories = optionalEnumCsv(values, "special-ad-categories", SPECIAL_AD_CATEGORIES);
        const startTime = optionalString(values, "start-time", cmd);
        const stopTime = optionalString(values, "stop-time", cmd);
        const fields = optionalString(values, "fields", cmd);
        if (executionOptions !== "validate_only") {
            requireConfirm(values, cmd, `create campaign "${name}" (${objective})`);
        }
        const metaArgs = ["campaign", "create"];
        pushFlag(metaArgs, "--name", name);
        pushFlag(metaArgs, "--objective", objective);
        pushFlag(metaArgs, "--status", status);
        pushFlag(metaArgs, "--bid-strategy", bidStrategy);
        pushFlag(metaArgs, "--buying-type", buyingType);
        pushFlag(metaArgs, "--daily-budget", dailyBudget);
        pushFlag(metaArgs, "--lifetime-budget", lifetimeBudget);
        pushFlag(metaArgs, "--spend-cap", spendCap);
        pushFlag(metaArgs, "--execution-options", executionOptions);
        pushTriState(metaArgs, values, "adset-budget-sharing", "no-adset-budget-sharing");
        pushTriState(metaArgs, values, "skadnetwork-attribution", "no-skadnetwork-attribution");
        pushFlag(metaArgs, "--pacing-type", pacingType);
        pushFlag(metaArgs, "--smart-promotion-type", smartPromotionType);
        pushRepeatedFlag(metaArgs, "--special-ad-categories", specialAdCategories);
        pushFlag(metaArgs, "--start-time", startTime);
        pushFlag(metaArgs, "--stop-time", stopTime);
        pushFlag(metaArgs, "--fields", fields);
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        const id = asString(rec["id"]);
        return renderResult(compact({
            ...rec,
            help: id
                ? [`Run \`meta-ads-axi campaign get ${id}\` to inspect the created campaign`]
                : ["Run `meta-ads-axi campaign list` to verify"],
        }), values["json"] === true, raw);
    }
    if (sub === "update") {
        const cmd = "meta-ads-axi campaign update";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            name: { type: "string" },
            status: { type: "string" },
            "bid-strategy": { type: "string" },
            "daily-budget": { type: "string" },
            "lifetime-budget": { type: "string" },
            "spend-cap": { type: "string" },
            "execution-options": { type: "string" },
            "adset-budget-sharing": { type: "boolean" },
            "no-adset-budget-sharing": { type: "boolean" },
            "pacing-type": { type: "string" },
            "start-time": { type: "string" },
            "stop-time": { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        forbidBothBooleans(values, "adset-budget-sharing", "no-adset-budget-sharing");
        const campaignId = requirePositional(positionals, 0, "campaign-id", cmd);
        const dailyBudget = optionalInt(values, "daily-budget", { min: 1, max: 1_000_000_000 });
        const lifetimeBudget = optionalInt(values, "lifetime-budget", { min: 1, max: 1_000_000_000 });
        if (dailyBudget !== undefined && lifetimeBudget !== undefined) {
            throw new AxiError("--daily-budget and --lifetime-budget are mutually exclusive", "VALIDATION_ERROR");
        }
        const executionOptions = oneOf(values, "execution-options", EXECUTION_OPTIONS);
        if (executionOptions !== "validate_only") {
            requireConfirm(values, cmd, `update campaign ${campaignId}`);
        }
        const metaArgs = ["campaign", "update", campaignId];
        pushFlag(metaArgs, "--name", optionalString(values, "name", cmd));
        pushFlag(metaArgs, "--status", oneOf(values, "status", UPDATE_STATUSES));
        pushFlag(metaArgs, "--bid-strategy", oneOf(values, "bid-strategy", BID_STRATEGIES));
        pushFlag(metaArgs, "--daily-budget", dailyBudget);
        pushFlag(metaArgs, "--lifetime-budget", lifetimeBudget);
        pushFlag(metaArgs, "--spend-cap", optionalInt(values, "spend-cap", { min: 1, max: 1_000_000_000 }));
        pushFlag(metaArgs, "--execution-options", executionOptions);
        pushTriState(metaArgs, values, "adset-budget-sharing", "no-adset-budget-sharing");
        pushFlag(metaArgs, "--pacing-type", oneOf(values, "pacing-type", CAMPAIGN_PACING_TYPES));
        pushFlag(metaArgs, "--start-time", optionalString(values, "start-time", cmd));
        pushFlag(metaArgs, "--stop-time", optionalString(values, "stop-time", cmd));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({
            ...rec,
            help: [`Run \`meta-ads-axi campaign get ${campaignId}\` to verify updated fields`],
        }), values["json"] === true, raw);
    }
    if (sub === "delete") {
        const cmd = "meta-ads-axi campaign delete";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const campaignId = requirePositional(positionals, 0, "campaign-id", cmd);
        requireConfirm(values, cmd, `delete campaign ${campaignId} and all child ad sets and ads`);
        const raw = await ctx.client.ads(["campaign", "delete", campaignId, "--force"], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { deleted: true, id: campaignId };
        return renderResult(compact({
            ...rec,
            help: ["Run `meta-ads-axi campaign list` to confirm removal"],
        }), values["json"] === true, raw);
    }
    throw new AxiError(`Unknown campaign subcommand: ${sub}`, "VALIDATION_ERROR", [
        "Valid subcommands: list, get, create, update, delete",
    ]);
}
