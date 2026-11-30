"use client";

/**
 * Presentational recovery list — stats + filters + hot carts + cold leads.
 * Each row includes interactive Call options (Call app / WhatsApp / Copy),
 * Nudge WhatsApp button, followed by small one-word disposition buttons:
 * OK, Callback, Not Interested.
 */

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Check, ChevronDown, Copy, MessageCircle, Phone, Search, Snowflake } from "lucide-react";
import { recordAdminNavigation } from "@/components/admin/AdminNav";
import {
  ageLabel,
  e164,
  recoveryWaLink,
  FRESH_DAYS,
  COLD_DAYS,
  type Addr,
  type Cart,
  type Item,
  type RecoveryData,
} from "@/lib/recovery-types";
import { formatINR } from "@/lib/utils";

type FilterType = "PENDING" | "DONE" | "ALL" | "OK" | "CALLBACK" | "NOT_INTERESTED" | "DECLINED";

const VALID_FILTERS: FilterType[] = [
  "PENDING",
  "DONE",
  "ALL",
  "OK",
  "CALLBACK",
  "NOT_INTERESTED",
  "DECLINED",
];

const isNotInterested = (outcome: string | null | undefined): boolean =>
  outcome === "NOT_INTERESTED" || outcome === "DECLINED";

export function RecoveryList({
  data,
  nowMs,
  initialFilter,
  initialSearch,
}: {
  data: RecoveryData;
  nowMs: number;
  initialFilter?: string;
  initialSearch?: string;
}) {
  const { fresh, cold, freshValue } = data;

  // Initialize outcomes map from server data
  const [outcomes, setOutcomes] = useState<Record<string, string | null>>(() => {
    const map: Record<string, string | null> = {};
    for (const c of [...fresh, ...cold]) {
      if (c.outcome) {
        map[c.id] = c.outcome;
      }
    }
    return map;
  });

  const [savingId, setSavingId] = useState<string | null>(null);
  // Default to "PENDING" (To Call) so callers immediately see active work and marked items leave the list
  const [filter, setFilterState] = useState<FilterType>(() =>
    initialFilter && VALID_FILTERS.includes(initialFilter as FilterType)
      ? (initialFilter as FilterType)
      : "PENDING",
  );
  const [search, setSearchState] = useState(initialSearch ?? "");

  const syncUrl = (nextFilter: FilterType, nextSearch: string) => {
    if (typeof window === "undefined") return;
    const p = new URLSearchParams(window.location.search);
    if (nextFilter === "PENDING") p.delete("filter");
    else p.set("filter", nextFilter);
    if (!nextSearch.trim()) p.delete("q");
    else p.set("q", nextSearch.trim());
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
    if (window.location.pathname.startsWith("/admin")) {
      recordAdminNavigation(window.location.pathname, qs);
    }
  };

  const setFilter = (next: FilterType) => {
    setFilterState(next);
    syncUrl(next, search);
  };

  const setSearch = (next: string) => {
    setSearchState(next);
    syncUrl(filter, next);
  };

  const handleOutcome = async (
    cartId: string,
    newOutcome: string | null,
    kind: "order" | "lead",
    phone?: string,
    customerName?: string,
  ) => {
    const prevOutcome = outcomes[cartId] ?? null;
    // Optimistic update
    setOutcomes((prev) => ({ ...prev, [cartId]: newOutcome }));
    setSavingId(cartId);

    try {
      const res = await fetch("/api/caller/disposition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cartId,
          kind,
          outcome: newOutcome,
          phone,
          customerName,
        }),
      });
      if (!res.ok) {
        throw new Error("Failed to save outcome");
      }
    } catch (err) {
      console.error("Disposition save error:", err);
      // Revert on failure
      setOutcomes((prev) => ({ ...prev, [cartId]: prevOutcome }));
      alert("Could not save outcome. Please check your network connection.");
    } finally {
      setSavingId(null);
    }
  };

  const allCarts = [...fresh, ...cold];
  const totalCarts = allCarts.length;
  const pendingCount = allCarts.filter((c) => !outcomes[c.id]).length;
  const doneCount = allCarts.filter((c) => !!outcomes[c.id]).length;
  const okCount = allCarts.filter((c) => outcomes[c.id] === "OK").length;
  const callbackCount = allCarts.filter((c) => outcomes[c.id] === "CALLBACK").length;
  const notInterestedCount = allCarts.filter((c) => isNotInterested(outcomes[c.id])).length;

  const isDoneMode =
    filter === "DONE" ||
    filter === "OK" ||
    filter === "CALLBACK" ||
    filter === "NOT_INTERESTED" ||
    filter === "DECLINED";

  const matchesFilterAndSearch = (c: Cart) => {
    const outcome = outcomes[c.id] ?? null;

    if (filter === "PENDING" && outcome) return false;
    if (filter === "DONE" && !outcome) return false;
    if (filter === "OK" && outcome !== "OK") return false;
    if (filter === "CALLBACK" && outcome !== "CALLBACK") return false;
    if ((filter === "NOT_INTERESTED" || filter === "DECLINED") && !isNotInterested(outcome)) return false;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const addr = (c.shippingAddress ?? {}) as Addr;
      const name = (addr.fullName ?? "").toLowerCase();
      const phone = (addr.phone ?? "").toLowerCase();
      const id = c.id.toLowerCase();
      const city = (addr.city ?? "").toLowerCase();
      const state = (addr.state ?? "").toLowerCase();

      if (
        !name.includes(q) &&
        !phone.includes(q) &&
        !id.includes(q) &&
        !city.includes(q) &&
        !state.includes(q)
      ) {
        return false;
      }
    }

    return true;
  };

  const filteredFresh = fresh.filter(matchesFilterAndSearch);
  const filteredCold = cold.filter(matchesFilterAndSearch);

  return (
    <div className="space-y-6">
      {/* Top Stats */}
      <div className="grid grid-cols-2 gap-4 max-w-md">
        <div className="bg-white rounded-2xl border border-brand-line p-5 shadow-xs">
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-brand-ink-soft">
            Hot carts (&lt;{FRESH_DAYS}d)
          </p>
          <p className="font-display text-3xl font-bold mt-2 text-brand-ink">
            {fresh.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-brand-line p-5 shadow-xs">
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-brand-ink-soft">
            Value at stake
          </p>
          <p className="font-display text-3xl font-bold mt-2 text-brand-ink">
            {formatINR(freshValue)}
          </p>
        </div>
      </div>

      {/* Filter Tabs & Quick Search */}
      <div className="bg-white rounded-2xl border border-brand-line p-3 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setFilter("PENDING")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                filter === "PENDING"
                  ? "bg-brand-ink text-white shadow-xs font-bold ring-2 ring-brand-ink/20"
                  : "bg-neutral-100 text-brand-ink hover:bg-neutral-200"
              }`}
            >
              Pending ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("DONE")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                isDoneMode
                  ? "bg-emerald-600 text-white shadow-xs font-bold ring-2 ring-emerald-600/20"
                  : "bg-neutral-100 text-brand-ink hover:bg-neutral-200"
              }`}
            >
              Done ({doneCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("ALL")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                filter === "ALL"
                  ? "bg-brand-ink text-white shadow-xs font-bold ring-2 ring-brand-ink/20"
                  : "bg-neutral-100 text-brand-ink hover:bg-neutral-200"
              }`}
            >
              All ({totalCarts})
            </button>
          </div>

          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-ink-soft"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, order..."
              className="w-full sm:w-56 text-xs rounded-xl border border-brand-line pl-8 pr-7 py-2 text-brand-ink placeholder:text-brand-ink-soft/70 focus:outline-none focus:border-brand-ink transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-brand-ink-soft hover:text-brand-ink"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Sub-breakdown when Done is selected */}
        {isDoneMode && (
          <div className="flex items-center gap-1.5 pt-2.5 border-t border-brand-line/60 flex-wrap">
            <span className="text-[11px] font-mono uppercase text-admin-muted mr-1">
              Done Breakdown:
            </span>
            <button
              type="button"
              onClick={() => setFilter("DONE")}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                filter === "DONE"
                  ? "bg-neutral-800 text-white font-bold shadow-xs"
                  : "bg-neutral-100 text-brand-ink hover:bg-neutral-200"
              }`}
            >
              All Done ({doneCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("OK")}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                filter === "OK"
                  ? "bg-emerald-600 text-white font-bold shadow-xs"
                  : "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
              }`}
            >
              OK ({okCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("CALLBACK")}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                filter === "CALLBACK"
                  ? "bg-amber-500 text-white font-bold shadow-xs"
                  : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
              }`}
            >
              Callback ({callbackCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("NOT_INTERESTED")}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                filter === "NOT_INTERESTED" || filter === "DECLINED"
                  ? "bg-rose-600 text-white font-bold shadow-xs"
                  : "bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100"
              }`}
            >
              Not Interested ({notInterestedCount})
            </button>
          </div>
        )}
      </div>

      {/* Hot Leads */}
      <section className="bg-white rounded-2xl border border-brand-line shadow-xs">
        {filteredFresh.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-brand-ink-soft">
            {fresh.length === 0
              ? "No hot carts right now. 🎉"
              : filter === "PENDING"
              ? "All caught up! No pending calls right now. 🎉"
              : filter === "DONE"
              ? "No completed calls yet. Start calling from the Pending section!"
              : "No hot carts match the active filter."}
          </p>
        ) : (
          <ul className="divide-y divide-brand-line">
            {filteredFresh.map((c) => (
              <CartRow
                key={c.id}
                c={c}
                nowMs={nowMs}
                outcome={outcomes[c.id] ?? null}
                onOutcomeChange={(outcome) => {
                  const addr = (c.shippingAddress ?? {}) as Addr;
                  handleOutcome(
                    c.id,
                    outcome,
                    c.kind,
                    addr.phone,
                    addr.fullName,
                  );
                }}
                isSaving={savingId === c.id}
              />
            ))}
          </ul>
        )}
      </section>

      {/* Cold Leads */}
      {(filteredCold.length > 0 || (cold.length > 0 && filter === "ALL" && !search)) && (
        <section className="bg-white rounded-2xl border border-brand-line shadow-xs">
          <header className="px-5 py-3 border-b border-brand-line bg-brand-cream rounded-t-2xl flex items-center justify-between gap-3">
            <h2 className="font-semibold text-brand-ink flex items-center gap-2 text-sm">
              <Snowflake size={15} className="text-brand-ink-soft" /> Cold leads{" "}
              <span className="text-brand-ink-soft font-normal text-xs">
                — {FRESH_DAYS}–{COLD_DAYS} days old
              </span>
            </h2>
            <span className="text-xs font-mono text-brand-ink-soft">
              {filteredCold.length} carts
            </span>
          </header>
          {filteredCold.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-brand-ink-soft">
              No cold leads match the active filter.
            </p>
          ) : (
            <ul className="divide-y divide-brand-line opacity-95">
              {filteredCold.map((c) => (
                <CartRow
                  key={c.id}
                  c={c}
                  nowMs={nowMs}
                  outcome={outcomes[c.id] ?? null}
                  onOutcomeChange={(outcome) => {
                    const addr = (c.shippingAddress ?? {}) as Addr;
                    handleOutcome(
                      c.id,
                      outcome,
                      c.kind,
                      addr.phone,
                      addr.fullName,
                    );
                  }}
                  isSaving={savingId === c.id}
                />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

/**
 * Interactive Call button with direct system call trigger + quick options menu
 * (Open Phone App, WhatsApp Call/Chat, Copy Number).
 */
function CallButton({
  phone,
  customerName,
  cartId,
  totalInr,
  kind,
}: {
  phone: string;
  customerName: string;
  cartId: string;
  totalInr: number;
  kind?: "order" | "lead";
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const cleanDigits = phone.replace(/\D/g, "");
  const formattedPhone =
    cleanDigits.length === 10
      ? `+91 ${cleanDigits.slice(0, 5)} ${cleanDigits.slice(5)}`
      : phone;
  const telHref = `tel:+${e164(phone)}`;
  const waHref = recoveryWaLink(phone, customerName, cartId, totalInr, kind ?? "order");

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleCallClick = (e: React.MouseEvent) => {
    e.preventDefault();
    // Trigger the system dialer / phone app
    try {
      window.location.href = telHref;
    } catch {
      // fallback
    }
    // Also toggle the options dropdown for desktop/mobile choices
    setOpen((prev) => !prev);
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const textToCopy = cleanDigits.length === 10 ? `+91${cleanDigits}` : phone;
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = textToCopy;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn("Copy failed:", err);
    }
  };

  return (
    <div className="relative inline-block" ref={menuRef}>
      <button
        type="button"
        onClick={handleCallClick}
        title={`Call ${formattedPhone} (click for options)`}
        className="inline-flex items-center gap-1.5 bg-white border border-brand-ink/15 hover:border-brand-ink text-brand-ink px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-2xs"
      >
        <Phone size={13} className="text-brand-ink" />
        <span>Call</span>
        <ChevronDown
          size={12}
          className={`text-brand-ink-soft transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-60 rounded-xl bg-white border border-brand-line shadow-xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3 py-1.5 border-b border-brand-line/60 mb-1">
            <span className="block text-[10px] font-mono uppercase text-admin-muted">
              Calling Customer
            </span>
            <span className="font-mono text-xs font-bold text-brand-ink">
              {formattedPhone}
            </span>
          </div>

          <a
            href={telHref}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-brand-ink rounded-lg hover:bg-neutral-100 transition-colors"
          >
            <Phone size={14} className="text-emerald-600 shrink-0" />
            <span>Open Call App / Dialer</span>
          </a>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-brand-ink rounded-lg hover:bg-neutral-100 transition-colors"
          >
            <MessageCircle size={14} className="text-whatsapp-green shrink-0" />
            <span>WhatsApp Call / Chat</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-brand-ink rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              {copied ? (
                <Check size={14} className="text-emerald-600 shrink-0" />
              ) : (
                <Copy size={14} className="text-brand-ink-soft shrink-0" />
              )}
              <span>{copied ? "Copied to Clipboard!" : "Copy Phone Number"}</span>
            </span>
            {copied && <span className="text-[10px] text-emerald-600 font-bold">✓</span>}
          </button>
        </div>
      )}
    </div>
  );
}

