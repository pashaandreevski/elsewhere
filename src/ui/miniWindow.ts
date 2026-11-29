import type { LightingModeId } from '../data/atelier';
import type { SessionOutcome } from '../state/storage';

export interface MiniWindowSnapshot {
  roomName: string;
  roomShortName: string;
  roomImageUrl: string;
  accent: string;
  activeLight: LightingModeId;
  intention: string;
  timerText: string;
  progressPct: number;
  timerMode: 'focus' | 'break';
  timerRunning: boolean;
  timerHasStarted: boolean;
  audioPlaying: boolean;
  closureSessionId: string | null;
  closureEmbers: number;
}

export interface MiniWindowCallbacks {
  onToggleAudio: () => void;
  onToggleTimer: () => void;
  onExtendTimer: () => void;
  onStartBreak: () => void;
  onSelectOutcome: (outcome: SessionOutcome) => void;
  onClosed: () => void;
}

interface DocumentPiPApi {
  requestWindow: (opts: { width: number; height: number; disallowReturnToOpener?: boolean }) => Promise<Window>;
  window?: Window | null;
}

function getPiPApi(): DocumentPiPApi | null {
  const w = window as unknown as { documentPictureInPicture?: DocumentPiPApi };
  if (w.documentPictureInPicture && typeof w.documentPictureInPicture.requestWindow === 'function') {
    return w.documentPictureInPicture;
  }
  return null;
}

/**
 * Strict Desktop-Chromium feature detection.
 * Omits Mini Window on Firefox, Safari, and touch-only mobile viewports.
 */
export function isMiniWindowSupported(): boolean {
  if (!getPiPApi()) return false;
  if (typeof window.matchMedia === 'function' && !window.matchMedia('(any-pointer: fine)').matches) {
    return false;
  }
  return true;
}

const PLAY_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="margin-left:1px;"><polygon points="6,4 20,12 6,20"/></svg>`;
const PAUSE_ICON = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4.5" height="16" rx="1.5"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.5"/></svg>`;
const AUDIO_ON_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
const AUDIO_OFF_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;

const PIP_STYLES = `
  :root {
    --accent: #e7a968;
    --bg: #0b0d13;
    --text: #f8f3eb;
    --muted: rgba(248, 243, 235, 0.66);
    --rim: rgba(255, 244, 225, 0.14);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: var(--bg);
    color: var(--text);
    font-family: 'Manrope Variable', -apple-system, BlinkMacSystemFont, sans-serif;
    -webkit-font-smoothing: antialiased;
    color-scheme: dark;
  }
  .pip-shell {
    position: relative;
    width: 100%;
    height: 100%;
    padding: 12px 14px 15px;
    display: flex;
    align-items: center;
    gap: 12px;
    background: radial-gradient(circle at 12% 20%, color-mix(in srgb, var(--accent) 16%, #141720), #090b10 78%);
  }
  .pip-thumb-btn {
    position: relative;
    width: 68px;
    height: 68px;
    flex-shrink: 0;
    border-radius: 14px;
    border: 1.5px solid var(--rim);
    background: #141822;
    overflow: hidden;
    cursor: pointer;
    padding: 0;
    transition: border-color 0.2s ease, transform 0.15s ease;
  }
  .pip-thumb-btn:hover { border-color: var(--accent); transform: scale(1.02); }
  .pip-thumb-btn.playing {
    border-color: color-mix(in srgb, var(--accent) 70%, transparent);
    box-shadow: 0 0 14px color-mix(in srgb, var(--accent) 28%, transparent);
  }
  .pip-thumb-btn img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .pip-meta {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .pip-kicker {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.11em;
    text-transform: uppercase;
    color: var(--accent);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .pip-mode-tag {
    display: none;
    padding: 1px 6px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--accent) 22%, rgba(8, 10, 14, 0.8));
    border: 1px solid color-mix(in srgb, var(--accent) 48%, transparent);
  }
  .pip-shell.is-break .pip-mode-tag { display: inline-block; }
  .pip-time {
    font-family: 'JetBrains Mono Variable', ui-monospace, monospace;
    font-size: 27px;
    font-weight: 600;
    line-height: 1.05;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
    color: var(--text);
  }
  .pip-sub {
    font-size: 12px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .pip-controls {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .pip-btn {
    border: 1px solid var(--rim);
    background: rgba(255, 250, 242, 0.07);
    color: var(--text);
    border-radius: 999px;
    height: 36px;
    min-width: 36px;
    padding: 0 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    font-size: 11px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease;
  }
  .pip-btn:hover { background: rgba(255, 250, 242, 0.14); border-color: rgba(255, 244, 225, 0.28); }
  .pip-btn.primary {
    background: linear-gradient(165deg, color-mix(in srgb, var(--accent) 100%, #fff 16%), var(--accent));
    color: #16100a;
    border-color: rgba(255, 255, 255, 0.36);
    width: 38px;
    height: 38px;
    padding: 0;
  }
  .pip-btn.active {
    border-color: color-mix(in srgb, var(--accent) 60%, transparent);
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, rgba(12, 14, 20, 0.8));
  }
  .pip-extend { display: none; padding: 0 8px; font-family: 'JetBrains Mono Variable', ui-monospace, monospace; }
  .pip-extend.visible { display: inline-flex; }
  .pip-closure {
    position: absolute;
    inset: 0;
    background: rgba(11, 13, 19, 0.96);
    padding: 12px 14px;
    display: none;
    flex-direction: column;
    justify-content: center;
    gap: 9px;
  }
  .pip-closure.visible { display: flex; }
  .pip-closure-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 600;
  }
  .pip-closure-embers {
    font-family: 'JetBrains Mono Variable', ui-monospace, monospace;
    color: var(--accent);
  }
  .pip-closure-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .pip-closure-row .pip-btn {
    flex: 1;
    height: 32px;
    font-size: 11px;
    padding: 0 8px;
  }
  .pip-progress-track {
    position: absolute;
    inset: auto 0 0 0;
    height: 3px;
    background: rgba(255, 244, 225, 0.08);
  }
  .pip-progress-fill {
    height: 100%;
    width: 0%;
    background: var(--accent);
    transition: width 0.25s linear;
  }
`;

