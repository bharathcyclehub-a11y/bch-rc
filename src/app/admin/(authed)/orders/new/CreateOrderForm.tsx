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
  FileText,
  FileCheck2,
  Trash2,
  Sparkles,
  CreditCard,
  Receipt,
  Store,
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
  id: string; // client-side unique id for key
  skuId: string;
  variantSlug: string | null;
  qty: number;
  unitPriceInr: number;
};

export function CreateOrderForm({ products }: { products: SkuOption[] }) {
  // ── Invoice Upload & OCR state ──────────────────────────────
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingInvoice, setUploadingInvoice] = useState(false);
  const [invoiceStatus, setInvoiceStatus] = useState<string | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [driveInfo, setDriveInfo] = useState<{
    fileId: string;
    fileName: string;
    webViewLink: string;
  } | null>(null);

  // ── Order Identification & Mode ─────────────────────────────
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

  // ── Items State (Multi-item support) ─────────────────────────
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

  // ── Derived Totals ──────────────────────────────────────────
  const subtotal = useMemo(() => {
    return items.reduce((acc, it) => acc + (it.unitPriceInr * it.qty), 0);
  }, [items]);

  const grossTotal = subtotal + shippingInr;
  const netTotal = Math.max(0, grossTotal - discountInr);

  // ── Invoice Upload & OCR Handler ────────────────────────────
  async function handleInvoiceFileSelect(file: File) {
    if (!file) return;
    setUploadingInvoice(true);
    setInvoiceStatus("Uploading bill to Google Drive storage…");
    setOcrError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      setInvoiceStatus("Uploading to Google Drive & analyzing with AI OCR…");
      const res = await fetch("/api/admin/orders/parse-invoice", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.detail || "Failed to process invoice.");
      }

      // 1. Record Google Drive storage metadata
      if (data.drive) {
        setDriveInfo(data.drive);
      }

      // 2. Set Allocated or Extracted PRC Order ID
      if (data.orderId) {
        setOrderId(data.orderId);
      }

      // 3. Pre-fill Extracted Details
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

        // Line Items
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

        // Financials
        if (typeof extracted.shippingInr === "number") {
          setShippingInr(extracted.shippingInr);
        }
        if (typeof extracted.discountInr === "number") {
          setDiscountInr(extracted.discountInr);
        }

        // Payment status & mode
        if (extracted.isPaid) {
          setPaymentMode("ALREADY_PAID");
        }
        if (extracted.paymentMethod) {
          setPaymentMethod(extracted.paymentMethod);
        }

        // Notes
        const noteItems: string[] = [];
        if (extracted.notes) noteItems.push(extracted.notes);
        if (extracted.rawSummary) noteItems.push(extracted.rawSummary);
        if (noteItems.length) setNotes(noteItems.join(" • "));
      }

      setInvoiceStatus("Invoice parsed and stored in Google Drive successfully!");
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

      // If sku changed, reset unit price and color variant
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
            fullName: fullName.trim(),
            phone: phone.trim(),
            email: email.trim() || undefined,
            line1: line1.trim(),
            line2: line2.trim() || undefined,
            city: city.trim(),
            state: state.trim(),
            pincode: pincode.trim(),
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
          const detail = typeof data === "object" && data !== null && "error" in data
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

  // ── Success View ─────────────────────────────────────────────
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
            onClick={() => {
              setResult(null);
              setOrderId("");
              setInvoiceNumber("");
              setDriveInfo(null);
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
            }}
            className="flex-1 border-2 border-admin-line text-admin-ink hover:bg-admin-subtle py-3 px-4 rounded-xl font-semibold text-sm text-center"
          >
            + New manual order
          </button>
        </div>
      </div>
    );
  }

  // ── Main Form ────────────────────────────────────────────────
  return (
    <form onSubmit={onSubmit} className="space-y-4 sm:space-y-6">
      {/* ── 1. Bill Upload & OCR Dropzone ──────────────────────── */}
      <section className="bg-gradient-to-br from-indigo-50/60 via-white to-sky-50/40 rounded-2xl border-2 border-indigo-200/80 p-4 sm:p-6 shadow-sm">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-indigo-600 text-white">
                <Sparkles size={16} />
              </span>
              <h2 className="font-display font-bold text-base sm:text-lg text-admin-ink">
                Upload Bill / Invoice (Auto-Fill & Google Drive Storage)
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-admin-muted mt-1 leading-relaxed">
              Upload any PDF bill, tax invoice, POS printout, or phone screenshot. The document is permanently saved in <strong>Google Drive</strong>, and all customer, product, and price fields are automatically extracted.
            </p>
          </div>
        </div>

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

        {!driveInfo && !uploadingInvoice ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleInvoiceFileSelect(f);
            }}
            className="border-2 border-dashed border-indigo-300 hover:border-indigo-500 hover:bg-indigo-50/50 rounded-xl p-6 sm:p-8 text-center cursor-pointer transition-colors duration-150 flex flex-col items-center justify-center gap-2"
          >
            <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <UploadCloud size={24} />
            </div>
            <div className="font-semibold text-sm sm:text-base text-admin-ink">
              Drop invoice PDF or image here, or <span className="text-indigo-600 underline">browse</span>
            </div>
            <div className="text-xs text-admin-muted">
              Supports PDF, PNG, JPG, JPEG, WebP (up to 15 MB)
            </div>
          </div>
        ) : null}

        {uploadingInvoice ? (
          <div className="rounded-xl border border-indigo-200 bg-white p-6 text-center space-y-3">
            <Loader2 size={28} className="animate-spin text-indigo-600 mx-auto" />
            <div className="font-semibold text-sm text-admin-ink">
              {invoiceStatus || "Processing bill with AI OCR…"}
            </div>
            <p className="text-xs text-admin-muted">
              Saving file to Google Drive & mapping items to product catalog…
            </p>
          </div>
        ) : null}

        {driveInfo ? (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50/60 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <FileCheck2 size={18} />
                </div>
                <div>
                  <div className="text-sm font-bold text-admin-ink flex items-center gap-2">
                    <span>{driveInfo.fileName}</span>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-200 text-emerald-800 font-bold">
                      Saved to Google Drive
                    </span>
                  </div>
                  <div className="text-xs text-emerald-800">
                    Bill details parsed. Review and modify the auto-filled fields below.
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={driveInfo.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 text-xs font-semibold bg-white border border-emerald-300 rounded-lg text-emerald-800 hover:bg-emerald-100/50 inline-flex items-center gap-1.5 shadow-xs"
                >
                  <ExternalLink size={12} />
                  View in Drive
                </a>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800"
                >
                  Replace file
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {ocrError ? (
          <div className="mt-3 flex items-start gap-2 text-xs sm:text-sm text-admin-red bg-red-50 border border-red-200 rounded-xl p-3">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{ocrError}</span>
          </div>
        ) : null}
      </section>

      {/* ── 2. Order Metadata & Payment Type ───────────────────── */}
      <Section title="Order Tracking & Payment Mode">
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
                Customer already paid in-store, via cash, or direct UPI. Order will be recorded immediately as <strong>PAID</strong> for offline sales tracking.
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
                Order will be saved as <strong>PENDING</strong>. Razorpay will automatically SMS/email a hosted payment link to the customer.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 pt-1">
            <Field label="Order Number (PRC ID)">
              <input
                type="text"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value.toUpperCase())}
                placeholder="Auto-generated (e.g. PRC-XXXXXXXX)"
                className={`${inputCls} font-mono`}
              />
            </Field>

            <Field label="Source Invoice / Bill Number">
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="e.g. INV-2026-001 or Bill #104"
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

      {/* ── 3. Customer Details ─────────────────────────────────── */}
      <Section title="Customer Information">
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
              placeholder="e.g. Rahul Sharma"
            />
          </Field>

          <Field label="Phone (10-digit)" required>
            <div className="flex items-center">
              <span className="px-3 py-2.5 border-2 border-r-0 border-admin-line rounded-l-xl bg-admin-subtle text-sm font-mono text-admin-muted">
                +91
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                required
                pattern="[0-9]{10}"
                inputMode="numeric"
                placeholder="9876543210"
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
              placeholder="customer@example.com"
              className={inputCls}
            />
          </Field>

          <Field label="Address line 1 (House/Building/Street)" required className="sm:col-span-2">
            <input
              type="text"
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
              required
              maxLength={200}
              placeholder="Door / Flat No, Street, Building"
              className={inputCls}
            />
          </Field>

          <Field label="Address line 2 (Landmark, Area)" className="sm:col-span-2">
            <input
              type="text"
              value={line2}
              onChange={(e) => setLine2(e.target.value)}
              maxLength={200}
              placeholder="Near Landmark, Sector, Area"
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
              placeholder="e.g. Bengaluru"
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
              placeholder="e.g. Karnataka"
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
              placeholder="560001"
              className={inputCls}
            />
          </Field>
        </div>
      </Section>

      {/* ── 4. Products / Items (Multi-Item) ─────────────────────── */}
      <Section title="Products & Quantities">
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
                            className="w-8 h-10 flex items-center justify-center text-admin-muted hover:text-admin-ink"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="flex-1 text-center font-semibold text-sm">{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateItem(index, { qty: item.qty + 1 })}
                            className="w-8 h-10 flex items-center justify-center text-admin-muted hover:text-admin-ink"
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
                        className="h-10 w-10 flex items-center justify-center text-red-600 hover:bg-red-50 rounded-xl border border-red-200 shrink-0"
                        title="Remove item"
                      >
                        <Trash2 size={16} />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="text-right text-xs text-admin-muted">
                  Line Total: <strong className="text-admin-ink">{formatINR(item.unitPriceInr * item.qty)}</strong>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={addItem}
            className="w-full py-2.5 border-2 border-dashed border-admin-line hover:border-admin-muted hover:bg-admin-subtle/50 text-admin-ink rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Plus size={14} />
            + Add Another Product
          </button>
        </div>
      </Section>

      {/* ── 5. Financial Summary & Notes ─────────────────────────── */}
      <Section title="Discount, Shipping & Summary">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Discount Amount (₹)">
                <input
                  type="number"
                  min={0}
                  value={discountInr}
                  onChange={(e) => setDiscountInr(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className={inputCls}
                />
              </Field>

              <Field label="Shipping Fee (₹)">
                <input
                  type="number"
                  min={0}
                  value={shippingInr}
                  onChange={(e) => setShippingInr(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className={inputCls}
                />
              </Field>
            </div>

            <Field label="Internal Remarks / Notes">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={500}
                rows={3}
                placeholder="e.g. Offline cash customer from Bangalore showroom, delivered directly"
                className={inputCls}
              />
            </Field>
          </div>

          <div className="bg-admin-subtle/50 border border-admin-line rounded-xl p-4 flex flex-col justify-between">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between text-admin-muted">
                <dt>Subtotal ({items.reduce((sum, i) => sum + i.qty, 0)} items)</dt>
                <dd className="font-semibold text-admin-ink">{formatINR(subtotal)}</dd>
              </div>
              <div className="flex justify-between text-admin-muted">
                <dt>Shipping</dt>
                <dd>{shippingInr === 0 ? "Free (₹0)" : formatINR(shippingInr)}</dd>
              </div>
              {discountInr > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount</dt>
                  <dd>−{formatINR(discountInr)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between text-base sm:text-lg font-bold border-t border-admin-line pt-2 text-admin-ink">
                <dt>Grand Total</dt>
                <dd>{formatINR(netTotal)}</dd>
              </div>
            </dl>

            <div className="mt-4 pt-3 border-t border-admin-line/60 text-xs text-admin-muted flex items-center justify-between">
              <span>Status on Submit:</span>
              <span className={`font-bold uppercase text-[11px] px-2 py-0.5 rounded ${
                paymentMode === "ALREADY_PAID"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}>
                {paymentMode === "ALREADY_PAID" ? "PAID (Offline)" : "PENDING (Link)"}
              </span>
            </div>
          </div>
        </div>
      </Section>

      {submitError && (
        <div className="flex items-start gap-2 text-sm text-brand-red bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}

      {/* ── Submit Action ────────────────────────────────────────── */}
      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={pending || uploadingInvoice}
          className={`w-full sm:w-auto px-7 py-3.5 rounded-xl font-bold inline-flex items-center justify-center gap-2 text-white shadow-sm transition-colors disabled:opacity-50 ${
            paymentMode === "ALREADY_PAID"
              ? "bg-emerald-700 hover:bg-emerald-800"
              : "bg-brand-red hover:bg-brand-red-hover"
          }`}
        >
          {pending ? <Loader2 size={16} className="animate-spin" /> : null}
          {pending
            ? "Recording order…"
            : paymentMode === "ALREADY_PAID"
            ? `Save & Record Offline Order · ${formatINR(netTotal)}`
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
