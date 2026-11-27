"use client";

/**
 * Presentational recovery list — stats + filters + hot carts + cold leads.
 * Each row includes one-tap Call + WhatsApp (Nudge), followed by small
 * one-word disposition buttons: OK, Callback, Declined.
 */

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, Phone, Snowflake, Search } from "lucide-react";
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

type FilterType = "ALL" | "PENDING" | "OK" | "CALLBACK" | "DECLINED";

const VALID_FILTERS: FilterType[] = ["ALL", "PENDING", "OK", "CALLBACK", "DECLINED"];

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
  const [filter, setFilterState] = useState<FilterType>(() =>
    initialFilter && VALID_FILTERS.includes(initialFilter as FilterType)
      ? (initialFilter as FilterType)
      : "ALL",
  );
  const [search, setSearchState] = useState(initialSearch ?? "");

  const syncUrl = (nextFilter: FilterType, nextSearch: string) => {
    if (typeof window === "undefined") return;
    const p = new URLSearchParams(window.location.search);
    if (nextFilter === "ALL") p.delete("filter");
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
  const okCount = allCarts.filter((c) => outcomes[c.id] === "OK").length;
  const callbackCount = allCarts.filter((c) => outcomes[c.id] === "CALLBACK").length;
  const declinedCount = allCarts.filter((c) => outcomes[c.id] === "DECLINED").length;
  const pendingCount = allCarts.filter((c) => !outcomes[c.id]).length;

  const matchesFilterAndSearch = (c: Cart) => {
    const outcome = outcomes[c.id] ?? null;

    if (filter === "PENDING" && outcome) return false;
    if (filter === "OK" && outcome !== "OK") return false;
    if (filter === "CALLBACK" && outcome !== "CALLBACK") return false;
    if (filter === "DECLINED" && outcome !== "DECLINED") return false;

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
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setFilter("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filter === "ALL"
                  ? "bg-brand-ink text-white shadow-xs"
                  : "bg-neutral-100 text-brand-ink hover:bg-neutral-200"
              }`}
            >
              All ({totalCarts})
            </button>
            <button
              type="button"
              onClick={() => setFilter("PENDING")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filter === "PENDING"
                  ? "bg-brand-ink text-white shadow-xs"
                  : "bg-neutral-100 text-brand-ink hover:bg-neutral-200"
              }`}
            >
              To Call ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("OK")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filter === "OK"
                  ? "bg-emerald-600 text-white shadow-xs font-bold"
                  : "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
              }`}
            >
              OK ({okCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("CALLBACK")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filter === "CALLBACK"
                  ? "bg-amber-500 text-white shadow-xs font-bold"
                  : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
              }`}
            >
              Callback ({callbackCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("DECLINED")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filter === "DECLINED"
                  ? "bg-rose-600 text-white shadow-xs font-bold"
                  : "bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100"
              }`}
            >
              Declined ({declinedCount})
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
      </div>

      {/* Hot Leads */}
      <section className="bg-white rounded-2xl border border-brand-line overflow-hidden shadow-xs">
        {filteredFresh.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-brand-ink-soft">
            {fresh.length === 0
              ? "No hot carts right now. 🎉"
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
        <section className="bg-white rounded-2xl border border-brand-line overflow-hidden shadow-xs">
          <header className="px-5 py-3 border-b border-brand-line bg-brand-cream flex items-center justify-between gap-3">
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
    <li className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-5 py-4 hover:bg-neutral-50/60 transition-colors">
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
              ● {outcome === "CALLBACK" ? "Callback" : outcome === "DECLINED" ? "Declined" : "OK"}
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
            <a
              href={`tel:+${e164(phone)}`}
              className="inline-flex items-center gap-1.5 bg-white border border-brand-ink/15 hover:border-brand-ink text-brand-ink px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors"
            >
              <Phone size={13} /> Call
            </a>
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

        {/* Small one-word option buttons right after call option: OK, Callback, Declined */}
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
              outcome === "DECLINED" ? "Click to clear Declined" : "Mark as Declined (Customer doesn't want to buy)"
            }
            disabled={isSaving}
            onClick={() => onOutcomeChange(outcome === "DECLINED" ? null : "DECLINED")}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all cursor-pointer ${
              outcome === "DECLINED"
                ? "bg-rose-600 text-white border-rose-600 font-bold shadow-xs scale-105"
                : "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100 hover:border-rose-300"
            }`}
          >
            Declined
          </button>
        </div>
      </div>
    </li>
  );
}
