import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

/** Hashing gives `timingSafeEqual` the equal lengths it needs. */
function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

/**
 * Vercel Cron sends `CRON_SECRET` as a bearer token (`AGENTS.md` 18). Local
 * development skips the check; anywhere else a missing secret refuses everyone.
 */
export function isCronRequest(request: Request) {
  if (process.env.NODE_ENV === "development") return true;

  const secret = process.env.CRON_SECRET;
  const provided = request.headers.get("authorization");
  if (!secret || !provided) return false;

  return timingSafeEqual(digest(`Bearer ${secret}`), digest(provided));
}
