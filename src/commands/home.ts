import type { CommandContext } from "../context.js";
import { asRecord, asString, compact, extractRows } from "../lib/coerce.js";
import { renderResult, type AxiRenderable } from "../lib/output.js";
import { parseFlags } from "../lib/args.js";

export async function homeCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  const { values } = parseFlags(args, "meta-ads-axi", {
    json: { type: "boolean" },
    full: { type: "boolean" },
  });
  const json = values["json"] === true;

  const accountRes = await ctx.client.ads(["adaccount", "current"]).catch((err: unknown) => ({
    error: err instanceof Error ? err.message : String(err),
  }));
  const campaignsRes = await ctx.client.ads(["campaign", "list", "--limit", "100"]).catch(() => null);
  const insightsRes = await ctx.client
    .ads(["insights", "get", "--date-preset", "last_7d", "--fields", "spend,impressions,clicks,ctr,cpc"])
    .catch(() => null);

  const accountRec = asRecord(accountRes);
  const campaignRows = extractRows(campaignsRes);
  const statusCounts: Record<string, number> = {};
  for (const row of campaignRows) {
    const status = asString(row["effective_status"]) ?? asString(row["status"]) ?? "UNKNOWN";
    statusCounts[status] = (statusCounts[status] ?? 0) + 1;
  }

  const insightRows = extractRows(insightsRes);
  const summary: Record<string, unknown> = compact({
    ad_account_id:
      asString(accountRec?.["id"]) ??
      asString(accountRec?.["account_id"]) ??
      ctx.config.adAccountId ??
      "(not configured)",
    ad_account_name: asString(accountRec?.["name"]),
    currency: asString(accountRec?.["currency"]),
    business_id: ctx.config.businessId,
    campaigns_total: campaignRows.length,
    campaigns_by_status: Object.keys(statusCounts).length > 0 ? statusCounts : undefined,
    last_7d_insights: insightRows[0],
    help: [
      "Run `meta-ads-axi campaign list` to inspect campaigns",
      "Run `meta-ads-axi insights get --date-preset last_30d` for performance metrics",
      "Run `meta-ads-axi guidance list` for account recommendations",
      "Run `meta-ads-axi --help` for all commands",
    ],
  });

  if (json) {
    return renderResult(summary, true, {
      account: accountRes,
      campaigns: campaignsRes,
      insights_last_7d: insightsRes,
    });
  }
  return renderResult(summary, false);
}
