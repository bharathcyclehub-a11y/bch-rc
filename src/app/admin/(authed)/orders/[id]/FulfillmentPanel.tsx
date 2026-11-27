"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Camera,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FolderOpen,
  Loader2,
  Lock,
  MessageCircle,
  Play,
  Trash2,
  Truck,
  Upload,
  UserCheck,
  Video,
} from "lucide-react";
import {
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
  /** Forward-only next steps the server computed as valid from current status. */
  nextTargets: FulfillmentTarget[];
  initialVideos: PackingVideoItem[];
  customerPhone?: string | null;
  customerName?: string | null;
  shipAction?: ReactNode;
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
  nextTargets,
  initialVideos,
  customerPhone,
  customerName,
  shipAction,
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

  const hasVideo = videos.length > 0;
  const latestPacker = (() => {
    for (let i = videos.length - 1; i >= 0; i--) {
      const p = formatPackerDisplay(videos[i].uploadedBy);
      if (p) return p;
    }
    return null;
  })();
  const folderId = videos[0]?.driveFolderId ?? null;
  const folderUrl = folderId
    ? `https://drive.google.com/drive/folders/${folderId}`
    : null;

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
        text: "Upload at least 1 packing/QC video showing all items and accessories before marking shipped.",
      });
      return;
    }
    startStatus(async () => {
      const res = await updateFulfillment(orderId, target);
      apply(setStatusMsg, res, "Updated.");
    });
  }

  const primaryTarget = nextTargets[0];
  const secondaryTargets = nextTargets.slice(1);

  return (
    <section className="rounded-xl border border-admin-line bg-white p-4 sm:p-5 space-y-3.5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[15px] font-semibold leading-5 text-brand-ink">
            Fulfilment &amp; QC Packing Proof
          </h2>

          {hasVideo ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-tone-pos-bg border border-emerald-200/80 text-tone-pos px-2.5 py-0.5 text-[11px] font-semibold">
              <Video size={12} aria-hidden />
              {videos.length} QC video{videos.length === 1 ? "" : "s"} saved
              {latestPacker ? ` · Packed by ${latestPacker}` : ""}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-tone-warn-bg border border-amber-200/80 text-tone-warn px-2.5 py-0.5 text-[11px] font-semibold">
              <Lock size={11} aria-hidden />
              QC video required before ship
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {shipAction}
          {primaryTarget && (() => {
            const Icon = TARGET_META[primaryTarget].icon;
            const lockedByVideo = primaryTarget === "SHIPPED" && !hasVideo;
            return (
              <button
                type="button"
                onClick={() => handleAdvance(primaryTarget)}
                disabled={statusPending}
                title={
                  lockedByVideo
                    ? "Upload at least 1 packing/QC video before marking shipped"
                    : undefined
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer ${
                  lockedByVideo
                    ? "bg-brand-ink/45 text-white hover:bg-brand-ink/55"
                    : "bg-brand-red hover:bg-brand-red-hover text-white"
                }`}
              >
                {statusPending ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : lockedByVideo ? (
                  <Lock size={12} />
                ) : (
                  <Icon size={13} />
                )}
                {TARGET_META[primaryTarget].label}
              </button>
            );
          })()}
        </div>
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

      {/* Compact Horizontal QC Proof Controls */}
      <div className="rounded-xl bg-admin-subtle/75 border border-admin-line p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg bg-white border px-2.5 py-1.5 text-xs ${
                packerError && !selectedPacker
                  ? "border-brand-red ring-2 ring-brand-red/20"
                  : "border-admin-line"
              }`}
            >
              <label
                htmlFor="packer-name-select"
                className="inline-flex items-center gap-1 text-admin-muted font-medium shrink-0"
              >
                <UserCheck size={12} className="text-brand-red" aria-hidden />
                Packer:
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
                className="bg-transparent font-semibold text-brand-ink focus:outline-none cursor-pointer pr-1"
              >
                <option value="">Select staff…</option>
                {PACKER_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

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
                className={`rounded-lg border bg-white px-2.5 py-1.5 text-xs text-brand-ink placeholder:text-admin-muted focus:outline-none ${
                  packerError && !customPackerName.trim()
                    ? "border-brand-red ring-2 ring-brand-red/20"
                    : "border-admin-line focus:border-brand-ink"
                }`}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => triggerVideoPicker("camera")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-admin-line hover:border-brand-ink text-brand-ink text-xs font-semibold px-3 py-1.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Camera size={13} className="text-brand-red" aria-hidden />
              Record Video
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={() => triggerVideoPicker("file")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-admin-line hover:border-brand-ink text-brand-ink text-xs font-semibold px-3 py-1.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Upload size={13} className="text-admin-muted" aria-hidden />
              Upload Video(s)
            </button>
          </div>
        </div>

        {!hasVideo && !uploading && (
          <p className="text-[11px] text-admin-muted">
            Record or upload packing video(s) showing the product, batteries, charging cable, and accessories before dispatch.
          </p>
        )}

        {uploading && (
          <div className="space-y-1.5 rounded-lg bg-white border border-admin-line p-2.5">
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
            <div className="h-1.5 w-full rounded-full bg-admin-line overflow-hidden">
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
              videoMsg.kind === "ok" ? "text-tone-pos" : "text-tone-neg"
            }`}
          >
            {videoMsg.text}
          </p>
        )}
        {statusMsg && (
          <p
            className={`text-xs font-medium ${
              statusMsg.kind === "ok" ? "text-tone-pos" : "text-tone-neg"
            }`}
          >
            {statusMsg.text}
          </p>
        )}
      </div>

      {/* Compact Single-Line Video Chips */}
      {videos.length > 0 && (
        <div className="space-y-2">
          <ul className="space-y-2">
            {videos.map((v, idx) => {
              const waSingleHref = buildWhatsAppProofLink({
                phone: customerPhone,
                customerName,
                orderId,
                videoLinks: [v.webViewLink],
                folderLink: folderUrl,
              });
              const packerLabel = formatPackerDisplay(v.uploadedBy);
              return (
                <li
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-admin-subtle/55 border border-admin-line px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center rounded bg-brand-ink text-white font-mono text-[10px] font-bold px-1.5 py-0.5 shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <a
                        href={v.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-xs font-mono font-medium text-brand-ink hover:text-brand-red truncate max-w-[230px] sm:max-w-[340px]"
                        title={v.fileName}
                      >
                        {v.fileName}
                      </a>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-admin-muted">
                        <span className="font-mono">
                          {formatBytes(v.sizeBytes)} · {formatShortTime(v.createdAt)}
                        </span>
                        {packerLabel && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-white border border-admin-line px-1.5 py-0.5 text-[10px] font-medium text-brand-ink">
                            {packerLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={v.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-white border border-admin-line hover:border-brand-ink text-brand-ink text-[11px] font-medium px-2.5 py-1 transition-colors"
                    >
                      <Play size={10} aria-hidden />
                      View
                    </a>
                    <a
                      href={waSingleHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-tone-pos-bg border border-emerald-200/80 hover:opacity-90 text-tone-pos text-[11px] font-semibold px-2.5 py-1 transition-opacity"
                    >
                      <MessageCircle size={11} aria-hidden />
                      WhatsApp Proof
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteVideo(v)}
                      disabled={deletingId === v.id}
                      aria-label={`Delete ${v.fileName}`}
                      className="text-admin-muted hover:text-tone-neg p-1 rounded transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      {deletingId === v.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {(folderUrl || videos.length > 1) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              {folderUrl && (
                <a
                  href={folderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-admin-muted hover:text-brand-ink"
                >
                  <FolderOpen size={12} aria-hidden />
                  Open Order Drive Folder
                  <ExternalLink size={10} aria-hidden />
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
                  className="inline-flex items-center gap-1 text-xs font-semibold text-tone-pos hover:underline"
                >
                  <MessageCircle size={12} aria-hidden />
                  Share all {videos.length} videos on WhatsApp →
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Optional secondary jump-ahead status controls when >1 forward steps exist */}
      {secondaryTargets.length > 0 && (
        <details className="group pt-0.5">
          <summary className="inline-flex items-center gap-1 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-xs font-medium text-admin-muted hover:text-brand-ink select-none">
            <ChevronRight
              size={13}
              aria-hidden
              className="shrink-0 transition-transform duration-150 group-open:rotate-90"
            />
            <span>Other status actions</span>
          </summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {secondaryTargets.map((t) => {
              const Icon = TARGET_META[t].icon;
              const lockedByVideo = t === "SHIPPED" && !hasVideo;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleAdvance(t)}
                  disabled={statusPending}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-admin-line bg-admin-subtle/60 hover:bg-admin-subtle px-2.5 py-1.5 text-xs font-medium text-brand-ink disabled:opacity-50 cursor-pointer"
                >
                  {lockedByVideo ? <Lock size={12} /> : <Icon size={12} />}
                  {TARGET_META[t].label}
                </button>
              );
            })}
          </div>
        </details>
      )}
    </section>
  );
}
