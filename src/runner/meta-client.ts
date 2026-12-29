import { execFile as nodeExecFile } from "node:child_process";
import { promisify } from "node:util";
import { AxiError } from "axi-sdk-js";
import { buildChildEnv, redact, type MetaAdsConfig } from "../lib/env.js";

const execFileAsync = promisify(nodeExecFile);

export interface MetaRunOptions {
  /** Override ad account ID for this call (`meta ads --ad-account-id ...`). */
  adAccountId?: string;
  /** Override business ID for this call (`meta ads --business-id ...`). */
  businessId?: string;
  /** Timeout in milliseconds (default 60s; uploads can take longer). */
  timeoutMs?: number;
  /** Pass raw args straight through without injecting `--output json`. */
  raw?: boolean;
}

export interface MetaClient {
  /** Run `meta ads [--ad-account-id ...] [--business-id ...] <args...>`. */
  ads(args: string[], options?: MetaRunOptions): Promise<unknown>;
  /** Run `meta auth <args...>`. */
  auth(args: string[], options?: MetaRunOptions): Promise<unknown>;
  /** Run `meta <args...>` directly (escape hatch). */
  raw(args: string[], options?: MetaRunOptions): Promise<unknown>;
}

export interface ExecResult {
  stdout: string;
  stderr: string;
}

export type ExecFn = (
  file: string,
  args: string[],
  options: {
    env: NodeJS.ProcessEnv;
    timeout: number;
    maxBuffer: number;
  },
) => Promise<ExecResult>;

const DEFAULT_TIMEOUT_MS = 60_000;
const MAX_BUFFER_BYTES = 16 * 1024 * 1024;

function defaultExec(
  file: string,
  args: string[],
  options: { env: NodeJS.ProcessEnv; timeout: number; maxBuffer: number },
): Promise<ExecResult> {
  return execFileAsync(file, args, options);
}

function classifyError(message: string): { code: string; help: string[] } {
  const lower = message.toLowerCase();
  if (
    lower.includes("oauthexception") ||
    lower.includes("invalid oauth") ||
    lower.includes("access token") ||
    lower.includes("session has expired") ||
    lower.includes("not authenticated") ||
    lower.includes("missing access_token") ||
    lower.includes("unauthorized")
  ) {
    return {
      code: "AUTH_ERROR",
      help: [
        "Set META_ADS_ACCESS_TOKEN (mapped to ACCESS_TOKEN when calling `meta`)",
        "Run `meta-ads-axi auth status` to verify authentication",
      ],
    };
  }
  if (lower.includes("rate limit") || lower.includes("too many calls") || lower.includes("code\": 17")) {
    return {
      code: "RATE_LIMITED",
      help: ["Wait briefly and retry, or reduce --limit / query scope"],
    };
  }
  if (lower.includes("does not exist") || lower.includes("not found") || lower.includes("unsupported get request")) {
    return {
      code: "NOT_FOUND",
      help: ["Verify the object ID and configured META_ADS_AD_ACCOUNT_ID / META_ADS_BUSINESS_ID"],
    };
  }
  if (
    lower.includes("no such option") ||
    lower.includes("missing option") ||
    lower.includes("invalid parameter") ||
    lower.includes("invalid value")
  ) {
    return {
      code: "VALIDATION_ERROR",
      help: ["Run the command with --help to inspect valid flags and values"],
    };
  }
  return {
    code: "RUNTIME_ERROR",
    help: ["Run `meta-ads-axi auth status` to check credentials and CLI connectivity"],
  };
}

function parseJsonOrText(stdout: string): unknown {
  const trimmed = stdout.trim();
  if (!trimmed) return { ok: true };
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return { output: trimmed };
  }
}

export function createMetaClient(
  config: MetaAdsConfig,
  execFn: ExecFn = defaultExec,
): MetaClient {
  const secrets = [config.accessToken, config.appSecret];

  async function invoke(args: string[], options?: MetaRunOptions): Promise<unknown> {
    const childEnv = buildChildEnv(config);
    if (options?.adAccountId) childEnv["AD_ACCOUNT_ID"] = options.adAccountId;
    if (options?.businessId) childEnv["BUSINESS_ID"] = options.businessId;

    const timeout = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const finalArgs = options?.raw
      ? args
      : ["--no-color", "--no-input", "--output", "json", ...args];

    try {
      const { stdout, stderr } = await execFn(config.cliBin, finalArgs, {
        env: childEnv,
        timeout,
        maxBuffer: MAX_BUFFER_BYTES,
      });
      if (!stdout.trim() && stderr.trim()) {
        return { output: redact(stderr.trim(), secrets) };
      }
      return parseJsonOrText(stdout);
    } catch (error) {
      const err = error as {
        code?: string | number;
        stdout?: string;
        stderr?: string;
        message?: string;
        killed?: boolean;
      };
      if (err.code === "ENOENT") {
        throw new AxiError(
          `Meta Ads CLI binary "${config.cliBin}" was not found on PATH`,
          "CONFIG_ERROR",
          [
            "Install the official Meta Ads CLI (`meta`) or set META_ADS_CLI_BIN to its full path",
            "Docs: https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-cli/ads-cli-overview",
          ],
        );
      }
      if (err.killed) {
        throw new AxiError(
          `meta command timed out after ${Math.round(timeout / 1000)}s`,
          "TIMEOUT",
          ["Retry with a smaller --limit or narrower date range"],
        );
      }
      const rawDetail = [err.stderr, err.stdout, err.message]
        .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
        .join("\n")
        .trim();
      const scrubbed = redact(rawDetail || "meta CLI exited with an error", secrets);
      const { code, help } = classifyError(scrubbed);
      throw new AxiError(scrubbed, code, help);
    }
  }

  return {
    ads(args: string[], options?: MetaRunOptions): Promise<unknown> {
      const groupArgs: string[] = ["ads"];
      if (options?.adAccountId) {
        groupArgs.push("--ad-account-id", options.adAccountId);
      }
      if (options?.businessId) {
        groupArgs.push("--business-id", options.businessId);
      }
      groupArgs.push(...args);
      return invoke(groupArgs, options);
    },
    auth(args: string[], options?: MetaRunOptions): Promise<unknown> {
      return invoke(["auth", ...args], options);
    },
    raw(args: string[], options?: MetaRunOptions): Promise<unknown> {
      return invoke(args, options);
    },
  };
}
