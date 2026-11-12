import { KeyPool } from '../../src/providers/llm/key-pool';

describe('key pool rotation', () => {
  it('reports zero size when unconfigured', () => {
    expect(new KeyPool('t', '').size).toBe(0);
    expect(new KeyPool('t', '').next()).toBeNull();
  });

  it('parses a comma list and drops blanks and duplicates', () => {
    expect(new KeyPool('t', ' a , b ,, a , c ').size).toBe(3);
  });

  it('rotates through keys on each call', () => {
    const pool = new KeyPool('t', 'a,b,c');
    expect([pool.next(), pool.next(), pool.next(), pool.next()]).toEqual(['a', 'b', 'c', 'a']);
  });

  it('skips a resting key and returns to it after the cooldown', () => {
    const pool = new KeyPool('t', 'a,b');
    const now = 1_000_000;

    pool.rest('a', now);
    expect(pool.next(now)).toBe('b');
    expect(pool.next(now)).toBe('b');

    expect(pool.next(now + 61_000)).toBe('a');
  });

  it('returns null while every key is resting', () => {
    const pool = new KeyPool('t', 'a,b');
    const now = 1_000_000;

    pool.rest('a', now);
    pool.rest('b', now);
    expect(pool.next(now)).toBeNull();
    expect(pool.next(now + 61_000)).not.toBeNull();
  });
});
