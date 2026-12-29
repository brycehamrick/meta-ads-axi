import { AxiError } from "axi-sdk-js";

/**
 * Mapping from collision-safe META_ADS_* environment variables to the
 * unprefixed variables expected by the official Meta Ads CLI (`meta`).
 */
export const META_ENV_MAP = [
  ["META_ADS_ACCESS_TOKEN", "ACCESS_TOKEN"],
  ["META_ADS_APP_SECRET", "APP_SECRET"],
  ["META_ADS_APP_ID", "APP_ID"],
  ["META_ADS_AD_ACCOUNT_ID", "AD_ACCOUNT_ID"],
  ["META_ADS_BUSINESS_ID", "BUSINESS_ID"],
] as const;

export const DEFAULT_META_CLI_BIN = "meta";

export interface MetaAdsConfig {
  accessToken?: string;
  appSecret?: string;
  appId?: string;
  adAccountId?: string;
  businessId?: string;
  cliBin: string;
}

/**
 * Resolve META_ADS_* variables from the process environment without mutating
 * process.env. Empty-but-set values are ignored unless a credential is required
 * by a command.
 */
export function resolveConfig(env: NodeJS.ProcessEnv = process.env): MetaAdsConfig {
  const cliBin = env["META_ADS_CLI_BIN"]?.trim() || DEFAULT_META_CLI_BIN;
  if (cliBin.includes("\0")) {
    throw new AxiError("META_ADS_CLI_BIN contains an invalid null byte", "VALIDATION_ERROR");
  }
  return {
    accessToken: env["META_ADS_ACCESS_TOKEN"]?.trim() || undefined,
    appSecret: env["META_ADS_APP_SECRET"]?.trim() || undefined,
    appId: env["META_ADS_APP_ID"]?.trim() || undefined,
    adAccountId: env["META_ADS_AD_ACCOUNT_ID"]?.trim() || undefined,
    businessId: env["META_ADS_BUSINESS_ID"]?.trim() || undefined,
    cliBin,
  };
}

/**
 * Build the child process environment for invoking `meta`, mapping each
 * defined META_ADS_* variable onto its unprefixed Meta Ads CLI counterpart.
 *
 * Passing env vars via the child process env object avoids leaking secrets
 * in shell command lines (`ps`) and prevents shell-escaping bugs.
 */
export function buildChildEnv(
  config: MetaAdsConfig,
  baseEnv: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const childEnv: NodeJS.ProcessEnv = { ...baseEnv };
  if (config.accessToken) childEnv["ACCESS_TOKEN"] = config.accessToken;
  if (config.appSecret) childEnv["APP_SECRET"] = config.appSecret;
  if (config.appId) childEnv["APP_ID"] = config.appId;
  if (config.adAccountId) childEnv["AD_ACCOUNT_ID"] = config.adAccountId;
  if (config.businessId) childEnv["BUSINESS_ID"] = config.businessId;
  return childEnv;
}

/**
 * Scrub Meta access tokens, app secrets, and Bearer/token header values from
 * any error message or stdout/stderr fragment before surfacing it.
 */
export function redact(text: string, secrets: Array<string | undefined> = []): string {
  // Common Meta user/system-user token prefix (EAA...)
  let out = text.replace(/\bEAA[A-Za-z0-9_-]{16,}\b/g, "***");
  out = out.replace(/\bBearer\s+([A-Za-z0-9._~+/=-]{16,})\b/gi, "Bearer ***");
  out = out.replace(
    /\b(ACCESS_TOKEN|APP_SECRET|access_token|app_secret|appsecret_proof)['"]?\s*[:=]\s*['"]?([A-Za-z0-9._~+/=-]{6,})/gi,
    "$1=***",
  );
  for (const secret of secrets) {
    if (secret && secret.length >= 4) {
      out = out.split(secret).join("***");
    }
  }
  return out;
}
