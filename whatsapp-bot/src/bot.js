import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys';
import {
  wrapSocket,
  applyFingerprint,
  PRESETS
} from 'baileys-antiban';
import pino from 'pino';
import { Boom } from '@hapi/boom';
import qrcodeTerminal from 'qrcode-terminal';
import { CONFIG } from './config.js';
import { generateResponse } from './responder.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Human-Safe Outbound Message Queue:
 * Guarantees a minimum human-like interval (3.5s - 6s) between any two outgoing messages,
 * ensuring the bot never triggers WhatsApp bulk/automated messaging rate-limits.
 */
class HumanSafeQueue {
  constructor() {
    this.queue = [];
    this.isProcessing = false;
    this.lastSentTimestamp = 0;
  }

  enqueue(task) {
    return new Promise((resolve, reject) => {
      this.queue.push({ task, resolve, reject });
      this.process();
    });
  }

  async process() {
    if (this.isProcessing) return;
    this.isProcessing = true;

    while (this.queue.length > 0) {
      const item = this.queue.shift();
      try {
        const now = Date.now();
        const elapsed = now - this.lastSentTimestamp;
        // Human gap: 3.5 to 5.5 seconds random interval
        const minGap = Math.floor(Math.random() * 2000) + 3500;
        if (elapsed < minGap) {
          await sleep(minGap - elapsed);
        }

        const result = await item.task();
        this.lastSentTimestamp = Date.now();
        item.resolve(result);
      } catch (err) {
        item.reject(err);
      }
    }

    this.isProcessing = false;
  }
}

export class WhatsAppBot {
  constructor() {
    this.sock = null;
    this.isReady = false;
    this.currentQr = null;
    this.connectedUser = null;
    this.startTime = Date.now();
    this.processedMessageIds = new Set();
    this.recentLogs = [];
    this.outboundQueue = new HumanSafeQueue();
    // Anti-flood: remoteJid -> Array of timestamps within last 10m
    this.chatReplyHistory = new Map();
  }

  logEvent(entry) {
    const logItem = {
      timestamp: new Date().toISOString(),
      ...entry
    };
    this.recentLogs.unshift(logItem);
    if (this.recentLogs.length > 100) this.recentLogs.pop();
    console.log(`[${logItem.timestamp}] [${logItem.type || 'INFO'}] ${logItem.message}`);
  }

  isDirectChat(remoteJid) {
    if (!remoteJid) return false;
    if (remoteJid.endsWith('@g.us')) return false; // groups
    if (remoteJid.endsWith('@newsletter')) return false; // channels
    if (remoteJid.includes('broadcast')) return false; // status/broadcast
    
    // Ignore telecom automated systems / shortcodes
    if (remoteJid.startsWith('158660420452482') || remoteJid.startsWith('0@')) return false;

    return (
      remoteJid.endsWith('@s.whatsapp.net') ||
      remoteJid.endsWith('@lid') ||
      remoteJid.endsWith('@c.us')
    );
  }

  unwrapMessage(msg) {
    if (!msg || !msg.message) return null;
    let m = msg.message;
    while (m && (m.ephemeralMessage || m.viewOnceMessage || m.viewOnceMessageV2 || m.documentWithCaptionMessage)) {
      m = m.ephemeralMessage?.message || m.viewOnceMessage?.message || m.viewOnceMessageV2?.message || m.documentWithCaptionMessage?.message;
    }
    return m;
  }

  extractText(msg) {
    const m = this.unwrapMessage(msg);
    if (!m) return '';
    return (
      m.conversation ||
      m.extendedTextMessage?.text ||
      m.imageMessage?.caption ||
      m.videoMessage?.caption ||
      m.documentMessage?.caption ||
      m.buttonsResponseMessage?.selectedDisplayText ||
      m.listResponseMessage?.title ||
      m.templateButtonReplyMessage?.selectedDisplayText ||
      ''
    ).trim();
  }

  hasMedia(msg) {
    const m = this.unwrapMessage(msg);
    if (!m) return false;
    return Boolean(m.imageMessage || m.videoMessage || m.documentMessage || m.audioMessage);
  }

