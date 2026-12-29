import { optionalString } from "../lib/args.js";
export const COMMON_FLAGS = {
    json: { type: "boolean" },
    full: { type: "boolean" },
    "ad-account-id": { type: "string" },
    "business-id": { type: "string" },
};
export const LIST_FLAGS = {
    ...COMMON_FLAGS,
    fields: { type: "string" },
    limit: { type: "string", short: "l" },
};
export const CONFIRM_FLAG = {
    confirm: { type: "boolean" },
};
export const OBJECTIVES = [
    "OUTCOME_APP_PROMOTION",
    "OUTCOME_AWARENESS",
    "OUTCOME_ENGAGEMENT",
    "OUTCOME_LEADS",
    "OUTCOME_SALES",
    "OUTCOME_TRAFFIC",
];
export const INITIAL_STATUSES = ["ACTIVE", "PAUSED"];
export const UPDATE_STATUSES = ["ACTIVE", "PAUSED", "ARCHIVED"];
export const BID_STRATEGIES = [
    "COST_CAP",
    "LOWEST_COST_WITHOUT_CAP",
    "LOWEST_COST_WITH_BID_CAP",
    "LOWEST_COST_WITH_MIN_ROAS",
];
export const BUYING_TYPES = ["AUCTION", "RESERVED"];
export const EXECUTION_OPTIONS = [
    "include_recommendations",
    "validate_only",
];
export const CAMPAIGN_PACING_TYPES = ["standard", "no_pacing"];
export const ADSET_PACING_TYPES = ["standard", "no_pacing", "day_parting"];
export const SMART_PROMOTION_TYPES = ["GUIDED_CREATION"];
export const SPECIAL_AD_CATEGORIES = [
    "CREDIT",
    "EMPLOYMENT",
    "FINANCIAL_PRODUCTS_SERVICES",
    "HOUSING",
    "ISSUES_ELECTIONS_POLITICS",
    "NONE",
    "ONLINE_GAMBLING_AND_GAMING",
];
export const BILLING_EVENTS = [
    "APP_INSTALLS",
    "CLICKS",
    "IMPRESSIONS",
    "LINK_CLICKS",
    "PAGE_LIKES",
    "POST_ENGAGEMENT",
    "THRUPLAY",
];
export const OPTIMIZATION_GOALS = [
    "APP_INSTALLS",
    "CONVERSATIONS",
    "EVENT_RESPONSES",
    "IMPRESSIONS",
    "LANDING_PAGE_VIEWS",
    "LEAD_GENERATION",
    "LINK_CLICKS",
    "OFFSITE_CONVERSIONS",
    "PAGE_LIKES",
    "POST_ENGAGEMENT",
    "REACH",
    "THRUPLAY",
    "VALUE",
];
export const DESTINATION_TYPES = [
    "APP",
    "APPLINKS_AUTOMATIC",
    "FACEBOOK",
    "FACEBOOK_LIVE",
    "FACEBOOK_PAGE",
    "IMAGINE",
    "INSTAGRAM_DIRECT",
    "INSTAGRAM_LIVE",
    "INSTAGRAM_PROFILE",
    "INSTAGRAM_PROFILE_AND_FACEBOOK_PAGE",
    "MESSAGING_INSTAGRAM_DIRECT_MESSENGER",
    "MESSAGING_INSTAGRAM_DIRECT_MESSENGER_WHATSAPP",
    "MESSAGING_INSTAGRAM_DIRECT_WHATSAPP",
    "MESSAGING_MESSENGER_WHATSAPP",
    "MESSENGER",
    "ON_AD",
    "ON_EVENT",
    "ON_PAGE",
    "ON_POST",
    "ON_VIDEO",
    "SHOP_AUTOMATIC",
    "WEBSITE",
    "WHATSAPP",
];
export const CUSTOM_EVENT_TYPES = [
    "ADD_PAYMENT_INFO",
    "ADD_TO_CART",
    "ADD_TO_WISHLIST",
    "COMPLETE_REGISTRATION",
    "CONTACT",
    "CONTENT_VIEW",
    "CUSTOMIZE_PRODUCT",
    "DONATE",
    "FIND_LOCATION",
    "INITIATED_CHECKOUT",
    "LEAD",
    "OTHER",
    "PURCHASE",
    "SCHEDULE",
    "SEARCH",
    "START_TRIAL",
    "SUBMIT_APPLICATION",
    "SUBSCRIBE",
];
export const CALL_TO_ACTIONS = [
    "APPLY_NOW",
    "BOOK_TRAVEL",
    "BUY_NOW",
    "CONTACT_US",
    "DOWNLOAD",
    "GET_OFFER",
    "GET_QUOTE",
    "LEARN_MORE",
    "NO_BUTTON",
    "OPEN_LINK",
    "SHOP_NOW",
    "SIGN_UP",
    "SUBSCRIBE",
    "WATCH_MORE",
];
export const AD_FORMATS = [
    "SINGLE_IMAGE",
    "SINGLE_VIDEO",
    "CAROUSEL",
    "AUTOMATIC_FORMAT",
];
export const AUTHORIZATION_CATEGORIES = [
    "NONE",
    "POLITICAL",
    "POLITICAL_WITH_DIGITALLY_CREATED_MEDIA",
];
export const APPLINK_TREATMENTS = [
    "automatic",
    "deeplink_with_appstore_fallback",
    "deeplink_with_web_fallback",
    "web_only",
];
export const DATE_PRESETS = [
    "today",
    "yesterday",
    "last_3d",
    "last_7d",
    "last_14d",
    "last_30d",
    "last_90d",
    "this_month",
    "last_month",
];
export const TIME_INCREMENTS = [
    "daily",
    "weekly",
    "monthly",
    "all_days",
];
export const BREAKDOWNS = [
    "age",
    "gender",
    "country",
    "publisher_platform",
    "device_platform",
    "platform_position",
    "impression_device",
];
export const DATASET_TASKS = ["ADVERTISE", "ANALYZE", "EDIT", "UPLOAD"];
export const CATALOG_VERTICALS = [
    "adoptable_pets",
    "apps_and_software",
    "articles_and_publications",
    "commerce",
    "destinations",
    "flights",
    "generic",
    "home_listings",
    "hotels",
    "local_service_businesses",
    "media_titles",
    "offer_items",
    "offline_commerce",
    "services",
    "transactable_items",
    "vehicles",
];
export const FEED_TYPES = [
    "PRODUCTS",
    "AUTOMOTIVE_MODEL",
    "DESTINATION",
    "FLIGHT",
    "HOME_LISTING",
    "HOTEL",
    "HOTEL_ROOM",
    "LOCAL_INVENTORY",
    "MEDIA_TITLE",
    "OFFER",
    "TRANSACTABLE_ITEMS",
    "VEHICLES",
    "VEHICLE_OFFER",
];
export const FEED_ENCODINGS = [
    "AUTODETECT",
    "UTF8",
    "LATIN1",
    "UTF16BE",
    "UTF16LE",
    "UTF32BE",
    "UTF32LE",
];
export const PRODUCT_AVAILABILITIES = [
    "in stock",
    "out of stock",
    "preorder",
    "available for order",
    "discontinued",
    "pending",
    "mark_as_sold",
];
export const PRODUCT_CONDITIONS = [
    "new",
    "refurbished",
    "used",
    "used_like_new",
    "used_good",
    "used_fair",
    "cpo",
    "open_box_new",
];
export const STUDY_TYPES = [
    "BACKEND_AB_TESTING",
    "CONTINUOUS_LIFT_CONFIG",
    "GEO_LIFT",
    "LIFT",
    "SPLIT_TEST",
    "SPLIT_TEST_V2",
];
export const STUDY_STATUSES = [
    "ALL",
    "PLANNED",
    "ACTIVE",
    "PLANNED_AND_ACTIVE",
    "FINISHED",
    "CANCELED",
    "DRAFT",
    "ON",
];
export const STUDY_OBJECTIVE_TYPES = [
    "SALES",
    "NONSALES",
    "MAE",
    "TELCO",
    "FTL",
    "MAI",
    "PARTNER",
    "BRANDLIFT",
    "BRAND",
    "MPC_CONVERSION",
    "CONVERSIONS",
];
export function runOptionsFromFlags(values, commandPath) {
    const adAccountId = optionalString(values, "ad-account-id", commandPath);
    const businessId = optionalString(values, "business-id", commandPath);
    return {
        ...(adAccountId ? { adAccountId } : {}),
        ...(businessId ? { businessId } : {}),
    };
}
export function pushFlag(args, flag, value) {
    if (value !== undefined) {
        args.push(flag, String(value));
    }
}
export function pushRepeatedFlag(args, flag, values) {
    for (const value of values) {
        args.push(flag, value);
    }
}
export function pushTriState(args, values, positiveFlag, negativeFlag) {
    if (values[positiveFlag] === true)
        args.push(`--${positiveFlag}`);
    else if (values[negativeFlag] === true)
        args.push(`--${negativeFlag}`);
}
