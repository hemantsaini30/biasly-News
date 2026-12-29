import type { PostgrestError } from "@supabase/supabase-js";

const UNIQUE_VIOLATION = "23505";

export function isDuplicate(error: PostgrestError) {
  return error.code === UNIQUE_VIOLATION;
}

export function queryError(operation: string, error: PostgrestError) {
  return new Error(`${operation} failed: ${error.message}`, { cause: error });
}
