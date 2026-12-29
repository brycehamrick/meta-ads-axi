import { AxiError } from "axi-sdk-js";
import { forbidBothBooleans, forbidExtraPositionals, oneOf, optionalInt, optionalString, parseFlags, requiredOneOf, requiredString, requireConfirm, requirePositional, } from "../lib/args.js";
import { asRecord, asString, compact, extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult } from "../lib/output.js";
import { ADSET_PACING_TYPES, BID_STRATEGIES, BILLING_EVENTS, COMMON_FLAGS, CONFIRM_FLAG, CUSTOM_EVENT_TYPES, DESTINATION_TYPES, INITIAL_STATUSES, LIST_FLAGS, OPTIMIZATION_GOALS, UPDATE_STATUSES, pushFlag, pushTriState, runOptionsFromFlags, } from "./shared.js";
export const ADSET_HELP = `meta-ads-axi adset - manage Meta ad sets

usage:
  meta-ads-axi adset list [campaign-id] [--limit <n>] [--fields <csv>] [--json] [--full]
  meta-ads-axi adset get <adset-id> [--fields <csv>] [--json]
  meta-ads-axi adset create --campaign-id <id> --name <name> --optimization-goal <goal> --billing-event <evt> [options] --confirm
  meta-ads-axi adset update <adset-id> [options] --confirm
  meta-ads-axi adset delete <adset-id> --confirm

notes:
  Mutations require --confirm. Keep budget in ONE place: campaign (CBO) OR ad set (ABO).`;
