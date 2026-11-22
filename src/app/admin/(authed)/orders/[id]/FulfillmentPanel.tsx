"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  Box,
  Camera,
  CheckCircle2,
  ExternalLink,
  FolderOpen,
  Loader2,
  Lock,
  MessageCircle,
  Play,
  Save,
  Tag,
  Trash2,
  Truck,
  Upload,
  UserCheck,
  Video,
} from "lucide-react";
import {
  cancelOrder,
  saveTracking,
  updateFulfillment,
  type ActionResult,
  type FulfillmentTarget,
} from "./actions";

const PACKER_NAMES = ["Alok", "Sandeep", "Dhanlaxmi", "Varsha", "Other"] as const;

function formatPackerDisplay(uploadedBy: string | null | undefined): string | null {
  if (!uploadedBy) return null;
  const trimmed = uploadedBy.trim();
  if (!trimmed || trimmed === "admin@gmail.com" || trimmed === "pack-desk" || trimmed.includes("@")) {
    return null;
  }
  return trimmed;
}

export type PackingVideoItem = {
  id: string;
  orderId: string;
  driveFileId: string;
  driveFolderId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  webViewLink: string;
  uploadedBy: string | null;
  createdAt: string | Date;
};

type Props = {
  orderId: string;
  awbCode: string | null;
  courierName: string | null;
  trackingUrl: string | null;
  /** Forward-only next steps the server computed as valid from current status. */
  nextTargets: FulfillmentTarget[];
  canCancel: boolean;
  initialVideos: PackingVideoItem[];
  customerPhone?: string | null;
  customerName?: string | null;
};

const TARGET_META: Record<
  FulfillmentTarget,
  { label: string; icon: typeof Box }
> = {
  PACKED: { label: "Mark packed", icon: Box },
  SHIPPED: { label: "Mark shipped", icon: Truck },
  DELIVERED: { label: "Mark delivered", icon: CheckCircle2 },
};

