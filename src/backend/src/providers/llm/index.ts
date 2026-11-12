import { env } from '../../config/env';
import { logger } from '../../utils/logger';
import { geminiProvider } from './gemini';
import { groqProvider } from './groq';
import { LlmConversation, LlmProvider, QuotaExhaustedError } from './types';

const REGISTRY: Record<string, LlmProvider> = {
  gemini: geminiProvider,
  groq: groqProvider,
};

// LLM_PROVIDERS is an ordered preference list. Each is tried until one answers, so a provider
// resting on its quota hands over instead of failing the request.
function chain(): LlmProvider[] {
  return env.LLM_PROVIDERS.split(',')
    .map((n) => REGISTRY[n.trim()])
    .filter((p): p is LlmProvider => Boolean(p) && p.available());
}

export const llm = {
  available: () => chain().length > 0,
  providers: () => chain().map((p) => p.name),

  async converse(input: LlmConversation): Promise<string> {
    const providers = chain();
    if (!providers.length) throw new Error('No LLM provider is configured');

    for (const [index, provider] of providers.entries()) {
      try {
        return await provider.converse(input);
      } catch (error) {
        const last = index === providers.length - 1;
        const quota = error instanceof QuotaExhaustedError;
        if (last) throw error;
        logger.warn(
          `${provider.name} failed (${quota ? 'quota' : 'error'}), falling back to ${providers[index + 1].name}`,
        );
      }
    }

    throw new Error('No LLM provider is configured');
  },
};

export * from './types';
