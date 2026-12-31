export const SITE_NAME = "DigiClip";
export const COMPANY_NAME = "DIGIVIGEE";
export const COMPANY_FORMER_NAME = "DIGIVIGEE";
export const COMPANY_LEGAL_EMAIL = "legal@digivigee.com";
export const SUPPORT_EMAIL = "support@digivigee.com";
export const PRIVACY_EMAIL = "privacy@digivigee.com";
export const DMCA_EMAIL = "dmca@digivigee.com";
export const COMPANY_REGISTRATION_NUMBER = "";
export const COMPANY_REGISTERED_ADDRESS = "";
export const COMPANY_PHONE = "";
export const DEFAULT_SITE_URL = "https://clip.digivigee.com";
export const HOSTED_APP_URL = DEFAULT_SITE_URL;
export const GITHUB_URL = "";
export const SOURCE_LICENSE_URL = "";
export const DISCORD_COMMUNITY_URL = "";
export const HOSTED_MCP_URL = "";

export function getMcpUrl() {
  return "";
}
export const APP_STORE_ID = "";
export const APP_STORE_URL = "";
export const PRODUCT_HUNT_URL = "";
export const PRODUCT_HUNT_BADGE_URL = "";

export function appStoreRedeemUrl(_code: string) {
  return "";
}

export function getSiteUrl() {
  try {
    return new URL(process.env.NEXT_PUBLIC_APP_URL || DEFAULT_SITE_URL).origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}
