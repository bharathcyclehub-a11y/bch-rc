/**
 * Google Drive integration for PRC Manual Order Invoices & Bills.
 *
 * Stores uploaded customer bills, tax invoices, and offline receipts in BCH's
 * Google Drive under:
 *   PRC Manual Order Invoices / <INV_ORDERID_TIMESTAMP_FILENAME>
 *
 * Sets public link-reader permissions so admin operators and accounting staff
 * can view or audit the invoice directly via the Drive webViewLink.
 */

import { getPackingDriveAccessToken } from "./packing-drive";

let cachedInvoiceFolderId: string | null = null;
const INVOICE_FOLDER_NAME = "PRC Manual Order Invoices";

/**
 * Ensures the root "PRC Manual Order Invoices" folder exists in Google Drive.
 */
export async function ensureManualInvoiceFolder(token: string): Promise<string> {
  const configured = (process.env.DRIVE_MANUAL_INVOICES_FOLDER_ID || "").trim();
  if (configured) return configured;
  if (cachedInvoiceFolderId) return cachedInvoiceFolderId;

  // Search for existing folder
  const q = `mimeType = 'application/vnd.google-apps.folder' and name = '${INVOICE_FOLDER_NAME}' and trashed = false`;
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (searchRes.ok) {
    const searchData = await searchRes.json();
    if (searchData.files?.[0]?.id) {
      cachedInvoiceFolderId = searchData.files[0].id;
      return cachedInvoiceFolderId!;
    }
  }

  // Create folder if not found
  const createRes = await fetch("https://www.googleapis.com/drive/v3/files?fields=id,name", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: INVOICE_FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });

  if (!createRes.ok) {
    throw new Error(`Failed to create Google Drive folder '${INVOICE_FOLDER_NAME}' (${createRes.status}).`);
  }

  const created = await createRes.json();
  cachedInvoiceFolderId = created.id;

  // Allow link-reading
  await fetch(`https://www.googleapis.com/drive/v3/files/${created.id}/permissions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ role: "reader", type: "anyone" }),
  }).catch(() => {});

  return created.id;
}

export type DriveInvoiceUploadResult = {
  fileId: string;
  fileName: string;
  webViewLink: string;
  webContentLink?: string;
  sizeBytes: number;
};

/**
 * Uploads an invoice document (PDF or Image) to Google Drive.
 */
export async function uploadInvoiceToDrive(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  orderId?: string | null;
  invoiceNumber?: string | null;
}): Promise<DriveInvoiceUploadResult> {
  const token = await getPackingDriveAccessToken();
  const folderId = await ensureManualInvoiceFolder(token);

  const extMatch = params.fileName.match(/\.[a-zA-Z0-9]{2,5}$/);
  const ext = extMatch ? extMatch[0].toLowerCase() : (params.mimeType.includes("pdf") ? ".pdf" : ".jpg");

  const cleanBase = params.fileName
    .replace(/\.[a-zA-Z0-9]{2,5}$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 30);

  const cleanId = (params.orderId || params.invoiceNumber || "MANUAL")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 24);

  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const driveFileName = `INV_${cleanId}_${stamp}_${cleanBase || "bill"}${ext}`;

  const boundary = "-------PRCManualInvoiceBoundary" + Date.now().toString(16);
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadata = {
    name: driveFileName,
    mimeType: params.mimeType,
    parents: [folderId],
    description: `Manual order invoice uploaded for ${cleanId} on ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
  };

  const multipartRequestBody = Buffer.concat([
    Buffer.from(
      delimiter +
      "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
      JSON.stringify(metadata) +
      delimiter +
      `Content-Type: ${params.mimeType}\r\nContent-Transfer-Encoding: base64\r\n\r\n`
    ),
    Buffer.from(params.buffer.toString("base64")),
    Buffer.from(closeDelimiter),
  ]);

  const uploadRes = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink,size",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body: multipartRequestBody,
    }
  );

  if (!uploadRes.ok) {
    const errorText = await uploadRes.text().catch(() => "");
    throw new Error(`Google Drive invoice upload failed (${uploadRes.status}): ${errorText.slice(0, 200)}`);
  }

  const uploadData = await uploadRes.json();

  // Make the uploaded invoice viewable to anyone with the link
  await fetch(`https://www.googleapis.com/drive/v3/files/${uploadData.id}/permissions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ role: "reader", type: "anyone" }),
  }).catch(() => {});

  const webViewLink = uploadData.webViewLink || `https://drive.google.com/file/d/${uploadData.id}/view`;

  return {
    fileId: uploadData.id,
    fileName: uploadData.name || driveFileName,
    webViewLink,
    webContentLink: uploadData.webContentLink,
    sizeBytes: Number(uploadData.size || params.buffer.length),
  };
}
