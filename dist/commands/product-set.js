import { AxiError } from "axi-sdk-js";
import { forbidExtraPositionals, optionalInt, optionalString, parseFlags, requiredString, requireConfirm, requirePositional, } from "../lib/args.js";
import { asRecord, asString, compact, extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult } from "../lib/output.js";
import { COMMON_FLAGS, CONFIRM_FLAG, LIST_FLAGS, pushFlag, runOptionsFromFlags } from "./shared.js";
export const PRODUCT_SET_HELP = `meta-ads-axi product-set - manage product sets inside a catalog

usage:
  meta-ads-axi product-set list --catalog-id <id> [--limit <n>] [--fields <csv>] [--json] [--full]
  meta-ads-axi product-set get <set-id> [--fields <csv>] [--json]
  meta-ads-axi product-set create --catalog-id <id> --name <name> [--filter <json|@file>] [--retailer-id <id>] --confirm
  meta-ads-axi product-set update <set-id> [--name <name>] [--filter <json|@file>] [--retailer-id <id>] --confirm
  meta-ads-axi product-set delete <set-id> --confirm

notes:
  Mutations require --confirm.`;
export async function productSetCommand(args, ctx) {
    const [sub, ...rest] = args;
    if (!sub)
        return PRODUCT_SET_HELP;
    if (sub === "list") {
        const cmd = "meta-ads-axi product-set list";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...LIST_FLAGS,
            "catalog-id": { type: "string" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        const catalogId = requiredString(values, "catalog-id", cmd);
        const metaArgs = ["product-set", "list", "--catalog-id", catalogId];
        pushFlag(metaArgs, "--limit", optionalInt(values, "limit", { min: 1, max: 1000 }));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        if (values["json"] === true)
            return renderResult({}, true, raw);
        const rows = extractRows(raw);
        if (rows.length === 0) {
            return renderResult({ ...emptyState("0 product sets found"), help: [`Run \`meta-ads-axi catalog get ${catalogId}\``] }, false);
        }
        const items = values["full"] === true
            ? stableRows(rows)
            : stableRows(rows.map((r) => ({
                id: r["id"],
                name: r["name"],
                product_count: r["product_count"],
            })));
        const firstId = asString(rows[0]?.["id"]);
        return renderResult({
            count: rows.length,
            product_sets: items,
            help: firstId
                ? [`Run \`meta-ads-axi product-set get ${firstId}\` for details`]
                : [`Run \`meta-ads-axi product-set list --catalog-id ${catalogId} --full\``],
        }, false);
    }
    if (sub === "get") {
        const cmd = "meta-ads-axi product-set get";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            fields: { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const setId = requirePositional(positionals, 0, "set-id", cmd);
        const metaArgs = ["product-set", "get", setId];
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi catalog list` to browse catalogs"] }), values["json"] === true, raw);
    }
    if (sub === "create") {
        const cmd = "meta-ads-axi product-set create";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            "catalog-id": { type: "string" },
            name: { type: "string" },
            filter: { type: "string" },
            "retailer-id": { type: "string" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        const catalogId = requiredString(values, "catalog-id", cmd);
        const name = requiredString(values, "name", cmd);
        requireConfirm(values, cmd, `create product set "${name}" in catalog ${catalogId}`);
        const metaArgs = ["product-set", "create", "--catalog-id", catalogId, "--name", name];
        pushFlag(metaArgs, "--filter", optionalString(values, "filter", cmd));
        pushFlag(metaArgs, "--retailer-id", optionalString(values, "retailer-id", cmd));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        const id = asString(rec["id"]);
        return renderResult(compact({
            ...rec,
            help: id
                ? [`Run \`meta-ads-axi product-set get ${id}\` to inspect the created set`]
                : [`Run \`meta-ads-axi product-set list --catalog-id ${catalogId}\` to verify`],
        }), values["json"] === true, raw);
    }
    if (sub === "update") {
        const cmd = "meta-ads-axi product-set update";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            name: { type: "string" },
            filter: { type: "string" },
            "retailer-id": { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const setId = requirePositional(positionals, 0, "set-id", cmd);
        requireConfirm(values, cmd, `update product set ${setId}`);
        const metaArgs = ["product-set", "update", setId];
        pushFlag(metaArgs, "--name", optionalString(values, "name", cmd));
        pushFlag(metaArgs, "--filter", optionalString(values, "filter", cmd));
        pushFlag(metaArgs, "--retailer-id", optionalString(values, "retailer-id", cmd));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: [`Run \`meta-ads-axi product-set get ${setId}\` to verify`] }), values["json"] === true, raw);
    }
    if (sub === "delete") {
        const cmd = "meta-ads-axi product-set delete";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const setId = requirePositional(positionals, 0, "set-id", cmd);
        requireConfirm(values, cmd, `delete product set ${setId}`);
        const raw = await ctx.client.ads(["product-set", "delete", setId, "--force"], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { deleted: true, id: setId };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi catalog list` to verify"] }), values["json"] === true, raw);
    }
    throw new AxiError(`Unknown product-set subcommand: ${sub}`, "VALIDATION_ERROR", [
        "Valid subcommands: list, get, create, update, delete",
    ]);
}
