# AGENTS.md

Guidance for AI agents working in this repository.

## What this is

`meta-ads-axi` is an AXI-compliant Node.js CLI wrapper around the official
Meta Ads CLI (`meta`). It maps collision-safe `META_ADS_*` environment
variables onto Meta's expected unprefixed variables for each subprocess call.

## Hard rules

- **Never commit secrets or account-specific IDs.** All credentials come from
  `META_ADS_*` env vars at runtime. Tests must pass with no credentials set.
- **Commit `dist/` with every source change.** Run `npm run build` after
  editing `src/`.
- **Subprocess execution lives in `src/runner/meta-client.ts` only.** Commands
  receive an injected `MetaClient`; tests pass a mock.
- **Pass env vars via `execFile`'s `env` object**, never via shell string
  interpolation.
- **Mutations require `--confirm`**, verified locally before calling
  `ctx.client` (except `campaign create|update --execution-options
  validate_only`).
- **Destructive commands (`delete`, `disconnect`) pass `--force` to `meta`**
  after `--confirm` so execution never prompts interactively.
- **No root `SKILL.md`.** The packaged skill lives strictly at
  `skills/meta-ads-axi/SKILL.md` and is validated by `npm run skill:check`.

## Commands

```sh
npm run build
npm run typecheck
npm test
npm run skill:check
```