function CartRow({
  c,
  nowMs,
  outcome,
  onOutcomeChange,
  isSaving,
}: {
  c: Cart;
  nowMs: number;
  outcome: string | null;
  onOutcomeChange: (outcome: string | null) => void;
  isSaving: boolean;
}) {
  const addr = (c.shippingAddress ?? {}) as Addr;
  const items = (c.items ?? []) as Item[];
  const itemSummary = items
    .map((i) => `${i.name ?? i.skuId} ×${i.qty ?? 1}`)
    .join(", ");
  const phone = addr.phone ?? "";
  const isLead = c.kind === "lead";

  return (
    <li className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-5 py-4 hover:bg-neutral-50/60 transition-colors first:rounded-t-2xl last:rounded-b-2xl">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          {!isLead ? (
            <Link
              href={`/admin/orders/${c.id}`}
              className="font-semibold text-brand-ink text-sm sm:text-base hover:text-brand-red hover:underline"
            >
              {addr.fullName ?? "Unknown"}
            </Link>
          ) : (
            <span className="font-semibold text-brand-ink text-sm sm:text-base">
              {addr.fullName ?? "Unknown"}
            </span>
          )}
          {isLead ? (
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-brand-red-soft text-brand-red font-bold">
              Didn&apos;t reach payment
            </span>
          ) : (
            <>
              <Link
                href={`/admin/orders/${c.id}`}
                className="text-xs font-mono text-brand-ink-soft hover:text-brand-red hover:underline"
              >
                {c.id}
              </Link>
              <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-brand-cream text-brand-ink-soft">
                {c.paymentMethod} · {c.source}
              </span>
            </>
          )}

          {/* Disposition badge if set */}
          {outcome && (
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                outcome === "OK"
                  ? "bg-emerald-100 text-emerald-800"
                  : outcome === "CALLBACK"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-rose-100 text-rose-800"
              }`}
            >
              ● {outcome === "CALLBACK" ? "Callback" : isNotInterested(outcome) ? "Not Interested" : "OK"}
            </span>
          )}
        </div>
        <div className="text-sm text-brand-ink-soft truncate mt-0.5">
          {itemSummary || "—"}
        </div>
        <div className="text-xs text-brand-ink-soft mt-0.5">
          {[addr.city, addr.state].filter(Boolean).join(", ")}
          {" · "}
          {ageLabel(c.placedAt, nowMs)}
          {phone ? ` · ${phone}` : " · no phone"}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0">
        <span className="font-semibold text-brand-ink tabular-nums text-sm sm:text-base mr-1">
          {formatINR(c.totalInr)}
        </span>

        {phone ? (
          <>
            <CallButton
              phone={phone}
              customerName={addr.fullName ?? ""}
              cartId={c.id}
              totalInr={c.totalInr}
              kind={c.kind}
            />
            <a
              href={recoveryWaLink(phone, addr.fullName ?? "", c.id, c.totalInr, c.kind)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-whatsapp-green hover:bg-whatsapp-green-hover text-white px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors"
            >
              <MessageCircle size={13} /> Nudge
            </a>
          </>
        ) : (
          <span className="text-xs text-brand-ink-soft">no phone</span>
        )}

        {/* Small one-word disposition buttons: OK, Callback, Not Interested */}
        <div className="inline-flex items-center gap-1 pl-1.5 sm:pl-2 border-l border-brand-line">
          <button
            type="button"
            title={outcome === "OK" ? "Click to clear OK" : "Mark as OK (Customer confirmed)"}
            disabled={isSaving}
            onClick={() => onOutcomeChange(outcome === "OK" ? null : "OK")}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all cursor-pointer ${
              outcome === "OK"
                ? "bg-emerald-600 text-white border-emerald-600 font-bold shadow-xs scale-105"
                : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300"
            }`}
          >
            OK
          </button>

          <button
            type="button"
            title={
              outcome === "CALLBACK" ? "Click to clear Callback" : "Mark as Callback (Customer asked to call back)"
            }
            disabled={isSaving}
            onClick={() => onOutcomeChange(outcome === "CALLBACK" ? null : "CALLBACK")}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all cursor-pointer ${
              outcome === "CALLBACK"
                ? "bg-amber-500 text-white border-amber-500 font-bold shadow-xs scale-105"
                : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 hover:border-amber-300"
            }`}
          >
            Callback
          </button>

          <button
            type="button"
            title={
              isNotInterested(outcome)
                ? "Click to clear Not Interested"
                : "Mark as Not Interested (Customer doesn't want to buy)"
            }
            disabled={isSaving}
            onClick={() => onOutcomeChange(isNotInterested(outcome) ? null : "NOT_INTERESTED")}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all cursor-pointer ${
              isNotInterested(outcome)
                ? "bg-rose-600 text-white border-rose-600 font-bold shadow-xs scale-105"
                : "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100 hover:border-rose-300"
            }`}
          >
            Not Interested
          </button>
        </div>
      </div>
    </li>
  );
}
