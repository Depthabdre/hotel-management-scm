import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { KeyPool } from '../providers/llm/key-pool';
import { isRateLimited } from '../providers/llm/types';

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/audio/transcriptions';
const MAX_ATTEMPTS = 3;

const groqKeys = new KeyPool('Groq STT', env.GROQ_API_KEYS);
const geminiKeys = new KeyPool('Gemini STT', env.GEMINI_API_KEYS);

// Whisper is accurate and cheap on English but garbles Amharic, so anything it does not detect
// as a trusted language is re-transcribed by Gemini, which handles Ethiopic well.
const trusted = () =>
  new Set(
    env.STT_TRUSTED_LANGUAGES.split(',')
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean),
  );

async function viaGroq(audio: Buffer, filename: string) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const key = groqKeys.next();
    if (!key) return null;

    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(audio)]), filename);
    form.append('model', env.GROQ_STT_MODEL);
    form.append('response_format', 'verbose_json');

    const response = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });

    if (response.ok) {
      const body = (await response.json()) as { text?: string; language?: string };
      return { text: (body.text ?? '').trim(), language: (body.language ?? '').toLowerCase() };
    }

    const text = await response.text();
    if (!isRateLimited(response.status, text))
      throw new Error(`Groq STT failed with ${response.status}`);
    groqKeys.rest(key);
  }
  return null;
}

async function viaGemini(audio: Buffer, mimeType: string) {
  const key = geminiKeys.next();
  if (!key) return null;

  const response = await new GoogleGenAI({ apiKey: key }).models.generateContent({
    model: env.GEMINI_STT_MODEL,
    contents: [
      {
        role: 'user',
        parts: [
          { text: 'Transcribe this audio verbatim. Output only the transcript, nothing else.' },
          { inlineData: { mimeType, data: audio.toString('base64') } },
        ],
      },
    ],
  });

  return response.text?.trim() ?? null;
}

export const sttService = {
  available: () => groqKeys.size > 0 || geminiKeys.size > 0,

  async transcribe(audio: Buffer, filename = 'voice.ogg', mimeType = 'audio/ogg'): Promise<string> {
    const whisper = await viaGroq(audio, filename).catch((e) => {
      logger.warn(`Groq STT unavailable: ${e instanceof Error ? e.message : e}`);
      return null;
    });

    if (whisper?.text && trusted().has(whisper.language)) return whisper.text;

    const gemini = await viaGemini(audio, mimeType).catch((e) => {
      logger.warn(`Gemini STT unavailable: ${e instanceof Error ? e.message : e}`);
      return null;
    });

    if (gemini) return gemini;
    if (whisper?.text) return whisper.text;

    throw new Error('Could not transcribe the audio');
  },
};
