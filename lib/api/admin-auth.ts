import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

const ADMIN_SECRET_HEADER = "x-biasly-admin-secret";

/** Hashing gives `timingSafeEqual` the equal lengths it needs. */
function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

/** For routes that start or change work (`AGENTS.md` 15). */
export function hasAdminSecret(request: Request) {
  const expected = process.env.BIASLY_ADMIN_SECRET;
  const provided = request.headers.get(ADMIN_SECRET_HEADER);
  if (!expected || !provided) return false;

  return timingSafeEqual(digest(expected), digest(provided));
}
