import { AxiError } from "axi-sdk-js";
import { forbidExtraPositionals, oneOf, optionalInt, optionalString, parseFlags, requiredInt, requiredString, requireConfirm, requirePositional, } from "../lib/args.js";
import { asRecord, asString, compact, extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult } from "../lib/output.js";
import { COMMON_FLAGS, CONFIRM_FLAG, LIST_FLAGS, PRODUCT_AVAILABILITIES, PRODUCT_CONDITIONS, pushFlag, runOptionsFromFlags, } from "./shared.js";
export const PRODUCT_ITEM_HELP = `meta-ads-axi product-item - manage product items inside a catalog

usage:
  meta-ads-axi product-item list --catalog-id <id> [--limit <n>] [--fields <csv>] [--json] [--full]
  meta-ads-axi product-item get <item-id> [--fields <csv>] [--json]
  meta-ads-axi product-item create --catalog-id <id> --retailer-id <sku> --name <name> --url <url> --image-url <url> --price <cents> --currency <ISO> [options] --confirm
  meta-ads-axi product-item update <item-id> [options] --confirm
  meta-ads-axi product-item delete <item-id> --confirm

notes:
  Price is in minor units (e.g. 4999 = $49.99). Mutations require --confirm.`;
export async function productItemCommand(args, ctx) {
    const [sub, ...rest] = args;
    if (!sub)
        return PRODUCT_ITEM_HELP;
    if (sub === "list") {
        const cmd = "meta-ads-axi product-item list";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...LIST_FLAGS,
            "catalog-id": { type: "string" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        const catalogId = requiredString(values, "catalog-id", cmd);
        const metaArgs = ["product-item", "list", "--catalog-id", catalogId];
        pushFlag(metaArgs, "--limit", optionalInt(values, "limit", { min: 1, max: 1000 }));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        if (values["json"] === true)
            return renderResult({}, true, raw);
        const rows = extractRows(raw);
        if (rows.length === 0) {
            return renderResult({ ...emptyState("0 product items found"), help: [`Run \`meta-ads-axi catalog get ${catalogId}\``] }, false);
        }
        const items = values["full"] === true
            ? stableRows(rows)
            : stableRows(rows.map((r) => ({
                id: r["id"],
                retailer_id: r["retailer_id"],
                name: r["name"],
                availability: r["availability"],
            })));
        const firstId = asString(rows[0]?.["id"]);
        return renderResult({
            count: rows.length,
            product_items: items,
            help: firstId
                ? [`Run \`meta-ads-axi product-item get ${firstId}\` for details`]
                : [`Run \`meta-ads-axi product-item list --catalog-id ${catalogId} --full\``],
        }, false);
    }
    if (sub === "get") {
        const cmd = "meta-ads-axi product-item get";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            fields: { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const itemId = requirePositional(positionals, 0, "item-id", cmd);
        const metaArgs = ["product-item", "get", itemId];
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi catalog list` to browse catalogs"] }), values["json"] === true, raw);
    }
    if (sub === "create") {
        const cmd = "meta-ads-axi product-item create";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            "catalog-id": { type: "string" },
            availability: { type: "string" },
            brand: { type: "string" },
            category: { type: "string" },
            condition: { type: "string" },
            currency: { type: "string" },
            description: { type: "string" },
            "image-url": { type: "string" },
            name: { type: "string" },
            price: { type: "string" },
            "retailer-id": { type: "string" },
            url: { type: "string" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        const catalogId = requiredString(values, "catalog-id", cmd);
        const retailerId = requiredString(values, "retailer-id", cmd);
        const name = requiredString(values, "name", cmd);
        const url = requiredString(values, "url", cmd);
        const imageUrl = requiredString(values, "image-url", cmd);
        const price = requiredInt(values, "price", cmd, { min: 0, max: 1_000_000_000 });
        const currency = requiredString(values, "currency", cmd);
        requireConfirm(values, cmd, `create product item "${name}" (${retailerId}) in catalog ${catalogId}`);
        const metaArgs = [
            "product-item",
            "create",
            "--catalog-id",
            catalogId,
            "--retailer-id",
            retailerId,
            "--name",
            name,
            "--url",
            url,
            "--image-url",
            imageUrl,
            "--price",
            String(price),
            "--currency",
            currency,
        ];
        pushFlag(metaArgs, "--availability", oneOf(values, "availability", PRODUCT_AVAILABILITIES));
        pushFlag(metaArgs, "--brand", optionalString(values, "brand", cmd));
        pushFlag(metaArgs, "--category", optionalString(values, "category", cmd));
        pushFlag(metaArgs, "--condition", oneOf(values, "condition", PRODUCT_CONDITIONS));
        pushFlag(metaArgs, "--description", optionalString(values, "description", cmd));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        const id = asString(rec["id"]);
        return renderResult(compact({
            ...rec,
            help: id
                ? [`Run \`meta-ads-axi product-item get ${id}\` to inspect the created item`]
                : [`Run \`meta-ads-axi product-item list --catalog-id ${catalogId}\` to verify`],
        }), values["json"] === true, raw);
    }
    if (sub === "update") {
        const cmd = "meta-ads-axi product-item update";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            fields: { type: "string" },
            availability: { type: "string" },
            brand: { type: "string" },
            category: { type: "string" },
            condition: { type: "string" },
            currency: { type: "string" },
            description: { type: "string" },
            "image-url": { type: "string" },
            name: { type: "string" },
            price: { type: "string" },
            "retailer-id": { type: "string" },
            url: { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const itemId = requirePositional(positionals, 0, "item-id", cmd);
        requireConfirm(values, cmd, `update product item ${itemId}`);
        const metaArgs = ["product-item", "update", itemId];
        pushFlag(metaArgs, "--availability", oneOf(values, "availability", PRODUCT_AVAILABILITIES));
        pushFlag(metaArgs, "--brand", optionalString(values, "brand", cmd));
        pushFlag(metaArgs, "--category", optionalString(values, "category", cmd));
        pushFlag(metaArgs, "--condition", oneOf(values, "condition", PRODUCT_CONDITIONS));
        pushFlag(metaArgs, "--currency", optionalString(values, "currency", cmd));
        pushFlag(metaArgs, "--description", optionalString(values, "description", cmd));
        pushFlag(metaArgs, "--image-url", optionalString(values, "image-url", cmd));
        pushFlag(metaArgs, "--name", optionalString(values, "name", cmd));
        pushFlag(metaArgs, "--price", optionalInt(values, "price", { min: 0, max: 1_000_000_000 }));
        pushFlag(metaArgs, "--retailer-id", optionalString(values, "retailer-id", cmd));
        pushFlag(metaArgs, "--url", optionalString(values, "url", cmd));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: [`Run \`meta-ads-axi product-item get ${itemId}\` to verify`] }), values["json"] === true, raw);
    }
    if (sub === "delete") {
        const cmd = "meta-ads-axi product-item delete";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const itemId = requirePositional(positionals, 0, "item-id", cmd);
        requireConfirm(values, cmd, `delete product item ${itemId}`);
        const raw = await ctx.client.ads(["product-item", "delete", itemId, "--force"], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { deleted: true, id: itemId };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi catalog list` to verify"] }), values["json"] === true, raw);
    }
    throw new AxiError(`Unknown product-item subcommand: ${sub}`, "VALIDATION_ERROR", [
        "Valid subcommands: list, get, create, update, delete",
    ]);
}
