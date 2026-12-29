import { AxiError } from "axi-sdk-js";
import { forbidExtraPositionals, oneOf, optionalInt, optionalString, parseFlags, requiredString, requireConfirm, requirePositional, } from "../lib/args.js";
import { asRecord, asString, compact, extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult } from "../lib/output.js";
import { COMMON_FLAGS, CONFIRM_FLAG, INITIAL_STATUSES, LIST_FLAGS, UPDATE_STATUSES, pushFlag, runOptionsFromFlags, } from "./shared.js";
export const AD_HELP = `meta-ads-axi ad - manage Meta ads

usage:
  meta-ads-axi ad list [adset-id] [--limit <n>] [--fields <csv>] [--json] [--full]
  meta-ads-axi ad get <ad-id> [--fields <csv>] [--json]
  meta-ads-axi ad create --adset-id <id> --name <name> --creative-id <id> [options] --confirm
  meta-ads-axi ad update <ad-id> [--name <name>] [--status <status>] [--creative-id <id>] --confirm
  meta-ads-axi ad delete <ad-id> --confirm

notes:
  Mutations require --confirm.`;
export async function adCommand(args, ctx) {
    const [sub, ...rest] = args;
    if (!sub)
        return AD_HELP;
    if (sub === "list") {
        const cmd = "meta-ads-axi ad list";
        const { values, positionals } = parseFlags(rest, cmd, LIST_FLAGS);
        forbidExtraPositionals(positionals, 1, cmd);
        const metaArgs = ["ad", "list"];
        if (positionals[0])
            metaArgs.push(positionals[0]);
        pushFlag(metaArgs, "--limit", optionalInt(values, "limit", { min: 1, max: 1000 }));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        if (values["json"] === true)
            return renderResult({}, true, raw);
        const rows = extractRows(raw);
        if (rows.length === 0) {
            return renderResult({ ...emptyState("0 ads found"), help: ["Run `meta-ads-axi adset list` to inspect ad sets"] }, false);
        }
        const items = values["full"] === true
            ? stableRows(rows)
            : stableRows(rows.map((r) => ({
                id: r["id"],
                name: r["name"],
                status: r["effective_status"] ?? r["status"],
                adset_id: r["adset_id"],
            })));
        const firstId = asString(rows[0]?.["id"]);
        return renderResult({
            count: rows.length,
            ads: items,
            help: firstId
                ? [
                    `Run \`meta-ads-axi ad get ${firstId}\` for details`,
                    `Run \`meta-ads-axi insights get --ad-id ${firstId}\` for performance`,
                ]
                : ["Run `meta-ads-axi ad list --full`"],
        }, false);
    }
    if (sub === "get") {
        const cmd = "meta-ads-axi ad get";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            fields: { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const adId = requirePositional(positionals, 0, "ad-id", cmd);
        const metaArgs = ["ad", "get", adId];
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({
            ...rec,
            help: [`Run \`meta-ads-axi insights get --ad-id ${adId}\` for performance metrics`],
        }), values["json"] === true, raw);
    }
    if (sub === "create") {
        const cmd = "meta-ads-axi ad create";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            "adset-id": { type: "string" },
            name: { type: "string" },
            "creative-id": { type: "string" },
            status: { type: "string" },
            "conversion-domain": { type: "string" },
            "pixel-id": { type: "string" },
            "tracking-specs": { type: "string" },
            "schedule-start-time": { type: "string" },
            "schedule-end-time": { type: "string" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        const adsetId = requiredString(values, "adset-id", cmd);
        const name = requiredString(values, "name", cmd);
        const creativeId = requiredString(values, "creative-id", cmd);
        requireConfirm(values, cmd, `create ad "${name}" in ad set ${adsetId}`);
        const metaArgs = ["ad", "create"];
        pushFlag(metaArgs, "--adset-id", adsetId);
        pushFlag(metaArgs, "--name", name);
        pushFlag(metaArgs, "--creative-id", creativeId);
        pushFlag(metaArgs, "--status", oneOf(values, "status", INITIAL_STATUSES));
        pushFlag(metaArgs, "--conversion-domain", optionalString(values, "conversion-domain", cmd));
        pushFlag(metaArgs, "--pixel-id", optionalString(values, "pixel-id", cmd));
        pushFlag(metaArgs, "--tracking-specs", optionalString(values, "tracking-specs", cmd));
        pushFlag(metaArgs, "--schedule-start-time", optionalString(values, "schedule-start-time", cmd));
        pushFlag(metaArgs, "--schedule-end-time", optionalString(values, "schedule-end-time", cmd));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        const id = asString(rec["id"]);
        return renderResult(compact({
            ...rec,
            help: id
                ? [`Run \`meta-ads-axi ad get ${id}\` to inspect the created ad`]
                : [`Run \`meta-ads-axi ad list ${adsetId}\` to verify`],
        }), values["json"] === true, raw);
    }
    if (sub === "update") {
        const cmd = "meta-ads-axi ad update";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            name: { type: "string" },
            status: { type: "string" },
            "creative-id": { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const adId = requirePositional(positionals, 0, "ad-id", cmd);
        requireConfirm(values, cmd, `update ad ${adId}`);
        const metaArgs = ["ad", "update", adId];
        pushFlag(metaArgs, "--name", optionalString(values, "name", cmd));
        pushFlag(metaArgs, "--status", oneOf(values, "status", UPDATE_STATUSES));
        pushFlag(metaArgs, "--creative-id", optionalString(values, "creative-id", cmd));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: [`Run \`meta-ads-axi ad get ${adId}\` to verify`] }), values["json"] === true, raw);
    }
    if (sub === "delete") {
        const cmd = "meta-ads-axi ad delete";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const adId = requirePositional(positionals, 0, "ad-id", cmd);
        requireConfirm(values, cmd, `delete ad ${adId}`);
        const raw = await ctx.client.ads(["ad", "delete", adId, "--force"], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { deleted: true, id: adId };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi ad list` to confirm removal"] }), values["json"] === true, raw);
    }
    throw new AxiError(`Unknown ad subcommand: ${sub}`, "VALIDATION_ERROR", [
        "Valid subcommands: list, get, create, update, delete",
    ]);
}
