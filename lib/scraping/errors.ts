import "server-only";

/** A page that could not be fetched. The message is safe to return to the caller. */
export class ScrapeError extends Error {}
