import express from 'express';
import QRCode from 'qrcode';
import { CONFIG } from './config.js';
import { generateResponse } from './responder.js';
import { getDb } from './db.js';

export function createServer(botInstance) {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health endpoint
  app.get('/health', (req, res) => {
    const antibanStats = botInstance.sock?.antiban?.getStats?.() || null;
    res.json({
      status: 'ok',
      isReady: botInstance.isReady,
      user: botInstance.connectedUser,
      uptimeSec: Math.floor((Date.now() - botInstance.startTime) / 1000),
      antiban: antibanStats ? {
        risk: antibanStats.health?.risk || 'low',
        score: antibanStats.health?.score || 0,
        warmupDay: antibanStats.warmUp?.day || 1,
        dailyLimit: antibanStats.warmUp?.todayLimit || 15,
        todaySent: antibanStats.warmUp?.todaySent || 0,
        rateLimits: antibanStats.rateLimiter?.limits || null
      } : null
    });
  });

  // QR image route
  app.get('/qr', async (req, res) => {
    if (!botInstance.currentQr) {
      if (botInstance.isReady) {
        return res.status(200).send('WhatsApp is already connected!');
      }
      return res.status(503).send('QR Code is generating... please refresh in 2 seconds.');
    }
    try {
      const qrDataUrl = await QRCode.toDataURL(botInstance.currentQr, { scale: 8, margin: 2 });
      const imgBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Length': imgBuffer.length
      });
      res.end(imgBuffer);
    } catch (err) {
      res.status(500).send('Error generating QR image');
    }
  });

  // Simulator API
  app.post('/api/simulate', async (req, res) => {
    const { phone, text, hasMedia } = req.body;
    try {
      const result = await generateResponse({
        senderPhone: phone || '917478517474',
        messageText: text || '',
        hasMedia: Boolean(hasMedia)
      });
      res.json({ success: true, result });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Direct Send / Pending Customer Resolution
  app.post('/api/send-to-customer', async (req, res) => {
    const { phone, text } = req.body;
    if (!phone) return res.status(400).json({ success: false, error: 'Phone number is required' });
    if (!botInstance.isReady || !botInstance.sock) {
      return res.status(503).json({ success: false, error: 'WhatsApp bot is not connected yet' });
    }

    try {
      const digits = phone.replace(/\D/g, '');
      const fullPhone = digits.length === 10 ? '91' + digits : digits;
      const jid = `${fullPhone}@s.whatsapp.net`;

      let messageToSend = (text || '').trim();
      if (!messageToSend) {
        // Auto-generate status from database
        const decision = await generateResponse({
          senderPhone: fullPhone,
          messageText: 'Where is my order?',
          hasMedia: false
        });
        messageToSend = decision.text;
      }

      if (!messageToSend) {
        return res.status(400).json({ success: false, error: 'Could not generate message for this customer' });
      }

      await botInstance.outboundQueue.enqueue(async () => {
        try {
          await botInstance.sock.sendPresenceUpdate('composing', jid);
          await new Promise(r => setTimeout(r, 2000));
          await botInstance.sock.sendPresenceUpdate('paused', jid);
        } catch (e) {}
        await botInstance.sock.sendMessage(jid, { text: messageToSend });
      });

      botInstance.logEvent({
        type: 'REPLY',
        message: `[Direct Send] Sent to ${fullPhone}: "${messageToSend.slice(0, 50)}..."`
      });

      res.json({ success: true, phone: fullPhone, sentMessage: messageToSend });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Main Web Dashboard
  app.get('/', async (req, res) => {
    let qrHtml = '';
    if (botInstance.currentQr) {
      const qrDataUrl = await QRCode.toDataURL(botInstance.currentQr, { scale: 6, margin: 2 });
      qrHtml = `
        <div class="qr-container">
          <div class="qr-badge">📱 Action Required</div>
          <h3>Scan to Link Pocket RC WhatsApp</h3>
          <p class="subtitle">Open WhatsApp on your phone &rarr; Settings / 3-dots &rarr; <b>Linked Devices</b> &rarr; <b>Link a Device</b>.</p>
          <img src="${qrDataUrl}" alt="WhatsApp QR Code" class="qr-img" />
          <p class="qr-hint">QR automatically refreshes. Keep this open until connected.</p>
        </div>
      `;
    } else if (botInstance.isReady) {
      qrHtml = `
        <div class="connected-card">
          <div class="status-indicator online"></div>
          <h2>WhatsApp Virtual Assistant Active</h2>
          <p class="connected-user">Connected Account: <code>${botInstance.connectedUser}</code></p>
          <p class="meta">Monitoring incoming customer messages 24/7 with <b>Gemini 3.8 Flash</b> + Live DB lookup.</p>
        </div>
      `;
    } else {
      qrHtml = `
        <div class="qr-container">
          <div class="status-indicator connecting"></div>
          <h3>Connecting to WhatsApp Web...</h3>
          <p class="subtitle">Generating secure session keys. Page will auto-refresh...</p>
        </div>
      `;
    }

    const logsRows = botInstance.recentLogs.slice(0, 25).map(l => `
      <tr>
        <td class="log-time">${new Date(l.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
        <td><span class="badge badge-${(l.type || 'INFO').toLowerCase()}">${l.type}</span></td>
        <td class="log-msg">${escapeHtml(l.message)}</td>
      </tr>
    `).join('') || '<tr><td colspan="3" class="no-logs">No messages processed yet. Open WhatsApp on your phone to trigger history sync!</td></tr>';

    let recentCustomerButtons = '';
    try {
      const db = getDb();
      const orders = await db`
        SELECT 
          o.id, 
          o.status, 
          o.shipping_address, 
          o.created_at
        FROM orders o
        ORDER BY o.created_at DESC 
        LIMIT 6
      `;
      recentCustomerButtons = orders.map(o => {
        const addr = o.shipping_address || {};
        const phone = (addr.phone || '').replace(/\D/g, '');
        const name = (addr.fullName || addr.name || 'Customer').split(' ')[0];
        if (!phone) return '';
        return `
          <button type="button" class="cust-pill" onclick="selectCustomer('${phone}', '${name}', '${o.id}')">
            👤 ${name} (${phone.slice(-4)}) · #${o.id.slice(-4)} [${o.status}]
          </button>
        `;
      }).filter(Boolean).join('');
    } catch (e) {
      console.warn('Dashboard orders fetch error:', e.message);
    }

    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Pocket RC — Virtual WhatsApp Assistant</title>
        <meta http-equiv="refresh" content="${botInstance.isReady ? '30' : '5'}">
        <style>
          :root {
            --bg: #090b10;
            --surface: #121620;
            --border: #22293a;
            --text: #e2e8f0;
            --muted: #8b98b0;
            --primary: #25d366;
            --primary-dim: rgba(37, 211, 102, 0.12);
            --danger: #ef4444;
            --accent: #38bdf8;
          }
          * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
          body { background: var(--bg); color: var(--text); padding: 24px; min-height: 100vh; }
          .container { max-width: 980px; margin: 0 auto; }
          header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 24px; border-bottom: 1px solid var(--border); margin-bottom: 28px; }
          .logo { display: flex; align-items: center; gap: 12px; }
          .logo h1 { font-size: 22px; font-weight: 700; letter-spacing: -0.5px; }
          .badge { padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
          .badge-success { background: var(--primary-dim); color: var(--primary); border: 1px solid var(--primary); }
          .badge-reply { background: rgba(56, 189, 248, 0.15); color: var(--accent); }
          .badge-react { background: rgba(234, 179, 8, 0.15); color: #facc15; }
          .badge-ignore { background: rgba(148, 163, 184, 0.15); color: #94a3b8; }
          .badge-warn { background: rgba(249, 115, 22, 0.15); color: #fb923c; }
          .badge-error { background: rgba(239, 68, 68, 0.15); color: var(--danger); }
          
          .cust-pill { background: #1e2638; color: #38bdf8; border: 1px solid #2d374d; border-radius: 6px; padding: 6px 10px; font-size: 11px; font-weight: 500; cursor: pointer; transition: all 0.2s; }
          .cust-pill:hover { background: #2563eb; color: white; border-color: #3b82f6; }
          .grid { display: grid; grid-template-columns: 1fr; gap: 24px; }
          @media (min-width: 768px) { .grid { grid-template-columns: 1fr 1fr; } }
          
          .card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 24px; }
          .qr-container { text-align: center; }
          .qr-badge { display: inline-block; background: #3b82f6; color: white; padding: 4px 12px; border-radius: 99px; font-size: 12px; font-weight: 600; margin-bottom: 14px; }
          .subtitle { color: var(--muted); font-size: 14px; margin-top: 6px; margin-bottom: 18px; line-height: 1.4; }
          .qr-img { background: white; padding: 12px; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); max-width: 260px; height: auto; }
          .qr-hint { font-size: 12px; color: var(--muted); margin-top: 14px; }

          .connected-card { text-align: center; padding: 15px 10px; }
          .status-indicator { width: 14px; height: 14px; border-radius: 50%; display: inline-block; margin-bottom: 12px; }
          .status-indicator.online { background: var(--primary); box-shadow: 0 0 16px var(--primary); }
          .status-indicator.connecting { background: #eab308; animation: pulse 1.5s infinite; }
          @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
          .connected-user code { background: #1e2638; padding: 4px 8px; border-radius: 6px; color: var(--accent); }
          .meta { color: var(--muted); font-size: 13px; margin-top: 14px; line-height: 1.5; }

          .sim-form { display: flex; flex-direction: column; gap: 12px; margin-top: 14px; }
          .sim-form input, .sim-form textarea { width: 100%; background: #0b0e14; border: 1px solid var(--border); border-radius: 8px; padding: 10px 14px; color: white; font-size: 13px; }
          .sim-form button { background: var(--primary); color: #000; font-weight: 600; border: none; padding: 10px 16px; border-radius: 8px; cursor: pointer; transition: opacity 0.2s; }
          .sim-form button:hover { opacity: 0.9; }
          .btn-blue { background: #3b82f6 !important; color: white !important; }
          .sim-result { margin-top: 14px; padding: 12px; background: #0b0e14; border-radius: 8px; border: 1px solid var(--border); font-size: 13px; white-space: pre-wrap; display: none; }

          table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
          th { text-align: left; padding: 10px 8px; color: var(--muted); border-bottom: 1px solid var(--border); font-size: 11px; text-transform: uppercase; }
          td { padding: 10px 8px; border-bottom: 1px solid rgba(255,255,255,0.04); vertical-align: top; }
          .log-time { color: var(--muted); font-size: 11px; width: 75px; }
          .log-msg { word-break: break-word; color: #cbd5e1; }
          .no-logs { text-align: center; color: var(--muted); padding: 30px; }
        </style>
      </head>
      <body>
        <div class="container">
          <header>
            <div class="logo">
              <span style="font-size:28px;">🏎️</span>
              <div>
                <h1>Pocket RC — Virtual WhatsApp</h1>
                <p style="font-size: 12px; color: var(--muted);">Autonomous customer assistant &amp; tracking bot</p>
              </div>
            </div>
            <div>
              <span class="badge ${botInstance.isReady ? 'badge-success' : 'badge-warn'}">
                ${botInstance.isReady ? '● Online' : '○ Pending Link'}
              </span>
            </div>
          </header>

          <div class="grid">
            <div class="card">
              ${qrHtml}
              ${botInstance.isReady ? `
                <div style="margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--border);">
                  <h4>💬 Reply to Pending Customer Right Now</h4>
                  <p class="subtitle" style="margin-bottom:8px;">Click a recent customer or enter their phone number:</p>
                  ${recentCustomerButtons ? `
                    <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
                      ${recentCustomerButtons}
                    </div>
                  ` : ''}
                  <div class="sim-form">
                    <input type="text" id="sendPhone" placeholder="Customer Phone (e.g. 7780764051)" />
                    <textarea id="sendText" rows="2" placeholder="Message (Leave empty to auto-generate from their latest order!)"></textarea>
                    <button type="button" class="btn-blue" onclick="sendDirect()">Send WhatsApp Message</button>
                    <div id="sendOutput" class="sim-result"></div>
                  </div>
                </div>
              ` : ''}
            </div>

            <div class="card">
              <h3>🧪 Test Bot Simulator</h3>
              <p class="subtitle">Simulate incoming customer WhatsApp messages:</p>
              <div class="sim-form">
                <input type="text" id="simPhone" placeholder="Sender Phone (e.g. 7478517474)" value="7478517474" />
                <textarea id="simText" rows="3" placeholder="Message text (e.g. 'Where is my order PRC-M5WE3ULL' or 'Review: car is super!')">Where is my order PRC-M5WE3ULL?</textarea>
                <div style="display:flex; align-items:center; gap:8px; font-size:12px; color:var(--muted);">
                  <input type="checkbox" id="simMedia" style="width:auto;" /> Customer sent car photo/video
                </div>
                <button type="button" onclick="runSim()">Send Simulation</button>
                <div id="simOutput" class="sim-result"></div>
              </div>
            </div>
          </div>

          <div class="card" style="margin-top: 24px;">
            <h3>📋 Recent Activity &amp; Filtering Audit Log</h3>
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Action</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                ${logsRows}
              </tbody>
            </table>
          </div>
        </div>

        <script>
          async function runSim() {
            const phone = document.getElementById('simPhone').value;
            const text = document.getElementById('simText').value;
            const hasMedia = document.getElementById('simMedia').checked;
            const out = document.getElementById('simOutput');
            out.style.display = 'block';
            out.innerText = 'Processing with Gemini 3.8 Flash & DB...';

            try {
              const res = await fetch('/api/simulate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, text, hasMedia })
              });
              const data = await res.json();
              if (data.success) {
                const r = data.result;
                let display = 'Action: ' + r.action.toUpperCase() + '\\n';
                if (r.emoji) display += 'Reaction: ' + r.emoji + '\\n';
                if (r.text) display += '\\nBot Response:\\n' + r.text;
                if (r.logReason) display += '\\n\\nReason: ' + r.logReason;
                out.innerText = display;
              } else {
                out.innerText = 'Error: ' + data.error;
              }
            } catch (e) {
              out.innerText = 'Network error: ' + e.message;
            }
          }

          function selectCustomer(phone, name, orderId) {
            document.getElementById('sendPhone').value = phone;
            document.getElementById('sendText').value = '';
            document.getElementById('sendText').placeholder = 'Auto-detecting order #' + orderId + ' for ' + name + '... (Click Send to deliver)';
          }

          async function sendDirect() {
            const phone = document.getElementById('sendPhone').value;
            const text = document.getElementById('sendText').value;
            const out = document.getElementById('sendOutput');
            if (!phone) {
              alert('Please enter a customer phone number!');
              return;
            }
            out.style.display = 'block';
            out.innerText = 'Sending to WhatsApp...';

            try {
              const res = await fetch('/api/send-to-customer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, text })
              });
              const data = await res.json();
              if (data.success) {
                out.innerText = '✅ Sent successfully to ' + data.phone + ':\\n\\n' + data.sentMessage;
              } else {
                out.innerText = '❌ Failed: ' + data.error;
              }
            } catch (e) {
              out.innerText = 'Network error: ' + e.message;
            }
          }
        </script>
      </body>
      </html>
    `;
    res.send(html);
  });

  return app;
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[m]);
}
