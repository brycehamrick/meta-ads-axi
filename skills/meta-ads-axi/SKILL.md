---
name: meta-ads-axi
description: "Use meta-ads-axi for Meta Ads tasks - managing ad accounts, campaigns, ad sets, ads, creatives, insights, datasets (pixels), catalogs, product feeds, product items, product sets, guidance, pages, and studies via the official Meta Ads CLI - instead of calling meta or the Graph API directly."
---

# meta-ads-axi

Agent-ergonomic AXI wrapper over the official Meta Ads CLI (`meta`). Maps
collision-safe `META_ADS_*` environment variables inline to Meta's expected
unprefixed variables for each subprocess invocation, enforces `--confirm` on
mutations, and emits token-efficient TOON output with `help[]` next steps.

## When to use

- Check auth & env mapping → `meta-ads-axi auth status`
- Inspect ad accounts → `meta-ads-axi adaccount list`, `meta-ads-axi adaccount current`, `meta-ads-axi adaccount get [act_...]`
- Manage campaigns → `meta-ads-axi campaign list|get|create|update|delete` (`--execution-options validate_only` validates without `--confirm`)
- Manage ad sets → `meta-ads-axi adset list [campaign-id]`, `meta-ads-axi adset get|create|update|delete`
- Manage ads → `meta-ads-axi ad list [adset-id]`, `meta-ads-axi ad get|create|update|delete`
- Manage creatives → `meta-ads-axi creative list|get|create|update|delete` (standard, DCO, existing post, DPA, raw JSON specs)
- Query performance → `meta-ads-axi insights get --date-preset last_7d --time-increment daily`
- Manage datasets (pixels) → `meta-ads-axi dataset list|get|create|connect|disconnect|assign-user`
- Manage catalogs → `meta-ads-axi catalog list|get|create|update|delete`
- Manage product feeds → `meta-ads-axi product-feed list|get|create|update|delete`
- Manage product items → `meta-ads-axi product-item list|get|create|update|delete`
- Manage product sets → `meta-ads-axi product-set list|get|create|update|delete`
- Account recommendations → `meta-ads-axi guidance list`
- List Facebook Pages → `meta-ads-axi page list`, `meta-ads-axi page get <page-id>`
- List ad studies / lift tests → `meta-ads-axi study list`
- Unwrapped future CLI commands → `meta-ads-axi raw <meta-args...>`

## Auth

Export collision-safe prefixed variables (never commit real values):

- `META_ADS_ACCESS_TOKEN` → mapped to `ACCESS_TOKEN`
- `META_ADS_APP_SECRET` → mapped to `APP_SECRET`
- `META_ADS_APP_ID` → mapped to `APP_ID`
- `META_ADS_AD_ACCOUNT_ID` → mapped to `AD_ACCOUNT_ID`
- `META_ADS_BUSINESS_ID` → mapped to `BUSINESS_ID`

Optional: `META_ADS_CLI_BIN` overrides the `meta` executable path.

Load from a local `.env` file in your shell with:
`set -a && source .env && set +a`

Requires the official Meta Ads CLI (`meta`) installed on `PATH`.

## Invocation

Installed globally: `meta-ads-axi <command>`.
On demand: `npx -y meta-ads-axi@latest <command>`.
Install skill: `npx -y skills@latest add brycehamrick/meta-ads-axi --skill meta-ads-axi -g`.

## Conventions

- Default output is compact TOON; pass `--json` for raw Meta CLI JSON output.
- List views show 3-4 default columns; pass `--full` for complete rows.
- Empty results print explicit `0 ...` markers, never blank output.
- All mutations require `--confirm` (checked locally before calling `meta`).
  Delete and disconnect commands pass `--force` to `meta` after `--confirm`
  so execution never blocks on interactive prompts.
- Exit codes: 0 success, 2 validation/usage/missing `--confirm`, 1 runtime error.
- Override account or business scope per call with `--ad-account-id` / `--business-id`.
- Errors scrub access tokens and app secrets before printing.
