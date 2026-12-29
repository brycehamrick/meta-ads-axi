import { resolveConfig } from "./lib/env.js";
import { createMetaClient } from "./runner/meta-client.js";
export function getCommandContext(env = process.env) {
    const config = resolveConfig(env);
    const client = createMetaClient(config);
    return { config, client };
}
