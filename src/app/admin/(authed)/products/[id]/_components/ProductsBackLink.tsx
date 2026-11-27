"use client";

import { useEffect, useState } from "react";
import { AdminBackLink } from "@/components/admin/AdminNav";
import { PRODUCTS_QUERY_KEY } from "../../constants";

/** "← Products" (or previous admin page) that preserves the operator's last filters. */
export function ProductsBackLink({ label = "Products" }: { label?: string }) {
  const [fallbackHref, setFallbackHref] = useState("/admin/products");

  useEffect(() => {
    try {
      const qs = sessionStorage.getItem(PRODUCTS_QUERY_KEY) ?? "";
      if (qs) setFallbackHref(`/admin/products?${qs}`);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return <AdminBackLink fallbackHref={fallbackHref} fallbackLabel={label} />;
}
