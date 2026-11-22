import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { events, orderPackingVideos, orders } from "@/db/schema";
import { getAdminContext } from "@/lib/admin-auth";
import { isPackAuthenticated } from "@/lib/pack-auth";
import {
  deleteDriveVideoFile,
  finalizeDriveVideoUpload,
  initResumableVideoUpload,
} from "@/lib/packing-drive";

export const dynamic = "force-dynamic";

async function authorizeStaffForOrder(orderId: string): Promise<{
  ok: true;
  siteId: string;
  actor: string;
} | { ok: false; status: number; error: string }> {
  const adminCtx = await getAdminContext().catch(() => null);
  const packAuthed = adminCtx ? false : await isPackAuthenticated().catch(() => false);

  if (!adminCtx && !packAuthed) {
    return { ok: false, status: 401, error: "Unauthorized — sign in to Admin first." };
  }

  const [order] = await db
    .select({ id: orders.id, siteId: orders.siteId })
    .from(orders)
    .where(eq(orders.id, orderId));

  if (!order) {
    return { ok: false, status: 404, error: "Order not found." };
  }

  if (adminCtx && !adminCtx.siteIds.includes(order.siteId)) {
    return { ok: false, status: 403, error: "No access to this order's site." };
  }

  return {
    ok: true,
    siteId: order.siteId,
    actor: adminCtx?.email ?? "pack-desk",
  };
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: orderId } = await params;
  const auth = await authorizeStaffForOrder(orderId);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const videos = await db
    .select()
    .from(orderPackingVideos)
    .where(eq(orderPackingVideos.orderId, orderId))
    .orderBy(asc(orderPackingVideos.createdAt));

  return NextResponse.json({ videos });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: orderId } = await params;
  const auth = await authorizeStaffForOrder(orderId);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const action = body?.action;

    if (action === "init") {
      const fileName = String(body.fileName || "packing-video.mp4").slice(0, 140);
      const mimeType = String(body.mimeType || "video/mp4").slice(0, 80);
      const sizeBytes = Number(body.sizeBytes || 0);
      const packedBy = String(body.packedBy || "").trim().slice(0, 60);
      const origin = req.headers.get("origin");

      if (!packedBy) {
        return NextResponse.json(
          { error: "Please select who packed this order before uploading." },
          { status: 400 },
        );
      }

      const session = await initResumableVideoUpload({
        orderId,
        fileName,
        mimeType,
        sizeBytes,
        origin,
        packedBy,
      });

      return NextResponse.json({
        ok: true,
        ...session,
      });
    }

    if (action === "complete") {
      const driveFileId = String(body.driveFileId || "").trim();
      const driveFolderId = String(body.driveFolderId || "").trim();
      const packedBy = String(body.packedBy || "").trim().slice(0, 60);
      if (!driveFileId || !driveFolderId) {
        return NextResponse.json(
          { error: "Missing driveFileId or driveFolderId." },
          { status: 400 },
        );
      }

      const verified = await finalizeDriveVideoUpload(driveFileId);
      const uploaderName = packedBy || auth.actor;

      const [inserted] = await db
        .insert(orderPackingVideos)
        .values({
          orderId,
          driveFileId: verified.driveFileId,
          driveFolderId,
          fileName: verified.fileName,
          mimeType: verified.mimeType,
          sizeBytes: verified.sizeBytes,
          webViewLink: verified.webViewLink,
          uploadedBy: uploaderName,
        })
        .returning();

      await db.insert(events).values({
        siteId: auth.siteId,
        orderId,
        type: "ORDER_PACKING_VIDEO_UPLOADED",
        source: "admin",
        payload: {
          packedBy: uploaderName,
          uploadedBy: uploaderName,
          adminActor: auth.actor,
          driveFileId: verified.driveFileId,
          fileName: verified.fileName,
          sizeBytes: verified.sizeBytes,
          webViewLink: verified.webViewLink,
        },
      });

      revalidatePath(`/admin/orders/${orderId}`);
      return NextResponse.json({ ok: true, video: inserted });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

/**
 * Fallback server-side streaming proxy if a browser cannot directly PUT to
 * googleapis.com due to strict network/CORS policies.
 */
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: orderId } = await params;
  const auth = await authorizeStaffForOrder(orderId);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const url = new URL(req.url);
    const uploadUrl = url.searchParams.get("uploadUrl") || "";
    const folderId = url.searchParams.get("folderId") || "";
    const packedBy = (url.searchParams.get("packedBy") || "").trim().slice(0, 60);
    const mimeType = req.headers.get("content-type") || "video/mp4";

    if (!uploadUrl.startsWith("https://www.googleapis.com/upload/drive/")) {
      return NextResponse.json({ error: "Invalid Google Drive uploadUrl." }, { status: 400 });
    }

    const buf = Buffer.from(await req.arrayBuffer());
    const driveRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(buf.length),
      },
      body: buf,
    });

    if (!driveRes.ok) {
      return NextResponse.json(
        { error: `Google Drive upload failed (${driveRes.status}).` },
        { status: 502 },
      );
    }

    const driveData = await driveRes.json();
    const verified = await finalizeDriveVideoUpload(driveData.id);
    const uploaderName = packedBy || auth.actor;

    const [inserted] = await db
      .insert(orderPackingVideos)
      .values({
        orderId,
        driveFileId: verified.driveFileId,
        driveFolderId: folderId,
        fileName: verified.fileName,
        mimeType: verified.mimeType,
        sizeBytes: verified.sizeBytes,
        webViewLink: verified.webViewLink,
        uploadedBy: uploaderName,
      })
      .returning();

    await db.insert(events).values({
      siteId: auth.siteId,
      orderId,
      type: "ORDER_PACKING_VIDEO_UPLOADED",
      source: "admin",
      payload: {
        packedBy: uploaderName,
        uploadedBy: uploaderName,
        adminActor: auth.actor,
        driveFileId: verified.driveFileId,
        fileName: verified.fileName,
        sizeBytes: verified.sizeBytes,
        webViewLink: verified.webViewLink,
      },
    });

    revalidatePath(`/admin/orders/${orderId}`);
    return NextResponse.json({ ok: true, video: inserted });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Proxy upload failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: orderId } = await params;
  const auth = await authorizeStaffForOrder(orderId);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(req.url);
  const videoId = url.searchParams.get("videoId") || "";
  if (!videoId) {
    return NextResponse.json({ error: "Missing videoId." }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(orderPackingVideos)
    .where(
      and(
        eq(orderPackingVideos.id, videoId),
        eq(orderPackingVideos.orderId, orderId),
      ),
    );

  if (!existing) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  await db
    .delete(orderPackingVideos)
    .where(eq(orderPackingVideos.id, existing.id));

  await deleteDriveVideoFile(existing.driveFileId);

  await db.insert(events).values({
    siteId: auth.siteId,
    orderId,
    type: "ORDER_PACKING_VIDEO_DELETED",
    source: "admin",
    payload: {
      deletedBy: auth.actor,
      fileName: existing.fileName,
      driveFileId: existing.driveFileId,
    },
  });

  revalidatePath(`/admin/orders/${orderId}`);
  return NextResponse.json({ ok: true });
}
