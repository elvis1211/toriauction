/**
 * Application-wide Warm Washi theme boundary for TORII.
 *
 * All application workspaces use the unified Warm Washi visual system:
 *   - Buyer Marketplace, Product Detail, Cart, Checkout, VNPay Return, Orders, Wallet
 *   - Auction Marketplace & Auction Detail
 *   - Seller Center, Inventory, Consignments, Orders, Finance, Onboarding & Profile
 *   - Staff Hub & all 5 permission groups (REVIEW, AUCTION, OPERATIONS, SUPPORT, FINANCE)
 *   - Admin Workspace & Policy Workspace
 *   - Auth Portals, Registration, OTP Verification, Account Profile & Notifications
 *   - Public Information pages (About, Help, Policies, Terms, Auction Rules, Demo) & 404/403 states
 *
 * Strictly EXCLUDED (preserve original cinematic dark Landing Page isolation):
 *   - / (LandingEntrance + KageLanding 3D entrance)
 *   - /landing-fallback (FallbackLanding)
 *   - /kage-reference (KageReference source audit view)
 */

const EXCLUDED_LANDING_PATHS = new Set([
  "/",
  "/landing-fallback",
  "/kage-reference",
]);

export function normalizePathname(pathname: string): string {
  if (!pathname) return "/";
  const clean = pathname.split(/[?#]/)[0] || "/";
  return clean.length > 1 && clean.endsWith("/") ? clean.slice(0, -1) : clean;
}

export function isWashiRoute(pathname: string): boolean {
  const path = normalizePathname(pathname);
  return !EXCLUDED_LANDING_PATHS.has(path);
}

export function getWashiThemeAttribute(pathname: string): "washi" | undefined {
  return isWashiRoute(pathname) ? "washi" : undefined;
}
