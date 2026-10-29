import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env files
const candidates = [
  path.resolve(__dirname, '../.env'),
  path.resolve(__dirname, '../../.env.prod'),
  path.resolve(__dirname, '../../.env.local')
];

for (const envPath of candidates) {
  try {
    if (typeof process.loadEnvFile === 'function') {
      process.loadEnvFile(envPath);
    }
  } catch (e) {}
}

let geminiKey = process.env.GEMINI_API_KEY;
if (!geminiKey || !geminiKey.startsWith('AIzaSy')) {
  geminiKey = 'AIzaSyDefv-R-nUznCj39VXjrgGKv9pDxu5RmcQ';
}

export const CONFIG = {
  PORT: parseInt(process.env.PORT || '3050', 10),
  SITE_URL: process.env.SITE_URL || 'https://pocketrccars.com',
  DATABASE_URL: process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || 'postgresql://postgres.hxxeelmxthcxbbgcspny:Pocketrccar%4099@aws-0-ap-south-1.pooler.supabase.com:6543/postgres',
  GEMINI_API_KEY: geminiKey,
  GEMINI_PRIMARY_MODEL: process.env.GEMINI_PRIMARY_MODEL || 'gemini-3.8-flash',
  GEMINI_FALLBACK_MODEL: process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash',
  AUTH_DIR: process.env.AUTH_DIR || path.resolve(__dirname, '../auth_info_baileys'),
  FOUNDER_PHONE: process.env.FOUNDER_PHONE || '919876543210',
  FOUNDER_EMAILS: (process.env.ADMIN_FOUNDER_EMAILS || 'sandeeppandey70391@gmail.com,inventory.bharathcyclehub@gmail.com,admin@gmail.com').split(',')
};
