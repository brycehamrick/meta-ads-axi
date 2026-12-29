import { AxiError } from "axi-sdk-js";
import { forbidBothBooleans, forbidExtraPositionals, oneOf, optionalInt, optionalString, optionalStringArray, parseFlags, requiredString, requireConfirm, requirePositional, } from "../lib/args.js";
import { asRecord, asString, compact, extractRows, stableRows } from "../lib/coerce.js";
import { emptyState, renderResult } from "../lib/output.js";
import { AD_FORMATS, APPLINK_TREATMENTS, AUTHORIZATION_CATEGORIES, CALL_TO_ACTIONS, COMMON_FLAGS, CONFIRM_FLAG, INITIAL_STATUSES, LIST_FLAGS, pushFlag, pushRepeatedFlag, pushTriState, runOptionsFromFlags, } from "./shared.js";
export const CREATIVE_HELP = `meta-ads-axi creative - manage Meta ad creatives

usage:
  meta-ads-axi creative list [--limit <n>] [--fields <csv>] [--json] [--full]
  meta-ads-axi creative get <creative-id> [--fields <csv>] [--json]
  meta-ads-axi creative create --name <name> [media/copy/DCO/raw options] --confirm
  meta-ads-axi creative update <creative-id> [options] --confirm
  meta-ads-axi creative delete <creative-id> --confirm

notes:
  Supports standard image/video creatives, DCO (--images/--videos/--titles/--bodies),
  existing posts (--object-story-id / --source-instagram-media-id), catalog DPA
  (--product-set-id), and raw JSON specs (--object-story-spec / --asset-feed-spec /
  --degrees-of-freedom-spec). Mutations require --confirm.`;