type Msg = { kind: "ok" | "err"; text: string } | null;

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatShortTime(d: string | Date): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function buildWhatsAppProofLink(params: {
  phone?: string | null;
  customerName?: string | null;
  orderId: string;
  videoLinks: string[];
  folderLink?: string | null;
}): string {
  const rawDigits = (params.phone || "").replace(/\D/g, "");
  const cleanPhone =
    rawDigits.length === 10
      ? `91${rawDigits}`
      : rawDigits.length >= 11
        ? rawDigits
        : "";
  const name = params.customerName?.trim() || "there";
  const lines = [
    `Hi ${name},`,
    `Here is the warehouse packing & QC proof video recorded for your Pocket RC Cars order *${params.orderId}* showing the product, batteries, charging cable, and all included accessories verified before dispatch:`,
    ...params.videoLinks.map((l, idx) =>
      params.videoLinks.length > 1 ? `Video ${idx + 1}: ${l}` : l,
    ),
  ];
  if (params.folderLink && params.videoLinks.length > 1) {
    lines.push(`Full Google Drive Folder: ${params.folderLink}`);
  }
  const text = encodeURIComponent(lines.join("\n\n"));
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

export default function FulfillmentPanel({
  orderId,
  awbCode,
  courierName,
  trackingUrl,
  nextTargets,
  canCancel,
  initialVideos,
  customerPhone,
  customerName,
}: Props) {
  const router = useRouter();
  const [videos, setVideos] = useState<PackingVideoItem[]>(initialVideos);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadStatusText, setUploadStatusText] = useState<string>("");
  const [videoMsg, setVideoMsg] = useState<Msg>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const initialPackerFromOrder = (() => {
    for (const v of initialVideos) {
      const display = formatPackerDisplay(v.uploadedBy);
      if (display) return display;
    }
    return "";
  })();
  const isInitialPreset = PACKER_NAMES.slice(0, 4).includes(
    initialPackerFromOrder as (typeof PACKER_NAMES)[number],
  );
  const [selectedPacker, setSelectedPacker] = useState<string>(
    initialPackerFromOrder
      ? isInitialPreset
        ? initialPackerFromOrder
        : "Other"
      : "",
  );
  const [customPackerName, setCustomPackerName] = useState<string>(
    initialPackerFromOrder && !isInitialPreset ? initialPackerFromOrder : "",
  );
  const [packerError, setPackerError] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const packerSelectRef = useRef<HTMLSelectElement>(null);
  const customPackerInputRef = useRef<HTMLInputElement>(null);

  const resolvedPackerName =
    selectedPacker === "Other"
      ? customPackerName.trim()
      : selectedPacker.trim();

  const [statusPending, startStatus] = useTransition();
  const [statusMsg, setStatusMsg] = useState<Msg>(null);

  const [awb, setAwb] = useState(awbCode ?? "");
  const [courier, setCourier] = useState(courierName ?? "");
  const [url, setUrl] = useState(trackingUrl ?? "");
  const [trackingPending, startTracking] = useTransition();
  const [trackingMsg, setTrackingMsg] = useState<Msg>(null);

  const [cancelPending, startCancel] = useTransition();
  const [cancelMsg, setCancelMsg] = useState<Msg>(null);

  const hasVideo = videos.length > 0;
  const folderId = videos[0]?.driveFolderId ?? null;
  const folderUrl = folderId
    ? `https://drive.google.com/drive/folders/${folderId}`
    : null;

  const trackingDirty =
    awb !== (awbCode ?? "") ||
    courier !== (courierName ?? "") ||
    url !== (trackingUrl ?? "");

  function apply(setter: (m: Msg) => void, res: ActionResult, ok: string) {
    setter(
      res.ok
        ? { kind: "ok", text: res.message ?? ok }
        : { kind: "err", text: res.error },
    );
  }

  function triggerVideoPicker(mode: "camera" | "file") {
    setVideoMsg(null);
    if (!selectedPacker) {
      setPackerError(true);
      setVideoMsg({
        kind: "err",
        text: "Please select who packed this order (Alok, Sandeep, Dhanlaxmi, Varsha, or Other) before uploading.",
      });
      packerSelectRef.current?.focus();
      return;
    }
    if (selectedPacker === "Other" && !customPackerName.trim()) {
      setPackerError(true);
      setVideoMsg({
        kind: "err",
        text: "Please enter the packer name for 'Other' before uploading.",
      });
      customPackerInputRef.current?.focus();
      return;
    }
    setPackerError(false);
    if (mode === "camera") {
      cameraInputRef.current?.click();
    } else {
      fileInputRef.current?.click();
    }
  }

  async function uploadSingleFile(
    file: File,
    index: number,
    total: number,
    packedBy: string,
  ) {
    setUploadProgress(0);
    setUploadStatusText(
      `Preparing video ${index + 1} of ${total} (${file.name})…`,
    );

    // 1. Initialize Google Drive Resumable Upload session
    const initRes = await fetch(
      `/api/admin/orders/${encodeURIComponent(orderId)}/packing-videos`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "init",
          fileName: file.name,
          mimeType: file.type || "video/mp4",
          sizeBytes: file.size,
          packedBy,
        }),
      },
    );

    const initData = await initRes.json();
    if (!initRes.ok || !initData?.uploadUrl) {
      throw new Error(initData?.error || "Failed to initialize Google Drive upload.");
    }

    const { uploadUrl, folderId: targetFolderId } = initData as {
      uploadUrl: string;
      folderId: string;
    };

    // 2. Try direct browser-to-Google-Drive XHR PUT with live progress bar;
    //    if CORS or network blocks direct PUT, fall back to server proxy PUT.
    setUploadStatusText(
      `Uploading video ${index + 1} of ${total} to Google Drive…`,
    );

    const directResult = await new Promise<{
      ok: boolean;
      driveFileId?: string;
    }>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", uploadUrl, true);
      xhr.setRequestHeader("Content-Type", file.type || "video/mp4");

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const parsed = JSON.parse(xhr.responseText);
            if (parsed?.id) {
              resolve({ ok: true, driveFileId: parsed.id });
              return;
            }
          } catch {
            // Fall through
          }
        }
        resolve({ ok: false });
      };

      xhr.onerror = () => resolve({ ok: false });
      xhr.send(file);
    });

    if (directResult.ok && directResult.driveFileId) {
      setUploadProgress(100);
      setUploadStatusText("Saving Google Drive link to order…");

      const completeRes = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}/packing-videos`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "complete",
            driveFileId: directResult.driveFileId,
            driveFolderId: targetFolderId,
            packedBy,
          }),
        },
      );
      const completeData = await completeRes.json();
      if (!completeRes.ok || !completeData?.video) {
        throw new Error(
          completeData?.error || "Failed to finalize Google Drive video.",
        );
      }
      return completeData.video as PackingVideoItem;
    }

    // Fallback: Server-side streaming proxy PUT
    setUploadStatusText(
      `Uploading video ${index + 1} of ${total} via server…`,
    );
    const proxyUrl = `/api/admin/orders/${encodeURIComponent(orderId)}/packing-videos?uploadUrl=${encodeURIComponent(uploadUrl)}&folderId=${encodeURIComponent(targetFolderId)}&packedBy=${encodeURIComponent(packedBy)}`;
    const proxyRes = await fetch(proxyUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type || "video/mp4" },
      body: file,
    });
    const proxyData = await proxyRes.json();
    if (!proxyRes.ok || !proxyData?.video) {
      throw new Error(proxyData?.error || "Video upload failed.");
    }
    setUploadProgress(100);
    return proxyData.video as PackingVideoItem;
  }

  async function handleFilesSelected(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    if (!resolvedPackerName) {
      setPackerError(true);
      setVideoMsg({
        kind: "err",
        text: "Please select who packed this order before uploading.",
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      return;
    }

    setUploading(true);
    setVideoMsg(null);
    setPackerError(false);

    try {
      const uploaded: PackingVideoItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const saved = await uploadSingleFile(
          files[i],
          i,
          files.length,
          resolvedPackerName,
        );
        uploaded.push(saved);
        setVideos((prev) => [...prev, saved]);
      }
      setVideoMsg({
        kind: "ok",
        text: `Uploaded ${uploaded.length} video${uploaded.length > 1 ? "s" : ""} to Google Drive (Packed by ${resolvedPackerName}).`,
      });
      router.refresh();
    } catch (err) {
      setVideoMsg({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to upload video.",
      });
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setUploadStatusText("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (cameraInputRef.current) cameraInputRef.current.value = "";
    }
  }

  async function handleDeleteVideo(video: PackingVideoItem) {
    if (
      !window.confirm(
        `Delete "${video.fileName}" from this order and Google Drive?`,
      )
    ) {
      return;
    }
    setDeletingId(video.id);
    setVideoMsg(null);
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}/packing-videos?videoId=${encodeURIComponent(video.id)}`,
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Could not delete video.");
      }
      setVideos((prev) => prev.filter((v) => v.id !== video.id));
      setVideoMsg({ kind: "ok", text: "Video deleted." });
      router.refresh();
    } catch (err) {
      setVideoMsg({
        kind: "err",
        text: err instanceof Error ? err.message : "Delete failed.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  function handleAdvance(target: FulfillmentTarget) {
    setStatusMsg(null);
    if (target === "SHIPPED" && !hasVideo) {
      setStatusMsg({
        kind: "err",
        text: "Upload at least 1 packing/QC video above showing all items and accessories before marking shipped.",
      });
      return;
    }
    startStatus(async () => {
      const res = await updateFulfillment(orderId, target);
      apply(setStatusMsg, res, "Updated.");
    });
  }

  function handleSaveTracking() {
    setTrackingMsg(null);
    startTracking(async () => {
      const res = await saveTracking(orderId, awb, courier, url);
      apply(setTrackingMsg, res, "Saved.");
    });
  }

  function handleCancel() {
    if (
      !window.confirm(
        "Cancel this order? Reserved stock + coupon usage will be released. This does NOT refund money — use Refund for that.",
      )
    )
      return;
    setCancelMsg(null);
    startCancel(async () => {
      const res = await cancelOrder(orderId);
      apply(setCancelMsg, res, "Cancelled.");
    });
  }

  return (
    <div className="bg-white rounded-2xl border border-brand-line p-3 sm:p-5 space-y-4 sm:space-y-5">
      <h2 className="font-semibold text-brand-ink">Manage fulfilment</h2>

      {/* ── Packing & QC Video Proof (Google Drive) ── */}
      <div className="rounded-xl border border-brand-line bg-brand-cream/35 p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Video size={15} className="text-brand-red shrink-0" />
            <span className="text-xs font-mono uppercase tracking-widest font-bold text-brand-ink">
              Packing &amp; QC Proof Videos
            </span>
          </div>

          {hasVideo ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-bold">
              <CheckCircle2 size={12} />
              {videos.length} saved in Drive
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5 text-[11px] font-bold">
              <Lock size={11} />
              Required before ship
            </span>
          )}
        </div>

        <p className="text-xs text-brand-ink-soft leading-relaxed">
          Record or upload video(s) showing the product, batteries, charging
          cable, and all accessories during packing &amp; after sealing. You can
          upload multiple videos now or later.
        </p>

        {/* Packer Name Dropdown */}
        <div className="space-y-1.5">
          <label
            htmlFor="packer-name-select"
            className="flex items-center justify-between text-[11px] font-mono uppercase tracking-widest font-semibold text-brand-ink"
          >
            <span className="inline-flex items-center gap-1">
              <UserCheck size={12} className="text-brand-red" />
              Packed by (Staff Name) *
            </span>
            {resolvedPackerName && (
              <span className="text-[10px] font-sans font-semibold text-emerald-700 normal-case tracking-normal">
                ✓ {resolvedPackerName}
              </span>
            )}
          </label>
          <select
            id="packer-name-select"
            ref={packerSelectRef}
            value={selectedPacker}
            disabled={uploading}
            onChange={(e) => {
              setSelectedPacker(e.target.value);
              setPackerError(false);
              setVideoMsg(null);
            }}
            className={`w-full rounded-xl border bg-white px-3 py-2 text-xs sm:text-sm font-medium text-brand-ink focus:outline-none transition-colors cursor-pointer ${
              packerError && !selectedPacker
                ? "border-brand-red ring-2 ring-brand-red/20"
                : "border-brand-line focus:border-brand-ink"
            }`}
          >
            <option value="">-- Select who packed this order --</option>
            {PACKER_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          {selectedPacker === "Other" && (
            <input
              ref={customPackerInputRef}
              type="text"
              value={customPackerName}
              disabled={uploading}
              onChange={(e) => {
                setCustomPackerName(e.target.value.slice(0, 50));
                setPackerError(false);
                setVideoMsg(null);
              }}
              placeholder="Enter packer name…"
              className={`w-full rounded-xl border bg-white px-3 py-2 text-xs sm:text-sm text-brand-ink placeholder:text-brand-ink-soft focus:outline-none transition-colors ${
                packerError && !customPackerName.trim()
                  ? "border-brand-red ring-2 ring-brand-red/20"
                  : "border-brand-line focus:border-brand-ink"
              }`}
            />
          )}
        </div>

        {/* Hidden file inputs: camera capture + multi-file upload */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="video/*"
          capture="environment"
          onChange={(e) => handleFilesSelected(e.target.files)}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          multiple
          onChange={(e) => handleFilesSelected(e.target.files)}
          className="hidden"
        />

        {/* Upload buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => triggerVideoPicker("camera")}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-semibold px-3 py-2.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Camera size={14} />
            Record Video
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => triggerVideoPicker("file")}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-brand-line hover:border-brand-ink text-brand-ink text-xs font-semibold px-3 py-2.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Upload size={14} />
            Upload Video(s)
          </button>
        </div>

        {/* Live upload progress bar */}
        {uploading && (
          <div className="space-y-1.5 rounded-lg bg-white border border-brand-line p-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-brand-ink">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Loader2 size={13} className="animate-spin text-brand-red shrink-0" />
                <span className="truncate">{uploadStatusText}</span>
              </span>
              {uploadProgress > 0 && (
                <span className="font-mono font-bold text-brand-red shrink-0 ml-2">
                  {uploadProgress}%
                </span>
              )}
            </div>
            <div className="h-1.5 w-full rounded-full bg-brand-line overflow-hidden">
              <div
                className="h-full bg-brand-red transition-all duration-200"
                style={{ width: `${Math.max(8, uploadProgress)}%` }}
              />
            </div>
          </div>
        )}

        {videoMsg && (
          <p
            className={`text-xs font-medium ${
              videoMsg.kind === "ok" ? "text-success" : "text-brand-red"
            }`}
          >
            {videoMsg.text}
          </p>
        )}

        {/* Uploaded videos list */}
        {videos.length > 0 && (
          <div className="space-y-2 pt-1">
            <ul className="space-y-2">
              {videos.map((v, idx) => {
                const waSingleHref = buildWhatsAppProofLink({
                  phone: customerPhone,
                  customerName,
                  orderId,
                  videoLinks: [v.webViewLink],
                  folderLink: folderUrl,
                });
                return (
                  <li
                    key={v.id}
                    className="rounded-xl bg-white border border-brand-line p-2.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center justify-center rounded bg-brand-ink text-white font-mono text-[10px] font-bold px-1.5 py-0.5 shrink-0">
                            #{idx + 1}
                          </span>
                          <a
                            href={v.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-brand-ink hover:text-brand-red truncate"
                            title={v.fileName}
                          >
                            {v.fileName}
                          </a>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-brand-ink-soft mt-1">
                          <span>
                            {formatBytes(v.sizeBytes)} · {formatShortTime(v.createdAt)}
                          </span>
                          {formatPackerDisplay(v.uploadedBy) && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-ink/10 text-brand-ink px-2 py-0.5 text-[10px] font-bold">
                              <UserCheck size={10} />
                              Packed by {formatPackerDisplay(v.uploadedBy)}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteVideo(v)}
                        disabled={deletingId === v.id}
                        aria-label={`Delete ${v.fileName}`}
                        className="text-brand-ink-soft hover:text-brand-red p-1 rounded transition-colors disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        {deletingId === v.id ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Trash2 size={13} />
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <a
                        href={v.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-cream hover:bg-brand-line/60 text-brand-ink text-[11px] font-semibold px-2.5 py-1 transition-colors"
                      >
                        <Play size={11} />
                        View in Drive
                        <ExternalLink size={10} />
                      </a>

                      <a
                        href={waSingleHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-whatsapp-green/15 hover:bg-whatsapp-green/25 text-emerald-800 text-[11px] font-semibold px-2.5 py-1 transition-colors"
                      >
                        <MessageCircle size={11} />
                        Send Proof on WhatsApp
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Bottom links: Open Order Drive Folder + Send All Videos on WhatsApp */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {folderUrl && (
                <a
                  href={folderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink-soft hover:text-brand-ink"
                >
                  <FolderOpen size={13} />
                  Open Order Drive Folder
                  <ExternalLink size={11} />
                </a>
              )}

              {videos.length > 1 && (
                <a
                  href={buildWhatsAppProofLink({
                    phone: customerPhone,
                    customerName,
                    orderId,
                    videoLinks: videos.map((v) => v.webViewLink),
                    folderLink: folderUrl,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <MessageCircle size={13} />
                  Share all {videos.length} videos on WhatsApp →
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Advance status */}
      {nextTargets.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-mono uppercase tracking-widest text-brand-ink-soft">
            Advance status
          </p>
          <div className="flex flex-wrap gap-2">
            {nextTargets.map((t) => {
              const Icon = TARGET_META[t].icon;
              const lockedByVideo = t === "SHIPPED" && !hasVideo;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleAdvance(t)}
                  disabled={statusPending}
                  title={
                    lockedByVideo
                      ? "Upload at least 1 packing/QC video before marking shipped"
                      : undefined
                  }
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2.5 sm:py-2 rounded-xl transition-colors disabled:opacity-50 cursor-pointer ${
                    lockedByVideo
                      ? "bg-brand-ink/40 text-white hover:bg-brand-ink/50"
                      : "bg-brand-ink hover:bg-brand-ink-soft text-white"
                  }`}
                >
                  {statusPending ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : lockedByVideo ? (
                    <Lock size={13} />
                  ) : (
                    <Icon size={14} />
                  )}
                  {TARGET_META[t].label}
                </button>
              );
            })}
          </div>
          {nextTargets.includes("SHIPPED") && !hasVideo && (
            <p className="text-[11px] text-amber-800 font-medium">
              🔒 Upload at least 1 packing/QC video above to unlock &ldquo;Mark
              shipped&rdquo;.
            </p>
          )}
          {statusMsg && (
            <p
              className={`text-xs ${statusMsg.kind === "ok" ? "text-success" : "text-brand-red"}`}
            >
              {statusMsg.text}
            </p>
          )}
        </div>
      )}

      {/* Tracking editor */}
      <div className="space-y-2.5 pt-1 border-t border-brand-line">
        <p className="text-xs font-mono uppercase tracking-widest text-brand-ink-soft pt-3 inline-flex items-center gap-1.5">
          <Tag size={12} /> Tracking / AWB
        </p>
        <div className="space-y-2">
          <input
            value={awb}
            onChange={(e) => setAwb(e.target.value.slice(0, 60))}
            placeholder="AWB / tracking number"
            className="w-full rounded-xl border border-brand-line bg-brand-cream/40 px-3 py-2 text-sm text-brand-ink placeholder:text-brand-ink-soft focus:outline-none focus:border-brand-red transition-colors"
          />
          <input
            value={courier}
            onChange={(e) => setCourier(e.target.value.slice(0, 80))}
            placeholder="Courier name (e.g. Delhivery)"
            className="w-full rounded-xl border border-brand-line bg-brand-cream/40 px-3 py-2 text-sm text-brand-ink placeholder:text-brand-ink-soft focus:outline-none focus:border-brand-red transition-colors"
          />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value.slice(0, 500))}
            placeholder="Tracking URL (https://…)"
            className="w-full rounded-xl border border-brand-line bg-brand-cream/40 px-3 py-2 text-sm text-brand-ink placeholder:text-brand-ink-soft focus:outline-none focus:border-brand-red transition-colors"
          />
        </div>
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={handleSaveTracking}
            disabled={!trackingDirty || trackingPending}
            className="inline-flex items-center gap-1.5 bg-brand-ink text-white text-xs font-semibold uppercase tracking-widest px-3 py-2.5 sm:py-2 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {trackingPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            Save tracking
          </button>
        </div>
        {trackingMsg && (
          <p
            className={`text-xs ${trackingMsg.kind === "ok" ? "text-success" : "text-brand-red"}`}
          >
            {trackingMsg.text}
          </p>
        )}
      </div>

      {/* Cancel (danger) */}
      {canCancel && (
        <div className="space-y-2 pt-4 border-t border-brand-line">
          <p className="text-xs text-brand-ink-soft">
            Cancelling releases reserved stock + coupon usage. Money is not
            refunded automatically.
          </p>
          <button
            type="button"
            onClick={handleCancel}
            disabled={cancelPending}
            className="w-full inline-flex items-center justify-center gap-2 border border-brand-red text-brand-red hover:bg-brand-red hover:text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors disabled:opacity-50"
          >
            {cancelPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Ban size={14} />
            )}
            Cancel order
          </button>
          {cancelMsg && (
            <p
              className={`text-xs ${cancelMsg.kind === "ok" ? "text-success" : "text-brand-red"}`}
            >
              {cancelMsg.text}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
