import { getSupabase } from "@/lib/db";

export async function GET() {
  const sb = getSupabase();
  if (!sb) return Response.json({ ok: true, db: "not configured" });
  const { error } = await sb.from("services").select("id", { count: "exact", head: true });
  if (error) {
    console.error("[health]", error);
    return Response.json(
      {
        ok: false,
        db: "error",
        error: "Supabase is configured but its tables are not reachable. Check the keys and run supabase/schema.sql.",
      },
      { status: 503 },
    );
  }
  return Response.json({ ok: true, db: "connected" });
}
