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
const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

const pool = new KeyPool('Groq', env.GROQ_API_KEYS);

interface GroqToolCall {
  id: string;
  function: { name: string; arguments: string };
}

interface GroqMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: GroqToolCall[];
  tool_call_id?: string;
}

export const groqProvider: LlmProvider = {
  name: 'groq',
  available: () => pool.size > 0,

  async converse({ system, userText, tools, execute }: LlmConversation) {
    const toolSpec = tools.map((tool) => ({
      type: 'function',
      function: { name: tool.name, description: tool.description, parameters: tool.parameters },
    }));

    const messages: GroqMessage[] = [
      { role: 'system', content: system },
      { role: 'user', content: userText },
    ];

    for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
      const key = pool.next();
      if (!key) throw new QuotaExhaustedError('groq');

      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: env.GROQ_MODEL,
          messages,
          ...(toolSpec.length ? { tools: toolSpec } : {}),
        }),
        signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
      });

      if (!response.ok) {
        const text = await response.text();
        if (isRateLimited(response.status, text)) {
          pool.rest(key);
          round -= 1;
          if (!pool.next()) throw new QuotaExhaustedError('groq');
          continue;
        }
        throw new Error(`Groq failed with ${response.status}`);
      }

      const body = (await response.json()) as {
        choices?: { message?: GroqMessage }[];
      };
      const reply = body.choices?.[0]?.message;
      const calls = reply?.tool_calls ?? [];

      if (!calls.length) return reply?.content?.trim() || 'I could not work that out.';

      messages.push({ role: 'assistant', content: reply?.content ?? null, tool_calls: calls });

      for (const call of calls) {
        let args: Record<string, unknown> = {};
        try {
          args = JSON.parse(call.function.arguments || '{}');
        } catch {
          args = {};
        }
        const result = await execute(call.function.name, args);
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify(result),
        });
      }
    }

    logger.warn('Groq hit the tool round limit');
    return 'That needed too many steps. Try asking something narrower.';
  },
};
