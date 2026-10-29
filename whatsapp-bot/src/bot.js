import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys';
import pino from 'pino';
import { Boom } from '@hapi/boom';
import qrcodeTerminal from 'qrcode-terminal';
import { CONFIG } from './config.js';
import { generateResponse } from './responder.js';

export class WhatsAppBot {
  constructor() {
    this.sock = null;
    this.isReady = false;
    this.currentQr = null;
    this.connectedUser = null;
    this.startTime = Date.now();
    this.processedMessageIds = new Set();
    this.recentLogs = [];
    this.isProcessingPending = false;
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
    this.logEvent({ type: 'INFO', message: 'Initializing Baileys WhatsApp client with full history sync...' });

    const { state, saveCreds } = await useMultiFileAuthState(CONFIG.AUTH_DIR);
    const { version, isLatest } = await fetchLatestBaileysVersion();
    console.log(`[Baileys] WhatsApp Web version: v${version.join('.')}, isLatest: ${isLatest}`);

    this.sock = makeWASocket({
      version,
      logger: pino({ level: 'warn' }),
      auth: state,
      printQRInTerminal: false,
      browser: ['Pocket RC Assistant', 'Chrome', '124.0.0.0'],
      generateHighQualityLinkPreview: true,
      syncFullHistory: true,
      getMessage: async (key) => {
        return { conversation: '' };
      }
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
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
        this.logEvent({
          type: 'WARN',
          message: `WhatsApp connection closed (Status: ${statusCode}). Reconnect: ${shouldReconnect}`
        });

        if (shouldReconnect) {
          setTimeout(() => this.start(), 3000);
        } else {
          this.logEvent({ type: 'ERROR', message: 'Client logged out. Please re-scan QR code.' });
        }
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

    // Handle WhatsApp history sync
    this.sock.ev.on('messaging-history.set', async ({ chats, contacts, messages, isLatest }) => {
      this.logEvent({
        type: 'INFO',
        message: `[History Sync] Received ${chats?.length || 0} chats and ${messages?.length || 0} messages. Checking for pending customer messages...`
      });
      if (Array.isArray(messages) && messages.length > 0) {
        await this.processPendingMessages(messages);
      }
    });

    // Handle live incoming messages
    this.sock.ev.on('messages.upsert', async ({ messages, type }) => {
      console.log(`[messages.upsert] Received ${messages?.length} messages (type: ${type})`);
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
   * Process historical chats and reply to unreplied customer inquiries
   */
  async processPendingMessages(rawMessages) {
    if (this.isProcessingPending) return;
    this.isProcessingPending = true;

    try {
      const chatsMap = new Map();
      const cutoffMs = Date.now() - (7 * 24 * 3600 * 1000); // 7 days lookback

      for (const msg of rawMessages) {
        const remoteJid = msg.key?.remoteJid || '';
        if (!this.isDirectChat(remoteJid)) continue;

        if (!chatsMap.has(remoteJid)) {
          chatsMap.set(remoteJid, []);
        }
        chatsMap.get(remoteJid).push(msg);
      }

      console.log(`[Pending Scanner] Inspecting ${chatsMap.size} direct customer conversations...`);

      for (const [remoteJid, msgList] of chatsMap.entries()) {
        msgList.sort((a, b) => Number(a.messageTimestamp || 0) - Number(b.messageTimestamp || 0));

        const lastMsg = msgList[msgList.length - 1];
        if (!lastMsg || !lastMsg.key) continue;

        // If the LAST message was from us, skip (already answered)
        if (lastMsg.key.fromMe) {
          continue;
        }

        const lastMsgTime = Number(lastMsg.messageTimestamp || 0) * 1000;
        if (lastMsgTime < cutoffMs) {
          continue;
        }

        const unrepliedCustomerMsgs = [];
        for (let i = msgList.length - 1; i >= 0; i--) {
          const m = msgList[i];
          if (m.key?.fromMe) break;
          unrepliedCustomerMsgs.unshift(m);
        }

        if (unrepliedCustomerMsgs.length === 0) continue;

        if (this.processedMessageIds.has(lastMsg.key.id)) continue;

        const combinedTexts = unrepliedCustomerMsgs.map(m => this.extractText(m)).filter(Boolean);
        const combinedText = combinedTexts.join('\n');
        const hasMedia = unrepliedCustomerMsgs.some(m => this.hasMedia(m));

        if (!combinedText && !hasMedia) continue;

        const senderPhone = remoteJid.includes('@') ? remoteJid.split('@')[0].replace(/\D/g, '') : remoteJid;
        this.logEvent({
          type: 'PENDING_FOUND',
          message: `Found pending unreplied inquiry from ${senderPhone} (${unrepliedCustomerMsgs.length} msgs): "${combinedText.slice(0, 60)}..."`
        });

        for (const m of unrepliedCustomerMsgs) {
          if (m.key?.id) this.processedMessageIds.add(m.key.id);
        }

        const decision = await generateResponse({
          senderPhone,
          messageText: combinedText,
          hasMedia
        });

        if (decision.action === 'reply' && decision.text) {
          await this.sock.sendMessage(remoteJid, { text: decision.text }, { quoted: lastMsg });
          this.logEvent({
            type: 'REPLY',
            message: `[Pending Resolved] Replied to ${senderPhone}: ${decision.logReason}`
          });
        } else if (decision.action === 'react' && decision.emoji) {
          await this.sock.sendMessage(remoteJid, {
            react: { text: decision.emoji, key: lastMsg.key }
          });
          this.logEvent({
            type: 'REACT',
            message: `[Pending Resolved] Reacted with ${decision.emoji} to ${senderPhone}`
          });
        } else if (decision.action === 'ignore') {
          this.logEvent({
            type: 'IGNORE',
            message: `[Pending Dropped] Ignored spam from ${senderPhone}`
          });
        }

        await new Promise(r => setTimeout(r, 1500));
      }

      this.logEvent({
        type: 'SUCCESS',
        message: '✅ Pending customer messages scan & reply completed!'
      });
    } catch (err) {
      console.error('[Pending Processor] Error processing pending messages:', err);
    } finally {
      this.isProcessingPending = false;
    }
  }

  async handleSingleMessage(msg) {
    if (!msg || !msg.key) return;

    // Ignore own messages
    if (msg.key.fromMe) return;

    const remoteJid = msg.key.remoteJid || '';
    if (!this.isDirectChat(remoteJid)) return;

    const unwrapped = this.unwrapMessage(msg);
    if (!unwrapped) return;

    // Only skip pure protocol/reaction messages with no user content
    if (unwrapped.protocolMessage || unwrapped.senderKeyDistributionMessage || unwrapped.reactionMessage) {
      return;
    }

    const messageText = this.extractText(msg);
    const hasMedia = this.hasMedia(msg);

    if (!messageText && !hasMedia) {
      return;
    }

    const messageId = msg.key.id;
    if (this.processedMessageIds.has(messageId)) return;
    this.processedMessageIds.add(messageId);
    if (this.processedMessageIds.size > 5000) {
      const first = this.processedMessageIds.values().next().value;
      this.processedMessageIds.delete(first);
    }

    const msgTimeMs = (msg.messageTimestamp ? Number(msg.messageTimestamp) * 1000 : Date.now());
    if (msgTimeMs < Date.now() - (7 * 24 * 3600 * 1000)) {
      return;
    }

    const senderPhone = remoteJid.includes('@') ? remoteJid.split('@')[0].replace(/\D/g, '') : remoteJid;
    this.logEvent({
      type: 'INCOMING',
      message: `📩 From: ${senderPhone} | Text: "${messageText.slice(0, 80)}" | Media: ${hasMedia}`
    });

    const decision = await generateResponse({
      senderPhone,
      messageText,
      hasMedia
    });

    if (decision.action === 'reply' && decision.text) {
      await this.sock.sendMessage(remoteJid, { text: decision.text }, { quoted: msg });
      this.logEvent({
        type: 'REPLY',
        message: `Replied to ${senderPhone}: ${decision.logReason}`
      });
    } else if (decision.action === 'react' && decision.emoji) {
      await this.sock.sendMessage(remoteJid, {
        react: { text: decision.emoji, key: msg.key }
      });
      this.logEvent({
        type: 'REACT',
        message: `Reacted with ${decision.emoji} to ${senderPhone}: ${decision.logReason}`
      });
    } else if (decision.action === 'ignore') {
      this.logEvent({
        type: 'IGNORE',
        message: `Ignored from ${senderPhone}: ${decision.logReason}`
      });
    }
  }
}
