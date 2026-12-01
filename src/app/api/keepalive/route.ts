import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const noCache = { "Cache-Control": "no-store" };

export async function GET(req: NextRequest) {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret) {
        const authorization = req.headers.get("authorization");
        if (authorization !== `Bearer ${cronSecret}`) {
            return NextResponse.json({ ok: false, at: new Date().toISOString() }, { status: 401, headers: noCache });
        }
    }

    if (!isSupabaseConfigured) {
        return NextResponse.json({ ok: false, at: new Date().toISOString() }, { status: 500, headers: noCache });
    }

    // Tiny read that still reaches Postgres. RLS may return zero rows; that is fine.
    const { error } = await supabase
        .from("records")
        .select("id", { count: "exact", head: true })
        .limit(1);

    if (error) {
        console.error("[DutyDocs] Keep-alive query failed:", error.message);
        return NextResponse.json({ ok: false, at: new Date().toISOString() }, { status: 500, headers: noCache });
    }

    return NextResponse.json({ ok: true, at: new Date().toISOString() }, { headers: noCache });
}
