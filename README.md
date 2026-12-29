# meta-ads-axi

An [AXI-compliant](https://axi.md/) Node.js CLI wrapper for the official
[Meta Ads CLI](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-cli/ads-cli-overview)
(`meta`).

It provides full exposure to every Meta Ads CLI command group, maps
collision-safe `META_ADS_*` environment variables onto Meta's expected
unprefixed variables for each invocation, enforces `--confirm` on mutations,
and outputs compact token-efficient TOON with `--json` and `--full` escape
hatches.

## Prerequisites

- **Node.js** `>= 20`
- **Meta Ads CLI** (`meta`) installed and available on `PATH` (or point to it with `META_ADS_CLI_BIN`)

## Installation

```sh
npm install -g meta-ads-axi
```

Or run on demand without installing globally:

```sh
npx -y meta-ads-axi@latest --version
```

### Agent Skill

```sh
npx -y skills@latest add brycehamrick/meta-ads-axi --skill meta-ads-axi -g
```

## Configuration (collision-safe `META_ADS_*` env vars)

The official Meta Ads CLI reads unprefixed environment variables such as
`ACCESS_TOKEN` and `APP_ID`, which can collide with other tools. `meta-ads-axi`
reads `META_ADS_*` prefixed variables instead and maps them inline into the
child `meta` process environment without mutating your shell:

| `meta-ads-axi` env var | Mapped to (`meta` CLI) | Purpose |
| --- | --- | --- |
| `META_ADS_ACCESS_TOKEN` | `ACCESS_TOKEN` | Meta Marketing API access token |
| `META_ADS_APP_SECRET` | `APP_SECRET` | Meta app secret |
| `META_ADS_APP_ID` | `APP_ID` | Meta app ID |
| `META_ADS_AD_ACCOUNT_ID` | `AD_ACCOUNT_ID` | Default ad account ID (e.g. `act_123456789012345`) |
| `META_ADS_BUSINESS_ID` | `BUSINESS_ID` | Default Business ID (used by dataset/catalog commands) |
| `META_ADS_CLI_BIN` | _(wrapper only)_ | Optional path override for the `meta` executable (default: `meta`) |

If you store these variables in a local `.env` file, load them into your shell
before invoking `meta-ads-axi`:

```sh
set -a && source .env && set +a
meta-ads-axi adaccount list
```

See [`.env.example`](.env.example) for a template. Never commit real tokens or IDs.

## AXI Conventions

1. **TOON output by default**; pass `--json` for the raw Meta CLI JSON payload.
2. **Minimal default list schemas** (3–4 columns); pass `--full` for all returned fields.
3. **Live home view**: running `meta-ads-axi` with no arguments summarizes the current ad account, campaign status counts, and last 7 days of insights.
4. **Definitive empty states**: prints explicit `0 ... found` markers instead of blank output.
5. **Strict validation & exit codes**: unknown flags fail loud with `VALIDATION_ERROR` (exit `2`); runtime/API errors exit `1`.
6. **Non-interactive mutation gates**: every write command (`create`, `update`, `delete`, `connect`, `disconnect`, `assign-user`) requires `--confirm`, verified locally before invoking `meta`. Once confirmed, destructive commands pass `--force` to `meta` so nothing prompts.
   - Exception: `campaign create|update --execution-options validate_only` performs a dry run without `--confirm`.
7. **Always non-interactive & clean**: invokes `meta` with `--no-color --no-input --output json`.
8. **Token redaction**: scrubs Meta tokens (`EAA...`) and `APP_SECRET` values from errors.
9. **Contextual `help[]`**: every result suggests concrete next-step commands.
10. **Per-command overrides**: pass `--ad-account-id <act_...>` or `--business-id <id>` on any `meta ads` command.

## Complete Command Reference (Meta Ads CLI v1.3.1)

Every `meta ads` and `meta auth` endpoint is wrapped below, plus `raw` for
future CLI additions.

### `auth`
- `meta-ads-axi auth status` — Check authentication status and active `META_ADS_*` env mappings.

### `adaccount`
- `meta-ads-axi adaccount list [--limit <n>]` — List accessible ad accounts.
- `meta-ads-axi adaccount get [account-id]` — Get details for a specific (or configured) ad account.
- `meta-ads-axi adaccount current` — Show the currently configured ad account.

### `campaign`
- `meta-ads-axi campaign list [--limit <n>] [--fields <csv>]` — List campaigns.
- `meta-ads-axi campaign get <campaign-id> [--fields <csv>]` — Get campaign details.
- `meta-ads-axi campaign create --name <name> --objective <obj> [options] --confirm` — Create a campaign (CBO, ABO, or flex budget sharing).
  - Objectives: `OUTCOME_APP_PROMOTION`, `OUTCOME_AWARENESS`, `OUTCOME_ENGAGEMENT`, `OUTCOME_LEADS`, `OUTCOME_SALES`, `OUTCOME_TRAFFIC`.
  - Options: `--status`, `--bid-strategy`, `--buying-type`, `--daily-budget`, `--lifetime-budget`, `--spend-cap`, `--execution-options` (`validate_only` skips `--confirm`), `--adset-budget-sharing` / `--no-adset-budget-sharing`, `--skadnetwork-attribution` / `--no-skadnetwork-attribution`, `--pacing-type`, `--smart-promotion-type`, `--special-ad-categories`, `--start-time`, `--stop-time`, `--fields`.
- `meta-ads-axi campaign update <campaign-id> [options] --confirm` — Update campaign fields (`--name`, `--status`, `--bid-strategy`, `--daily-budget`, `--lifetime-budget`, `--spend-cap`, `--execution-options`, `--adset-budget-sharing` / `--no-adset-budget-sharing`, `--pacing-type`, `--start-time`, `--stop-time`, `--fields`).
- `meta-ads-axi campaign delete <campaign-id> --confirm` — Delete a campaign and its children.

### `adset`
- `meta-ads-axi adset list [campaign-id] [--limit <n>] [--fields <csv>]` — List ad sets in account or campaign.
- `meta-ads-axi adset get <adset-id> [--fields <csv>]` — Get ad set details.
- `meta-ads-axi adset create --campaign-id <id> --name <name> --optimization-goal <goal> --billing-event <evt> [options] --confirm`
  - Supports `--attribution-spec`, `--bid-amount`, `--bid-strategy`, `--daily-budget`, `--lifetime-budget`, `--destination-type`, `--dsa-beneficiary`, `--dsa-payor`, `--end-time`, `--dynamic-creative` / `--no-dynamic-creative`, `--incremental-attribution` / `--no-incremental-attribution`, `--pacing-type`, `--promoted-object`, `--start-time`, `--status`, `--targeting`, `--advantage-audience` / `--no-advantage-audience`, `--custom-event-type`, `--pixel-id`, `--targeting-countries`, `--fields`.
- `meta-ads-axi adset update <adset-id> [options] --confirm` — Update `--bid-amount`, `--daily-budget`, `--end-time`, `--lifetime-budget`, `--name`, `--status`, `--fields`.
- `meta-ads-axi adset delete <adset-id> --confirm` — Delete an ad set and its ads.

### `ad`
- `meta-ads-axi ad list [adset-id] [--limit <n>] [--fields <csv>]` — List ads in account or ad set.
- `meta-ads-axi ad get <ad-id> [--fields <csv>]` — Get ad details.
- `meta-ads-axi ad create --adset-id <id> --name <name> --creative-id <id> [options] --confirm`
  - Options: `--status`, `--conversion-domain`, `--pixel-id`, `--tracking-specs`, `--schedule-start-time`, `--schedule-end-time`, `--fields`.
- `meta-ads-axi ad update <ad-id> [--name <name>] [--status <status>] [--creative-id <id>] [--fields <csv>] --confirm`
- `meta-ads-axi ad delete <ad-id> --confirm`

### `creative`
- `meta-ads-axi creative list [--limit <n>] [--fields <csv>]`
- `meta-ads-axi creative get <creative-id> [--fields <csv>]`
- `meta-ads-axi creative create --name <name> [options] --confirm`
  - Standard: `--image`, `--video`, `--image-hash`, `--video-id`, `--page-id`, `--body`, `--title`, `--link-url`, `--description`, `--call-to-action`, `--instagram-user-id`.
  - DCO (repeatable): `--images`, `--videos`, `--titles`, `--bodies`, `--descriptions`, `--call-to-actions`, `--ad-format`.
  - Existing posts: `--object-story-id`, `--source-instagram-media-id`, `--instagram-permalink-url`.
  - DPA / advanced / compliance: `--product-set-id`, `--url-tags`, `--authorization-category`, `--contextual-multi-ads` / `--no-contextual-multi-ads`, `--status`, `--applink-treatment`, `--object-story-spec`, `--asset-feed-spec`, `--degrees-of-freedom-spec`.
- `meta-ads-axi creative update <creative-id> [options] --confirm`
- `meta-ads-axi creative delete <creative-id> --confirm`

### `insights`
- `meta-ads-axi insights get [options]`
  - Options: `--date-preset`, `--since`, `--until`, `--time-increment`, `--breakdown` (repeatable), `--fields`, `--campaign-id`, `--adset-id`, `--ad-id`, `--sort`, `--limit`.

### `dataset` (Ads Pixels)
- `meta-ads-axi dataset list [--limit <n>] [--business-id <id>]`
- `meta-ads-axi dataset get <pixel-id>`
- `meta-ads-axi dataset create --name <name> [--business-id <id>] --confirm`
- `meta-ads-axi dataset connect <pixel-id> [--ad-account-id <act_...>] [--catalog-id <id>] --confirm`
- `meta-ads-axi dataset disconnect <pixel-id> --ad-account-id <act_...> --confirm`
- `meta-ads-axi dataset assign-user <pixel-id> [--user-id <id>] [--tasks <TASK> ...] --confirm`

### `catalog`
- `meta-ads-axi catalog list [--limit <n>] [--fields <csv>]`
- `meta-ads-axi catalog get <catalog-id> [--fields <csv>]`
- `meta-ads-axi catalog create --name <name> [--vertical <vertical>] [--fields <csv>] --confirm`
- `meta-ads-axi catalog update <catalog-id> [--name <name>] [--fields <csv>] --confirm`
- `meta-ads-axi catalog delete <catalog-id> --confirm`

### `product-feed`
- `meta-ads-axi product-feed list --catalog-id <id> [--limit <n>]`
- `meta-ads-axi product-feed get <feed-id>`
- `meta-ads-axi product-feed create --catalog-id <id> --name <name> [--feed-type <type>] [--default-currency <ISO>] [--country <CC>] [--encoding <enc>] [--file-name <file>] --confirm`
- `meta-ads-axi product-feed update <feed-id> [--name <name>] [--default-currency <ISO>] [--country <CC>] [--encoding <enc>] [--file-name <file>] --confirm`
- `meta-ads-axi product-feed delete <feed-id> --confirm`

### `product-item`
- `meta-ads-axi product-item list --catalog-id <id> [--limit <n>] [--fields <csv>]`
- `meta-ads-axi product-item get <item-id> [--fields <csv>]`
- `meta-ads-axi product-item create --catalog-id <id> --retailer-id <sku> --name <name> --url <url> --image-url <url> --price <minor-units> --currency <ISO> [--availability <avail>] [--brand <brand>] [--category <cat>] [--condition <cond>] [--description <desc>] [--fields <csv>] --confirm`
- `meta-ads-axi product-item update <item-id> [options] --confirm`
- `meta-ads-axi product-item delete <item-id> --confirm`

### `product-set`
- `meta-ads-axi product-set list --catalog-id <id> [--limit <n>] [--fields <csv>]`
- `meta-ads-axi product-set get <set-id> [--fields <csv>]`
- `meta-ads-axi product-set create --catalog-id <id> --name <name> [--filter <json|@file>] [--retailer-id <id>] [--fields <csv>] --confirm`
- `meta-ads-axi product-set update <set-id> [--name <name>] [--filter <json|@file>] [--retailer-id <id>] [--fields <csv>] --confirm`
- `meta-ads-axi product-set delete <set-id> --confirm`

### `guidance`
- `meta-ads-axi guidance list` — List account-level UGP recommendations.

### `page`
- `meta-ads-axi page list [--limit <n>]`
- `meta-ads-axi page get <page-id>`

### `study`
- `meta-ads-axi study list [--fields <csv>] [--limit <n>] [--study-types <csv>] [--study-status <status>] [--name-query <text>] [--objective-types <csv>] [--max-creation-time <dt>] [--min-cooldown-start-time <dt>] [--max-observation-end-time <dt>]`

### `raw`
- `meta-ads-axi raw <meta-args...>` — Forward arbitrary arguments straight to `meta` with `META_ADS_*` env mapping.

## Development

```sh
npm install
npm run typecheck
npm test
npm run skill:check
npm run build
```

## License

MIT © Bryce Hamrick
