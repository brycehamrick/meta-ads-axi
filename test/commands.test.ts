import { describe, expect, it, vi } from "vitest";
import type { CommandContext } from "../src/context.js";
import type { MetaClient } from "../src/runner/meta-client.js";
import { adaccountCommand } from "../src/commands/adaccount.js";
import { campaignCommand } from "../src/commands/campaign.js";
import { adsetCommand } from "../src/commands/adset.js";
import { adCommand } from "../src/commands/ad.js";
import { creativeCommand } from "../src/commands/creative.js";
import { insightsCommand } from "../src/commands/insights.js";
import { datasetCommand } from "../src/commands/dataset.js";
import { catalogCommand } from "../src/commands/catalog.js";
import { productFeedCommand } from "../src/commands/product-feed.js";
import { productItemCommand } from "../src/commands/product-item.js";
import { productSetCommand } from "../src/commands/product-set.js";
import { guidanceCommand } from "../src/commands/guidance.js";
import { pageCommand } from "../src/commands/page.js";
import { studyCommand } from "../src/commands/study.js";
import { authCommand } from "../src/commands/auth.js";
import { rawCommand } from "../src/commands/raw.js";
import { homeCommand } from "../src/commands/home.js";

function makeCtx(): {
  ctx: CommandContext;
  ads: ReturnType<typeof vi.fn<MetaClient["ads"]>>;
  auth: ReturnType<typeof vi.fn<MetaClient["auth"]>>;
  raw: ReturnType<typeof vi.fn<MetaClient["raw"]>>;
} {
  const ads = vi.fn<MetaClient["ads"]>().mockResolvedValue({ data: [] });
  const auth = vi.fn<MetaClient["auth"]>().mockResolvedValue({ authenticated: true });
  const raw = vi.fn<MetaClient["raw"]>().mockResolvedValue({ ok: true });
  const ctx: CommandContext = {
    config: { cliBin: "meta", adAccountId: "act_123" },
    client: { ads, auth, raw },
  };
  return { ctx, ads, auth, raw };
}

