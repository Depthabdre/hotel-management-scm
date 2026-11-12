import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { env } from '../config/env';

// Speech runs at roughly 10 characters a second, so this caps a reply at about half a minute.
const MAX_SPOKEN_CHARS = 350;
const ETHIOPIC = /[ሀ-፿]/;

export const ttsProvider = {
  voiceFor: (text: string) => (ETHIOPIC.test(text) ? env.TTS_VOICE_AM : env.TTS_VOICE_EN),

  // Markdown and bullets are written conventions. Spoken aloud they become noise.
  speakable(text: string) {
    return text
      .replace(/[*_`#>]+/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
      .replace(/^[\s]*[-•]\s*/gm, '')
      .replace(/\n{2,}/g, '. ')
      .replace(/\n/g, ', ')
      .replace(/\s{2,}/g, ' ')
      .replace(/\s+([.,!?])/g, '$1')
      .replace(/([.,:;])\s*[.,]/g, '$1')
      .trim();
  },

  trim(text: string) {
    if (text.length <= MAX_SPOKEN_CHARS) return text;
    const cut = text.slice(0, MAX_SPOKEN_CHARS);
    const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('\n'));
    return `${stop > 150 ? cut.slice(0, stop + 1) : cut}...`;
  },

  async speak(text: string): Promise<Buffer> {
    const spoken = this.trim(this.speakable(text));
    const tts = new MsEdgeTTS();
    await tts.setMetadata(this.voiceFor(spoken), OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

    const { audioStream } = await tts.toStream(spoken);
    const chunks: Buffer[] = [];

    return new Promise((resolve, reject) => {
      audioStream.on('data', (chunk: Buffer) => chunks.push(chunk));
      audioStream.on('end', () => resolve(Buffer.concat(chunks)));
      audioStream.on('error', reject);
    });
  },
};
