"use client";

import { useMemo, useState, useTransition, useRef } from "react";
import {
  Check,
  Copy,
  Loader2,
  AlertCircle,
  ExternalLink,
  Plus,
  Minus,
  UploadCloud,
  FileCheck2,
  Trash2,
  Sparkles,
  CreditCard,
  Store,
  RefreshCw,
  FileText,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { formatINR } from "@/lib/utils";

export type SkuOption = {
  id: string;
  name: string;
  retailINR: number;
  heroImage: string;
  colors?: { name: string; slug: string; stock: number }[];
};

type CreateOrderResponse = {
  ok: true;
  orderId: string;
  paymentMode: "PAYMENT_LINK" | "ALREADY_PAID";
  paymentLink?: string;
  paymentLinkId?: string;
  isPaid?: boolean;
  total: number;
  invoiceUrl?: string | null;
  customer: { name: string; phone: string; email: string | null };
};

type FormLineItem = {
  id: string;
  skuId: string;
  variantSlug: string | null;
  qty: number;
  unitPriceInr: number;
};

export function CreateOrderForm({ products }: { products: SkuOption[] }) {
  // ── Mode: "upload" (default) or "manual" ─────────────────────
  const [entryMode, setEntryMode] = useState<"upload" | "manual">("upload");
  const [hasExtracted, setHasExtracted] = useState(false);

  // ── Invoice Upload & OCR State ──────────────────────────────
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingInvoice, setUploadingInvoice] = useState(false);
  const [invoiceStatus, setInvoiceStatus] = useState<string | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [driveInfo, setDriveInfo] = useState<{
    fileId: string;
    fileName: string;
    webViewLink: string;
  } | null>(null);

  // ── Order Identification & Payment ──────────────────────────
  const [orderId, setOrderId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [paymentMode, setPaymentMode] = useState<"ALREADY_PAID" | "PAYMENT_LINK">("ALREADY_PAID");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CARD" | "NETBANKING" | "WALLET" | "COD">("UPI");

  // ── Customer State ──────────────────────────────────────────
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");

  // ── Items State ─────────────────────────────────────────────
  const [items, setItems] = useState<FormLineItem[]>([
    {
      id: "item-1",
      skuId: products[0]?.id ?? "",
      variantSlug: products[0]?.colors?.[0]?.slug ?? null,
      qty: 1,
      unitPriceInr: products[0]?.retailINR ?? 0,
    },
  ]);

  // ── Pricing & Notes ─────────────────────────────────────────
  const [shippingInr, setShippingInr] = useState(0);
  const [discountInr, setDiscountInr] = useState(0);
  const [notes, setNotes] = useState("");

  const [pending, startTransition] = useTransition();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<CreateOrderResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [showEditFields, setShowEditFields] = useState(false);

  // ── Derived Totals ──────────────────────────────────────────
  const subtotal = useMemo(() => {
    return items.reduce((acc, it) => acc + it.unitPriceInr * it.qty, 0);
  }, [items]);

  const grossTotal = subtotal + shippingInr;
  const netTotal = Math.max(0, grossTotal - discountInr);

  // ── Handle Invoice Upload & Auto-Fill ────────────────────────
  async function handleInvoiceFileSelect(file: File) {
    if (!file) return;
    setUploadingInvoice(true);
    setInvoiceStatus("Uploading bill to Google Drive storage…");
    setOcrError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      setInvoiceStatus("Saving file to Google Drive & analyzing with AI OCR…");
      const res = await fetch("/api/admin/orders/parse-invoice", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.detail || "Failed to process invoice.");
      }

      if (data.drive) {
        setDriveInfo(data.drive);
      }

      if (data.orderId) {
        setOrderId(data.orderId);
      }

      const extracted = data.extracted;
      if (extracted) {
        if (extracted.invoiceNumber) {
          setInvoiceNumber(extracted.invoiceNumber);
        }

        // Customer
        if (extracted.customer) {
          if (extracted.customer.fullName) setFullName(extracted.customer.fullName);
          if (extracted.customer.phone) setPhone(extracted.customer.phone);
          if (extracted.customer.email) setEmail(extracted.customer.email);
          if (extracted.customer.line1) setLine1(extracted.customer.line1);
          if (extracted.customer.line2) setLine2(extracted.customer.line2);
          if (extracted.customer.city) setCity(extracted.customer.city);
          if (extracted.customer.state) setState(extracted.customer.state);
          if (extracted.customer.pincode) setPincode(extracted.customer.pincode);
        }

        // Items
        if (Array.isArray(extracted.items) && extracted.items.length > 0) {
          const mappedItems: FormLineItem[] = extracted.items.map((it: any, idx: number) => {
            const matchedSku = products.find((p) => p.id === it.matchedSkuId) || products[0];
            const variantSlug = it.variantSlug && matchedSku.colors?.some((c) => c.slug === it.variantSlug)
              ? it.variantSlug
              : (matchedSku.colors?.[0]?.slug ?? null);

            return {
              id: `item-${Date.now()}-${idx}`,
              skuId: matchedSku.id,
              variantSlug,
              qty: Math.max(1, Number(it.qty) || 1),
              unitPriceInr: Number(it.unitPriceInr) || matchedSku.retailINR,
            };
          });
          setItems(mappedItems);
        }

        // Pricing
        if (typeof extracted.shippingInr === "number") setShippingInr(extracted.shippingInr);
        if (typeof extracted.discountInr === "number") setDiscountInr(extracted.discountInr);

        // Payment status & method
        if (extracted.isPaid) setPaymentMode("ALREADY_PAID");
        if (extracted.paymentMethod) setPaymentMethod(extracted.paymentMethod);

        // Notes
        const noteItems: string[] = [];
        if (extracted.notes) noteItems.push(extracted.notes);
        if (extracted.rawSummary) noteItems.push(extracted.rawSummary);
        if (noteItems.length) setNotes(noteItems.join(" • "));
      }

      setHasExtracted(true);
      setInvoiceStatus(null);
    } catch (err) {
      setOcrError(err instanceof Error ? err.message : String(err));
    } finally {
      setUploadingInvoice(false);
    }
  }

  // ── Line Items Manipulations ────────────────────────────────
  function updateItem(index: number, patch: Partial<FormLineItem>) {
    setItems((prev) => {
      const next = [...prev];
      const current = next[index];
      if (!current) return prev;

      let updated = { ...current, ...patch };
      if (patch.skuId && patch.skuId !== current.skuId) {
        const nextSku = products.find((p) => p.id === patch.skuId);
        updated.variantSlug = nextSku?.colors?.[0]?.slug ?? null;
        updated.unitPriceInr = nextSku?.retailINR ?? current.unitPriceInr;
      }

      next[index] = updated;
      return next;
    });
  }

  function addItem() {
    const firstSku = products[0];
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        skuId: firstSku?.id ?? "",
        variantSlug: firstSku?.colors?.[0]?.slug ?? null,
        qty: 1,
        unitPriceInr: firstSku?.retailINR ?? 0,
      },
    ]);
  }

  function removeItem(index: number) {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  // ── Form Submission ─────────────────────────────────────────
  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setCopied(false);

    if (!phone || phone.length !== 10) {
      setSubmitError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (!pincode || pincode.length !== 6) {
      setSubmitError("Please enter a valid 6-digit postal pincode.");
      return;
    }

    startTransition(async () => {
      try {
        const payload = {
          siteId: "prc",
          orderId: orderId.trim() || undefined,
          invoiceNumber: invoiceNumber.trim() || undefined,
          invoiceUrl: driveInfo?.webViewLink || undefined,
          paymentMode,
          paymentMethod,
          customer: {
            fullName: fullName.trim() || "Customer",
            phone: phone.trim(),
            email: email.trim() || undefined,
            line1: line1.trim() || "Store Pickup / Direct Sale",
            line2: line2.trim() || undefined,
            city: city.trim() || "Bengaluru",
            state: state.trim() || "Karnataka",
            pincode: pincode.trim() || "560001",
          },
          items: items.map((it) => ({
            skuId: it.skuId,
            variantSlug: it.variantSlug,
            qty: it.qty,
            unitPriceInr: it.unitPriceInr,
          })),
          shippingInr,
          discountInr,
          notes: notes.trim() || undefined,
        };

        const res = await fetch("/api/admin/orders/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok) {
          const detail =
            typeof data === "object" && data !== null && "error" in data
              ? String(data.error) + (data.detail ? `: ${data.detail}` : "")
              : `Status ${res.status}`;
          setSubmitError(detail);
          return;
        }

        setResult(data as CreateOrderResponse);
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : String(err));
      }
    });
  }

  async function copyLink() {
    if (!result?.paymentLink) return;
    await navigator.clipboard.writeText(result.paymentLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function resetAll() {
    setResult(null);
    setEntryMode("upload");
    setHasExtracted(false);
    setDriveInfo(null);
    setOrderId("");
    setInvoiceNumber("");
    setFullName("");
    setPhone("");
    setEmail("");
    setLine1("");
    setLine2("");
    setCity("");
    setState("");
    setPincode("");
    setNotes("");
    setDiscountInr(0);
    setShippingInr(0);
    setItems([
      {
        id: "item-1",
        skuId: products[0]?.id ?? "",
        variantSlug: products[0]?.colors?.[0]?.slug ?? null,
        qty: 1,
        unitPriceInr: products[0]?.retailINR ?? 0,
      },
    ]);
  }

  // ── Success State View ───────────────────────────────────────
  if (result) {
    const isPaid = result.paymentMode === "ALREADY_PAID";
    return (
      <div className="bg-white rounded-2xl border border-admin-line p-5 sm:p-7 max-w-2xl shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Check size={24} className="stroke-[2.5]" />
          </div>
          <div>
            <div className="font-bold text-xl text-admin-ink">
              {isPaid ? "Offline Order Recorded & Tracked" : "Manual Order Created"}
            </div>
            <div className="text-sm text-admin-muted font-mono font-medium">
              {result.orderId} · {formatINR(result.total)}
              {isPaid ? " · Paid (Captured)" : " · Awaiting Payment"}
            </div>
          </div>
        </div>

        {isPaid ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
            <div className="flex items-center gap-2 text-emerald-900 font-semibold text-sm">
              <Store size={16} />
              <span>Offline Sale Successfully Stored</span>
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed">
              This sale has been marked as <strong>PAID</strong> in the system and attributed as an offline manual order.
              Inventory has been updated, and this sale will reflect across your admin orders dashboard and revenue reports.
            </p>
            {driveInfo?.webViewLink ? (
              <a
                href={driveInfo.webViewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-950 underline mt-1"
              >
                <FileCheck2 size={13} />
                View Uploaded Invoice in Google Drive ↗
              </a>
            ) : null}
          </div>
        ) : result.paymentLink ? (
          <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 space-y-2.5">
            <div className="text-xs font-mono uppercase tracking-widest text-amber-900 font-semibold">
              Razorpay payment link generated
            </div>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-sm bg-white border border-amber-300 rounded-lg px-3 py-2 font-mono truncate text-admin-ink">
                {result.paymentLink}
              </code>
              <button
                type="button"
                onClick={copyLink}
                className="shrink-0 px-3 py-2 bg-white border border-amber-300 rounded-lg hover:bg-amber-100/50 inline-flex items-center gap-1.5 text-sm font-semibold"
              >
                {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="text-xs text-amber-800">
              Razorpay has sent an SMS to <strong>+91 {result.customer.phone}</strong>.
            </p>
          </div>
        ) : null}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <a
            href={`/admin/orders/${result.orderId}`}
            className="flex-1 bg-admin-ink hover:bg-black text-white py-3 px-4 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2"
          >
            <ExternalLink size={15} />
            View Order Details
          </a>
          <button
            type="button"
            onClick={resetAll}
            className="flex-1 border-2 border-admin-line text-admin-ink hover:bg-admin-subtle py-3 px-4 rounded-xl font-semibold text-sm text-center"
          >
            + New manual order
          </button>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // 1. UPLOAD-FIRST SCREEN (Shown by default until invoice is uploaded)
  // ─────────────────────────────────────────────────────────────
  if (entryMode === "upload" && !hasExtracted) {
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp,image/jpg"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleInvoiceFileSelect(f);
          }}
        />

        <div className="bg-white rounded-3xl border-2 border-indigo-200/90 p-6 sm:p-10 shadow-sm text-center space-y-6">
          <div className="space-y-2">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto shadow-xs">
              <UploadCloud size={32} />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-admin-ink">
              Upload Invoice or Bill
            </h2>
            <p className="text-sm text-admin-muted max-w-md mx-auto leading-relaxed">
              Upload any customer bill, tax invoice, POS receipt, or WhatsApp screenshot (PDF or Image). We will store it in Google Drive and automatically fill all order details for you.
            </p>
          </div>

          {!uploadingInvoice ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleInvoiceFileSelect(f);
              }}
              className="border-2 border-dashed border-indigo-300 hover:border-indigo-600 hover:bg-indigo-50/40 rounded-2xl p-8 sm:p-12 cursor-pointer transition-all duration-150 flex flex-col items-center justify-center gap-3 group"
            >
              <div className="p-3 rounded-full bg-indigo-100 group-hover:bg-indigo-200 text-indigo-700 transition-colors">
                <FileText size={28} />
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-base text-admin-ink">
                  Click to select file or drag & drop here
                </div>
                <div className="text-xs text-admin-muted">
                  Supports PDF, PNG, JPG, JPEG, WebP (up to 15 MB)
                </div>
              </div>
              <button
                type="button"
                className="mt-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold rounded-xl inline-flex items-center gap-2 shadow-xs transition-colors"
              >
                <Sparkles size={14} />
                Browse Invoice File
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-8 sm:p-12 text-center space-y-4">
              <Loader2 size={36} className="animate-spin text-indigo-600 mx-auto" />
              <div className="space-y-1">
                <div className="font-bold text-base text-admin-ink">
                  {invoiceStatus || "Processing document…"}
                </div>
                <p className="text-xs text-admin-muted max-w-sm mx-auto">
                  Uploading to Google Drive & extracting customer, line items, and pricing with AI OCR…
                </p>
              </div>
            </div>
          )}

          {ocrError && (
            <div className="text-left flex items-start gap-2.5 text-xs sm:text-sm text-admin-red bg-red-50 border border-red-200 rounded-xl p-4">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-semibold">Unable to process document</div>
                <div>{ocrError}</div>
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-admin-line text-xs text-admin-muted">
            <span>Don't have a bill? </span>
            <button
              type="button"
              onClick={() => setEntryMode("manual")}
              className="text-indigo-600 hover:text-indigo-800 font-semibold underline ml-1"
            >
              Enter details manually without invoice
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // 2. AUTO-FILLED REVIEW & ORDER CREATION (Shown after upload or manual mode)
  // ─────────────────────────────────────────────────────────────
  return (
    <form onSubmit={onSubmit} className="space-y-4 sm:space-y-6 max-w-4xl">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/webp,image/jpg"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleInvoiceFileSelect(f);
        }}
      />

      {/* ── Extracted Invoice Banner ────────────────────────────── */}
      {driveInfo ? (
        <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/80 p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <FileCheck2 size={20} />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold text-admin-ink truncate flex items-center gap-2">
                  <span>{driveInfo.fileName}</span>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 font-bold shrink-0">
                    Saved in Google Drive
                  </span>
                </div>
                <div className="text-xs text-emerald-800 mt-0.5">
                  All customer, product, and pricing details have been automatically filled from your bill.
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={driveInfo.webViewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 text-xs font-semibold bg-white border border-emerald-300 rounded-xl text-emerald-800 hover:bg-emerald-100/50 inline-flex items-center gap-1.5 shadow-xs"
              >
                <ExternalLink size={13} />
                View in Google Drive
              </a>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-xl hover:bg-emerald-800 inline-flex items-center gap-1.5"
              >
                <RefreshCw size={13} />
                Upload different bill
              </button>
            </div>
          </div>
        </div>
      ) : entryMode === "manual" ? (
        <div className="flex items-center justify-between bg-admin-subtle/50 border border-admin-line rounded-xl px-4 py-3 text-xs">
          <span className="text-admin-muted">Manual order entry mode</span>
          <button
            type="button"
            onClick={() => {
              setEntryMode("upload");
              setHasExtracted(false);
            }}
            className="text-indigo-600 hover:text-indigo-800 font-semibold inline-flex items-center gap-1 underline"
          >
            <ArrowLeft size={13} />
            Switch back to Invoice Upload
          </button>
        </div>
      ) : null}

      {/* ── Order Summary Card (Quick Overview) ────────────────── */}
      <section className="bg-white rounded-2xl border border-admin-line p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-admin-line pb-3">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg text-admin-ink">
              Auto-Filled Order Summary
            </h2>
            <p className="text-xs text-admin-muted">
              Verify the details extracted from the bill below.
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-admin-muted block">Grand Total</span>
            <span className="font-bold font-mono text-lg sm:text-xl text-admin-ink">
              {formatINR(netTotal)}
            </span>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-admin-subtle/50 border border-admin-line">
            <span className="text-[11px] font-mono uppercase tracking-wider text-admin-muted block">
              Order ID (PRC)
            </span>
            <span className="font-mono font-bold text-sm text-admin-ink">
              {orderId || "Will be auto-generated"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-admin-subtle/50 border border-admin-line">
            <span className="text-[11px] font-mono uppercase tracking-wider text-admin-muted block">
              Invoice / Bill Number
            </span>
            <span className="font-medium text-sm text-admin-ink">
              {invoiceNumber || "—"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-admin-subtle/50 border border-admin-line">
            <span className="text-[11px] font-mono uppercase tracking-wider text-admin-muted block">
              Customer
            </span>
            <span className="font-medium text-sm text-admin-ink truncate block">
              {fullName || "—"} ({phone || "—"})
            </span>
          </div>
        </div>

        {/* Extracted Items Quick Table */}
        <div className="rounded-xl border border-admin-line overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-admin-subtle/70 border-b border-admin-line text-admin-muted font-mono uppercase text-[10px]">
              <tr>
                <th className="py-2 px-3">Product</th>
                <th className="py-2 px-3">Colour</th>
                <th className="py-2 px-3 text-right">Price</th>
                <th className="py-2 px-3 text-center">Qty</th>
                <th className="py-2 px-3 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-line">
              {items.map((it) => {
                const sku = products.find((p) => p.id === it.skuId);
                const color = sku?.colors?.find((c) => c.slug === it.variantSlug);
                return (
                  <tr key={it.id} className="hover:bg-admin-subtle/30">
                    <td className="py-2.5 px-3 font-medium text-admin-ink">{sku?.name || it.skuId}</td>
                    <td className="py-2.5 px-3 text-admin-muted">{color?.name || "Standard"}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{formatINR(it.unitPriceInr)}</td>
                    <td className="py-2.5 px-3 text-center font-bold">{it.qty}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-admin-ink">
                      {formatINR(it.unitPriceInr * it.qty)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Toggle to inspect or edit raw input fields */}
        <button
          type="button"
          onClick={() => setShowEditFields(!showEditFields)}
          className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold inline-flex items-center gap-1.5 pt-1"
        >
          {showEditFields ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {showEditFields ? "Hide detailed input fields" : "Need to adjust any address or item detail? Edit fields"}
        </button>
      </section>

      {/* ── Collapsible Detailed Fields (Only when user expands or in manual mode) ── */}
      {showEditFields || entryMode === "manual" ? (
        <div className="space-y-4 sm:space-y-6">
          {/* Order Details & Payment Mode */}
          <Section title="Order Identification & Mode">
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div
                  onClick={() => setPaymentMode("ALREADY_PAID")}
                  className={`p-3.5 sm:p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    paymentMode === "ALREADY_PAID"
                      ? "border-emerald-600 bg-emerald-50/50"
                      : "border-admin-line hover:border-admin-muted bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-admin-ink mb-1">
                    <Store size={16} className={paymentMode === "ALREADY_PAID" ? "text-emerald-600" : "text-admin-muted"} />
                    <span>Offline Sale / Already Paid</span>
                  </div>
                  <p className="text-xs text-admin-muted leading-relaxed">
                    Customer already paid in-store or direct UPI. Order created immediately as <strong>PAID</strong> for offline sales tracking.
                  </p>
                </div>

                <div
                  onClick={() => setPaymentMode("PAYMENT_LINK")}
                  className={`p-3.5 sm:p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    paymentMode === "PAYMENT_LINK"
                      ? "border-brand-red bg-red-50/50"
                      : "border-admin-line hover:border-admin-muted bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-admin-ink mb-1">
                    <CreditCard size={16} className={paymentMode === "PAYMENT_LINK" ? "text-brand-red" : "text-admin-muted"} />
                    <span>Send Razorpay Payment Link</span>
                  </div>
                  <p className="text-xs text-admin-muted leading-relaxed">
                    Order saved as <strong>PENDING</strong>. Customer receives an SMS payment link.
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <Field label="Order Number (PRC ID)">
                  <input
                    type="text"
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value.toUpperCase())}
                    placeholder="Auto-generated PRC-XXXXXX"
                    className={`${inputCls} font-mono`}
                  />
                </Field>

                <Field label="Bill / Invoice Number">
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="e.g. INV-2026-001"
                    className={inputCls}
                  />
                </Field>

                {paymentMode === "ALREADY_PAID" ? (
                  <Field label="Payment Method">
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                      className={inputCls}
                    >
                      <option value="UPI">UPI / GPay / PhonePe</option>
                      <option value="CARD">Credit / Debit Card</option>
                      <option value="NETBANKING">Net Banking</option>
                      <option value="WALLET">Wallet</option>
                      <option value="COD">Cash / COD</option>
                    </select>
                  </Field>
                ) : null}
              </div>
            </div>
          </Section>

          {/* Customer Information */}
          <Section title="Customer Details">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Full name" required>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={120}
                  className={inputCls}
                />
              </Field>

              <Field label="Phone (10-digit)" required>
                <div className="flex items-center">
                  <span className="px-3 py-2 border-2 border-r-0 border-admin-line rounded-l-xl bg-admin-subtle text-sm font-mono text-admin-muted">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    required
                    pattern="[0-9]{10}"
                    inputMode="numeric"
                    className={`${inputCls} rounded-l-none border-l-0`}
                  />
                </div>
              </Field>

              <Field label="Email (optional)" className="sm:col-span-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={160}
                  className={inputCls}
                />
              </Field>

              <Field label="Address line 1" required className="sm:col-span-2">
                <input
                  type="text"
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  required
                  maxLength={200}
                  className={inputCls}
                />
              </Field>

              <Field label="Address line 2 (optional)" className="sm:col-span-2">
                <input
                  type="text"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  maxLength={200}
                  className={inputCls}
                />
              </Field>

              <Field label="City" required>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  maxLength={80}
                  className={inputCls}
                />
              </Field>

              <Field label="State" required>
                <input
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  required
                  maxLength={80}
                  className={inputCls}
                />
              </Field>

              <Field label="Pincode (6-digit)" required>
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                  pattern="[0-9]{6}"
                  inputMode="numeric"
                  className={inputCls}
                />
              </Field>
            </div>
          </Section>

          {/* Product Items Editor */}
          <Section title="Edit Products & Quantities">
            <div className="space-y-3">
              {items.map((item, index) => {
                const selectedSku = products.find((p) => p.id === item.skuId) || products[0];
                return (
                  <div
                    key={item.id}
                    className="bg-admin-subtle/40 border border-admin-line rounded-xl p-3 sm:p-4 space-y-3"
                  >
                    <div className="grid sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-5">
                        <Field label={`Item #${index + 1} Product`} required>
                          <select
                            value={item.skuId}
                            onChange={(e) => updateItem(index, { skuId: e.target.value })}
                            required
                            className={inputCls}
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} · {formatINR(p.retailINR)}
                              </option>
                            ))}
                          </select>
                        </Field>
                      </div>

                      <div className="sm:col-span-3">
                        <Field label="Colour / Variant" required={Boolean(selectedSku?.colors?.length)}>
                          {selectedSku?.colors?.length ? (
                            <select
                              value={item.variantSlug ?? ""}
                              onChange={(e) => updateItem(index, { variantSlug: e.target.value })}
                              required
                              className={inputCls}
                            >
                              {selectedSku.colors.map((c) => (
                                <option key={c.slug} value={c.slug}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              value="Standard"
                              disabled
                              className={`${inputCls} text-admin-muted bg-admin-subtle`}
                            />
                          )}
                        </Field>
                      </div>

                      <div className="sm:col-span-2">
                        <Field label="Unit Price (₹)" required>
                          <input
                            type="number"
                            min={0}
                            value={item.unitPriceInr}
                            onChange={(e) =>
                              updateItem(index, { unitPriceInr: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={inputCls}
                          />
                        </Field>
                      </div>

                      <div className="sm:col-span-2 flex items-end gap-2">
                        <div className="flex-1">
                          <Field label="Qty" required>
                            <div className="flex items-center border-2 border-admin-line rounded-xl bg-white">
                              <button
                                type="button"
                                onClick={() => updateItem(index, { qty: Math.max(1, item.qty - 1) })}
                                className="w-8 h-9 flex items-center justify-center text-admin-muted hover:text-admin-ink"
                              >
                                <Minus size={13} />
                              </button>
                              <span className="flex-1 text-center font-semibold text-sm">{item.qty}</span>
                              <button
                                type="button"
                                onClick={() => updateItem(index, { qty: item.qty + 1 })}
                                className="w-8 h-9 flex items-center justify-center text-admin-muted hover:text-admin-ink"
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                          </Field>
                        </div>

                        {items.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="h-9 w-9 flex items-center justify-center text-red-600 hover:bg-red-50 rounded-xl border border-red-200 shrink-0"
                            title="Remove item"
                          >
                            <Trash2 size={15} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={addItem}
                className="w-full py-2.5 border-2 border-dashed border-admin-line hover:border-admin-muted text-admin-ink rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus size={14} />
                + Add Another Product
              </button>
            </div>
          </Section>

          {/* Pricing Adjustments */}
          <Section title="Discount & Shipping Adjustments">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Discount Amount (₹)">
                  <input
                    type="number"
                    min={0}
                    value={discountInr}
                    onChange={(e) => setDiscountInr(Math.max(0, Number(e.target.value) || 0))}
                    className={inputCls}
                  />
                </Field>

                <Field label="Shipping Fee (₹)">
                  <input
                    type="number"
                    min={0}
                    value={shippingInr}
                    onChange={(e) => setShippingInr(Math.max(0, Number(e.target.value) || 0))}
                    className={inputCls}
                  />
                </Field>
              </div>

              <Field label="Remarks / Notes">
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={500}
                  className={inputCls}
                />
              </Field>
            </div>
          </Section>
        </div>
      ) : null}

      {submitError && (
        <div className="flex items-start gap-2 text-sm text-brand-red bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}

      {/* ── Final Primary Action Button ──────────────────────────── */}
      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={pending || uploadingInvoice}
          className={`w-full sm:w-auto px-8 py-4 rounded-2xl font-bold inline-flex items-center justify-center gap-2.5 text-white shadow-md transition-all text-base disabled:opacity-50 ${
            paymentMode === "ALREADY_PAID"
              ? "bg-emerald-700 hover:bg-emerald-800"
              : "bg-brand-red hover:bg-brand-red-hover"
          }`}
        >
          {pending ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
          {pending
            ? "Creating order…"
            : paymentMode === "ALREADY_PAID"
            ? `Confirm & Create Offline Order · ${formatINR(netTotal)}`
            : `Generate Payment Link · ${formatINR(netTotal)}`}
        </button>
      </div>
    </form>
  );
}

// ── UI Helpers ──────────────────────────────────────────────────
const inputCls =
  "w-full px-3 py-2 border-2 border-admin-line rounded-xl bg-white text-sm outline-none focus:border-admin-ink transition-colors";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white rounded-2xl border border-admin-line p-4 sm:p-6 shadow-xs">
      <h2 className="font-display font-bold text-base sm:text-lg mb-3.5 text-admin-ink">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  label,
  required,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="text-[11px] font-mono uppercase tracking-wider text-admin-muted mb-1 block font-semibold">
        {label} {required ? <span className="text-brand-red">*</span> : null}
      </span>
      {children}
    </label>
  );
}
