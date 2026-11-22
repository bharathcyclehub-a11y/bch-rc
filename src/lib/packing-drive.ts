/**
 * Google Drive integration for Order Packing & QC Video Proof.
 *
 * Uses BCH's Google OAuth credentials (GOOGLE_OAUTH_CLIENT_ID,
 * GOOGLE_OAUTH_CLIENT_SECRET, GOOGLE_OAUTH_REFRESH_TOKEN) so all uploaded
 * videos live in BCH's own 5 TB Google One Drive under:
 *   PRC Order Packing Videos / <ORDER_ID> / <ORDER_ID>_video_<N>.mp4
 */

const TOKEN_TTL_MS = 50 * 60 * 1000;
let cachedToken: { value: string; expiresAt: number } | null = null;
let cachedRootFolderId: string | null = null;

export async function getPackingDriveAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.value;
  }

  const clientId = (process.env.GOOGLE_OAUTH_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_OAUTH_CLIENT_SECRET || "").trim();
  const refreshToken = (process.env.GOOGLE_OAUTH_REFRESH_TOKEN || "").trim();

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error("Google Drive OAuth credentials are not configured on the server.");
  }

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    }),
  });

  if (!res.ok) {
    throw new Error(`Google Drive sign-in failed (${res.status}). Check GOOGLE_OAUTH_REFRESH_TOKEN.`);
  }

  const data = await res.json();
  const token = data?.access_token;
  if (!token || typeof token !== "string") {
    throw new Error("Google Drive token response missing access_token.");
  }

  cachedToken = { value: token, expiresAt: Date.now() + TOKEN_TTL_MS };
  return token;
}

/**
 * Resolve the root "PRC Order Packing Videos" folder ID in Google Drive.
 */
export async function getRootPackingFolderId(token: string): Promise<string> {
  const configured = (process.env.DRIVE_PACKING_VIDEOS_FOLDER_ID || "").trim();
  if (configured) return configured;
  if (cachedRootFolderId) return cachedRootFolderId;

  const rootName = "PRC Order Packing Videos";
  const q = `mimeType = 'application/vnd.google-apps.folder' and name = '${rootName}' and trashed = false`;
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (searchRes.ok) {
    const searchData = await searchRes.json();
    if (searchData.files?.[0]?.id) {
      cachedRootFolderId = searchData.files[0].id;
      return cachedRootFolderId!;
    }
  }

  const createRes = await fetch("https://www.googleapis.com/drive/v3/files?fields=id", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: rootName,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });

  if (!createRes.ok) {
    throw new Error(`Failed to create root Google Drive folder (${createRes.status}).`);
  }
  const created = await createRes.json();
  cachedRootFolderId = created.id;
  return created.id;
}

/**
 * Ensure the per-order folder `PRC Order Packing Videos / <orderId>` exists
 * and is link-viewable so support can share the folder or video on WhatsApp.
 */
export async function ensureOrderPackingFolder(
  orderId: string,
): Promise<{ folderId: string; folderUrl: string; token: string }> {
  const token = await getPackingDriveAccessToken();
  const rootId = await getRootPackingFolderId(token);

  const safeOrderId = orderId.replace(/['"\\]/g, "");
  const q = `mimeType = 'application/vnd.google-apps.folder' and name = '${safeOrderId}' and '${rootId}' in parents and trashed = false`;
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,webViewLink)`,
    { headers: { Authorization: `Bearer ${token}` } },
  );

  if (searchRes.ok) {
    const data = await searchRes.json();
    const existing = data.files?.[0];
    if (existing?.id) {
      return {
        folderId: existing.id,
        folderUrl:
          existing.webViewLink || `https://drive.google.com/drive/folders/${existing.id}`,
        token,
      };
    }
  }

  const createRes = await fetch(
    "https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: safeOrderId,
        mimeType: "application/vnd.google-apps.folder",
        parents: [rootId],
      }),
    },
  );

  if (!createRes.ok) {
    throw new Error(`Failed to create Drive folder for ${orderId} (${createRes.status}).`);
  }

  const folder = await createRes.json();

  // Grant link-reader permission so WhatsApp proof links work without Google sign-in friction
  await fetch(`https://www.googleapis.com/drive/v3/files/${folder.id}/permissions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ role: "reader", type: "anyone" }),
  }).catch(() => {});

  return {
    folderId: folder.id,
    folderUrl: folder.webViewLink || `https://drive.google.com/drive/folders/${folder.id}`,
    token,
  };
}

