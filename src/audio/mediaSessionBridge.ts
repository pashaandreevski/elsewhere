/**
 * Zero-asset OS Media Keys & Now Playing bridge (`navigator.mediaSession`).
 *
 * Uses a lazily-generated 1s 8 kHz mono digital-zero PCM WAV Blob on a hidden
 * `<audio loop>` element started ONLY during engine.play() and paused on
 * engine.pause() / fadeOutAndPause() so AudioContext.suspend() battery savings
 * remain 100% intact. Zero network requests, zero manifest bloat.
 */

export interface MediaSessionRoomInfo {
  title: string;
  artist: string;
  album: string;
  imageUrl: string;
}

export interface MediaSessionHandlers {
  onPlay: () => void;
  onPause: () => void;
  onPrevRoom: () => void;
  onNextRoom: () => void;
}

function createSilentWavBlobUrl(): string {
  const sampleRate = 8000;
  const numSamples = sampleRate; // 1 second of digital silence
  const dataSize = numSamples * 2; // 16-bit mono PCM
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  // Remaining bytes are already zeroed (digital silence)

  const blob = new Blob([buf], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

export class MediaSessionBridge {
  private keepalive: HTMLAudioElement | null = null;
  private keepaliveUrl: string | null = null;
  private handlersBound = false;

  private ensureKeepalive(): HTMLAudioElement | null {
    if (this.keepalive) return this.keepalive;
    try {
      this.keepaliveUrl = createSilentWavBlobUrl();
      const audio = new Audio(this.keepaliveUrl);
      audio.loop = true;
      audio.muted = false;
      audio.volume = 0.01;
      audio.setAttribute('playsinline', '');
      this.keepalive = audio;
      return audio;
    } catch {
      return null;
    }
  }

  public bindActions(handlers: MediaSessionHandlers): void {
    if (this.handlersBound || !('mediaSession' in navigator)) return;
    this.handlersBound = true;
    const ms = navigator.mediaSession;
    const safeBind = (action: MediaSessionAction, fn: () => void) => {
      try {
        ms.setActionHandler(action, fn);
      } catch {
        // Browser does not support this action
      }
    };
    safeBind('play', handlers.onPlay);
    safeBind('pause', handlers.onPause);
    safeBind('stop', handlers.onPause);
    safeBind('previoustrack', handlers.onPrevRoom);
    safeBind('nexttrack', handlers.onNextRoom);
  }

  public updateMetadata(info: MediaSessionRoomInfo): void {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    try {
      const resolvedSrc = new URL(info.imageUrl, window.location.href).href;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: info.title,
        artist: info.artist,
        album: info.album,
        artwork: [{ src: resolvedSrc, sizes: '1024x576', type: 'image/jpeg' }],
      });
    } catch {
      // Ignore metadata errors on restricted browsers
    }
  }

  public setPlaying(playing: boolean): void {
    const audio = playing ? this.ensureKeepalive() : this.keepalive;
    if (audio) {
      if (playing) {
        void audio.play().catch(() => undefined);
      } else {
        try {
          audio.pause();
        } catch {
          // Ignore
        }
      }
    }
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      } catch {
        // Ignore
      }
    }
  }

  public dispose(): void {
    if (this.keepalive) {
      this.keepalive.pause();
      this.keepalive.src = '';
      this.keepalive = null;
    }
    if (this.keepaliveUrl) {
      URL.revokeObjectURL(this.keepaliveUrl);
      this.keepaliveUrl = null;
    }
  }
}
