import { resolveConfig, type MetaAdsConfig } from "./lib/env.js";
import { createMetaClient, type MetaClient } from "./runner/meta-client.js";

export interface CommandContext {
  config: MetaAdsConfig;
  client: MetaClient;
}

export function getCommandContext(env: NodeJS.ProcessEnv = process.env): CommandContext {
  const config = resolveConfig(env);
  const client = createMetaClient(config);
  return { config, client };
}