export async function creativeCommand(args, ctx) {
    const [sub, ...rest] = args;
    if (!sub)
        return CREATIVE_HELP;
    if (sub === "list") {
        const cmd = "meta-ads-axi creative list";
        const { values, positionals } = parseFlags(rest, cmd, LIST_FLAGS);
        forbidExtraPositionals(positionals, 0, cmd);
        const metaArgs = ["creative", "list"];
        pushFlag(metaArgs, "--limit", optionalInt(values, "limit", { min: 1, max: 1000 }));
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        if (values["json"] === true)
            return renderResult({}, true, raw);
        const rows = extractRows(raw);
        if (rows.length === 0) {
            return renderResult({ ...emptyState("0 creatives found"), help: ["Run `meta-ads-axi creative create --help`"] }, false);
        }
        const items = values["full"] === true
            ? stableRows(rows)
            : stableRows(rows.map((r) => ({
                id: r["id"],
                name: r["name"],
                status: r["status"],
                object_type: r["object_type"],
            })));
        const firstId = asString(rows[0]?.["id"]);
        return renderResult({
            count: rows.length,
            creatives: items,
            help: firstId
                ? [`Run \`meta-ads-axi creative get ${firstId}\` for details`]
                : ["Run `meta-ads-axi creative list --full`"],
        }, false);
    }
    if (sub === "get") {
        const cmd = "meta-ads-axi creative get";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            fields: { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const creativeId = requirePositional(positionals, 0, "creative-id", cmd);
        const metaArgs = ["creative", "get", creativeId];
        pushFlag(metaArgs, "--fields", optionalString(values, "fields", cmd));
        const raw = await ctx.client.ads(metaArgs, runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi creative list` to browse other creatives"] }), values["json"] === true, raw);
    }
    if (sub === "create") {
        const cmd = "meta-ads-axi creative create";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            name: { type: "string" },
            image: { type: "string" },
            video: { type: "string" },
            "image-hash": { type: "string" },
            "video-id": { type: "string" },
            "page-id": { type: "string" },
            body: { type: "string" },
            title: { type: "string" },
            "link-url": { type: "string" },
            description: { type: "string" },
            "call-to-action": { type: "string" },
            "instagram-user-id": { type: "string" },
            images: { type: "string", multiple: true },
            titles: { type: "string", multiple: true },
            bodies: { type: "string", multiple: true },
            descriptions: { type: "string", multiple: true },
            "call-to-actions": { type: "string", multiple: true },
            videos: { type: "string", multiple: true },
            "ad-format": { type: "string" },
            "object-story-id": { type: "string" },
            "source-instagram-media-id": { type: "string" },
            "instagram-permalink-url": { type: "string" },
            "product-set-id": { type: "string" },
            "url-tags": { type: "string" },
            "authorization-category": { type: "string" },
            "contextual-multi-ads": { type: "boolean" },
            "no-contextual-multi-ads": { type: "boolean" },
            status: { type: "string" },
            "applink-treatment": { type: "string" },
            "object-story-spec": { type: "string" },
            "asset-feed-spec": { type: "string" },
            "degrees-of-freedom-spec": { type: "string" },
        });
        forbidExtraPositionals(positionals, 0, cmd);
        forbidBothBooleans(values, "contextual-multi-ads", "no-contextual-multi-ads");
        const name = requiredString(values, "name", cmd);
        const ctas = optionalStringArray(values, "call-to-actions");
        for (const cta of ctas) {
            if (!CALL_TO_ACTIONS.includes(cta)) {
                throw new AxiError(`--call-to-actions contains invalid value "${cta}". Allowed: ${CALL_TO_ACTIONS.join(", ")}`, "VALIDATION_ERROR");
            }
        }
        requireConfirm(values, cmd, `create creative "${name}"`);
        const metaArgs = ["creative", "create"];
        pushFlag(metaArgs, "--name", name);
        pushFlag(metaArgs, "--image", optionalString(values, "image", cmd));
        pushFlag(metaArgs, "--video", optionalString(values, "video", cmd));
        pushFlag(metaArgs, "--image-hash", optionalString(values, "image-hash", cmd));
        pushFlag(metaArgs, "--video-id", optionalString(values, "video-id", cmd));
        pushFlag(metaArgs, "--page-id", optionalString(values, "page-id", cmd));
        pushFlag(metaArgs, "--body", optionalString(values, "body", cmd));
        pushFlag(metaArgs, "--title", optionalString(values, "title", cmd));
        pushFlag(metaArgs, "--link-url", optionalString(values, "link-url", cmd));
        pushFlag(metaArgs, "--description", optionalString(values, "description", cmd));
        pushFlag(metaArgs, "--call-to-action", oneOf(values, "call-to-action", CALL_TO_ACTIONS));
        pushFlag(metaArgs, "--instagram-user-id", optionalString(values, "instagram-user-id", cmd));
        pushRepeatedFlag(metaArgs, "--images", optionalStringArray(values, "images"));
        pushRepeatedFlag(metaArgs, "--titles", optionalStringArray(values, "titles"));
        pushRepeatedFlag(metaArgs, "--bodies", optionalStringArray(values, "bodies"));
        pushRepeatedFlag(metaArgs, "--descriptions", optionalStringArray(values, "descriptions"));
        pushRepeatedFlag(metaArgs, "--call-to-actions", ctas);
        pushRepeatedFlag(metaArgs, "--videos", optionalStringArray(values, "videos"));
        pushFlag(metaArgs, "--ad-format", oneOf(values, "ad-format", AD_FORMATS));
        pushFlag(metaArgs, "--object-story-id", optionalString(values, "object-story-id", cmd));
        pushFlag(metaArgs, "--source-instagram-media-id", optionalString(values, "source-instagram-media-id", cmd));
        pushFlag(metaArgs, "--instagram-permalink-url", optionalString(values, "instagram-permalink-url", cmd));
        pushFlag(metaArgs, "--product-set-id", optionalString(values, "product-set-id", cmd));
        pushFlag(metaArgs, "--url-tags", optionalString(values, "url-tags", cmd));
        pushFlag(metaArgs, "--authorization-category", oneOf(values, "authorization-category", AUTHORIZATION_CATEGORIES));
        pushTriState(metaArgs, values, "contextual-multi-ads", "no-contextual-multi-ads");
        pushFlag(metaArgs, "--status", oneOf(values, "status", INITIAL_STATUSES));
        pushFlag(metaArgs, "--applink-treatment", oneOf(values, "applink-treatment", APPLINK_TREATMENTS));
        pushFlag(metaArgs, "--object-story-spec", optionalString(values, "object-story-spec", cmd));
        pushFlag(metaArgs, "--asset-feed-spec", optionalString(values, "asset-feed-spec", cmd));
        pushFlag(metaArgs, "--degrees-of-freedom-spec", optionalString(values, "degrees-of-freedom-spec", cmd));
        const opts = { ...runOptionsFromFlags(values, cmd), timeoutMs: 180_000 };
        const raw = await ctx.client.ads(metaArgs, opts);
        const rec = asRecord(raw) ?? { result: raw };
        const id = asString(rec["id"]);
        return renderResult(compact({
            ...rec,
            help: id
                ? [`Run \`meta-ads-axi creative get ${id}\` to inspect the created creative`]
                : ["Run `meta-ads-axi creative list` to verify"],
        }), values["json"] === true, raw);
    }
    if (sub === "update") {
        const cmd = "meta-ads-axi creative update";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
            name: { type: "string" },
            image: { type: "string" },
            video: { type: "string" },
            "image-hash": { type: "string" },
            "video-id": { type: "string" },
            body: { type: "string" },
            title: { type: "string" },
            "link-url": { type: "string" },
            description: { type: "string" },
            "call-to-action": { type: "string" },
            "instagram-user-id": { type: "string" },
            status: { type: "string" },
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const creativeId = requirePositional(positionals, 0, "creative-id", cmd);
        requireConfirm(values, cmd, `update creative ${creativeId}`);
        const metaArgs = ["creative", "update", creativeId];
        pushFlag(metaArgs, "--name", optionalString(values, "name", cmd));
        pushFlag(metaArgs, "--image", optionalString(values, "image", cmd));
        pushFlag(metaArgs, "--video", optionalString(values, "video", cmd));
        pushFlag(metaArgs, "--image-hash", optionalString(values, "image-hash", cmd));
        pushFlag(metaArgs, "--video-id", optionalString(values, "video-id", cmd));
        pushFlag(metaArgs, "--body", optionalString(values, "body", cmd));
        pushFlag(metaArgs, "--title", optionalString(values, "title", cmd));
        pushFlag(metaArgs, "--link-url", optionalString(values, "link-url", cmd));
        pushFlag(metaArgs, "--description", optionalString(values, "description", cmd));
        pushFlag(metaArgs, "--call-to-action", oneOf(values, "call-to-action", CALL_TO_ACTIONS));
        pushFlag(metaArgs, "--instagram-user-id", optionalString(values, "instagram-user-id", cmd));
        pushFlag(metaArgs, "--status", oneOf(values, "status", INITIAL_STATUSES));
        const opts = { ...runOptionsFromFlags(values, cmd), timeoutMs: 180_000 };
        const raw = await ctx.client.ads(metaArgs, opts);
        const rec = asRecord(raw) ?? { result: raw };
        return renderResult(compact({ ...rec, help: [`Run \`meta-ads-axi creative get ${creativeId}\` to verify`] }), values["json"] === true, raw);
    }
    if (sub === "delete") {
        const cmd = "meta-ads-axi creative delete";
        const { values, positionals } = parseFlags(rest, cmd, {
            ...COMMON_FLAGS,
            ...CONFIRM_FLAG,
        });
        forbidExtraPositionals(positionals, 1, cmd);
        const creativeId = requirePositional(positionals, 0, "creative-id", cmd);
        requireConfirm(values, cmd, `delete creative ${creativeId}`);
        const raw = await ctx.client.ads(["creative", "delete", creativeId, "--force"], runOptionsFromFlags(values, cmd));
        const rec = asRecord(raw) ?? { deleted: true, id: creativeId };
        return renderResult(compact({ ...rec, help: ["Run `meta-ads-axi creative list` to confirm removal"] }), values["json"] === true, raw);
    }
    throw new AxiError(`Unknown creative subcommand: ${sub}`, "VALIDATION_ERROR", [
        "Valid subcommands: list, get, create, update, delete",
    ]);
}
