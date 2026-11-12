export interface LlmToolDef {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface LlmConversation {
  system: string;
  userText: string;
  tools: LlmToolDef[];
  execute: (name: string, args: Record<string, unknown>) => Promise<unknown>;
}

// Each provider owns its own tool loop. Gemini must replay thought signatures and Groq uses
// OpenAI-shaped messages, so a shared message format would leak both dialects.
export interface LlmProvider {
  readonly name: string;
  available(): boolean;
  converse(input: LlmConversation): Promise<string>;
}

export class QuotaExhaustedError extends Error {
  constructor(provider: string) {
    super(`${provider} quota exhausted`);
  }
}

// No model call may outlive this. A hung request used to block the Telegram poll loop forever.
export const LLM_TIMEOUT_MS = 45000;

// Providers word this differently. Gemini says "Resource has been exhausted", Groq says
// "Rate limit reached", and both fall back to "overloaded" or "high demand" under load.
export const isRateLimited = (status?: number, message?: string) =>
  status === 429 ||
  status === 503 ||
  /quota|rate.?limit|exhausted|overloaded|high demand|too many requests/i.test(message ?? '');