describe("mutation --confirm gates (no client call without --confirm)", () => {
  it("blocks campaign create/update/delete without --confirm", async () => {
    const { ctx, ads } = makeCtx();
    await expect(
      campaignCommand(["create", "--name", "Test", "--objective", "OUTCOME_SALES"], ctx),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(campaignCommand(["update", "123", "--status", "PAUSED"], ctx)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(campaignCommand(["delete", "123"], ctx)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    expect(ads).not.toHaveBeenCalled();
  });

  it("allows campaign create with --execution-options validate_only without --confirm", async () => {
    const { ctx, ads } = makeCtx();
    ads.mockResolvedValue({ success: true });
    await campaignCommand(
      ["create", "--name", "Dry", "--objective", "OUTCOME_SALES", "--execution-options", "validate_only"],
      ctx,
    );
    expect(ads).toHaveBeenCalledTimes(1);
    expect(ads.mock.calls[0]![0]).toContain("validate_only");
  });

  it("blocks adset, ad, creative, dataset, catalog, product-* mutations without --confirm", async () => {
    const { ctx, ads } = makeCtx();
    await expect(
      adsetCommand(
        ["create", "--campaign-id", "1", "--name", "A", "--optimization-goal", "LINK_CLICKS", "--billing-event", "IMPRESSIONS"],
        ctx,
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(adsetCommand(["delete", "1"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      adCommand(["create", "--adset-id", "1", "--name", "A", "--creative-id", "2"], ctx),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(adCommand(["delete", "1"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(creativeCommand(["create", "--name", "C"], ctx)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(creativeCommand(["delete", "1"], ctx)).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(datasetCommand(["create", "--name", "P"], ctx)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(datasetCommand(["disconnect", "1", "--ad-account-id", "act_1"], ctx)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(catalogCommand(["create", "--name", "Cat"], ctx)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(
      productFeedCommand(["create", "--catalog-id", "1", "--name", "F"], ctx),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      productItemCommand(
        [
          "create",
          "--catalog-id",
          "1",
          "--retailer-id",
          "sku1",
          "--name",
          "Item",
          "--url",
          "https://example.com/p",
          "--image-url",
          "https://example.com/i.jpg",
          "--price",
          "1999",
          "--currency",
          "USD",
        ],
        ctx,
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      productSetCommand(["create", "--catalog-id", "1", "--name", "Set"], ctx),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(ads).not.toHaveBeenCalled();
  });

  it("passes --force on delete/disconnect after --confirm", async () => {
    const { ctx, ads } = makeCtx();
    ads.mockResolvedValue({ success: true });
    await campaignCommand(["delete", "99", "--confirm"], ctx);
    expect(ads.mock.calls[0]![0]).toEqual(["campaign", "delete", "99", "--force"]);
    await datasetCommand(["disconnect", "55", "--ad-account-id", "act_1", "--confirm"], ctx);
    expect(ads.mock.calls[1]![0]).toEqual(["dataset", "disconnect", "55", "--ad-account-id", "act_1", "--force"]);
  });
});

describe("read commands & AXI behaviors", () => {
  it("returns explicit empty states when lists are empty", async () => {
    const { ctx, ads } = makeCtx();
    ads.mockResolvedValue({ data: [] });
    expect(await adaccountCommand(["list"], ctx)).toMatchObject({ result: "0 ad accounts found" });
    expect(await campaignCommand(["list"], ctx)).toMatchObject({ result: "0 campaigns found" });
    expect(await insightsCommand(["get"], ctx)).toMatchObject({ result: "0 insight rows returned" });
    expect(await guidanceCommand(["list"], ctx)).toMatchObject({ result: "0 guidance recommendations" });
    expect(await pageCommand(["list"], ctx)).toMatchObject({ result: "0 pages found" });
    expect(await studyCommand(["list"], ctx)).toMatchObject({ result: "0 ad studies found" });
  });

  it("fails loud on unknown flags", async () => {
    const { ctx, ads } = makeCtx();
    await expect(campaignCommand(["list", "--bogus-flag"], ctx)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    expect(ads).not.toHaveBeenCalled();
  });

  it("returns raw JSON when --json is passed", async () => {
    const { ctx, ads } = makeCtx();
    const payload = { data: [{ id: "1", name: "Launch", status: "ACTIVE", extra: "kept" }] };
    ads.mockResolvedValue(payload);
    const out = await campaignCommand(["list", "--json"], ctx);
    expect(typeof out).toBe("string");
    expect(JSON.parse(out as string)).toEqual(payload);
  });

  it("builds stable compact TOON rows for campaign list", async () => {
    const { ctx, ads } = makeCtx();
    ads.mockResolvedValue({
      data: [
        { id: "1", name: "A", effective_status: "ACTIVE", objective: "OUTCOME_SALES", extra: "x" },
        { id: "2", name: "B", status: "PAUSED" },
      ],
    });
    const out = (await campaignCommand(["list"], ctx)) as Record<string, unknown>;
    expect(out["count"]).toBe(2);
    const rows = out["campaigns"] as Array<Record<string, unknown>>;
    expect(rows[0]).toEqual({ id: "1", name: "A", status: "ACTIVE", objective: "OUTCOME_SALES" });
    expect(rows[1]).toEqual({ id: "2", name: "B", status: "PAUSED", objective: null });
  });

  it("forwards auth status, raw passthrough, and home summary", async () => {
    const { ctx, auth, raw, ads } = makeCtx();
    await authCommand(["status"], ctx);
    expect(auth).toHaveBeenCalledWith(["status"]);

    await rawCommand(["--version"], ctx);
    expect(raw).toHaveBeenCalledWith(["--version"], { raw: true });

    ads.mockImplementation(async (args) => {
      if (args[0] === "adaccount") return { id: "act_123", name: "Demo", currency: "USD" };
      if (args[0] === "campaign") return { data: [{ id: "1", status: "ACTIVE" }] };
      if (args[0] === "insights") return { data: [{ spend: "10.00" }] };
      return {};
    });
    const home = (await homeCommand([], ctx)) as Record<string, unknown>;
    expect(home["ad_account_id"]).toBe("act_123");
    expect(home["campaigns_total"]).toBe(1);
    expect(Array.isArray(home["help"])).toBe(true);
  });
});
