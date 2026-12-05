/**
 * POST & GET /api/admin/amazon/sync
 *
 * Admin API to check Amazon SP-API connectivity and trigger
 * order synchronization on demand.
 */

import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/admin-auth";
import { getAmazonConfig } from "@/lib/amazon/sp-api";
import { syncAmazonOrders } from "@/lib/amazon/order-sync";

export async function GET() {
  const ctx = await getAdminContext();
  if (!ctx) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const config = getAmazonConfig();

  return NextResponse.json({
    configured: config.isConfigured,
    marketplaceId: config.marketplaceId,
    endpoint: config.endpoint,
    hasClientId: Boolean(config.clientId),
    hasClientSecret: Boolean(config.clientSecret),
    hasRefreshToken: Boolean(config.refreshToken),
    message: config.isConfigured
      ? "Amazon SP-API credentials configured and ready."
      : "Amazon SP-API credentials pending (set AMAZON_CLIENT_ID, AMAZON_CLIENT_SECRET, AMAZON_REFRESH_TOKEN in .env.local).",
  });
}

export async function POST(req: Request) {
  const ctx = await getAdminContext();
  if (!ctx) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const config = getAmazonConfig();
  if (!config.isConfigured) {
    return NextResponse.json(
      {
        success: false,
        configured: false,
        message:
          "Amazon SP-API credentials are not yet set in environment variables. Add AMAZON_CLIENT_ID, AMAZON_CLIENT_SECRET, and AMAZON_REFRESH_TOKEN to .env.local once approved by Amazon.",
      },
      { status: 400 }
    );
  }

  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    const days = typeof body?.days === "number" ? body.days : 14;
    const createdAfter = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const result = await syncAmazonOrders({
      createdAfter,
      orderStatuses: body?.orderStatuses || ["Unshipped", "PartiallyShipped", "Shipped"],
    });

    return NextResponse.json({
      success: true,
      configured: true,
      result,
      syncedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Unknown error during Amazon order sync",
      },
      { status: 500 }
    );
  }
}
