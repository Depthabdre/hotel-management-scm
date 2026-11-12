import { GoogleGenAI } from '@google/genai';
import type { Content, FunctionDeclaration } from '@google/genai';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { KeyPool } from './key-pool';
import {
  isRateLimited,
  LLM_TIMEOUT_MS,
  LlmConversation,
  LlmProvider,
  QuotaExhaustedError,
} from './types';

const MAX_TOOL_ROUNDS = 5;

const pool = new KeyPool('Gemini', env.GEMINI_API_KEYS);
const clients = new Map<string, GoogleGenAI>();

const clientFor = (key: string) => {
  if (!clients.has(key)) clients.set(key, new GoogleGenAI({ apiKey: key }));
  return clients.get(key)!;
};

const statusOf = (error: unknown) => {
  const e = error as { status?: number; message?: string };
  const match = /"code"\s*:\s*(\d{3})/.exec(e.message ?? '');
  return e.status ?? (match ? Number(match[1]) : undefined);
};

export const geminiProvider: LlmProvider = {
  name: 'gemini',
  available: () => pool.size > 0,

  async converse({ system, userText, tools, execute }: LlmConversation) {
    const functionDeclarations: FunctionDeclaration[] = tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      parametersJsonSchema: tool.parameters,
    }));

    const contents: Content[] = [{ role: 'user', parts: [{ text: userText }] }];

    for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
      const key = pool.next();
      if (!key) throw new QuotaExhaustedError('gemini');

      let response;
      try {
        response = await clientFor(key).models.generateContent({
          model: env.GEMINI_MODEL,
          contents,
          config: {
            abortSignal: AbortSignal.timeout(LLM_TIMEOUT_MS),
            systemInstruction: system,
            tools: functionDeclarations.length ? [{ functionDeclarations }] : undefined,
          },
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        if (isRateLimited(statusOf(error), message)) {
          pool.rest(key);
          round -= 1;
          if (!pool.next()) throw new QuotaExhaustedError('gemini');
          continue;
        }
        throw error;
      }

      const calls = response.functionCalls ?? [];
      if (!calls.length) return response.text?.trim() || 'I could not work that out.';

      // Gemini rejects the next call unless the thought signature comes back with the call.
      const modelTurn = response.candidates?.[0]?.content;
      contents.push(modelTurn ?? { role: 'model', parts: calls.map((c) => ({ functionCall: c })) });

      const parts = [];
      for (const call of calls) {
        const name = call.name ?? '';
        const result = await execute(name, call.args ?? {});
        parts.push({
          functionResponse: { id: call.id, name, response: { result } as Record<string, unknown> },
        });
      }
      contents.push({ role: 'user', parts });
    }

    logger.warn('Gemini hit the tool round limit');
    return 'That needed too many steps. Try asking something narrower.';
  },
};
