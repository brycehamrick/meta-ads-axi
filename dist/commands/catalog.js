import { AxiError } from "axi-sdk-js";
import { forbidExtraPositionals, oneOf, optionalInt, optionalString, parseFlags, requiredString, requireConfirm, requirePositional, } from "../lib/args.js";
import { asRecord, asString, compact, extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult } from "../lib/output.js";
import { CATALOG_VERTICALS, COMMON_FLAGS, CONFIRM_FLAG, LIST_FLAGS, pushFlag, runOptionsFromFlags, } from "./shared.js";
export const CATALOG_HELP = `meta-ads-axi catalog - manage product catalogs

usage:
  meta-ads-axi catalog list [--limit <n>] [--fields <csv>] [--json] [--full]
  meta-ads-axi catalog get <catalog-id> [--fields <csv>] [--json]
  meta-ads-axi catalog create --name <name> [--vertical <vertical>] --confirm
  meta-ads-axi catalog update <catalog-id> --name <name> --confirm
  meta-ads-axi catalog delete <catalog-id> --confirm

notes:
  Mutations require --confirm.`;
export async function catalogCommand(args, ctx) {
    const [sub, ...rest] = args;
    if (!sub)
        return CATALOG_HELP;
    if (sub === "list") {
        const cmd = "meta-ads-axi catalog list";
        const { values, positionals } = parseFlags(rest, cmd, LIST_FLAGS);
        forbidExtraPositionals(positionals, 0, cmd);
        const metaArgs = ["catalog", "list"];
        pushFlag(metaArgs, "--limit", optionalInt(values, "limit", { min: 1, max: 500 }));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        if (values["json"] === true)
            return renderResult({}, true, raw);
        const rows = extractRows(raw);
        if (rows.length === 0) {
            return renderResult({ ...emptyState("0 catalogs found"), help: ["Run `meta-ads-axi catalog create --help`"] }, false);
        }
        const items = values["full"] === true
            ? stableRows(rows)
            : stableRows(rows.map((r) => ({
                id: r["id"],
                name: r["name"],
                vertical: r["vertical"],
                product_count: r["product_count"],
            })));
        const firstId = asString(rows[0]?.["id"]);
        return renderResult({
            count: rows.length,
            catalogs: items,
            help: firstId
                ? [
                    `Run \`meta-ads-axi catalog get ${firstId}\` for details`,
                    `Run \`meta-ads-axi product-item list --catalog-id ${firstId}\` to browse products`,
                ]
                : ["Run `meta-ads-axi catalog list --full`"],
        }, false);
    }
    if (sub === "get") {
        const cmd = "meta-ads-axi catalog get";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            fields: { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const catalogId = requirePositional(positionals, 0, "catalog-id", cmd);
        const metaArgs = ["catalog", "get", catalogId];
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({
            ...rec,
            help: [
                `Run \`meta-ads-axi product-feed list --catalog-id ${catalogId}\` to inspect feeds`,
                `Run \`meta-ads-axi product-set list --catalog-id ${catalogId}\` to inspect product sets`,
            ],
        }), values["json"] === true, raw);
    }
    if (sub === "create") {
        const cmd = "meta-ads-axi catalog create";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            name: { type: "string" },
            vertical: { type: "string" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        const name = requiredString(values, "name", cmd);
        const vertical = oneOf(values, "vertical", CATALOG_VERTICALS);
        requireConfirm(values, cmd, `create catalog "${name}"`);
        const metaArgs = ["catalog", "create", "--name", name];
        pushFlag(metaArgs, "--vertical", vertical);
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        const id = asString(rec["id"]);
        return renderResult(compact({
            ...rec,
            help: id
                ? [`Run \`meta-ads-axi catalog get ${id}\` to inspect the created catalog`]
                : ["Run `meta-ads-axi catalog list` to verify"],
        }), values["json"] === true, raw);
    }
    if (sub === "update") {
        const cmd = "meta-ads-axi catalog update";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            name: { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const catalogId = requirePositional(positionals, 0, "catalog-id", cmd);
        requireConfirm(values, cmd, `update catalog ${catalogId}`);
        const metaArgs = ["catalog", "update", catalogId];
        pushFlag(metaArgs, "--name", optionalString(values, "name", cmd));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: [`Run \`meta-ads-axi catalog get ${catalogId}\` to verify`] }), values["json"] === true, raw);
    }
    if (sub === "delete") {
        const cmd = "meta-ads-axi catalog delete";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const catalogId = requirePositional(positionals, 0, "catalog-id", cmd);
        requireConfirm(values, cmd, `delete catalog ${catalogId}`);
        const raw = await ctx.client.ads(["catalog", "delete", catalogId, "--force"], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { deleted: true, id: catalogId };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi catalog list` to confirm removal"] }), values["json"] === true, raw);
    }
    throw new AxiError(`Unknown catalog subcommand: ${sub}`, "VALIDATION_ERROR", [
        "Valid subcommands: list, get, create, update, delete",
    ]);
}
