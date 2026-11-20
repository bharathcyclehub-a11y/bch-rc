import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { callerDispositions } from "@/db/schema";

const COOKIE = "caller_session";
const sessionValue = () => process.env.CALLER_DESK_TOKEN || "caller-desk-ok";

export async function POST(req: Request) {
  const jar = await cookies();
  const callerSession = jar.get(COOKIE)?.value;
  const adminSession = jar.get("admin_session")?.value;

  const isCallerAuthed = callerSession === sessionValue();
  if (!isCallerAuthed && !adminSession && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { cartId, kind = "order", outcome, phone, customerName, notes } = body;

    if (!cartId) {
      return NextResponse.json({ error: "cartId is required" }, { status: 400 });
    }

    // Toggle off if outcome is empty or 'CLEAR'
    if (!outcome || outcome === "CLEAR") {
      await db
        .delete(callerDispositions)
        .where(eq(callerDispositions.cartId, cartId));
      return NextResponse.json({ ok: true, cartId, outcome: null });
    }

    const normalizedOutcome = String(outcome).toUpperCase();

    await db
      .insert(callerDispositions)
      .values({
        cartId,
        kind,
        outcome: normalizedOutcome,
        phone: phone || null,
        customerName: customerName || null,
        notes: notes || null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: callerDispositions.cartId,
        set: {
          outcome: normalizedOutcome,
          updatedAt: new Date(),
          phone: phone || sql`caller_dispositions.phone`,
          customerName: customerName || sql`caller_dispositions.customer_name`,
          notes: notes !== undefined ? notes : sql`caller_dispositions.notes`,
        },
      });

    return NextResponse.json({ ok: true, cartId, outcome: normalizedOutcome });
  } catch (err: unknown) {
    console.error("Error updating caller disposition:", err);
    const msg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