export class MiniSanctuaryWindow {
  private pipWin: Window | null = null;
  private refs: {
    shell: HTMLElement;
    thumbBtn: HTMLButtonElement;
    thumbImg: HTMLImageElement;
    kickerText: HTMLElement;
    timeEl: HTMLElement;
    subEl: HTMLElement;
    audioBtn: HTMLButtonElement;
    timerBtn: HTMLButtonElement;
    extendBtn: HTMLButtonElement;
    progressFill: HTMLElement;
    closureEl: HTMLElement;
    closureEmbers: HTMLElement;
  } | null = null;
  private lastImageUrl = '';
  private callbacks: MiniWindowCallbacks;

  constructor(callbacks: MiniWindowCallbacks) {
    this.callbacks = callbacks;
    window.addEventListener('pagehide', () => this.close());
  }

  public get isOpen(): boolean {
    return Boolean(this.pipWin && !this.pipWin.closed);
  }

  public close(): void {
    const win = this.pipWin;
    this.pipWin = null;
    this.refs = null;
    this.lastImageUrl = '';
    if (win && !win.closed) {
      try {
        win.close();
      } catch {
        // Ignore
      }
    }
  }

  /**
   * Must be invoked synchronously inside a click/keydown user gesture.
   */
  public async toggle(snapshot: MiniWindowSnapshot): Promise<boolean> {
    if (this.isOpen) {
      this.close();
      this.callbacks.onClosed();
      return false;
    }

    const api = getPiPApi();
    if (!api) return false;

    const pipWin = await api.requestWindow({
      width: 344,
      height: 112,
      disallowReturnToOpener: false,
    });

    this.pipWin = pipWin;
    const doc = pipWin.document;
    doc.title = 'Elsewhere · Mini Window';
    doc.documentElement.style.colorScheme = 'dark';
    doc.documentElement.style.background = '#0b0d13';

    // Clone same-origin stylesheets so self-hosted @fontsource variable fonts work offline
    document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]').forEach((link) => {
      try {
        const resolved = new URL(link.href, window.location.href);
        if (resolved.origin === window.location.origin) {
          const clone = doc.createElement('link');
          clone.rel = 'stylesheet';
          clone.href = resolved.href;
          doc.head.appendChild(clone);
        }
      } catch {
        // Ignore
      }
    });

    const styleEl = doc.createElement('style');
    styleEl.textContent = PIP_STYLES;
    doc.head.appendChild(styleEl);

    doc.body.innerHTML = `
      <div class="pip-shell" id="pip-shell">
        <button type="button" class="pip-thumb-btn" id="pip-thumb" title="Return to Elsewhere">
          <img id="pip-img" alt="" />
        </button>
        <div class="pip-meta">
          <div class="pip-kicker">
            <span class="pip-mode-tag">Break</span>
            <span id="pip-kicker-text"></span>
          </div>
          <div class="pip-time" id="pip-time">00:00</div>
          <div class="pip-sub" id="pip-sub"></div>
        </div>
        <div class="pip-controls">
          <button type="button" class="pip-btn" id="pip-audio" aria-label="Toggle sound"></button>
          <button type="button" class="pip-btn primary" id="pip-timer" aria-label="Start or pause timer"></button>
          <button type="button" class="pip-btn pip-extend" id="pip-extend" title="Add 5 minutes">+5m</button>
        </div>
        <div class="pip-closure" id="pip-closure">
          <div class="pip-closure-head">
            <span>Focus Complete</span>
            <span class="pip-closure-embers" id="pip-closure-embers">+0 ✦</span>
          </div>
          <div class="pip-closure-row">
            <button type="button" class="pip-btn" id="pip-out-shipped">Shipped</button>
            <button type="button" class="pip-btn" id="pip-out-progress">Continue</button>
            <button type="button" class="pip-btn active" id="pip-out-break">5m Break</button>
          </div>
        </div>
        <div class="pip-progress-track"><div class="pip-progress-fill" id="pip-progress"></div></div>
      </div>
    `;

    this.refs = {
      shell: doc.getElementById('pip-shell')!,
      thumbBtn: doc.getElementById('pip-thumb') as HTMLButtonElement,
      thumbImg: doc.getElementById('pip-img') as HTMLImageElement,
      kickerText: doc.getElementById('pip-kicker-text')!,
      timeEl: doc.getElementById('pip-time')!,
      subEl: doc.getElementById('pip-sub')!,
      audioBtn: doc.getElementById('pip-audio') as HTMLButtonElement,
      timerBtn: doc.getElementById('pip-timer') as HTMLButtonElement,
      extendBtn: doc.getElementById('pip-extend') as HTMLButtonElement,
      progressFill: doc.getElementById('pip-progress')!,
      closureEl: doc.getElementById('pip-closure')!,
      closureEmbers: doc.getElementById('pip-closure-embers')!,
    };

    this.refs.thumbBtn.addEventListener('click', () => window.focus());
    this.refs.audioBtn.addEventListener('click', () => this.callbacks.onToggleAudio());
    this.refs.timerBtn.addEventListener('click', () => this.callbacks.onToggleTimer());
    this.refs.extendBtn.addEventListener('click', () => this.callbacks.onExtendTimer());
    doc.getElementById('pip-out-shipped')?.addEventListener('click', () => this.callbacks.onSelectOutcome('shipped'));
    doc.getElementById('pip-out-progress')?.addEventListener('click', () =>
      this.callbacks.onSelectOutcome('in-progress')
    );
    doc.getElementById('pip-out-break')?.addEventListener('click', () => this.callbacks.onStartBreak());

    pipWin.addEventListener(
      'pagehide',
      () => {
        this.pipWin = null;
        this.refs = null;
        this.lastImageUrl = '';
        this.callbacks.onClosed();
      },
      { once: true }
    );

    this.sync(snapshot);
    return true;
  }

  public sync(snap: MiniWindowSnapshot): void {
    if (!this.pipWin || this.pipWin.closed || !this.refs) return;
    const { refs } = this;
    this.pipWin.document.documentElement.style.setProperty('--accent', snap.accent);
    refs.shell.classList.toggle('is-break', snap.timerMode === 'break');
    refs.thumbBtn.classList.toggle('playing', snap.audioPlaying);

    const resolvedImg = new URL(snap.roomImageUrl, window.location.href).href;
    if (resolvedImg !== this.lastImageUrl) {
      this.lastImageUrl = resolvedImg;
      refs.thumbImg.src = resolvedImg;
    }

    refs.kickerText.textContent = snap.roomShortName;
    refs.timeEl.textContent = snap.timerText;
    refs.subEl.textContent =
      snap.timerMode === 'break'
        ? 'Rest & breathe · 5m Break'
        : snap.intention.trim() || snap.roomName;

    refs.audioBtn.innerHTML = snap.audioPlaying ? AUDIO_ON_ICON : AUDIO_OFF_ICON;
    refs.audioBtn.classList.toggle('active', snap.audioPlaying);
    refs.audioBtn.setAttribute('aria-label', snap.audioPlaying ? 'Pause sound' : 'Play sound');

    refs.timerBtn.innerHTML = snap.timerRunning ? PAUSE_ICON : PLAY_ICON;
    refs.timerBtn.setAttribute('aria-label', snap.timerRunning ? 'Pause timer' : 'Start timer');

    refs.extendBtn.classList.toggle('visible', snap.timerHasStarted && snap.timerMode === 'focus');
    refs.progressFill.style.width = `${Math.max(0, Math.min(100, snap.progressPct))}%`;

    const showClosure = Boolean(snap.closureSessionId);
    refs.closureEl.classList.toggle('visible', showClosure);
    if (showClosure) {
      refs.closureEmbers.textContent = `+${snap.closureEmbers} ✦`;
    }
  }
}
