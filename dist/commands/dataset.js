import { AxiError } from "axi-sdk-js";
import { forbidExtraPositionals, optionalInt, optionalString, optionalStringArray, parseFlags, requiredString, requireConfirm, requirePositional, } from "../lib/args.js";
import { asRecord, asString, compact, extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult } from "../lib/output.js";
import { COMMON_FLAGS, CONFIRM_FLAG, DATASET_TASKS, pushFlag, pushRepeatedFlag, runOptionsFromFlags, } from "./shared.js";
export const DATASET_HELP = `meta-ads-axi dataset - manage datasets (ads pixels)

usage:
  meta-ads-axi dataset list [--limit <n>] [--business-id <id>] [--json] [--full]
  meta-ads-axi dataset get <pixel-id> [--json]
  meta-ads-axi dataset create --name <name> [--business-id <id>] --confirm
  meta-ads-axi dataset connect <pixel-id> [--ad-account-id <act_...>] [--catalog-id <id>] --confirm
  meta-ads-axi dataset disconnect <pixel-id> --ad-account-id <act_...> --confirm
  meta-ads-axi dataset assign-user <pixel-id> [--user-id <id>] [--tasks <TASK> ...] --confirm

notes:
  All mutations require --confirm.`;
export async function datasetCommand(args, ctx) {
    const [sub, ...rest] = args;
    if (!sub)
        return DATASET_HELP;
    if (sub === "list") {
        const cmd = "meta-ads-axi dataset list";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            limit: { type: "string", short: "l" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        const metaArgs = ["dataset", "list"];
        pushFlag(metaArgs, "--limit", optionalInt(values, "limit", { min: 1, max: 500 }));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        if (values["json"] === true)
            return renderResult({}, true, raw);
        const rows = extractRows(raw);
        if (rows.length === 0) {
            return renderResult({ ...emptyState("0 datasets found"), help: ["Pass --business-id <id> to list all business-owned datasets"] }, false);
        }
        const items = values["full"] === true
            ? stableRows(rows)
            : stableRows(rows.map((r) => ({
                id: r["id"],
                name: r["name"],
                last_fired_time: r["last_fired_time"],
            })));
        const firstId = asString(rows[0]?.["id"]);
        return renderResult({
            count: rows.length,
            datasets: items,
            help: firstId
                ? [`Run \`meta-ads-axi dataset get ${firstId}\` for details`]
                : ["Run `meta-ads-axi dataset list --full`"],
        }, false);
    }
    if (sub === "get") {
        const cmd = "meta-ads-axi dataset get";
        const { values, positionals } = parseFlags(rest, cmd, COMMON_FLAGS);
        forbidExtraPositionals(positionals, 1, cmd);
        const pixelId = requirePositional(positionals, 0, "pixel-id", cmd);
        const raw = await ctx.client.ads(["dataset", "get", pixelId], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi dataset list` to see all datasets"] }), values["json"] === true, raw);
    }
    if (sub === "create") {
        const cmd = "meta-ads-axi dataset create";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            name: { type: "string" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        const name = requiredString(values, "name", cmd);
        requireConfirm(values, cmd, `create dataset "${name}"`);
        const raw = await ctx.client.ads(["dataset", "create", "--name", name], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        const id = asString(rec["id"]);
        return renderResult(compact({
            ...rec,
            help: id
                ? [`Run \`meta-ads-axi dataset get ${id}\` to inspect the created dataset`]
                : ["Run `meta-ads-axi dataset list` to verify"],
        }), values["json"] === true, raw);
    }
    if (sub === "connect") {
        const cmd = "meta-ads-axi dataset connect";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            "catalog-id": { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const pixelId = requirePositional(positionals, 0, "pixel-id", cmd);
        const adAccountId = optionalString(values, "ad-account-id", cmd);
        const catalogId = optionalString(values, "catalog-id", cmd);
        if (!adAccountId && !catalogId) {
            throw new AxiError(`${cmd} requires at least one of --ad-account-id or --catalog-id`, "VALIDATION_ERROR");
        }
        requireConfirm(values, cmd, `connect dataset ${pixelId}`);
        const metaArgs = ["dataset", "connect", pixelId];
        pushFlag(metaArgs, "--ad-account-id", adAccountId);
        pushFlag(metaArgs, "--catalog-id", catalogId);
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: [`Run \`meta-ads-axi dataset get ${pixelId}\` to verify`] }), values["json"] === true, raw);
    }
    if (sub === "disconnect") {
        const cmd = "meta-ads-axi dataset disconnect";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const pixelId = requirePositional(positionals, 0, "pixel-id", cmd);
        const adAccountId = requiredString(values, "ad-account-id", cmd);
        requireConfirm(values, cmd, `disconnect dataset ${pixelId} from ${adAccountId}`);
        const raw = await ctx.client.ads(["dataset", "disconnect", pixelId, "--ad-account-id", adAccountId, "--force"], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { disconnected: true, id: pixelId };
        return renderResult(compact({ ...rec, help: [`Run \`meta-ads-axi dataset get ${pixelId}\` to verify`] }), values["json"] === true, raw);
    }
    if (sub === "assign-user") {
        const cmd = "meta-ads-axi dataset assign-user";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            "user-id": { type: "string" },
            tasks: { type: "string", multiple: true },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const pixelId = requirePositional(positionals, 0, "pixel-id", cmd);
        const tasks = optionalStringArray(values, "tasks");
        for (const task of tasks) {
            if (!DATASET_TASKS.includes(task)) {
                throw new AxiError(`--tasks contains invalid value "${task}". Allowed: ${DATASET_TASKS.join(", ")}`, "VALIDATION_ERROR");
            }
        }
        requireConfirm(values, cmd, `assign user permissions on dataset ${pixelId}`);
        const metaArgs = ["dataset", "assign-user", pixelId];
        pushFlag(metaArgs, "--user-id", optionalString(values, "user-id", cmd));
        pushRepeatedFlag(metaArgs, "--tasks", tasks);
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: [`Run \`meta-ads-axi dataset get ${pixelId}\` to verify`] }), values["json"] === true, raw);
    }
    throw new AxiError(`Unknown dataset subcommand: ${sub}`, "VALIDATION_ERROR", [
        "Valid subcommands: list, get, create, connect, disconnect, assign-user",
    ]);
}
