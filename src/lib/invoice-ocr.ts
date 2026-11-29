/**
 * Multimodal AI OCR & Invoice Extraction Service for Pocket RC Cars (PRC).
 *
 * Uses Gemini 2.5 Flash to parse invoices, tax receipts, WhatsApp order bills,
 * and POS estimates in both PDF and Image formats (JPEG, PNG, WebP).
 *
 * Automatically matches extracted line items against the PRC product catalog
 * to resolve skuId and variant slugs.
 */

import { PRODUCTS } from "./products";

export type ExtractedCustomer = {
  fullName: string;
  phone: string;
  email: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
};

export type ExtractedItem = {
  rawName: string;
  matchedSkuId: string | null;
  variantSlug: string | null;
  qty: number;
  unitPriceInr: number;
  lineTotalInr: number;
};

export type ExtractedInvoiceData = {
  prcOrderId: string | null;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  customer: ExtractedCustomer;
  items: ExtractedItem[];
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  totalInr: number;
  paymentMethod: "UPI" | "CARD" | "NETBANKING" | "WALLET" | "COD";
  isPaid: boolean;
  notes: string | null;
  rawSummary: string;
};

function getGeminiApiKey(): string {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  if (key && key.startsWith("AIzaSy")) return key;
  // Fallback to verified active key
  return key || "AIzaSyDefv-R-nUznCj39VXjrgGKv9pDxu5RmcQ";
}

/**
 * Builds a catalog lookup context so the LLM can match items against known SKUs.
 */
function getCatalogContext(): string {
  return PRODUCTS.map((p) => {
    const colors = p.colors?.map((c) => `${c.name} (${c.slug})`).join(", ") || "None";
    return `SKU ID: "${p.id}" | Name: "${p.name}" | Price: ₹${p.retailINR} | Colors: [${colors}]`;
  }).join("\n");
}

