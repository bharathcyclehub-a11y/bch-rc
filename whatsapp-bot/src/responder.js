import { findOrderByQuery, extract10DigitPhone } from './db.js';
import { quickClassify, callGemini } from './intent.js';
import { CONFIG } from './config.js';

const SYSTEM_PROMPT = `
You are the official WhatsApp Assistant for "Pocket RC Cars" (pocketrccars.com).
You represent the brand with enthusiasm, polite professional demeanor, and deep product knowledge.

Core Facts about Pocket RC Cars:
- What we sell: High-performance Micro RC Drift Cars (1:64 scale and 1:16 scale models like BMW M4 DTM, Mercedes AMG GT3, Nissan GT-R R35, Porsche 911).
- Key specs: Proportional 2.4GHz digital steering & throttle, rechargeable lithium battery via USB-C cable (included), 20-30 mins runtime.
- In the box: Micro car, 2.4GHz remote controller, 4x drift slick tires, 4x rubber racing tires, mini road cones, USB-C charging cable, instruction guide.
- Shipping & Delivery: Ships from Bengaluru via Express Courier (Delhivery / Blue Dart). Delivered within 3-5 business days across India.
- Website: https://pocketrccars.com
- Policies: 7-day replacement for manufacturing defects, secure UPI/Card checkout, partial-prepaid COD.

Guidelines:
- Keep responses short, clear, and WhatsApp-friendly (use bolding like *text* and clean bullet points).
- Maximum 3-4 sentences or short bullets.
- Do NOT make up false delivery promises or invent fake tracking numbers.
- If unsure or customer demands human/refund/cancellation, offer human escalation.
`;

/**
 * Main response dispatcher
 */
export async function generateResponse({ senderPhone, messageText, hasMedia }) {
  const cleanText = (messageText || '').trim();

  // 1. Fast classification check
  const preCheck = quickClassify(cleanText, hasMedia);
  const intent = preCheck ? preCheck.intent : null;

  // 2. Handle Casual Closings / Avoidable Messages
  if (intent === 'CASUAL_CLOSING') {
    return {
      action: 'react',
      emoji: '👍',
      logReason: 'Acknowledged closing with emoji reaction'
    };
  }

  // 3. Handle Spam
  if (intent === 'SPAM') {
    return {
      action: 'ignore',
      logReason: 'Silently dropped promotional / spam message'
    };
  }

  // 4. Handle Customer UGC Photo / Video / Review
  if (intent === 'UGC_PHOTO_REVIEW') {
    return {
      action: 'reply',
      text: 
`🏎️💨 *Thank you so much for sharing!*

We absolutely love seeing our micro RC cars in action! 🔥 We hope you are having a fantastic time drifting with it.

If you ever need tuning tips, spare wheels, or have questions, feel free to reply right here anytime. Happy drifting! 🏁⚡`,
      logReason: 'Warmly thanked customer for photo / review'
    };
  }

  // 5. Look up DB for potential order matching
  let matchedOrder = null;
  const hasPrcId = /PRC-[A-Z0-9]{8}/i.test(cleanText);
  if (hasPrcId || intent === 'ORDER_TRACKING' || intent === 'COMPLAINT_ESCALATION') {
    matchedOrder = await findOrderByQuery(cleanText) || await findOrderByQuery(senderPhone);
  }

  // 6. Handle Complaint / Escalation
  if (intent === 'COMPLAINT_ESCALATION') {
    let orderSnippet = '';
    if (matchedOrder) {
      orderSnippet = `\n📌 *Order ID*: #${matchedOrder.id} (${matchedOrder.items.map(i => i.name).join(', ') || 'RC Car'})`;
    }
    return {
      action: 'reply',
      text: 
`⚠️ *Pocket RC Support — High Priority*

Hi there, we're truly sorry for the frustration and inconvenience caused.

Your message has been escalated with *URGENT priority* directly to our founder and core management team.${orderSnippet}

A senior team member is reviewing your details and will contact you directly to resolve this for you as quickly as possible. 🙏`,
      logReason: 'Escalated complaint to founder / management'
    };
  }

  // 7. Handle Order Tracking
  if (intent === 'ORDER_TRACKING' || hasPrcId) {
    if (matchedOrder) {
      const itemsStr = matchedOrder.items.map(i => `${i.qty}x ${i.name}`).join(', ') || 'Pocket RC Car';
      const trackingUrl = matchedOrder.trackingUrl || `https://pocketrccars.com/order/${matchedOrder.id}`;
      const awb = matchedOrder.awbCode || 'Pending booking';
      const courier = matchedOrder.courierName || 'Delhivery Express';
      
      let statusEmoji = '📦';
      if (matchedOrder.status === 'DELIVERED') statusEmoji = '✅';
      else if (matchedOrder.status === 'SHIPPED') statusEmoji = '🚚';
      else if (matchedOrder.status === 'PACKED') statusEmoji = '📦';

      let updateDetails = '';
      if (matchedOrder.lastActivity) {
        updateDetails = `\n📍 *Latest Scan*: ${matchedOrder.lastActivity}${matchedOrder.lastLocation ? ` at ${matchedOrder.lastLocation}` : ''}`;
      }

      let eddDetails = '';
      if (matchedOrder.eddAt) {
        try {
          const d = new Date(matchedOrder.eddAt);
          eddDetails = `\n🗓️ *Estimated Delivery*: ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;
        } catch (e) {}
      }

      return {
        action: 'reply',
        text: 
`🏎️ *Pocket RC Cars — Order Update*

Hi *${matchedOrder.customerName}*! Here is the latest status for your order *#${matchedOrder.id}*:

${statusEmoji} *Status*: *${matchedOrder.statusLabel}*
🏎️ *Items*: ${itemsStr}
🚚 *Courier*: ${courier}
🏷️ *AWB / Waybill*: \`${awb}\`${updateDetails}${eddDetails}

🔗 *Live Tracking*: ${trackingUrl}

If you need any assistance, feel free to reply here! 🏁`,
        logReason: `Returned order tracking for #${matchedOrder.id}`
      };
    } else {
      return {
        action: 'reply',
        text: 
`👋 *Hello from Pocket RC Cars!*

To check your live order and shipment status, could you please share your *10-character Order ID* (e.g. \`PRC-3RSJCZTY\`) or the phone number you used during checkout?

We'll look it up for you instantly! 🏎️💨`,
        logReason: 'Asked customer for Order ID or phone number'
      };
    }
  }

  // 8. General Product / Store Inquiries -> Use Gemini 3.8 Flash
  try {
    const aiAnswer = await callGemini(
      `Customer query: "${cleanText}"\nPlease answer succinctly and helpfully:`,
      SYSTEM_PROMPT
    );

    if (aiAnswer) {
      return {
        action: 'reply',
        text: aiAnswer,
        logReason: 'Answered via Gemini 3.8 Flash'
      };
    }
  } catch (err) {
    console.error('[Responder] Gemini error:', err);
  }

  // 9. Standard Graceful Fallback
  return {
    action: 'reply',
    text: 
`👋 *Hello from Pocket RC Cars!*

Thanks for reaching out! How can we assist you today?
- 📦 Track your order (send your *PRC-XXXXXXXX* Order ID)
- 🏎️ Questions about our 1:64 micro drift cars
- 📸 Sharing product photos / unboxing reviews
- 🛠️ Technical support & spare parts

Visit us anytime at *pocketrccars.com*! 🏎️💨`,
    logReason: 'Sent standard friendly welcome menu'
  };
}
