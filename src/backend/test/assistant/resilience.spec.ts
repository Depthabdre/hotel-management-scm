import { LLM_TIMEOUT_MS, QuotaExhaustedError, isRateLimited } from '../../src/providers/llm/types';

describe('llm timeout guard', () => {
  it('bounds every model call so a hang cannot wedge the poll loop', () => {
    expect(LLM_TIMEOUT_MS).toBeGreaterThan(0);
    expect(LLM_TIMEOUT_MS).toBeLessThanOrEqual(60000);
  });
});

describe('rate limit detection', () => {
  it('treats the throttling status codes as rate limited', () => {
    expect(isRateLimited(429)).toBe(true);
    expect(isRateLimited(503)).toBe(true);
  });

  it('recognises provider wording without a status code', () => {
    for (const message of [
      'Resource has been exhausted',
      'You exceeded your current quota',
      'Rate limit reached for model',
      'The model is overloaded',
      'This model is currently experiencing high demand',
    ]) {
      expect(isRateLimited(undefined, message)).toBe(true);
    }
  });

  it('does not mistake ordinary failures for rate limiting', () => {
    expect(isRateLimited(400, 'invalid argument')).toBe(false);
    expect(isRateLimited(404, 'model not found')).toBe(false);
    expect(isRateLimited(undefined, 'socket hang up')).toBe(false);
  });
});

describe('quota exhausted error', () => {
  it('names the provider that ran out', () => {
    const error = new QuotaExhaustedError('gemini');
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toContain('gemini');
  });
});
