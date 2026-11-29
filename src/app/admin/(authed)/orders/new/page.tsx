/**
 * /admin/orders/new — manual order creation & invoice OCR auto-fill.
 *
 * Supports:
 *   1. Direct Bill / Invoice Upload: Drop an invoice PDF or image, auto-saves
 *      to Google Drive ("PRC Manual Order Invoices"), extracts all customer,
 *      items, pricing, and invoice metadata via Gemini 2.5 Flash Vision OCR,
 *      and pre-fills the form.
 *   2. Offline Sales Tracking: Mark directly as PAID (in-store / cash / UPI)
 *      to record and track offline retail sales in dashboard analytics.
 *   3. Payment Link Generation: Razorpay SMS/email link for phone/WhatsApp buyers.
 */

import { requireAdmin } from "@/lib/admin-auth";
import { getVisibleProducts } from "@/lib/products";
import { PageHeader } from "@/components/admin/PageHeader";
import { CreateOrderForm } from "./CreateOrderForm";

export const dynamic = "force-dynamic";

export default async function AdminCreateManualOrderPage() {
  await requireAdmin();

  // Surface every public SKU + colour variants
  const products = getVisibleProducts().map((p) => ({
    id: p.id,
    name: p.name,
    retailINR: p.retailINR,
    heroImage: p.heroImage,
    colors: p.colors?.map((c) => ({
      name: c.name,
      slug: c.slug,
      stock: c.stock,
    })),
  }));

  return (
    <div className="max-w-4xl space-y-4">
      <PageHeader
        back={{ href: "/admin/orders?view=manual", label: "Orders" }}
        title="New manual order"
        description="Upload a bill/invoice (PDF or image) to auto-fill details and store it in Google Drive, or enter customer details manually. Record offline sales or generate a Razorpay payment link."
      />
      <CreateOrderForm products={products} />
    </div>
  );
}
