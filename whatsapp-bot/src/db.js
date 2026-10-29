import postgres from 'postgres';
import { CONFIG } from './config.js';

let sql = null;

export function getDb() {
  if (!sql) {
    sql = postgres(CONFIG.DATABASE_URL, {
      prepare: false,
      max: 5,
      idle_timeout: 30,
      connect_timeout: 10
    });
  }
  return sql;
}

/**
 * Clean phone number to 10 digits
 */
export function extract10DigitPhone(raw) {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length > 10) return digits.slice(-10);
  return null;
}

/**
 * Look up order by Order ID (PRC-XXXX) or Phone Number
 */
export async function findOrderByQuery(queryStr) {
  if (!queryStr) return null;
  const db = getDb();

  // 1. Check if query contains an Order ID (PRC-XXXXXXXX)
  const prcMatch = queryStr.toUpperCase().match(/PRC-[A-Z0-9]{8}/);
  if (prcMatch) {
    const orderId = prcMatch[0];
    try {
      const rows = await db`
        SELECT 
          o.id,
          o.status,
          o.payment_method,
          o.payment_status,
          o.total_inr,
          o.items,
          o.shipping_address,
          o.created_at,
          o.awb_code,
          o.courier_name,
          o.tracking_url,
          t.status as tracking_status,
          t.status_label,
          t.last_event_activity,
          t.last_event_location,
          t.edd_at
        FROM orders o
        LEFT JOIN shipment_tracking t ON o.id = t.order_id
        WHERE o.id = ${orderId}
        LIMIT 1
      `;
      if (rows && rows.length > 0) return formatOrder(rows[0]);
    } catch (err) {
      console.error('[DB] Error finding order by ID:', err);
    }
  }

  // 2. Check if phone number is provided or extracted from sender JID
  const phone = extract10DigitPhone(queryStr);
  if (phone) {
    try {
      const rows = await db`
        SELECT 
          o.id,
          o.status,
          o.payment_method,
          o.payment_status,
          o.total_inr,
          o.items,
          o.shipping_address,
          o.created_at,
          o.awb_code,
          o.courier_name,
          o.tracking_url,
          t.status as tracking_status,
          t.status_label,
          t.last_event_activity,
          t.last_event_location,
          t.edd_at
        FROM orders o
        LEFT JOIN shipment_tracking t ON o.id = t.order_id
        WHERE (o.shipping_address->>'phone' LIKE ${'%' + phone + '%'})
        ORDER BY o.created_at DESC
        LIMIT 1
      `;
      if (rows && rows.length > 0) return formatOrder(rows[0]);
    } catch (err) {
      console.error('[DB] Error finding order by phone:', err);
    }
  }

  return null;
}

function formatOrder(row) {
  let customerName = 'Customer';
  if (row.shipping_address) {
    if (typeof row.shipping_address === 'string') {
      try {
        const addr = JSON.parse(row.shipping_address);
        customerName = addr.fullName || addr.name || customerName;
      } catch (e) {}
    } else if (typeof row.shipping_address === 'object') {
      customerName = row.shipping_address.fullName || row.shipping_address.name || customerName;
    }
  }

  let itemsList = [];
  if (row.items) {
    let rawItems = row.items;
    if (typeof rawItems === 'string') {
      try { rawItems = JSON.parse(rawItems); } catch (e) {}
    }
    if (Array.isArray(rawItems)) {
      itemsList = rawItems.map(i => ({
        name: i.name || 'Pocket RC Car',
        qty: i.qty || 1,
        variant: i.variantSlug || null
      }));
    }
  }

  return {
    id: row.id,
    status: row.status,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    totalInr: row.total_inr,
    customerName,
    items: itemsList,
    createdAt: row.created_at,
    courierName: row.courier_name,
    awbCode: row.awb_code,
    trackingStatus: row.tracking_status || row.status,
    statusLabel: row.status_label || (row.status === 'DELIVERED' ? 'Delivered' : (row.status === 'SHIPPED' ? 'Shipped & In-Transit' : row.status)),
    lastActivity: row.last_event_activity,
    lastLocation: row.last_event_location,
    eddAt: row.edd_at,
    trackingUrl: row.tracking_url || `https://pocketrccars.com/order/${row.id}`
  };
}
