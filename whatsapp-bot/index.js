import { CONFIG } from './src/config.js';
import { WhatsAppBot } from './src/bot.js';
import { createServer } from './src/server.js';

async function main() {
  console.log('====================================================');
  console.log('🏎️ Pocket RC Cars — Virtual WhatsApp Assistant');
  console.log(`Model: ${CONFIG.GEMINI_PRIMARY_MODEL} (Fallback: ${CONFIG.GEMINI_FALLBACK_MODEL})`);
  console.log(`Port: ${CONFIG.PORT}`);
  console.log(`Site: ${CONFIG.SITE_URL}`);
  console.log('====================================================');

  const bot = new WhatsAppBot();
  const app = createServer(bot);

  app.listen(CONFIG.PORT, '0.0.0.0', () => {
    console.log(`[Dashboard] Web interface running at http://0.0.0.0:${CONFIG.PORT}`);
    console.log(`[Dashboard] Open in browser: http://localhost:${CONFIG.PORT} or http://201.18.193.207:${CONFIG.PORT}`);
  });

  try {
    await bot.start();
  } catch (err) {
    console.error('[Main] Failed to start WhatsApp Bot:', err);
  }
}

process.on('unhandledRejection', (err) => {
  console.error('[Process] Unhandled rejection:', err);
});

main();
