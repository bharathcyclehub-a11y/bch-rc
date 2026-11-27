"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const STACK_KEY = "admin:navStack:v1";
const LAST_LIST_PREFIX = "admin:lastList:v1:";
const NAV_EVENT = "admin:nav-updated";

export type AdminNavEntry = {
  pathname: string;
  url: string;
  label: string;
};

/**
 * Top-level collection / overview routes. Navigating to one of these starts a
 * fresh breadcrumb trail so sidebar navigation never accumulates stale history,
 * while drilling into any detail/editor route (/admin/orders/[id],
 * /admin/customers/[id], /admin/products/[id]/edit, etc.) pushes onto the trail.
 */
const TOP_LEVEL_PATHS = new Set<string>([
  "/admin",
  "/admin/orders",
  "/admin/products",
  "/admin/customers",
  "/admin/discounts",
  "/admin/reviews",
  "/admin/support",
  "/admin/support/tickets",
  "/admin/support/exceptions",
  "/admin/support/articles",
  "/admin/support/settings",
  "/admin/analytics",
  "/admin/analytics/shipping",
  "/admin/funnel",
  "/admin/finance",
  "/admin/recovery",
  "/admin/returns",
  "/admin/activity",
  "/admin/settings",
]);

function cap(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export function describeAdminUrl(pathname: string, qs: string): string {
  const sp = new URLSearchParams(qs);

  if (pathname === "/admin") return "Dashboard";

  if (pathname === "/admin/orders") {
    const v = sp.get("view");
    if (v === "failed") return "Failed orders";
    if (v === "pending") return "Pending orders";
    if (v === "manual") return "Manual orders";
    if (v === "all") return "All orders";
    return "Orders";
  }
  if (pathname === "/admin/orders/new") return "New manual order";
  if (pathname.startsWith("/admin/orders/")) {
    const seg = decodeURIComponent(pathname.slice("/admin/orders/".length).split("/")[0] ?? "");
    return seg ? `Order ${seg}` : "Order";
  }

  if (pathname === "/admin/customers") {
    const view = sp.get("view");
    const seg = sp.get("segment");
    if (view && view !== "all") return `Customers (${cap(view)})`;
    if (seg && seg !== "all") return `${cap(seg)} customers`;
    return "Customers";
  }
  if (pathname.startsWith("/admin/customers/")) return "Customer";

  if (pathname === "/admin/products") {
    const status = sp.get("status");
    if (status && status !== "all") return `Products (${cap(status)})`;
    return "Products";
  }
  if (pathname === "/admin/products/new") return "New product";
  if (pathname.startsWith("/admin/products/")) {
    if (pathname.endsWith("/edit")) return "Edit product";
    return "Product";
  }

  if (pathname === "/admin/recovery") {
    const f = sp.get("filter");
    if (f === "PENDING") return "Cart recovery (To Call)";
    if (f === "CALLBACK") return "Cart recovery (Callback)";
    if (f === "OK") return "Cart recovery (OK)";
    if (f === "DECLINED") return "Cart recovery (Declined)";
    return "Cart recovery";
  }

  if (pathname === "/admin/returns") return "Returns / RTO";

  if (pathname === "/admin/reviews") {
    const tab = sp.get("tab");
    return tab ? `Reviews (${cap(tab)})` : "Reviews";
  }

  if (pathname === "/admin/discounts") {
    const status = sp.get("status");
    return status && status !== "all" ? `Discounts (${cap(status)})` : "Discounts";
  }
  if (pathname.startsWith("/admin/discounts/")) return "Discount";

  if (pathname === "/admin/support") return "Support";
  if (pathname === "/admin/support/tickets") {
    const v = sp.get("view");
    if (v && v !== "open") return `Tickets (${cap(v)})`;
    return "Tickets";
  }
  if (pathname.startsWith("/admin/support/tickets/")) return "Ticket";

  if (pathname === "/admin/support/exceptions") {
    const tab = sp.get("tab");
    if (tab && tab !== "open") return `Shipment exceptions (${cap(tab)})`;
    return "Shipment exceptions";
  }

  if (pathname === "/admin/support/articles") return "Help articles";
  if (pathname.startsWith("/admin/support/articles/")) return "Help article";
  if (pathname === "/admin/support/settings") return "Support settings";

  if (pathname === "/admin/activity") return "Activity";
  if (pathname === "/admin/finance") return "Finance";
  if (pathname === "/admin/funnel") return "Funnel";
  if (pathname === "/admin/analytics") return "Analytics";
  if (pathname === "/admin/analytics/shipping") return "Shipping costs";
  if (pathname === "/admin/settings") return "Settings";

  return "Back";
}

function readStack(): AdminNavEntry[] {
  try {
    const raw = sessionStorage.getItem(STACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStack(stack: AdminNavEntry[]) {
  try {
    sessionStorage.setItem(STACK_KEY, JSON.stringify(stack.slice(-12)));
    window.dispatchEvent(new Event(NAV_EVENT));
  } catch {
    // Private mode / storage blocked
  }
}

/**
 * Record the current admin URL into the in-tab navigation stack and (if it is a
 * top-level list page) remember its exact filter query string. Also callable by
 * client components that update query params via `window.history.replaceState`.
 */
export function recordAdminNavigation(pathname: string, qs: string) {
  if (typeof window === "undefined" || !pathname.startsWith("/admin")) return;
  const cleanQs = qs.replace(/^\?/, "");
  const url = cleanQs ? `${pathname}?${cleanQs}` : pathname;
  const label = describeAdminUrl(pathname, cleanQs);
  const entry: AdminNavEntry = { pathname, url, label };

  if (TOP_LEVEL_PATHS.has(pathname)) {
    try {
      sessionStorage.setItem(`${LAST_LIST_PREFIX}${pathname}`, url);
    } catch {
      // Ignore storage errors
    }
    writeStack([entry]);
    return;
  }

  const stack = readStack();
  if (stack.length === 0) {
    writeStack([entry]);
    return;
  }

  const top = stack[stack.length - 1];
  if (top.pathname === pathname) {
    // Same resource (e.g. tab switch ?tab=variants on a product page): update in place.
    stack[stack.length - 1] = entry;
    writeStack(stack);
    return;
  }

  // If returning to a pathname already earlier in the stack, pop everything above it
  // so Order -> Customer -> Back to Order retains Failed Orders right below Order!
  const existingIdx = stack.findIndex((s) => s.pathname === pathname);
  if (existingIdx >= 0) {
    const trimmed = stack.slice(0, existingIdx + 1);
    trimmed[existingIdx] = entry;
    writeStack(trimmed);
    return;
  }

  stack.push(entry);
  writeStack(stack);
}

function resolveBackTarget(
  currentPathname: string,
  fallbackHref: string,
  fallbackLabel: string,
): { href: string; label: string } {
  if (typeof window === "undefined") {
    return { href: fallbackHref, label: fallbackLabel };
  }

  const stack = readStack();
  const idx = stack.map((s) => s.pathname).lastIndexOf(currentPathname);
  if (idx > 0) {
    const prev = stack[idx - 1];
    if (prev && prev.pathname !== currentPathname) {
      return { href: prev.url, label: prev.label };
    }
  } else if (idx === -1 && stack.length > 0) {
    const top = stack[stack.length - 1];
    if (top.pathname !== currentPathname) {
      return { href: top.url, label: top.label };
    }
  }

  // Fallback for direct / new-tab opens: check if we have a remembered filter URL
  // for the fallback list path (e.g. /admin/orders -> /admin/orders?view=failed).
  const fallbackPath = fallbackHref.split("?")[0] ?? fallbackHref;
  try {
    const remembered = sessionStorage.getItem(`${LAST_LIST_PREFIX}${fallbackPath}`);
    if (remembered) {
      const qIdx = remembered.indexOf("?");
      const remQs = qIdx >= 0 ? remembered.slice(qIdx + 1) : "";
      return {
        href: remembered,
        label: describeAdminUrl(fallbackPath, remQs) || fallbackLabel,
      };
    }
  } catch {
    // Ignore storage errors
  }

  return { href: fallbackHref, label: fallbackLabel };
}

function TrackerInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const qs = searchParams?.toString() ?? "";

  useEffect(() => {
    if (!pathname) return;
    // Read window.location.search as fallback in case a client view used replaceState
    const liveQs = typeof window !== "undefined" ? window.location.search.replace(/^\?/, "") : qs;
    recordAdminNavigation(pathname, qs || liveQs);
  }, [pathname, qs]);

  return null;
}

export function AdminNavTracker() {
  return (
    <Suspense fallback={null}>
      <TrackerInner />
    </Suspense>
  );
}

export function AdminBackLink({
  fallbackHref,
  fallbackLabel,
  className,
}: {
  fallbackHref: string;
  fallbackLabel: string;
  className?: string;
}) {
  const pathname = usePathname() ?? "";
  const [target, setTarget] = useState<{ href: string; label: string }>({
    href: fallbackHref,
    label: fallbackLabel,
  });

  useEffect(() => {
    const sync = () => {
      setTarget(resolveBackTarget(pathname, fallbackHref, fallbackLabel));
    };
    sync();
    window.addEventListener(NAV_EVENT, sync);
    return () => window.removeEventListener(NAV_EVENT, sync);
  }, [pathname, fallbackHref, fallbackLabel]);

  return (
    <Link
      href={target.href}
      className={cn(
        "-ml-1 mb-2 inline-flex h-8 items-center gap-1.5 rounded-md px-1 text-[13px] font-medium text-admin-muted hover:text-brand-ink max-md:h-10",
        className,
      )}
    >
      <ArrowLeft size={15} aria-hidden />
      {target.label}
    </Link>
  );
}
