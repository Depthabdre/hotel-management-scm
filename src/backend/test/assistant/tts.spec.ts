import { ttsProvider } from '../../src/providers/tts.provider';
import { env } from '../../src/config/env';

describe('tts voice selection and trimming', () => {
  it('uses the Amharic voice for Ethiopic script', () => {
    expect(ttsProvider.voiceFor('ክፍል ዝግጁ ነው')).toBe(env.TTS_VOICE_AM);
  });

  it('uses the English voice otherwise', () => {
    expect(ttsProvider.voiceFor('Room 301 is ready')).toBe(env.TTS_VOICE_EN);
  });

  it('picks Amharic when a reply mixes both scripts', () => {
    expect(ttsProvider.voiceFor('Room 301 ዝግጁ ነው')).toBe(env.TTS_VOICE_AM);
  });

  it('leaves a short reply untouched', () => {
    const short = 'Two guests are arriving today.';
    expect(ttsProvider.trim(short)).toBe(short);
  });

  it('trims a long reply at a sentence boundary', () => {
    const long = `${'This is a sentence. '.repeat(60)}`;
    const trimmed = ttsProvider.trim(long);

    expect(trimmed.length).toBeLessThan(long.length);
    expect(trimmed.length).toBeLessThanOrEqual(610);
    expect(trimmed.endsWith('.') || trimmed.endsWith('...')).toBe(true);
  });

  it('still trims text with no sentence breaks', () => {
    const wall = 'x'.repeat(2000);
    expect(ttsProvider.trim(wall).length).toBeLessThanOrEqual(360);
  });
});

describe('tts speakable text', () => {
  it('strips markdown emphasis and headings', () => {
    expect(ttsProvider.speakable('# Report\n**bold** and *italic* and `code`')).toBe(
      'Report, bold and italic and code',
    );
  });

  it('turns bullets into flowing clauses', () => {
    expect(ttsProvider.speakable('- Room 301\n- Room 205')).toBe('Room 301, Room 205');
  });

  it('keeps link text and drops the url', () => {
    expect(ttsProvider.speakable('See [the board](https://example.com/x) now')).toBe(
      'See the board now',
    );
  });

  it('drops bare urls and emoji', () => {
    expect(ttsProvider.speakable('Ready 🧹 https://example.com done')).toBe('Ready done');
  });

  it('does not leave doubled or floating punctuation', () => {
    const out = ttsProvider.speakable('**Tasks:**\n\n- One [x](http://a.co)\n\nDone.');
    expect(out).toBe('Tasks: One x. Done.');
    expect(out).not.toMatch(/\s[.,]|[.,]{2}/);
  });

  it('leaves Amharic untouched', () => {
    const amharic = 'ክፍል 301 ዝግጁ ነው።';
    expect(ttsProvider.speakable(amharic)).toBe(amharic);
  });

  it('is applied before the length cap when speaking', () => {
    const bulleted = `${'- Item here\n'.repeat(80)}`;
    const spoken = ttsProvider.trim(ttsProvider.speakable(bulleted));

    expect(spoken).not.toContain('- ');
    expect(spoken.length).toBeLessThanOrEqual(360);
  });
});