/**
 * Initiate a Google Drive Resumable Upload session for a video file.
 * When `origin` is passed, Google Drive enables CORS on the returned session
 * URL so the browser can PUT the file directly to Drive with progress tracking.
 */
export async function initResumableVideoUpload(params: {
  orderId: string;
  fileName: string;
  mimeType: string;
  sizeBytes?: number;
  origin?: string | null;
  packedBy?: string | null;
}): Promise<{
  uploadUrl: string;
  folderId: string;
  folderUrl: string;
  driveFileName: string;
}> {
  const { folderId, folderUrl, token } = await ensureOrderPackingFolder(params.orderId);

  const extMatch = params.fileName.match(/\.[a-zA-Z0-9]{2,5}$/);
  const ext = extMatch ? extMatch[0].toLowerCase() : ".mp4";
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
  const cleanBase = params.fileName
    .replace(/\.[a-zA-Z0-9]{2,5}$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 40);
  const safePacker = (params.packedBy || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 30);
  const driveFileName = `${params.orderId}_${safePacker ? `${safePacker}_` : ""}${stamp}_${cleanBase || "packing"}${ext}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json; charset=UTF-8",
    "X-Upload-Content-Type": params.mimeType || "video/mp4",
  };
  if (params.sizeBytes && params.sizeBytes > 0) {
    headers["X-Upload-Content-Length"] = String(params.sizeBytes);
  }
  if (params.origin) {
    headers["Origin"] = params.origin;
  }

  const initRes = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size,mimeType,webViewLink",
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: driveFileName,
        parents: [folderId],
        mimeType: params.mimeType || "video/mp4",
      }),
    },
  );

  if (!initRes.ok) {
    throw new Error(`Failed to initiate Google Drive video upload (${initRes.status}).`);
  }

  const uploadUrl = initRes.headers.get("Location");
  if (!uploadUrl) {
    throw new Error("Google Drive did not return a resumable upload Location URL.");
  }

  return {
    uploadUrl,
    folderId,
    folderUrl,
    driveFileName,
  };
}

/**
 * Verify a completed Google Drive file upload, make it viewable via link,
 * and return its canonical metadata.
 */
export async function finalizeDriveVideoUpload(driveFileId: string): Promise<{
  driveFileId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  webViewLink: string;
}> {
  const token = await getPackingDriveAccessToken();

  // Ensure anyone with the link can view (for 1-click WhatsApp proof sharing)
  await fetch(`https://www.googleapis.com/drive/v3/files/${driveFileId}/permissions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ role: "reader", type: "anyone" }),
  }).catch(() => {});

  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${driveFileId}?fields=id,name,mimeType,size,webViewLink`,
    { headers: { Authorization: `Bearer ${token}` } },
  );

  if (!metaRes.ok) {
    throw new Error(`Could not verify uploaded file in Google Drive (${metaRes.status}).`);
  }

  const meta = await metaRes.json();
  return {
    driveFileId: meta.id,
    fileName: meta.name || "packing-video.mp4",
    mimeType: meta.mimeType || "video/mp4",
    sizeBytes: Number(meta.size || 0),
    webViewLink:
      meta.webViewLink || `https://drive.google.com/file/d/${meta.id}/view?usp=sharing`,
  };
}

/**
 * Delete a packing video from Google Drive when deleted in Admin.
 */
export async function deleteDriveVideoFile(driveFileId: string): Promise<void> {
  const token = await getPackingDriveAccessToken();
  await fetch(`https://www.googleapis.com/drive/v3/files/${driveFileId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {});
}