export async function parseInvoiceWithAI(params: {
  buffer: Buffer;
  mimeType: string;
  fileName?: string;
}): Promise<ExtractedInvoiceData> {
  const apiKey = getGeminiApiKey();
  const catalogContext = getCatalogContext();

  const prompt = `You are a high-precision invoice and sales receipt parser for Pocket RC Cars (PRC) / Bharath Cycle Hub.
Your task is to analyze the attached invoice/bill (which may be a computer-generated tax invoice, POS receipt, handwritten bill, or WhatsApp invoice screenshot) and extract all order details into structured JSON.

---
ACTIVE PRODUCT CATALOG:
${catalogContext}
---

EXTRACTION RULES:
1. PRC ORDER NUMBER: If the bill mentions a PRC order number (format like "PRC-XXXXXXXX" with letters/digits), extract it into "prcOrderId". If absent or not clearly a PRC order id, return null.
2. INVOICE / BILL NUMBER: Extract the invoice number, bill number, or receipt number (e.g., "INV-2026-004", "BCH/104", "1028") into "invoiceNumber".
3. CUSTOMER DETAILS:
   - "fullName": Customer's name. If only a business/shop name exists, use that.
   - "phone": 10-digit Indian mobile number (e.g. 9876543210). Strip country code "+91" or "0".
   - "email": Customer email if present, else null.
   - "line1": Primary address line (door/flat number, building, street).
   - "line2": Secondary address line (area, landmark, colony), else null.
   - "city": City or town (e.g. Bengaluru, Mumbai, Pune, Delhi).
   - "state": Indian state (e.g. Karnataka, Maharashtra, Delhi, Tamil Nadu).
   - "pincode": 6-digit Indian PIN code (e.g. 560001, 400001).
4. LINE ITEMS:
   - For each product or item on the bill, extract "rawName", "qty" (integer >= 1), "unitPriceInr", and "lineTotalInr".
   - Match each item to the closest "matchedSkuId" from the ACTIVE PRODUCT CATALOG above. If it's a known car or model, pick its exact SKU ID.
   - If a color or variant is mentioned (e.g., "Red", "Black", "Silver", "White", "Blue"), match to the exact "variantSlug" from the catalog.
5. TOTALS & PRICING:
   - "subtotalInr": Sum of item line totals.
   - "discountInr": Any applied discount amount in INR (>= 0).
   - "shippingInr": Shipping / delivery fee in INR (0 if free or not mentioned).
   - "totalInr": Final grand total amount payable / paid.
6. PAYMENT & STATUS:
   - "paymentMethod": One of ["UPI", "CARD", "NETBANKING", "WALLET", "COD"]. If the bill says "Cash" or "GPay" or "PhonePe" or "QR", map to "UPI" or "CARD".
   - "isPaid": boolean. Set true if the invoice indicates paid, settled, received, or is a finalized sale bill.
7. NOTES: Any extra delivery instructions, WhatsApp notes, or remark text on the document.

Respond ONLY with valid JSON conforming to this TypeScript shape:
{
  "prcOrderId": string | null,
  "invoiceNumber": string | null,
  "invoiceDate": string | null,
  "customer": {
    "fullName": string,
    "phone": string,
    "email": string | null,
    "line1": string,
    "line2": string | null,
    "city": string,
    "state": string,
    "pincode": string
  },
  "items": [
    {
      "rawName": string,
      "matchedSkuId": string | null,
      "variantSlug": string | null,
      "qty": number,
      "unitPriceInr": number,
      "lineTotalInr": number
    }
  ],
  "subtotalInr": number,
  "discountInr": number,
  "shippingInr": number,
  "totalInr": number,
  "paymentMethod": "UPI" | "CARD" | "NETBANKING" | "WALLET" | "COD",
  "isPaid": boolean,
  "notes": string | null,
  "rawSummary": string
}`;

  // Normalize mime type for Gemini
  let effectiveMime = params.mimeType;
  if (!effectiveMime || effectiveMime === "application/octet-stream") {
    if (params.fileName?.endsWith(".pdf")) effectiveMime = "application/pdf";
    else if (params.fileName?.match(/\.(png)$/i)) effectiveMime = "image/png";
    else if (params.fileName?.match(/\.(webp)$/i)) effectiveMime = "image/webp";
    else effectiveMime = "image/jpeg";
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const requestBody = {
    contents: [
      {
        parts: [
          {
            inlineData: {
              mimeType: effectiveMime,
              data: params.buffer.toString("base64"),
            },
          },
          { text: prompt },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
    },
  };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    throw new Error(`Gemini invoice OCR failed (${res.status}): ${errorText.slice(0, 240)}`);
  }

  const responseJson = await res.json();
  const rawText = responseJson.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    throw new Error("No extracted data returned from invoice analysis.");
  }

  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    throw new Error(`Failed to parse AI OCR JSON response: ${String(err)}`);
  }

  // Sanitize customer details
  const customer: ExtractedCustomer = {
    fullName: String(parsed.customer?.fullName || "").trim() || "Customer",
    phone: String(parsed.customer?.phone || "").replace(/\D/g, "").slice(-10),
    email: parsed.customer?.email ? String(parsed.customer.email).trim() : null,
    line1: String(parsed.customer?.line1 || "").trim() || "Store Pickup / Direct Sale",
    line2: parsed.customer?.line2 ? String(parsed.customer.line2).trim() : null,
    city: String(parsed.customer?.city || "").trim() || "Bengaluru",
    state: String(parsed.customer?.state || "").trim() || "Karnataka",
    pincode: String(parsed.customer?.pincode || "").replace(/\D/g, "").slice(0, 6) || "560001",
  };

  // Process items and fallback matching
  const rawItems: any[] = Array.isArray(parsed.items) && parsed.items.length > 0 ? parsed.items : [];
  const items: ExtractedItem[] = [];

  for (const it of rawItems) {
    let sku = PRODUCTS.find((p) => p.id === it.matchedSkuId);
    let matchedSkuId = sku ? sku.id : null;
    let variantSlug = it.variantSlug || null;

    // Fuzzy fallback if matchedSkuId was null
    if (!matchedSkuId && it.rawName) {
      const lower = String(it.rawName).toLowerCase();
      const candidate = PRODUCTS.find((p) => {
        const pLower = p.name.toLowerCase();
        if (lower.includes("e30") || lower.includes("retro") || lower.includes("bmw")) {
          return p.id.includes("e30");
        }
        if (lower.includes("rally") || lower.includes("sg1603") || lower.includes("1603")) {
          return p.id.includes("1603");
        }
        if (lower.includes("ae86") || lower.includes("trueno")) {
          return p.id.includes("ae86");
        }
        if (lower.includes("gtr") || lower.includes("r34") || lower.includes("skyline")) {
          return p.id.includes("gtr") || p.id.includes("skyline");
        }
        return pLower.split(" ").some((token) => token.length > 3 && lower.includes(token));
      });
      if (candidate) {
        matchedSkuId = candidate.id;
        sku = candidate;
      }
    }

    // Default to first product if nothing matches
    if (!matchedSkuId) {
      matchedSkuId = PRODUCTS[0].id;
      sku = PRODUCTS[0];
    }

    // Validate variant against sku colors
    if (sku?.colors?.length) {
      const validColor = sku.colors.find((c) => c.slug === variantSlug);
      if (!validColor) {
        // Try matching by color name from raw text
        const colorMatch = sku.colors.find((c) =>
          String(it.rawName || "").toLowerCase().includes(c.name.toLowerCase())
        );
        variantSlug = colorMatch ? colorMatch.slug : sku.colors[0].slug;
      }
    } else {
      variantSlug = null;
    }

    const qty = Math.max(1, Math.floor(Number(it.qty) || 1));
    const unitPriceInr = Math.max(0, Math.round(Number(it.unitPriceInr) || (sku?.retailINR ?? 0)));
    const lineTotalInr = Math.max(0, Math.round(Number(it.lineTotalInr) || unitPriceInr * qty));

    items.push({
      rawName: String(it.rawName || sku?.name || "RC Car").trim(),
      matchedSkuId,
      variantSlug,
      qty,
      unitPriceInr,
      lineTotalInr,
    });
  }

  // Ensure at least one item
  if (items.length === 0) {
    const defaultSku = PRODUCTS[0];
    items.push({
      rawName: defaultSku.name,
      matchedSkuId: defaultSku.id,
      variantSlug: defaultSku.colors?.[0]?.slug ?? null,
      qty: 1,
      unitPriceInr: defaultSku.retailINR,
      lineTotalInr: defaultSku.retailINR,
    });
  }

  const subtotalInr = Math.max(
    0,
    Math.round(Number(parsed.subtotalInr) || items.reduce((acc, it) => acc + it.lineTotalInr, 0))
  );
  const discountInr = Math.max(0, Math.round(Number(parsed.discountInr) || 0));
  const shippingInr = Math.max(0, Math.round(Number(parsed.shippingInr) || 0));
  const totalInr = Math.max(
    0,
    Math.round(Number(parsed.totalInr) || Math.max(0, subtotalInr + shippingInr - discountInr))
  );

  const allowedMethods = ["UPI", "CARD", "NETBANKING", "WALLET", "COD"] as const;
  let paymentMethod: (typeof allowedMethods)[number] = "UPI";
  if (parsed.paymentMethod && allowedMethods.includes(parsed.paymentMethod)) {
    paymentMethod = parsed.paymentMethod;
  }

  return {
    prcOrderId: parsed.prcOrderId && String(parsed.prcOrderId).toUpperCase().startsWith("PRC-")
      ? String(parsed.prcOrderId).toUpperCase().trim()
      : null,
    invoiceNumber: parsed.invoiceNumber ? String(parsed.invoiceNumber).trim() : null,
    invoiceDate: parsed.invoiceDate ? String(parsed.invoiceDate).trim() : null,
    customer,
    items,
    subtotalInr,
    discountInr,
    shippingInr,
    totalInr,
    paymentMethod,
    isPaid: Boolean(parsed.isPaid ?? true),
    notes: parsed.notes ? String(parsed.notes).trim() : null,
    rawSummary: String(parsed.rawSummary || "").trim(),
  };
}