  async start() {
    this.logEvent({ type: 'INFO', message: 'Initializing Baileys WhatsApp client with full safety controls...' });

    const { state, saveCreds } = await useMultiFileAuthState(CONFIG.AUTH_DIR);
    const { version, isLatest } = await fetchLatestBaileysVersion();
    console.log(`[Baileys] WhatsApp Web version: v${version.join('.')}, isLatest: ${isLatest}`);

    const rawSocketConfig = {
      version,
      logger: pino({ level: 'warn' }),
      auth: state,
      printQRInTerminal: false,
      browser: ['Windows', 'Chrome', '121.0.6167.85'],
      generateHighQualityLinkPreview: true,
      syncFullHistory: false, // SAFE: Never request bulk full history to prevent automated spam flags
      getMessage: async (key) => {
        return { conversation: '' };
      }
    };

    // Apply realistic desktop browser fingerprint (Windows 11 / Chrome 121)
    const socketConfig = applyFingerprint(rawSocketConfig, {
      deviceModel: 'Chrome',
      osVersion: 'Windows',
      appVersion: version
    });

    const rawSock = makeWASocket(socketConfig);

    // Wrap with open-source baileys-antiban middleware (Rate limiting, Gaussian jitter, TimelockGuard)
    this.sock = wrapSocket(rawSock, PRESETS.conservative, undefined, {
      legitimacySignals: false, // Keep customer service messages professional and accurate
      logging: true
    });

    this.sock.ev.on('creds.update', saveCreds);

    this.sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        this.currentQr = qr;
        this.isReady = false;
        console.log('\n================== SCAN WHATSAPP QR CODE ==================');
        qrcodeTerminal.generate(qr, { small: true });
        console.log(`Or open in browser: http://localhost:${CONFIG.PORT}/ (or your VPS IP:${CONFIG.PORT})`);
        console.log('===========================================================\n');
      }

