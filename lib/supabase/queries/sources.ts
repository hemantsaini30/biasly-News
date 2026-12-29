import "server-only";
import { queryError } from "@/lib/supabase/errors";
import { getSupabase } from "@/lib/supabase/server";
import type { SourceRow } from "@/lib/supabase/types";

export async function getSources(): Promise<SourceRow[]> {
  const { data, error } = await getSupabase()
    .from("sources")
    .select("*")
    .order("name");

  if (error) throw queryError("getSources", error);
  return data;
}

/** The only sources scraping and scheduling may use. */
export async function getActiveSources(): Promise<SourceRow[]> {
  const { data, error } = await getSupabase()
    .from("sources")
    .select("*")
    .eq("is_active", true)
    .order("name");

  if (error) throw queryError("getActiveSources", error);
  return data;
}
