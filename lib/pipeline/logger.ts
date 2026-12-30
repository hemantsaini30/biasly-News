import "server-only";
import { insertLog } from "@/lib/supabase/queries/logs";
import type { Json, LogLevel } from "@/lib/supabase/types";

const CONSOLE = {
  info: console.log,
  warn: console.warn,
  error: console.error,
} as const;

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export function createLogger(scope: "scrape" | "analyze" | "cron") {
  return {
    /** Console only, for the detail of a run. */
    progress(message: string) {
      console.log(`[${scope}] ${message}`);
    },

    /** Console and the `logs` table. Never throws. */
    async record(
      level: LogLevel,
      event: string,
      message: string,
      context: Json = {},
    ) {
      CONSOLE[level](`[${scope}] ${message}`);

      try {
        await insertLog({ level, event, message, context });
      } catch (error) {
        console.error(
          `[${scope}] could not save a log: ${errorMessage(error)}`,
        );
      }
    },
  };
}
