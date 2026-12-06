import type { User } from "./domain";

/** Public presentation only: never send the user's credentials/state into the iframe. */
export function landingAccount(user?: User) {
  if (!user?.active || !user.verified) return null;
  const path = {
    BUYER: "/account",
    SELLER: "/seller",
    STAFF: "/staff",
    ADMIN: "/admin",
  }[user.role];
  return { path, label: "Tài khoản của tôi ↗" };
}