export async function adsetCommand(args, ctx) {
    const [sub, ...rest] = args;
    if (!sub)
        return ADSET_HELP;
    if (sub === "list") {
        const cmd = "meta-ads-axi adset list";
        const { values, positionals } = parseFlags(rest, cmd, LIST_FLAGS);
        forbidExtraPositionals(positionals, 1, cmd);
        const metaArgs = ["adset", "list"];
        if (positionals[0])
            metaArgs.push(positionals[0]);
        pushFlag(metaArgs, "--limit", optionalInt(values, "limit", { min: 1, max: 1000 }));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        if (values["json"] === true)
            return renderResult({}, true, raw);
        const rows = extractRows(raw);
        if (rows.length === 0) {
            return renderResult({ ...emptyState("0 ad sets found"), help: ["Run `meta-ads-axi campaign list` to see campaigns"] }, false);
        }
        const items = values["full"] === true
            ? stableRows(rows)
            : stableRows(rows.map((r) => ({
                id: r["id"],
                name: r["name"],
                status: r["effective_status"] ?? r["status"],
                campaign_id: r["campaign_id"],
            })));
        const firstId = asString(rows[0]?.["id"]);
        return renderResult({
            count: rows.length,
            adsets: items,
            help: firstId
                ? [
                    `Run \`meta-ads-axi adset get ${firstId}\` for details`,
                    `Run \`meta-ads-axi ad list ${firstId}\` to inspect ads`,
                ]
                : ["Run `meta-ads-axi adset list --full`"],
        }, false);
    }
    if (sub === "get") {
        const cmd = "meta-ads-axi adset get";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            fields: { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const adsetId = requirePositional(positionals, 0, "adset-id", cmd);
        const metaArgs = ["adset", "get", adsetId];
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({
            ...rec,
            help: [
                `Run \`meta-ads-axi ad list ${adsetId}\` to list ads in this ad set`,
                `Run \`meta-ads-axi insights get --adset-id ${adsetId}\` for performance`,
            ],
        }), values["json"] === true, raw);
    }
    if (sub === "create") {
        const cmd = "meta-ads-axi adset create";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            "attribution-spec": { type: "string" },
            "bid-amount": { type: "string" },
            "bid-strategy": { type: "string" },
            "billing-event": { type: "string" },
            "campaign-id": { type: "string" },
            "daily-budget": { type: "string" },
            "destination-type": { type: "string" },
            "dsa-beneficiary": { type: "string" },
            "dsa-payor": { type: "string" },
            "end-time": { type: "string" },
            "dynamic-creative": { type: "boolean" },
            "no-dynamic-creative": { type: "boolean" },
            "incremental-attribution": { type: "boolean" },
            "no-incremental-attribution": { type: "boolean" },
            "lifetime-budget": { type: "string" },
            name: { type: "string" },
            "optimization-goal": { type: "string" },
            "pacing-type": { type: "string" },
            "promoted-object": { type: "string" },
            "start-time": { type: "string" },
            status: { type: "string" },
            targeting: { type: "string" },
            "advantage-audience": { type: "boolean" },
            "no-advantage-audience": { type: "boolean" },
            "custom-event-type": { type: "string" },
            "pixel-id": { type: "string" },
            "targeting-countries": { type: "string" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        forbidBothBooleans(values, "dynamic-creative", "no-dynamic-creative");
        forbidBothBooleans(values, "incremental-attribution", "no-incremental-attribution");
        forbidBothBooleans(values, "advantage-audience", "no-advantage-audience");
        const campaignId = requiredString(values, "campaign-id", cmd);
        const name = requiredString(values, "name", cmd);
        const optimizationGoal = requiredOneOf(values, "optimization-goal", OPTIMIZATION_GOALS, cmd);
        const billingEvent = requiredOneOf(values, "billing-event", BILLING_EVENTS, cmd);
        const dailyBudget = optionalInt(values, "daily-budget", { min: 1, max: 1_000_000_000 });
        const lifetimeBudget = optionalInt(values, "lifetime-budget", { min: 1, max: 1_000_000_000 });
        if (dailyBudget !== undefined && lifetimeBudget !== undefined) {
            throw new AxiError("--daily-budget and --lifetime-budget are mutually exclusive", "VALIDATION_ERROR");
        }
        requireConfirm(values, cmd, `create ad set "${name}" in campaign ${campaignId}`);
        const metaArgs = ["adset", "create"];
        pushFlag(metaArgs, "--campaign-id", campaignId);
        pushFlag(metaArgs, "--name", name);
        pushFlag(metaArgs, "--optimization-goal", optimizationGoal);
        pushFlag(metaArgs, "--billing-event", billingEvent);
        pushFlag(metaArgs, "--attribution-spec", optionalString(values, "attribution-spec", cmd));
        pushFlag(metaArgs, "--bid-amount", optionalInt(values, "bid-amount", { min: 1, max: 1_000_000_000 }));
        pushFlag(metaArgs, "--bid-strategy", oneOf(values, "bid-strategy", BID_STRATEGIES));
        pushFlag(metaArgs, "--daily-budget", dailyBudget);
        pushFlag(metaArgs, "--lifetime-budget", lifetimeBudget);
        pushFlag(metaArgs, "--destination-type", oneOf(values, "destination-type", DESTINATION_TYPES));
        pushFlag(metaArgs, "--dsa-beneficiary", optionalString(values, "dsa-beneficiary", cmd));
        pushFlag(metaArgs, "--dsa-payor", optionalString(values, "dsa-payor", cmd));
        pushFlag(metaArgs, "--end-time", optionalString(values, "end-time", cmd));
        pushTriState(metaArgs, values, "dynamic-creative", "no-dynamic-creative");
        pushTriState(metaArgs, values, "incremental-attribution", "no-incremental-attribution");
        pushFlag(metaArgs, "--pacing-type", oneOf(values, "pacing-type", ADSET_PACING_TYPES));
        pushFlag(metaArgs, "--promoted-object", optionalString(values, "promoted-object", cmd));
        pushFlag(metaArgs, "--start-time", optionalString(values, "start-time", cmd));
        pushFlag(metaArgs, "--status", oneOf(values, "status", INITIAL_STATUSES));
        pushFlag(metaArgs, "--targeting", optionalString(values, "targeting", cmd));
        pushTriState(metaArgs, values, "advantage-audience", "no-advantage-audience");
        pushFlag(metaArgs, "--custom-event-type", oneOf(values, "custom-event-type", CUSTOM_EVENT_TYPES));
        pushFlag(metaArgs, "--pixel-id", optionalString(values, "pixel-id", cmd));
        pushFlag(metaArgs, "--targeting-countries", optionalString(values, "targeting-countries", cmd));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        const id = asString(rec["id"]);
        return renderResult(compact({
            ...rec,
            help: id
                ? [`Run \`meta-ads-axi adset get ${id}\` to inspect the ad set`]
                : [`Run \`meta-ads-axi adset list ${campaignId}\` to verify`],
        }), values["json"] === true, raw);
    }
    if (sub === "update") {
        const cmd = "meta-ads-axi adset update";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            "bid-amount": { type: "string" },
            "daily-budget": { type: "string" },
            "end-time": { type: "string" },
            "lifetime-budget": { type: "string" },
            name: { type: "string" },
            status: { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const adsetId = requirePositional(positionals, 0, "adset-id", cmd);
        requireConfirm(values, cmd, `update ad set ${adsetId}`);
        const metaArgs = ["adset", "update", adsetId];
        pushFlag(metaArgs, "--bid-amount", optionalInt(values, "bid-amount", { min: 1, max: 1_000_000_000 }));
        pushFlag(metaArgs, "--daily-budget", optionalInt(values, "daily-budget", { min: 1, max: 1_000_000_000 }));
        pushFlag(metaArgs, "--end-time", optionalString(values, "end-time", cmd));
        pushFlag(metaArgs, "--lifetime-budget", optionalInt(values, "lifetime-budget", { min: 1, max: 1_000_000_000 }));
        pushFlag(metaArgs, "--name", optionalString(values, "name", cmd));
        pushFlag(metaArgs, "--status", oneOf(values, "status", UPDATE_STATUSES));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({
            ...rec,
            help: [`Run \`meta-ads-axi adset get ${adsetId}\` to verify`],
        }), values["json"] === true, raw);
    }
    if (sub === "delete") {
        const cmd = "meta-ads-axi adset delete";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const adsetId = requirePositional(positionals, 0, "adset-id", cmd);
        requireConfirm(values, cmd, `delete ad set ${adsetId} and all child ads`);
        const raw = await ctx.client.ads(["adset", "delete", adsetId, "--force"], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { deleted: true, id: adsetId };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi adset list` to confirm removal"] }), values["json"] === true, raw);
    }
    throw new AxiError(`Unknown adset subcommand: ${sub}`, "VALIDATION_ERROR", [
        "Valid subcommands: list, get, create, update, delete",
    ]);
}
