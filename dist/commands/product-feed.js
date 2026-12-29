import { AxiError } from "axi-sdk-js";
import { forbidExtraPositionals, oneOf, optionalInt, optionalString, parseFlags, requiredString, requireConfirm, requirePositional, } from "../lib/args.js";
import { asRecord, asString, compact, extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult } from "../lib/output.js";
import { COMMON_FLAGS, CONFIRM_FLAG, FEED_ENCODINGS, FEED_TYPES, pushFlag, runOptionsFromFlags, } from "./shared.js";
export const PRODUCT_FEED_HELP = `meta-ads-axi product-feed - manage product feeds inside a catalog

usage:
  meta-ads-axi product-feed list --catalog-id <id> [--limit <n>] [--json] [--full]
  meta-ads-axi product-feed get <feed-id> [--json]
  meta-ads-axi product-feed create --catalog-id <id> --name <name> [options] --confirm
  meta-ads-axi product-feed update <feed-id> [options] --confirm
  meta-ads-axi product-feed delete <feed-id> --confirm

notes:
  Mutations require --confirm.`;
export async function productFeedCommand(args, ctx) {
    const [sub, ...rest] = args;
    if (!sub)
        return PRODUCT_FEED_HELP;
    if (sub === "list") {
        const cmd = "meta-ads-axi product-feed list";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            "catalog-id": { type: "string" },
            limit: { type: "string", short: "l" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        const catalogId = requiredString(values, "catalog-id", cmd);
        const metaArgs = ["product-feed", "list", "--catalog-id", catalogId];
        pushFlag(metaArgs, "--limit", optionalInt(values, "limit", { min: 1, max: 500 }));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        if (values["json"] === true)
            return renderResult({}, true, raw);
        const rows = extractRows(raw);
        if (rows.length === 0) {
            return renderResult({ ...emptyState("0 product feeds found"), help: [`Run \`meta-ads-axi catalog get ${catalogId}\``] }, false);
        }
        const items = values["full"] === true
            ? stableRows(rows)
            : stableRows(rows.map((r) => ({
                id: r["id"],
                name: r["name"],
                product_count: r["product_count"],
                country: r["country"],
            })));
        const firstId = asString(rows[0]?.["id"]);
        return renderResult({
            count: rows.length,
            product_feeds: items,
            help: firstId
                ? [`Run \`meta-ads-axi product-feed get ${firstId}\` for details`]
                : ["Run `meta-ads-axi product-feed list --catalog-id " + catalogId + " --full`"],
        }, false);
    }
    if (sub === "get") {
        const cmd = "meta-ads-axi product-feed get";
        const { values, positionals } = parseFlags(rest, cmd, COMMON_FLAGS);
        forbidExtraPositionals(positionals, 1, cmd);
        const feedId = requirePositional(positionals, 0, "feed-id", cmd);
        const raw = await ctx.client.ads(["product-feed", "get", feedId], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi catalog list` to browse catalogs"] }), values["json"] === true, raw);
    }
    if (sub === "create") {
        const cmd = "meta-ads-axi product-feed create";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            "catalog-id": { type: "string" },
            name: { type: "string" },
            "feed-type": { type: "string" },
            "default-currency": { type: "string" },
            country: { type: "string" },
            encoding: { type: "string" },
            "file-name": { type: "string" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        const catalogId = requiredString(values, "catalog-id", cmd);
        const name = requiredString(values, "name", cmd);
        requireConfirm(values, cmd, `create product feed "${name}" in catalog ${catalogId}`);
        const metaArgs = ["product-feed", "create", "--catalog-id", catalogId, "--name", name];
        pushFlag(metaArgs, "--feed-type", oneOf(values, "feed-type", FEED_TYPES));
        pushFlag(metaArgs, "--default-currency", optionalString(values, "default-currency", cmd));
        pushFlag(metaArgs, "--country", optionalString(values, "country", cmd));
        pushFlag(metaArgs, "--encoding", oneOf(values, "encoding", FEED_ENCODINGS));
        pushFlag(metaArgs, "--file-name", optionalString(values, "file-name", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        const id = asString(rec["id"]);
        return renderResult(compact({
            ...rec,
            help: id
                ? [`Run \`meta-ads-axi product-feed get ${id}\` to inspect the created feed`]
                : [`Run \`meta-ads-axi product-feed list --catalog-id ${catalogId}\` to verify`],
        }), values["json"] === true, raw);
    }
    if (sub === "update") {
        const cmd = "meta-ads-axi product-feed update";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            name: { type: "string" },
            "default-currency": { type: "string" },
            country: { type: "string" },
            encoding: { type: "string" },
            "file-name": { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const feedId = requirePositional(positionals, 0, "feed-id", cmd);
        requireConfirm(values, cmd, `update product feed ${feedId}`);
        const metaArgs = ["product-feed", "update", feedId];
        pushFlag(metaArgs, "--name", optionalString(values, "name", cmd));
        pushFlag(metaArgs, "--default-currency", optionalString(values, "default-currency", cmd));
        pushFlag(metaArgs, "--country", optionalString(values, "country", cmd));
        pushFlag(metaArgs, "--encoding", oneOf(values, "encoding", FEED_ENCODINGS));
        pushFlag(metaArgs, "--file-name", optionalString(values, "file-name", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: [`Run \`meta-ads-axi product-feed get ${feedId}\` to verify`] }), values["json"] === true, raw);
    }
    if (sub === "delete") {
        const cmd = "meta-ads-axi product-feed delete";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const feedId = requirePositional(positionals, 0, "feed-id", cmd);
        requireConfirm(values, cmd, `delete product feed ${feedId}`);
        const raw = await ctx.client.ads(["product-feed", "delete", feedId, "--force"], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { deleted: true, id: feedId };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi catalog list` to verify"] }), values["json"] === true, raw);
    }
    throw new AxiError(`Unknown product-feed subcommand: ${sub}`, "VALIDATION_ERROR", [
        "Valid subcommands: list, get, create, update, delete",
    ]);
}
