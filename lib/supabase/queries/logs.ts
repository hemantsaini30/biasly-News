import "server-only";
import { queryError } from "@/lib/supabase/errors";
import { getSupabase } from "@/lib/supabase/server";
import type { LogRow, NewLog } from "@/lib/supabase/types";

const RECENT_LOG_LIMIT = 100;

export async function insertLog(log: NewLog): Promise<void> {
  const { error } = await getSupabase().from("logs").insert(log);

  if (error) throw queryError("insertLog", error);
}

export async function getRecentLogs(
  limit = RECENT_LOG_LIMIT,
): Promise<LogRow[]> {
  const { data, error } = await getSupabase()
    .from("logs")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);

  if (error) throw queryError("getRecentLogs", error);
  return data;
}
