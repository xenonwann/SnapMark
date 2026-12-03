import { GoogleGenAI } from '@google/genai';

export const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';
export const FALLBACK_GEMINI_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite'
];

let cachedClient = null;
let cachedKey = '';

export function isGeminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
}

export function getGeminiClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in .env.local.');
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
    cachedKey = apiKey;
  }
  return cachedClient;
}

export async function createInteractionWithFallback({ input, response_format, store = false }) {
  const ai = getGeminiClient();
  let lastError = null;

  for (const model of FALLBACK_GEMINI_MODELS) {
    try {
      const interaction = await ai.interactions.create({
        model,
        input,
        response_format,
        store
      });
      return { interaction, model };
    } catch (err) {
      lastError = err;
      const msg = String(err?.message || '');
      const status = err?.status || err?.statusCode;
      const isFallbackEligible =
        status === 503 ||
        status === 429 ||
        status === 404 ||
        /\b(503|429|404)\b/.test(msg) ||
        /high demand|unavailable|resource exhausted|no longer available|not found/i.test(msg);

      if (!isFallbackEligible) {
        throw err;
      }
    }
  }

  throw lastError || new Error('All Gemini models are currently unavailable.');
}

export function extractJsonFromInteraction(interaction) {
  let rawText = interaction?.output_text || '';

  if (!rawText && Array.isArray(interaction?.steps)) {
    for (let i = interaction.steps.length - 1; i >= 0; i -= 1) {
      const step = interaction.steps[i];
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        const textBlocks = step.content
          .filter((c) => c?.type === 'text' && typeof c.text === 'string')
          .map((c) => c.text);
        if (textBlocks.length) {
          rawText = textBlocks.join('\n');
          break;
        }
      }
    }
  }

  const trimmed = String(rawText || '').trim();
  if (!trimmed) {
    throw new Error('Gemini returned an empty response.');
  }

  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  return JSON.parse(cleaned);
}
