/**
 * POST /api/admin/orders/parse-invoice
 *
 * Handles invoice and bill uploads for manual order creation:
 *  1. Authenticates staff via requireAdmin().
 *  2. Uploads the file (PDF or Image) to Google Drive in "PRC Manual Order Invoices".
 *  3. Analyzes the document using Gemini 2.5 Flash Vision OCR.
 *  4. Extracts customer details, line items mapped to the product catalog, totals, and invoice metadata.
 *  5. Generates a PRC order number if none was present on the bill.
 *  6. Returns structured data to pre-fill the manual order form.
 */

import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/admin-auth";
import { uploadInvoiceToDrive } from "@/lib/invoice-drive";
import { parseInvoiceWithAI } from "@/lib/invoice-ocr";
import { generateOrderId } from "@/lib/order-id";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

// 15 MB max file size for PDFs/scans
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const adminCtx = await getAdminContext();
    if (!adminCtx) {
      return NextResponse.json(
        { error: "UNAUTHORIZED", message: "Please sign in to admin first." },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No invoice file provided. Please attach a PDF or image." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 15 MB limit. Please upload a smaller PDF or image." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const fileName = file.name || "invoice.pdf";
    const mimeType = file.type || (fileName.endsWith(".pdf") ? "application/pdf" : "image/jpeg");

    // 1. Upload to Google Drive
    let driveResult;
    try {
      driveResult = await uploadInvoiceToDrive({
        buffer,
        fileName,
        mimeType,
      });
    } catch (driveErr) {
      logError("admin.orders.parse_invoice.drive_upload", driveErr);
      return NextResponse.json(
        {
          error: "Failed to upload invoice to Google Drive.",
          detail: driveErr instanceof Error ? driveErr.message : String(driveErr),
        },
        { status: 502 }
      );
    }

    // 2. Multimodal AI OCR Extraction
    let extracted;
    try {
      extracted = await parseInvoiceWithAI({
        buffer,
        mimeType,
        fileName,
      });
    } catch (ocrErr) {
      logError("admin.orders.parse_invoice.ocr", ocrErr);
      return NextResponse.json(
        {
          error: "Failed to extract invoice details using AI OCR.",
          detail: ocrErr instanceof Error ? ocrErr.message : String(ocrErr),
          drive: driveResult,
        },
        { status: 502 }
      );
    }

    // 3. Resolve PRC Order ID: use extracted if present, else generate fresh PRC-XXXXXXXX
    const allocatedOrderId = extracted.prcOrderId || generateOrderId("PRC");

    return NextResponse.json({
      ok: true,
      orderId: allocatedOrderId,
      extracted,
      drive: driveResult,
    });
  } catch (err) {
    logError("admin.orders.parse_invoice.unhandled", err);
    return NextResponse.json(
      {
        error: "INTERNAL_ERROR",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
