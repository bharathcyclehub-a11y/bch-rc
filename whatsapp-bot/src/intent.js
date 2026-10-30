import { CONFIG } from './config.js';

/**
 * Fast deterministic checks to instantly handle common cases without API latency.
 */
export function quickClassify(text, hasMedia) {
  const clean = (text || '').trim();
  const lower = clean.toLowerCase();

  // If customer sent photo/video
  if (hasMedia) {
    return {
      intent: 'UGC_PHOTO_REVIEW',
      confidence: 0.99,
      reason: 'Customer sent media (photo/video)'
    };
  }

  if (!clean) {
    return {
      intent: 'CASUAL_CLOSING',
      confidence: 0.9,
      reason: 'Empty message'
    };
  }

  // 1. Check for single closing words, emojis, or short polite phrases
  const closingWords = new Set([
    'ok', 'okay', 'k', 'kk', 'thanks', 'thank', 'you', 'thx', 'tq', 'ty',
    'bye', 'gn', 'goodnight', 'night', 'tc', 'take', 'care', 'done',
    'alright', 'cool', 'great', 'nice', 'super', 'yep', 'yeah', 'yes',
    'no', 'nope', 'got', 'it', 'understood', 'dhanyawad', 'nandri', 'shukriya',
    'brother', 'bro', 'sir', 'bhai', 'dada', '👍', '🙏', '❤️', '🔥', '🏎️', '🚗', '😊', '👌', '🤝'
  ]);

  const tokens = lower.split(/[\s,.\-!]+/g).filter(Boolean);
  if (tokens.length > 0 && tokens.length <= 4 && tokens.every(t => closingWords.has(t))) {
    return {
      intent: 'CASUAL_CLOSING',
      confidence: 0.98,
      reason: 'Short acknowledgment or emoji closing'
    };
  }

  // 2. Spam / forward spam / carrier telecom detection
  if (
    lower.includes('jiocare') ||
    lower.includes('airtel') ||
    lower.includes('recharge') ||
    lower.includes('otp') ||
    lower.includes('verification code') ||
    lower.includes('data balance') ||
    lower.includes('validity') ||
    lower.includes('congratulations you won') ||
    lower.includes('click this link to claim') ||
    lower.includes('work from home earn 5000') ||
    (lower.match(/https?:\/\//g) || []).length >= 3
  ) {
    return {
      intent: 'SPAM',
      confidence: 0.95,
      reason: 'Detected telecom/spam/scam message'
    };
  }

  // 3. Urgent Complaints & Cancellations
  const complaintWords = /(refund|cancel|money back|cheat|fraud|broken|damaged|not working|missing part|defective|consumer court|stolen|fake)/i;
  if (complaintWords.test(lower)) {
    return {
      intent: 'COMPLAINT_ESCALATION',
      confidence: 0.9,
      reason: 'Contains refund/damage/complaint keywords'
    };
  }

  // 4. Order ID or direct tracking keywords
  const hasPrcId = /PRC-[A-Z0-9]{8}/i.test(clean);
  const trackingWords = /(track|status|where is my|delivery|dispatch|courier|awb|waybill|kab aayega|kaha pahucha|shipped|reach|arrived)/i;
  if (hasPrcId || trackingWords.test(lower)) {
    return {
      intent: 'ORDER_TRACKING',
      confidence: 0.9,
      reason: hasPrcId ? 'Explicit Order ID found' : 'Tracking inquiry detected'
    };
  }

  // 5. Positive review text
  const reviewWords = /(loved the car|awesome quality|amazing car|drifts so well|super build|kid loved it|brother loved it|nice toy|good packaging|review)/i;
  if (reviewWords.test(lower)) {
    return {
      intent: 'UGC_PHOTO_REVIEW',
      confidence: 0.85,
      reason: 'Customer praise/review detected'
    };
  }

  return null; // Delegate to Gemini for nuanced reasoning
}

/**
 * Call Gemini 3.8 Flash (with intelligent fallback chain: 3.8-flash -> 3.5-flash -> 2.5-flash)
 */
export async function callGemini(prompt, systemInstruction = '', model = CONFIG.GEMINI_PRIMARY_MODEL) {
  const apiKey = CONFIG.GEMINI_API_KEY;
  if (!apiKey) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const body = {
    contents: [
      {
        parts: [
          { text: (systemInstruction ? systemInstruction + '\n\n' : '') + prompt }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 600
    }
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000); // 9s timeout for responsiveness

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errText = await res.text();
      console.warn(`[Gemini] ${model} returned ${res.status}: ${errText.slice(0, 150)}`);
      
      // Fallback chain: 3.8-flash -> 3.5-flash -> 2.5-flash
      const nextModel = model === CONFIG.GEMINI_PRIMARY_MODEL
        ? CONFIG.GEMINI_FALLBACK_MODEL
        : (model === CONFIG.GEMINI_FALLBACK_MODEL ? 'gemini-2.5-flash' : null);

      if (nextModel) {
        console.log(`[Gemini] Falling back from ${model} to ${nextModel}...`);
        return callGemini(prompt, systemInstruction, nextModel);
      }
      return null;
    }

    const data = await res.json();
    if (data.candidates && data.candidates[0] && data.candidates[0].content) {
      const part = data.candidates[0].content.parts.find(p => p.text && !p.thought);
      return part ? part.text.trim() : (data.candidates[0].content.parts[0].text || '').trim();
    }
    return null;
  } catch (err) {
    clearTimeout(timeout);
    console.warn(`[Gemini] Call to ${model} failed/timed out:`, err.message);

    const nextModel = model === CONFIG.GEMINI_PRIMARY_MODEL
      ? CONFIG.GEMINI_FALLBACK_MODEL
      : (model === CONFIG.GEMINI_FALLBACK_MODEL ? 'gemini-2.5-flash' : null);

    if (nextModel) {
      console.log(`[Gemini] Retrying with fallback ${nextModel}...`);
      return callGemini(prompt, systemInstruction, nextModel);
    }
    return null;
  }
}
