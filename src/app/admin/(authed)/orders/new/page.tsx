/**
 * /admin/orders/new — manual order creation.
 *
 * Used when a customer reaches Sandeep/Syed/Hassan on WhatsApp or phone
 * instead of buying on the website. Admin fills out customer + product +
 * optional direct-call discount, clicks Generate, Razorpay sends the
 * customer an SMS+email payment link, and the same downstream pipeline
 * (Shiprocket, confirmation email, admin dashboard) runs unchanged once
 * the customer pays.
 *
 * The actual logic lives in POST /api/admin/orders/create — this page
 * is just a server shell that gates by requireAdmin and hands the SKU
 * catalog to the client form.
 */

import { requireAdmin } from "@/lib/admin-auth";
import { getVisibleProducts } from "@/lib/products";
import { PageHeader } from "@/components/admin/PageHeader";
import { CreateOrderForm } from "./CreateOrderForm";

export const dynamic = "force-dynamic";

export default async function AdminCreateManualOrderPage() {
  await requireAdmin();
  // Surface every public SKU + every colour variant. Hidden / internal SKUs
  // are excluded (manual orders shouldn't touch the ₹1 QA SKU).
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
    <div className="max-w-4xl">
      <PageHeader
        back={{ href: "/admin/orders?view=manual", label: "Orders" }}
        title="New manual order"
        description="Use this when a customer reaches you on WhatsApp or phone instead of the website. Razorpay will SMS them a payment link the moment you submit."
      />
      <CreateOrderForm products={products} />
    </div>
  );
}
