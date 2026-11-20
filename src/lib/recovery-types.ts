import { formatINR } from "@/lib/utils";

export const MIN_AGE_MIN = 5;
export const FRESH_DAYS = 14;
export const COLD_DAYS = 90;

export type Addr = { fullName?: string; phone?: string; city?: string; state?: string };
export type Item = { skuId?: string; name?: string; qty?: number };
export type Cart = {
  id: string;
  kind: "order" | "lead";
  status: string;
  items: unknown;
  shippingAddress: unknown;
  totalInr: number;
  paymentMethod: string;
  source: string;
  customerId: string;
  placedAt: Date;
  outcome?: string | null;
  outcomeUpdatedAt?: Date | null;
};

export type RecoveryData = {
  fresh: Cart[];
  cold: Cart[];
  freshValue: number;
  coldValue: number;
};

/** Normalise a stored 10-digit Indian number to +91 E.164 (for wa.me / tel:). */
export function e164(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

export function ageLabel(d: Date | string | number, nowMs: number): string {
  const time = d instanceof Date ? d.getTime() : new Date(d).getTime();
  const mins = Math.max(0, Math.floor((nowMs - time) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

/** WhatsApp deep link to the CUSTOMER (not the store) with a recovery nudge. */
export function recoveryWaLink(
  phone: string,
  name: string,
  ref: string,
  totalInr: number,
  kind: "order" | "lead",
): string {
  const first = (name || "there").split(" ")[0];
  const msg =
    kind === "lead"
      ? `Hi ${first}! This is Pocket RC Cars 🏎️ — you were ordering with us ` +
        `(${formatINR(totalInr)}) but didn't finish. Want me to help you ` +
        `complete it? You can pay online or Cash on Delivery, whichever is ` +
        `easier. Just reply here 🙂`
      : `Hi ${first}! This is Pocket RC Cars 🏎️ — you started an order ` +
        `(${ref}) for ${formatINR(totalInr)} but the payment didn't go ` +
        `through. Want me to help you finish it? You can also pay Cash on ` +
        `Delivery if that's easier. Just reply here 🙂`;
  return `https://wa.me/${e164(phone)}?text=${encodeURIComponent(msg)}`;
}

