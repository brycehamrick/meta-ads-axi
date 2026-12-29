import { runAxiCli } from "axi-sdk-js";
import type { AxiRenderable } from "./lib/output.js";
import { VERSION } from "./version.js";
import { getCommandContext, type CommandContext } from "./context.js";
import { homeCommand } from "./commands/home.js";
import { authCommand, AUTH_HELP } from "./commands/auth.js";
import { adaccountCommand, ADACCOUNT_HELP } from "./commands/adaccount.js";
import { campaignCommand, CAMPAIGN_HELP } from "./commands/campaign.js";
import { adsetCommand, ADSET_HELP } from "./commands/adset.js";
import { adCommand, AD_HELP } from "./commands/ad.js";
import { creativeCommand, CREATIVE_HELP } from "./commands/creative.js";
import { insightsCommand, INSIGHTS_HELP } from "./commands/insights.js";
import { datasetCommand, DATASET_HELP } from "./commands/dataset.js";
import { catalogCommand, CATALOG_HELP } from "./commands/catalog.js";
import { productFeedCommand, PRODUCT_FEED_HELP } from "./commands/product-feed.js";
import { productItemCommand, PRODUCT_ITEM_HELP } from "./commands/product-item.js";
import { productSetCommand, PRODUCT_SET_HELP } from "./commands/product-set.js";
import { guidanceCommand, GUIDANCE_HELP } from "./commands/guidance.js";
import { pageCommand, PAGE_HELP } from "./commands/page.js";
import { studyCommand, STUDY_HELP } from "./commands/study.js";
import { rawCommand, RAW_HELP } from "./commands/raw.js";

export const DESCRIPTION =
  "AXI-compliant wrapper for the official Meta Ads CLI - manage ad accounts, campaigns, ad sets, ads, creatives, insights, datasets, catalogs, product feeds/items/sets, guidance, pages, and studies with META_ADS_* env mapping";

export const COMMAND_HELP: Record<string, string> = {
  auth: AUTH_HELP,
  adaccount: ADACCOUNT_HELP,
  campaign: CAMPAIGN_HELP,
  adset: ADSET_HELP,
  ad: AD_HELP,
  creative: CREATIVE_HELP,
  insights: INSIGHTS_HELP,
  dataset: DATASET_HELP,
  catalog: CATALOG_HELP,
  "product-feed": PRODUCT_FEED_HELP,
  "product-item": PRODUCT_ITEM_HELP,
  "product-set": PRODUCT_SET_HELP,
  guidance: GUIDANCE_HELP,
  page: PAGE_HELP,
  study: STUDY_HELP,
  raw: RAW_HELP,
};

export const COMMAND_NAMES = Object.keys(COMMAND_HELP);

const TOP_LEVEL_HELP = `meta-ads-axi - ${DESCRIPTION}

commands:
  auth status             check Meta Ads CLI auth status & env mapping
  adaccount ...           list, get, current ad accounts
  campaign ...            list, get, create, update, delete campaigns
  adset ...               list, get, create, update, delete ad sets
  ad ...                  list, get, create, update, delete ads
  creative ...            list, get, create, update, delete ad creatives
  insights get            query ad performance insights & breakdowns
  dataset ...             list, get, create, connect, disconnect, assign-user pixels
  catalog ...             list, get, create, update, delete product catalogs
  product-feed ...        list, get, create, update, delete product feeds
  product-item ...        list, get, create, update, delete product items
  product-set ...         list, get, create, update, delete product sets
  guidance list           list account-level ad recommendations (UGP)
  page ...                list, get Facebook Pages
  study list              list ad studies (experiments / lift studies)
  raw <args...>           direct passthrough escape hatch to \`meta\`

global flags: --help, -v/--version, update (self-update)

auth (collision-safe META_ADS_* env vars mapped inline to Meta's unprefixed vars):
  META_ADS_ACCESS_TOKEN  -> ACCESS_TOKEN
  META_ADS_APP_SECRET    -> APP_SECRET
  META_ADS_APP_ID        -> APP_ID
  META_ADS_AD_ACCOUNT_ID -> AD_ACCOUNT_ID
  META_ADS_BUSINESS_ID   -> BUSINESS_ID

optional: META_ADS_CLI_BIN overrides the \`meta\` binary path.

all mutations require --confirm (except \`campaign create|update --execution-options validate_only\`).

run \`meta-ads-axi <command> --help\` for a command reference.`;

type Command = (args: string[], ctx: CommandContext) => Promise<AxiRenderable>;

function withContext(command: Command): (args: string[]) => Promise<AxiRenderable> {
  return (args: string[]) => command(args, getCommandContext());
}

export async function main(): Promise<void> {
  await runAxiCli({
    description: DESCRIPTION,
    version: VERSION,
    topLevelHelp: TOP_LEVEL_HELP,
    getCommandHelp: (command: string) => COMMAND_HELP[command] ?? null,
    home: withContext(homeCommand),
    commands: {
      auth: withContext(authCommand),
      adaccount: withContext(adaccountCommand),
      campaign: withContext(campaignCommand),
      adset: withContext(adsetCommand),
      ad: withContext(adCommand),
      creative: withContext(creativeCommand),
      insights: withContext(insightsCommand),
      dataset: withContext(datasetCommand),
      catalog: withContext(catalogCommand),
      "product-feed": withContext(productFeedCommand),
      "product-item": withContext(productItemCommand),
      "product-set": withContext(productSetCommand),
      guidance: withContext(guidanceCommand),
      page: withContext(pageCommand),
      study: withContext(studyCommand),
      raw: withContext(rawCommand),
    },
  });
}

// Direct execution (node dist/index.js) instead of the bin wrapper.
if (process.argv[1]?.endsWith("index.js")) {
  await main();
}
