import { logger } from '../../utils/logger';

const COOLDOWN_MS = 60 * 1000;

// Rotates a list of keys so a rate-limited one rests while the next is used.
export class KeyPool {
  private readonly keys: string[];
  private readonly restingUntil = new Map<string, number>();
  private cursor = 0;

  constructor(
    private readonly label: string,
    raw: string,
  ) {
    this.keys = [
      ...new Set(
        raw
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
      ),
    ];
  }

  get size() {
    return this.keys.length;
  }

  next(now = Date.now()): string | null {
    for (let i = 0; i < this.keys.length; i += 1) {
      const key = this.keys[(this.cursor + i) % this.keys.length];
      if ((this.restingUntil.get(key) ?? 0) <= now) {
        this.cursor = (this.cursor + i + 1) % this.keys.length;
        return key;
      }
    }
    return null;
  }

  rest(key: string, now = Date.now()) {
    this.restingUntil.set(key, now + COOLDOWN_MS);
    logger.warn(`${this.label} key rate limited, resting for ${COOLDOWN_MS / 1000}s`);
  }
}
