import { AUDIO_STEMS, CHANNELS, ChannelId } from '../data/catalog';

interface ChannelNodes {
  gain: GainNode;
  panner: StereoPannerNode;
  level: number;
  muted: boolean;
  pan: number;
}

/**
 * 100% offline Web Audio studio engine.
 * - Bundled Lyria .ogg stems (with procedural fallback) + 6 sculpted ambient layers
 * - Voice cues & completion chime strictly respect masterVolume & masterMuted
 * - Suspends AudioContext cleanly on pause to eliminate background battery drain
 */
export class ElsewhereSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private toneFilter: BiquadFilterNode | null = null;
  private channels = new Map<ChannelId, ChannelNodes>();
  private intervals: number[] = [];
  private isPlaying = false;
  private masterVolume = 0.78;
  private masterMuted = false;
  private tone = 0.62; // 0 = cozy warm (1100 Hz), 1 = crisp open (16500 Hz)
  private fadeTimeoutId: number | null = null;
  private suspendTimeoutId: number | null = null;
  private activeVoice: HTMLAudioElement | null = null;

  private pendingMix: Record<ChannelId, number> = {
    rain: 0.74,
    hearth: 0,
    ocean: 0,
    cafe: 0.12,
    wind: 0.18,
    pad: 0.48,
    hum: 0.14,
    brown: 0.24,
  };
  private pendingMuted: Record<ChannelId, boolean> = {
    rain: false,
    hearth: false,
    ocean: false,
    cafe: false,
    wind: false,
    pad: false,
    hum: false,
    brown: false,
  };
  private pendingPan: Record<ChannelId, number> = {
    rain: -0.15,
    hearth: -0.25,
    ocean: 0.12,
    cafe: 0.2,
    wind: 0.05,
    pad: 0,
    hum: 0,
    brown: 0,
  };

  public get playing(): boolean {
    return this.isPlaying;
  }

  private ensureContext(): AudioContext {
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.25;

    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = this.toneToHz(this.tone);
    toneFilter.Q.value = 0.55;
    this.toneFilter = toneFilter;

    const duckGain = ctx.createGain();
    duckGain.gain.value = 1;
    this.duckGain = duckGain;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    this.masterGain = masterGain;

    toneFilter.connect(compressor);
    compressor.connect(duckGain);
    duckGain.connect(masterGain);
    masterGain.connect(ctx.destination);

    for (const def of CHANNELS) {
      const gain = ctx.createGain();
      const panner = ctx.createStereoPanner();
      const level = this.pendingMix[def.id] ?? 0;
      const muted = this.pendingMuted[def.id] ?? false;
      const pan = this.pendingPan[def.id] ?? 0;
      gain.gain.value = muted ? 0 : this.curve(level);
      panner.pan.value = pan;
      gain.connect(panner);
      panner.connect(toneFilter);
      this.channels.set(def.id, { gain, panner, level, muted, pan });
    }

    this.buildRain(ctx, this.channels.get('rain')!.gain);
    this.buildHearth(ctx, this.channels.get('hearth')!.gain);
    this.buildOcean(ctx, this.channels.get('ocean')!.gain);
    this.buildCafe(ctx, this.channels.get('cafe')!.gain);
    this.buildWind(ctx, this.channels.get('wind')!.gain);
    this.buildStemOrFallback(ctx, 'pad', this.channels.get('pad')!.gain, () =>
      this.buildTapePad(ctx, this.channels.get('pad')!.gain)
    );
    this.buildStemOrFallback(ctx, 'hum', this.channels.get('hum')!.gain, () =>
      this.buildDeepHum(ctx, this.channels.get('hum')!.gain)
    );
    this.buildBrownNoise(ctx, this.channels.get('brown')!.gain);

    return ctx;
  }

  private curve(v: number): number {
    const clamped = Math.max(0, Math.min(1, v));
    return clamped * clamped * 0.95;
  }

  private toneToHz(t: number): number {
    // 0 -> 1100 Hz (ultra warm cozy), 1 -> 16500 Hz (crisp open)
    return 1100 * Math.pow(15, Math.max(0, Math.min(1, t)));
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number, kind: 'white' | 'pink' | 'brown'): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        if (kind === 'white') {
          data[i] = white * 0.4;
        } else if (kind === 'pink') {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
          b6 = white * 0.115926;
        } else {
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 2.4;
        }
      }
      // Equal-power crossfade over 1.2s at loop boundary to hide seams
      const fade = Math.min(Math.floor(ctx.sampleRate * 1.2), Math.floor(length / 4));
      for (let i = 0; i < fade; i++) {
        const angle = (i / fade) * (Math.PI / 2);
        data[i] = data[i] * Math.sin(angle) + data[length - fade + i] * Math.cos(angle);
      }
    }
    return buffer;
  }

  private loopBuffer(ctx: AudioContext, buf: AudioBuffer): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.start();
    return src;
  }

  private buildRain(ctx: AudioContext, dest: GainNode): void {
    const pink = this.loopBuffer(ctx, this.createNoiseBuffer(ctx, 18, 'pink'));
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 540;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4800;

    // Gentle non-periodic intensity drift
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.043;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 480;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start();

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.66;
    pink.connect(hp);
    hp.connect(lp);
    lp.connect(bedGain);
    bedGain.connect(dest);
  }

  private buildHearth(ctx: AudioContext, dest: GainNode): void {
    const brown = this.loopBuffer(ctx, this.createNoiseBuffer(ctx, 16, 'brown'));
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 250;
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.72;
    brown.connect(lp);
    lp.connect(rumbleGain);
    rumbleGain.connect(dest);

    const crackleBuf = this.createNoiseBuffer(ctx, 2, 'white');
    const id = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx || document.hidden) return;
      const ch = this.channels.get('hearth');
      if (!ch || ch.muted || ch.level < 0.04) return;
      if (Math.random() > 0.36) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = crackleBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1600 + Math.random() * 2800;
      bp.Q.value = 3.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.06 + Math.random() * 0.11, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.022 + Math.random() * 0.025);
      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(now, Math.random() * 1.2, 0.06);
    }, 170);
    this.intervals.push(id);
  }

  private buildOcean(ctx: AudioContext, dest: GainNode): void {
    const pink = this.loopBuffer(ctx, this.createNoiseBuffer(ctx, 20, 'pink'));
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 620;

    const swellGain = ctx.createGain();
    swellGain.gain.value = 0.48;

    // Dual prime-ratio LFOs so surf never sounds metronomic
    const lfo1 = ctx.createOscillator();
    lfo1.frequency.value = 0.071;
    const g1 = ctx.createGain();
    g1.gain.value = 0.2;
    lfo1.connect(g1);
    g1.connect(swellGain.gain);

    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.029;
    const g2 = ctx.createGain();
    g2.gain.value = 0.12;
    lfo2.connect(g2);
    g2.connect(swellGain.gain);

    const filterLfo = ctx.createGain();
    filterLfo.gain.value = 340;
    lfo1.connect(filterLfo);
    filterLfo.connect(lp.frequency);

    lfo1.start();
    lfo2.start();

    pink.connect(lp);
    lp.connect(swellGain);
    swellGain.connect(dest);
  }

  private buildCafe(ctx: AudioContext, dest: GainNode): void {
    // Warm, organic distant room murmur (no harsh synthetic beeps)
    const pink = this.loopBuffer(ctx, this.createNoiseBuffer(ctx, 19, 'pink'));
    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.value = 460;
    bp1.Q.value = 0.9;

    const bp2 = ctx.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.value = 1050;
    bp2.Q.value = 1.4;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.053;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(bp2.frequency);
    lfo.start();

    const g1 = ctx.createGain();
    g1.gain.value = 0.56;
    const g2 = ctx.createGain();
    g2.gain.value = 0.24;

    pink.connect(bp1);
    bp1.connect(g1);
    g1.connect(dest);

    pink.connect(bp2);
    bp2.connect(g2);
    g2.connect(dest);
  }

  private buildWind(ctx: AudioContext, dest: GainNode): void {
    const pink = this.loopBuffer(ctx, this.createNoiseBuffer(ctx, 18, 'pink'));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 410;
    bp.Q.value = 2.8;

    const lfo1 = ctx.createOscillator();
    lfo1.frequency.value = 0.047;
    const d1 = ctx.createGain();
    d1.gain.value = 170;
    lfo1.connect(d1);
    d1.connect(bp.frequency);

    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.019;
    const d2 = ctx.createGain();
    d2.gain.value = 95;
    lfo2.connect(d2);
    d2.connect(bp.frequency);

    lfo1.start();
    lfo2.start();

    const g = ctx.createGain();
    g.gain.value = 0.52;
    pink.connect(bp);
    bp.connect(g);
    g.connect(dest);
  }

  private buildStemOrFallback(
    ctx: AudioContext,
    id: ChannelId,
    dest: GainNode,
    fallback: () => void
  ): void {
    const url = AUDIO_STEMS[id];
    if (!url) {
      fallback();
      return;
    }
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.arrayBuffer();
      })
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => {
        // Equal-power dual-deck crossfade loop so stem boundaries are invisible
        const dur = decoded.duration;
        const fade = Math.min(3.0, dur / 5);
        const stepMs = Math.max(2000, Math.floor((dur - fade) * 1000));

        const launchDeck = () => {
          if (!this.ctx) return;
          const now = ctx.currentTime;
          const src = ctx.createBufferSource();
          src.buffer = decoded;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.72, now + fade);
          g.gain.setValueAtTime(0.72, now + dur - fade);
          g.gain.linearRampToValueAtTime(0.0001, now + dur);
          src.connect(g);
          g.connect(dest);
          src.start(now);
          src.stop(now + dur + 0.05);
        };

        launchDeck();
        const tid = window.setInterval(() => {
          if (this.isPlaying && this.ctx && this.ctx.state === 'running') {
            launchDeck();
          }
        }, stepMs);
        this.intervals.push(tid);
      })
      .catch(() => {
        fallback();
      });
  }

  private buildTapePad(ctx: AudioContext, dest: GainNode): void {
    const chords = [
      [146.83, 220.0, 277.18, 329.63, 369.99],
      [123.47, 185.0, 220.0, 277.18, 329.63],
      [196.0, 246.94, 293.66, 369.99, 440.0],
      [164.81, 220.0, 277.18, 329.63, 392.0],
    ];
    let step = 0;

    const playChord = () => {
      if (!this.isPlaying || !this.ctx) return;
      const ch = this.channels.get('pad');
      if (!ch || ch.muted || ch.level < 0.02) return;
      const now = ctx.currentTime;
      const notes = chords[step % chords.length];
      step++;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 880;
      lp.connect(dest);

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq * (1 + (Math.random() - 0.5) * 0.004);
        const peak = idx === 0 ? 0.095 : 0.042;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 1.8);
        g.gain.exponentialRampToValueAtTime(peak * 0.6, now + 5.2);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 7.4);
        osc.connect(g);
        g.connect(lp);
        osc.start(now);
        osc.stop(now + 7.6);
      });
    };

    const id = window.setInterval(playChord, 6200);
    this.intervals.push(id);
    window.setTimeout(playChord, 120);
  }

  private buildDeepHum(ctx: AudioContext, dest: GainNode): void {
    // True stereo binaural channel merger (136.1 Hz Left / 140.1 Hz Right = 4 Hz gentle theta)
    const merger = ctx.createChannelMerger(2);
    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    const gL = ctx.createGain();
    const gR = ctx.createGain();
    oscL.type = 'sine';
    oscR.type = 'sine';
    oscL.frequency.value = 136.1;
    oscR.frequency.value = 140.1;
    gL.gain.value = 0.12;
    gR.gain.value = 0.12;
    oscL.connect(gL);
    oscR.connect(gR);
    gL.connect(merger, 0, 0);
    gR.connect(merger, 0, 1);
    merger.connect(dest);
    oscL.start();
    oscR.start();
  }

  private buildBrownNoise(ctx: AudioContext, dest: GainNode): void {
    const brown = this.loopBuffer(ctx, this.createNoiseBuffer(ctx, 20, 'brown'));
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 460;
    const g = ctx.createGain();
    g.gain.value = 0.65;
    brown.connect(lp);
    lp.connect(g);
    g.connect(dest);
  }

  public async play(): Promise<void> {
    if (this.fadeTimeoutId !== null) {
      window.clearTimeout(this.fadeTimeoutId);
      this.fadeTimeoutId = null;
    }
    if (this.suspendTimeoutId !== null) {
      window.clearTimeout(this.suspendTimeoutId);
      this.suspendTimeoutId = null;
    }
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    this.isPlaying = true;
    const now = ctx.currentTime;
    const target = this.masterMuted ? 0.0001 : Math.max(0.0001, this.masterVolume);
    this.masterGain!.gain.cancelScheduledValues(now);
    this.masterGain!.gain.setValueAtTime(Math.max(0.0001, this.masterGain!.gain.value), now);
    this.masterGain!.gain.linearRampToValueAtTime(target, now + 0.65);
  }

  public pause(): void {
    if (this.fadeTimeoutId !== null) {
      window.clearTimeout(this.fadeTimeoutId);
      this.fadeTimeoutId = null;
    }
    if (!this.ctx || !this.masterGain) {
      this.isPlaying = false;
      return;
    }
    this.isPlaying = false;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
    // Suspend AudioContext after ramp completes so idle CPU/battery is zero
    this.suspendTimeoutId = window.setTimeout(() => {
      if (!this.isPlaying && this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend();
      }
      this.suspendTimeoutId = null;
    }, 550);
  }

  public async togglePlay(): Promise<boolean> {
    if (this.isPlaying) {
      this.pause();
    } else {
      await this.play();
    }
    return this.isPlaying;
  }

  public setMasterVolume(val: number): void {
    this.masterVolume = Math.max(0, Math.min(1, val));
    if (this.ctx && this.masterGain && this.isPlaying && !this.masterMuted) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.masterVolume), this.ctx.currentTime, 0.05);
    }
    if (this.activeVoice) {
      this.activeVoice.volume = this.masterMuted ? 0 : Math.min(1, this.masterVolume * 0.92);
    }
  }

  public setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    if (this.ctx && this.masterGain && this.isPlaying) {
      const target = muted ? 0.0001 : Math.max(0.0001, this.masterVolume);
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
    }
    if (this.activeVoice) {
      this.activeVoice.volume = muted ? 0 : Math.min(1, this.masterVolume * 0.92);
    }
  }

  public setTone(val: number): void {
    this.tone = Math.max(0, Math.min(1, val));
    if (this.ctx && this.toneFilter) {
      this.toneFilter.frequency.setTargetAtTime(this.toneToHz(this.tone), this.ctx.currentTime, 0.08);
    }
  }

  public setChannelLevel(id: ChannelId, val: number): void {
    const clamped = Math.max(0, Math.min(1, val));
    this.pendingMix[id] = clamped;
    const ch = this.channels.get(id);
    if (ch && this.ctx) {
      ch.level = clamped;
      const target = ch.muted ? 0 : this.curve(clamped);
      ch.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
  }

  public setChannelMuted(id: ChannelId, muted: boolean): void {
    this.pendingMuted[id] = muted;
    const ch = this.channels.get(id);
    if (ch && this.ctx) {
      ch.muted = muted;
      const target = muted ? 0 : this.curve(ch.level);
      ch.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
    }
  }

  public setChannelPan(id: ChannelId, pan: number): void {
    const clamped = Math.max(-1, Math.min(1, pan));
    this.pendingPan[id] = clamped;
    const ch = this.channels.get(id);
    if (ch && this.ctx) {
      ch.pan = clamped;
      ch.panner.pan.setTargetAtTime(clamped, this.ctx.currentTime, 0.05);
    }
  }

  public fadeOutAndPause(seconds = 8, onComplete?: () => void): void {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;
    if (this.fadeTimeoutId !== null) window.clearTimeout(this.fadeTimeoutId);
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + seconds);
    this.fadeTimeoutId = window.setTimeout(() => {
      this.isPlaying = false;
      this.fadeTimeoutId = null;
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend();
      }
      onComplete?.();
    }, seconds * 1000);
  }

  public playCompletionChime(): void {
    if (this.masterMuted || this.masterVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const scale = Math.max(0.05, this.masterVolume);
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = now + idx * 0.14;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.11 * scale, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 2.3);
    });
  }

  public stopVoiceCue(): void {
    if (this.activeVoice) {
      this.activeVoice.pause();
      this.activeVoice = null;
    }
    if (this.ctx && this.duckGain) {
      this.duckGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.35);
    }
  }

  public playVoiceCue(url: string): void {
    if (this.masterMuted || this.masterVolume <= 0.01) return;
    try {
      this.stopVoiceCue();
      const audio = new Audio(url);
      audio.volume = Math.max(0, Math.min(1, this.masterVolume * 0.92));
      this.activeVoice = audio;

      if (this.ctx && this.duckGain && this.isPlaying) {
        this.duckGain.gain.setTargetAtTime(0.38, this.ctx.currentTime, 0.25);
      }

      const restore = () => {
        if (this.activeVoice === audio) this.activeVoice = null;
        if (this.ctx && this.duckGain) {
          this.duckGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.45);
        }
      };
      audio.addEventListener('ended', restore, { once: true });
      audio.addEventListener('error', restore, { once: true });
      void audio.play().catch(restore);
    } catch {
      // Ignore autoplay blocks
    }
  }

  public dispose(): void {
    this.stopVoiceCue();
    this.intervals.forEach((id) => window.clearInterval(id));
    this.intervals = [];
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
