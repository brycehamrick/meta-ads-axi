import { describe, expect, it, vi } from "vitest";
import { AxiError } from "axi-sdk-js";
import { buildChildEnv, redact, resolveConfig } from "../src/lib/env.js";
import { createMetaClient, type ExecFn } from "../src/runner/meta-client.js";

describe("env mapping", () => {
  it("resolves META_ADS_* env vars without leaking unprefixed vars", () => {
    const config = resolveConfig({
      META_ADS_ACCESS_TOKEN: "tok_test_123",
      META_ADS_APP_SECRET: "sec_test_456",
      META_ADS_APP_ID: "app_789",
      META_ADS_AD_ACCOUNT_ID: "act_111",
      META_ADS_BUSINESS_ID: "222",
    });
    expect(config).toEqual({
      accessToken: "tok_test_123",
      appSecret: "sec_test_456",
      appId: "app_789",
      adAccountId: "act_111",
      businessId: "222",
      cliBin: "meta",
    });

    const childEnv = buildChildEnv(config, { PATH: "/usr/bin" });
    expect(childEnv["ACCESS_TOKEN"]).toBe("tok_test_123");
    expect(childEnv["APP_SECRET"]).toBe("sec_test_456");
    expect(childEnv["APP_ID"]).toBe("app_789");
    expect(childEnv["AD_ACCOUNT_ID"]).toBe("act_111");
    expect(childEnv["BUSINESS_ID"]).toBe("222");
    expect(childEnv["PATH"]).toBe("/usr/bin");
  });

  it("supports META_ADS_CLI_BIN override", () => {
    const config = resolveConfig({ META_ADS_CLI_BIN: "/custom/bin/meta" });
    expect(config.cliBin).toBe("/custom/bin/meta");
  });

  it("redacts tokens and app secrets from error strings", () => {
    const msg =
      "Error using EAAFakeTokenValue1234567890abcdef and ACCESS_TOKEN=secretval999 and my_custom_secret";
    const scrubbed = redact(msg, ["my_custom_secret"]);
    expect(scrubbed).not.toContain("EAAFakeTokenValue1234567890abcdef");
    expect(scrubbed).not.toContain("secretval999");
    expect(scrubbed).not.toContain("my_custom_secret");
    expect(scrubbed).toContain("***");
  });
});

describe("createMetaClient", () => {
  it("passes mapped env vars and non-interactive JSON flags to meta", async () => {
    const exec = vi.fn<ExecFn>().mockResolvedValue({
      stdout: JSON.stringify([{ id: "act_123", name: "Demo" }]),
      stderr: "",
    });
    const config = resolveConfig({
      META_ADS_ACCESS_TOKEN: "tok_abc",
      META_ADS_AD_ACCOUNT_ID: "act_123",
    });
    const client = createMetaClient(config, exec);

    const res = await client.ads(["adaccount", "list"]);
    expect(res).toEqual([{ id: "act_123", name: "Demo" }]);

    expect(exec).toHaveBeenCalledTimes(1);
    const [bin, args, opts] = exec.mock.calls[0]!;
    expect(bin).toBe("meta");
    expect(args).toEqual(["--no-color", "--no-input", "--output", "json", "ads", "adaccount", "list"]);
    expect(opts.env["ACCESS_TOKEN"]).toBe("tok_abc");
    expect(opts.env["AD_ACCOUNT_ID"]).toBe("act_123");
  });

  it("forwards per-call --ad-account-id and --business-id overrides", async () => {
    const exec = vi.fn<ExecFn>().mockResolvedValue({ stdout: "[]", stderr: "" });
    const client = createMetaClient(resolveConfig({}), exec);
    await client.ads(["dataset", "list"], { adAccountId: "act_9", businessId: "biz_8" });
    const [, args, opts] = exec.mock.calls[0]!;
    expect(args).toEqual([
      "--no-color",
      "--no-input",
      "--output",
      "json",
      "ads",
      "--ad-account-id",
      "act_9",
      "--business-id",
      "biz_8",
      "dataset",
      "list",
    ]);
    expect(opts.env["AD_ACCOUNT_ID"]).toBe("act_9");
    expect(opts.env["BUSINESS_ID"]).toBe("biz_8");
  });

  it("maps ENOENT to CONFIG_ERROR", async () => {
    const err = Object.assign(new Error("spawn meta ENOENT"), { code: "ENOENT" });
    const exec = vi.fn<ExecFn>().mockRejectedValue(err);
    const client = createMetaClient(resolveConfig({}), exec);
    await expect(client.auth(["status"])).rejects.toMatchObject({
      name: "AxiError",
      code: "CONFIG_ERROR",
    });
  });

  it("classifies OAuth errors as AUTH_ERROR and scrubs secrets", async () => {
    const err = Object.assign(new Error("failed"), {
      stderr: "OAuthException: invalid access token EAA1234567890abcdefghijklmnop",
    });
    const exec = vi.fn<ExecFn>().mockRejectedValue(err);
    const client = createMetaClient(
      resolveConfig({ META_ADS_ACCESS_TOKEN: "my_super_secret_token" }),
      exec,
    );
    try {
      await client.ads(["campaign", "list"]);
      throw new Error("should have thrown");
    } catch (e) {
      expect(e).toBeInstanceOf(AxiError);
      const ax = e as AxiError;
      expect(ax.code).toBe("AUTH_ERROR");
      expect(ax.message).not.toContain("EAA1234567890abcdefghijklmnop");
    }
  });
});