      if (connection === 'close') {
        this.isReady = false;
        this.currentQr = null;
        const statusCode = (lastDisconnect?.error instanceof Boom) ? lastDisconnect.error.output.statusCode : 0;
        
        // If logged out (401) or forbidden (403), pause to prevent aggressive loop penalties
        if (statusCode === 401 || statusCode === 403) {
          this.logEvent({
            type: 'WARN',
            message: `WhatsApp session ended (Status: ${statusCode}). Account requires cooldown before relinking.`
          });
          return;
        }

        this.logEvent({
          type: 'WARN',
          message: `WhatsApp connection closed (Status: ${statusCode}). Reconnecting in 10s...`
        });

        setTimeout(() => this.start(), 10000);
      } else if (connection === 'open') {
        this.isReady = true;
        this.currentQr = null;
        this.connectedUser = this.sock.user?.id ? this.sock.user.id.split(':')[0] : 'Connected';
        this.logEvent({
          type: 'SUCCESS',
          message: `✅ WhatsApp Assistant Connected as ${this.connectedUser}!`
        });
      }
    });

    // Handle WhatsApp history sync safely (ONLY index IDs, NEVER blast historical outbound replies)
    this.sock.ev.on('messaging-history.set', async ({ chats, contacts, messages }) => {
      this.logEvent({
        type: 'INFO',
        message: `[History Sync] Indexed ${chats?.length || 0} chats and ${messages?.length || 0} past messages safely.`
      });
      if (Array.isArray(messages)) {
        for (const m of messages) {
          if (m.key?.id) this.processedMessageIds.add(m.key.id);
        }
      }
    });

    // Handle live incoming customer messages with human-like delays
    this.sock.ev.on('messages.upsert', async ({ messages, type }) => {
      for (const msg of messages) {
        try {
          await this.handleSingleMessage(msg);
        } catch (err) {
          console.error('[Bot] Error handling message:', err);
        }
      }
    });
  }

  /**
   * Check if chat is within safe limits (prevents infinite bot loops / spammers)
   */
  checkRateLimit(remoteJid, hasOrderQuery) {
    if (hasOrderQuery) return true; // Order queries are always honored

    const now = Date.now();
    const history = (this.chatReplyHistory.get(remoteJid) || []).filter(t => now - t < 10 * 60 * 1000);
    
    // Don't reply more than once every 12 seconds to the same chat
    if (history.length > 0 && now - history[history.length - 1] < 12000) {
      return false;
    }

    // Maximum 4 automated bot replies per chat in any 10-minute window
    if (history.length >= 4) {
      return false;
    }

    return true;
  }

  recordReply(remoteJid) {
    const now = Date.now();
    const history = (this.chatReplyHistory.get(remoteJid) || []).filter(t => now - t < 10 * 60 * 1000);
    history.push(now);
    this.chatReplyHistory.set(remoteJid, history);
  }

  async handleSingleMessage(msg) {
    if (!msg || !msg.key) return;

    // Ignore own messages (prevent self-loops)
    if (msg.key.fromMe) return;

    const remoteJid = msg.key.remoteJid || '';
    if (!this.isDirectChat(remoteJid)) return;

    const unwrapped = this.unwrapMessage(msg);
    if (!unwrapped) return;

    // Skip pure protocol/reaction messages
    if (unwrapped.protocolMessage || unwrapped.senderKeyDistributionMessage || unwrapped.reactionMessage) {
      return;
    }

    const messageText = this.extractText(msg);
    const hasMedia = this.hasMedia(msg);

    if (!messageText && !hasMedia) return;

    const messageId = msg.key.id;
    if (this.processedMessageIds.has(messageId)) return;
    this.processedMessageIds.add(messageId);
    if (this.processedMessageIds.size > 5000) {
      const first = this.processedMessageIds.values().next().value;
      this.processedMessageIds.delete(first);
    }

    // Ignore old messages older than 2 hours (avoids delayed blasts on reconnect)
    const msgTimeMs = (msg.messageTimestamp ? Number(msg.messageTimestamp) * 1000 : Date.now());
    if (msgTimeMs < Date.now() - (2 * 3600 * 1000)) {
      return;
    }

    const senderPhone = remoteJid.includes('@') ? remoteJid.split('@')[0].replace(/\D/g, '') : remoteJid;

    // Skip shortcode / automated telecom numbers (< 10 digits)
    if (senderPhone.length < 10 && !remoteJid.endsWith('@lid')) {
      return;
    }

    const hasOrderQuery = /PRC-[A-Z0-9]{8}/i.test(messageText);
    if (!this.checkRateLimit(remoteJid, hasOrderQuery)) {
      console.log(`[Rate Limit] Cooldown active for ${senderPhone}. Skipping rapid reply.`);
      return;
    }

    this.logEvent({
      type: 'INCOMING',
      message: `📩 From: ${senderPhone} | Text: "${messageText.slice(0, 80)}" | Media: ${hasMedia}`
    });

    // 1. Natural Human Reading Delay (1.5s - 3s)
    await sleep(Math.floor(Math.random() * 1500) + 1500);

    // 2. Send Blue Tick / Read Receipt
    try {
      await this.sock.readMessages([msg.key]);
    } catch (e) {}

    // 3. Generate response
    const decision = await generateResponse({
      senderPhone,
      messageText,
      hasMedia
    });

    const targetJid = remoteJid.replace('@c.us', '@s.whatsapp.net');

    // 4. Dispatch via Human-Safe Queue with Typing Indicator
    if (decision.action === 'reply' && decision.text) {
      await this.outboundQueue.enqueue(async () => {
        try {
          // Human typing indicator: "Typing..."
          await this.sock.sendPresenceUpdate('composing', targetJid);

          // Realistic human typing duration based on message length (clamped 2.5s to 6.5s)
          const charCount = decision.text.length;
          const typingDuration = Math.min(Math.max(charCount * 30, 2500), 6000) + Math.floor(Math.random() * 1000);
          await sleep(typingDuration);

          // Stop typing & send
          await this.sock.sendPresenceUpdate('paused', targetJid);
          await this.sock.sendMessage(targetJid, { text: decision.text }, { quoted: msg });

          this.recordReply(remoteJid);
          this.logEvent({
            type: 'REPLY',
            message: `Replied to ${senderPhone} (human delay: ${(typingDuration/1000).toFixed(1)}s): ${decision.logReason}`
          });
        } catch (e) {
          console.error('[Bot Send Error]', e.message);
        }
      });
    } else if (decision.action === 'react' && decision.emoji) {
      await this.outboundQueue.enqueue(async () => {
        try {
          // Natural reaction delay (1.5s - 2.5s)
          await sleep(Math.floor(Math.random() * 1000) + 1500);
          await this.sock.sendMessage(targetJid, {
            react: { text: decision.emoji, key: msg.key }
          });
          this.recordReply(remoteJid);
          this.logEvent({
            type: 'REACT',
            message: `Reacted with ${decision.emoji} to ${senderPhone}`
          });
        } catch (e) {}
      });
    } else if (decision.action === 'ignore') {
      this.logEvent({
        type: 'IGNORE',
        message: `Ignored from ${senderPhone}: ${decision.logReason}`
      });
    }
  }
}
