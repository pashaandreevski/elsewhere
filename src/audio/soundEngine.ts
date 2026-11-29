import {
  AUDIO_STEMS,
  AtelierChannelId,
  CHANNELS,
  ChannelId,
  createDefaultMix,
  createDefaultMuted,
  createDefaultPans,
  isAtelierChannel,
} from '../data/catalog';

interface ChannelNodes {
  gain: GainNode;
  panner: StereoPannerNode;
  level: number;
  muted: boolean;
  pan: number;
}

export interface AtmosphereEvent {
  type: 'lightning';
  intensity: number;
  pan: number;
}

/**
 * 100% offline Web Audio studio engine (v2).
 * - 8 core ambient channels + 4 lazily-initialized rare Atelier procedural layers
 * - Pre-bus headroom trim + fast brickwall limiter prevents clipping across 12 layers
 * - Voice cues & chimes strictly respect masterVolume/masterMuted and re-suspend AudioContext when paused
 */
export class ElsewhereSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private toneFilter: BiquadFilterNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private channels = new Map<ChannelId, ChannelNodes>();
  private builtAtelierChannels = new Set<AtelierChannelId>();
  private intervals: number[] = [];
  private timeouts: number[] = [];
  private isPlaying = false;
  private masterVolume = 0.78;
  private masterMuted = false;
  private tone = 0.62; // 0 = cozy warm (1100 Hz), 1 = crisp open (16500 Hz)
  private fadeTimeoutId: number | null = null;
  private suspendTimeoutId: number | null = null;
  private chimeSuspendTimeoutId: number | null = null;
  private activeVoiceSrc: AudioBufferSourceNode | null = null;
  private activeVoiceGain: GainNode | null = null;
  private voiceBufferCache = new Map<string, AudioBuffer>();
  private voiceLoadSeq = 0;
  private atmosphereListeners = new Set<(ev: AtmosphereEvent) => void>();
  private playbackListeners = new Set<(playing: boolean) => void>();

  private previewId: AtelierChannelId | null = null;
  private previewRestoreLevel = 0;
  private previewRestoreMuted = false;
  private previewWasPlaying = false;
  private previewTimerId: number | null = null;
  private previewEndCb: (() => void) | null = null;
  private thunderNoiseBuf: AudioBuffer | null = null;

  private pendingMix: Record<ChannelId, number> = createDefaultMix({
    rain: 0.74,
    cafe: 0.12,
    wind: 0.18,
    pad: 0.48,
    hum: 0.14,
    brown: 0.24,
  });
  private pendingMuted: Record<ChannelId, boolean> = createDefaultMuted();
  private pendingPan: Record<ChannelId, number> = createDefaultPans();

  public get playing(): boolean {
    return this.isPlaying;
  }

  public get activePreviewId(): AtelierChannelId | null {
    return this.previewId;
  }

  public onAtmosphereEvent(cb: (ev: AtmosphereEvent) => void): () => void {
    this.atmosphereListeners.add(cb);
    return () => this.atmosphereListeners.delete(cb);
  }

  public onPlaybackChange(cb: (playing: boolean) => void): () => void {
    this.playbackListeners.add(cb);
    return () => this.playbackListeners.delete(cb);
  }

  private emitPlayback(playing: boolean): void {
    this.playbackListeners.forEach((cb) => cb(playing));
  }

  private emitAtmosphere(ev: AtmosphereEvent): void {
    this.atmosphereListeners.forEach((cb) => cb(ev));
  }

  private scheduleTimeout(fn: () => void, ms: number): number {
    const id = window.setTimeout(() => {
      this.timeouts = this.timeouts.filter((t) => t !== id);
      fn();
    }, ms);
    this.timeouts.push(id);
    return id;
  }

  private ensureContext(): AudioContext {
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Pre-bus headroom trim prevents multi-layer bus saturation across up to 12 active stems
    const busTrim = ctx.createGain();
    busTrim.gain.value = 0.78;

    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = this.toneToHz(this.tone);
    toneFilter.Q.value = 0.55;
    this.toneFilter = toneFilter;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.25;

    const duckGain = ctx.createGain();
    duckGain.gain.value = 1;
    this.duckGain = duckGain;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    this.masterGain = masterGain;

    // Fast brickwall safety limiter immediately before destination to catch sharp crackle/chime transients
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -1.5;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.08;
    this.limiter = limiter;

    busTrim.connect(toneFilter);
    toneFilter.connect(compressor);
    compressor.connect(duckGain);
    duckGain.connect(masterGain);
    masterGain.connect(limiter);
    limiter.connect(ctx.destination);

    for (const def of CHANNELS) {
      const gain = ctx.createGain();
      const panner = ctx.createStereoPanner();
      const level = this.safeUnit(this.pendingMix[def.id]);
      const muted = Boolean(this.pendingMuted[def.id]);
      const pan = this.safePan(this.pendingPan[def.id]);
      gain.gain.value = muted ? 0 : this.curve(level);
      panner.pan.value = pan;
      gain.connect(panner);
      panner.connect(busTrim);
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

    // Lazily initialize any Atelier channel already non-zero in persisted state
    for (const id of ['vinyl', 'chimes', 'crickets', 'thunder'] as AtelierChannelId[]) {
      if ((this.pendingMix[id] ?? 0) > 0.01) {
        this.ensureAtelierChannelBuilt(id);
      }
    }

    return ctx;
  }

  private ensureAtelierChannelBuilt(id: AtelierChannelId): void {
    if (!this.ctx || this.builtAtelierChannels.has(id)) return;
    const node = this.channels.get(id);
    if (!node) return;
    this.builtAtelierChannels.add(id);
    switch (id) {
      case 'vinyl':
        this.buildVinyl(this.ctx, node.gain);
        break;
      case 'chimes':
        this.buildChimes(this.ctx, node.gain);
        break;
      case 'crickets':
        this.buildCrickets(this.ctx, node.gain);
        break;
      case 'thunder':
        this.buildThunder(this.ctx, node.gain);
        break;
    }
  }

  private safeUnit(v: number): number {
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
  }

  private safePan(v: number): number {
    return Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0;
  }

  private curve(v: number): number {
    const clamped = this.safeUnit(v);
    return clamped * clamped * 0.95;
  }

  private toneToHz(t: number): number {
    return 1100 * Math.pow(15, this.safeUnit(t));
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
    let lastCrackleMs = 0;
    const id = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;
      const nowMs = performance.now();
      if (nowMs - lastCrackleMs < 140) return;
      const ch = this.channels.get('hearth');
      if (!ch || ch.muted || ch.level < 0.04) return;
      if (Math.random() > 0.36) return;
      lastCrackleMs = nowMs;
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
        if (!this.ctx) return;
        // Bake a single seamless equal-power crossfaded AudioBuffer so pause/resume & background tabs never drift
        const numCh = decoded.numberOfChannels;
        const sr = decoded.sampleRate;
        const totalLen = decoded.length;
        const fadeLen = Math.min(Math.floor(sr * 2.5), Math.floor(totalLen / 5));
        const loopLen = Math.max(1, totalLen - fadeLen);
        const seamless = ctx.createBuffer(numCh, loopLen, sr);

        for (let c = 0; c < numCh; c++) {
          const srcData = decoded.getChannelData(c);
          const out = seamless.getChannelData(c);
          for (let i = 0; i < loopLen; i++) {
            out[i] = srcData[i];
          }
          for (let i = 0; i < fadeLen; i++) {
            const angle = (i / fadeLen) * (Math.PI / 2);
            out[i] = srcData[i] * Math.sin(angle) + srcData[loopLen + i] * Math.cos(angle);
          }
        }

        const src = this.loopBuffer(ctx, seamless);
        const g = ctx.createGain();
        g.gain.value = 0.72;
        src.connect(g);
        g.connect(dest);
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
      if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;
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
    this.scheduleTimeout(playChord, 120);
  }

  private buildDeepHum(ctx: AudioContext, dest: GainNode): void {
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

  /**
   * Atelier Layer 1: Vinyl Crackle — single seamless 10s pre-baked stereo buffer
   * Zero setInterval churn, works continuously in background tabs.
   */
  private buildVinyl(ctx: AudioContext, dest: GainNode): void {
    const seconds = 10;
    const sr = ctx.sampleRate;
    const length = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(2, length, sr);

    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        // Subtle 33.33 RPM platter warmth modulation (0.555 Hz)
        const rpmMod = 0.88 + 0.12 * Math.sin((2 * Math.PI * 0.555 * i) / sr + ch * 0.4);
        data[i] = (b0 + b1 + b2) * 0.14 * rpmMod;
      }

      // Bake gentle micro-dust ticks and warm analog pops
      const tickCount = 68;
      for (let t = 0; t < tickCount; t++) {
        const pos = Math.floor(Math.random() * (length - 400));
        const isWarmPop = Math.random() < 0.22;
        const amp = isWarmPop ? 0.16 + Math.random() * 0.14 : 0.06 + Math.random() * 0.1;
        const decaySamples = isWarmPop ? Math.floor(sr * 0.0045) : Math.floor(sr * 0.0014);
        for (let k = 0; k < decaySamples && pos + k < length; k++) {
          const env = Math.exp((-k / decaySamples) * 4.5);
          const wave = isWarmPop ? Math.sin((2 * Math.PI * 320 * k) / sr) : (Math.random() * 2 - 1);
          data[pos + k] += wave * amp * env;
        }
      }

      // Equal-power loop crossfade (1.2s)
      const fade = Math.min(Math.floor(sr * 1.2), Math.floor(length / 4));
      for (let i = 0; i < fade; i++) {
        const angle = (i / fade) * (Math.PI / 2);
        data[i] = data[i] * Math.sin(angle) + data[length - fade + i] * Math.cos(angle);
      }
    }

    const src = this.loopBuffer(ctx, buf);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 6800;
    const g = ctx.createGain();
    g.gain.value = 0.55;

    src.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(dest);
  }

  /**
   * Atelier Layer 2: Temple Wind Chimes — D-major pentatonic brass fūrin harmonics
   */
  private triggerChimeCluster(ctx: AudioContext, dest: GainNode): void {
    const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
    const count = 2 + Math.floor(Math.random() * 3);
    const now = ctx.currentTime;

    for (let i = 0; i < count; i++) {
      const freq = scale[Math.floor(Math.random() * scale.length)];
      const onset = now + i * (0.24 + Math.random() * 0.34);
      const panner = ctx.createStereoPanner();
      panner.pan.value = (Math.random() - 0.5) * 0.85;
      panner.connect(dest);

      const partials: Array<[number, number, number]> = [
        [freq, 0.068, 3.2],
        [freq + 1.15, 0.032, 2.9],
        [freq * 2.756, 0.018, 1.25],
        [freq * 5.404, 0.006, 0.38],
      ];

      for (const [f, peak, decay] of partials) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.0001, onset);
        g.gain.linearRampToValueAtTime(peak, onset + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, onset + decay);
        osc.connect(g);
        g.connect(panner);
        osc.start(onset);
        osc.stop(onset + decay + 0.05);
      }
    }
  }

  private buildChimes(ctx: AudioContext, dest: GainNode): void {
    let lastMs = 0;
    const id = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;
      const nowMs = performance.now();
      if (nowMs - lastMs < 2600) return;
      const ch = this.channels.get('chimes');
      if (!ch || ch.muted || ch.level < 0.03) return;
      if (Math.random() > 0.42) return;
      lastMs = nowMs;
      this.triggerChimeCluster(ctx, dest);
    }, 3400);
    this.intervals.push(id);
  }

  /**
   * Atelier Layer 3: Night Crickets — dual-colony softly filtered meadow stridulation
   */
  private buildCrickets(ctx: AudioContext, dest: GainNode): void {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5100;
    lp.connect(dest);

    const triggerColony = (baseFreq: number, panVal: number) => {
      const now = ctx.currentTime;
      const panner = ctx.createStereoPanner();
      panner.pan.value = panVal;
      panner.connect(lp);

      const chirps = 3 + Math.floor(Math.random() * 2);
      for (let c = 0; c < chirps; c++) {
        const chirpStart = now + c * 0.52;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = baseFreq + (Math.random() - 0.5) * 45;
        g.gain.setValueAtTime(0.0001, chirpStart);
        for (let p = 0; p < 4; p++) {
          const ps = chirpStart + p * 0.042;
          g.gain.linearRampToValueAtTime(0.026, ps + 0.008);
          g.gain.linearRampToValueAtTime(0.0001, ps + 0.032);
        }
        osc.connect(g);
        g.connect(panner);
        osc.start(chirpStart);
        osc.stop(chirpStart + 0.22);
      }
    };

    let lastMs = 0;
    const id = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;
      const nowMs = performance.now();
      if (nowMs - lastMs < 2800) return;
      const ch = this.channels.get('crickets');
      if (!ch || ch.muted || ch.level < 0.03) return;
      lastMs = nowMs;
      if (Math.random() < 0.55) triggerColony(4180, -0.45);
      if (Math.random() < 0.45) {
        this.scheduleTimeout(() => {
          if (this.isPlaying && this.ctx?.state === 'running') {
            triggerColony(4460, 0.48);
          }
        }, 850);
      }
    }, 3600);
    this.intervals.push(id);
  }

  /**
   * Atelier Layer 4: Distant Thunder — horizon rumbles + speed-of-sound lightning event bus
   */
  private triggerThunderCell(ctx: AudioContext, dest: GainNode, immediate = false): void {
    if (!this.thunderNoiseBuf) {
      this.thunderNoiseBuf = this.createNoiseBuffer(ctx, 6, 'brown');
    }
    const panVal = (Math.random() - 0.5) * 1.1;
    const intensity = 0.52 + Math.random() * 0.42;
    this.emitAtmosphere({ type: 'lightning', intensity, pan: panVal });

    const delaySec = immediate ? 0.35 : 0.9 + Math.random() * 1.1;
    const onset = ctx.currentTime + delaySec;

    const src = ctx.createBufferSource();
    src.buffer = this.thunderNoiseBuf;
    src.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 36;
    hp.Q.value = 0.7;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, onset);
    lp.frequency.exponentialRampToValueAtTime(92, onset + 2.8);
    lp.Q.value = 1.25;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, onset);
    env.gain.linearRampToValueAtTime(0.32 * intensity, onset + 0.35);
    env.gain.linearRampToValueAtTime(0.16 * intensity, onset + 1.45);
    env.gain.linearRampToValueAtTime(0.24 * intensity, onset + 2.25);
    env.gain.exponentialRampToValueAtTime(0.0001, onset + 5.8);

    const panner = ctx.createStereoPanner();
    panner.pan.value = panVal;

    src.connect(hp);
    hp.connect(lp);
    lp.connect(env);
    env.connect(panner);
    panner.connect(dest);
    src.start(onset);
    src.stop(onset + 6.0);
  }

  private buildThunder(ctx: AudioContext, dest: GainNode): void {
    let lastMs = 0;
    const id = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;
      const nowMs = performance.now();
      if (nowMs - lastMs < 6000) return;
      const ch = this.channels.get('thunder');
      if (!ch || ch.muted || ch.level < 0.03) return;
      if (Math.random() > 0.38) return;
      lastMs = nowMs;
      this.triggerThunderCell(ctx, dest, false);
    }, 7500);
    this.intervals.push(id);
  }

  /**
   * 12-second live audition for any locked Atelier sound layer inside the Shop.
   */
  public async previewAtelierChannel(
    id: AtelierChannelId,
    durationMs = 12000,
    onEnd?: () => void
  ): Promise<void> {
    this.stopPreview();
    if (this.fadeTimeoutId !== null) {
      window.clearTimeout(this.fadeTimeoutId);
      this.fadeTimeoutId = null;
    }
    const ctx = this.ensureContext();
    this.ensureAtelierChannelBuilt(id);

    this.previewId = id;
    this.previewRestoreLevel = this.pendingMix[id] ?? 0;
    this.previewRestoreMuted = this.pendingMuted[id] ?? false;
    this.previewWasPlaying = this.isPlaying;
    this.previewEndCb = onEnd ?? null;

    if (!this.isPlaying) {
      await this.play();
    } else if (ctx.state === 'suspended') {
      await ctx.resume();
    } else if (this.masterGain) {
      const now = ctx.currentTime;
      const target = this.masterMuted ? 0.0001 : Math.max(0.0001, this.masterVolume);
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(target, now, 0.08);
    }

    const ch = this.channels.get(id);
    if (ch) {
      ch.muted = false;
      ch.level = 0.72;
      ch.gain.gain.setTargetAtTime(this.curve(0.72), ctx.currentTime, 0.12);
      if (id === 'chimes') this.triggerChimeCluster(ctx, ch.gain);
      if (id === 'thunder') this.triggerThunderCell(ctx, ch.gain, true);
    }

    this.previewTimerId = window.setTimeout(() => {
      this.stopPreview();
    }, durationMs);
  }

  public stopPreview(): void {
    if (this.previewTimerId !== null) {
      window.clearTimeout(this.previewTimerId);
      this.previewTimerId = null;
    }
    const id = this.previewId;
    const cb = this.previewEndCb;
    this.previewId = null;
    this.previewEndCb = null;

    if (id && this.ctx) {
      const ch = this.channels.get(id);
      if (ch) {
        ch.level = this.previewRestoreLevel;
        ch.muted = this.previewRestoreMuted;
        const target = ch.muted ? 0 : this.curve(ch.level);
        ch.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
      }
      if (!this.previewWasPlaying && this.isPlaying) {
        this.pause();
      }
    }
    cb?.();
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
    if (this.chimeSuspendTimeoutId !== null) {
      window.clearTimeout(this.chimeSuspendTimeoutId);
      this.chimeSuspendTimeoutId = null;
    }
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    this.isPlaying = true;
    this.emitPlayback(true);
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
      this.emitPlayback(false);
      return;
    }
    this.isPlaying = false;
    this.emitPlayback(false);
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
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
    this.masterVolume = this.safeUnit(val);
    if (this.ctx && this.masterGain && this.isPlaying && !this.masterMuted) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.masterVolume), this.ctx.currentTime, 0.05);
    }
    if (this.ctx && this.activeVoiceGain) {
      const target = this.masterMuted ? 0.0001 : Math.max(0.0001, this.masterVolume * 0.92);
      this.activeVoiceGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
    }
  }

  public setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    if (this.ctx && this.masterGain && this.isPlaying) {
      const target = muted ? 0.0001 : Math.max(0.0001, this.masterVolume);
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
    }
    if (this.ctx && this.activeVoiceGain) {
      const target = muted ? 0.0001 : Math.max(0.0001, this.masterVolume * 0.92);
      this.activeVoiceGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
    }
  }

  public setTone(val: number): void {
    this.tone = this.safeUnit(val);
    if (this.ctx && this.toneFilter) {
      this.toneFilter.frequency.setTargetAtTime(this.toneToHz(this.tone), this.ctx.currentTime, 0.08);
    }
  }

  public setChannelLevel(id: ChannelId, val: number): void {
    const clamped = this.safeUnit(val);
    this.pendingMix[id] = clamped;
    if (clamped > 0.01 && isAtelierChannel(id) && this.ctx) {
      this.ensureAtelierChannelBuilt(id);
    }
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
    const clamped = this.safePan(pan);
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
      this.emitPlayback(false);
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend();
      }
      onComplete?.();
    }, seconds * 1000);
  }

  private scheduleChimeSuspend(afterMs = 2700): void {
    if (this.chimeSuspendTimeoutId !== null) {
      window.clearTimeout(this.chimeSuspendTimeoutId);
    }
    this.chimeSuspendTimeoutId = window.setTimeout(() => {
      this.chimeSuspendTimeoutId = null;
      if (!this.isPlaying && this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend();
      }
    }, afterMs);
  }

  private runWithReadyContext(fn: (ctx: AudioContext) => void): void {
    if (this.suspendTimeoutId !== null) {
      window.clearTimeout(this.suspendTimeoutId);
      this.suspendTimeoutId = null;
    }
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => fn(ctx)).catch(() => undefined);
    } else {
      fn(ctx);
    }
  }

  public playCompletionChime(): void {
    if (this.masterMuted || this.masterVolume <= 0.01) return;
    this.runWithReadyContext((ctx) => {
      const now = ctx.currentTime;
      const scale = Math.max(0.05, this.masterVolume);
      const target = this.limiter ?? ctx.destination;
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
        g.connect(target);
        osc.start(start);
        osc.stop(start + 2.3);
      });
      if (!this.isPlaying) {
        this.scheduleChimeSuspend(2800);
      }
    });
  }

  public playSealChime(): void {
    if (this.masterMuted || this.masterVolume <= 0.01) return;
    this.runWithReadyContext((ctx) => {
      const now = ctx.currentTime;
      const scale = Math.max(0.05, this.masterVolume);
      const target = this.limiter ?? ctx.destination;
      // Soft bronze temple bell fifth (D5 + A5)
      [587.33, 880.0].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = now + idx * 0.11;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.085 * scale, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 1.8);
        osc.connect(g);
        g.connect(target);
        osc.start(start);
        osc.stop(start + 1.9);
      });
      if (!this.isPlaying) {
        this.scheduleChimeSuspend(2200);
      }
    });
  }

  public stopVoiceCue(): void {
    this.voiceLoadSeq += 1;
    if (this.activeVoiceSrc) {
      try {
        this.activeVoiceSrc.onended = null;
        this.activeVoiceSrc.stop();
        this.activeVoiceSrc.disconnect();
      } catch {
        // Already stopped
      }
      this.activeVoiceSrc = null;
    }
    if (this.activeVoiceGain) {
      try {
        this.activeVoiceGain.disconnect();
      } catch {
        // Ignore
      }
      this.activeVoiceGain = null;
    }
    if (this.ctx && this.duckGain) {
      this.duckGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.35);
    }
  }

  /**
   * Decodes voice cues via fetch() + Web Audio decodeAudioData (bypasses Range requests
   * so cached voices work 100% offline with passive SW, honors masterVolume on iOS Safari,
   * and never hijacks OS MediaSession state).
   */
  public playVoiceCue(url: string): void {
    if (this.masterMuted || this.masterVolume <= 0.01) return;
    this.stopVoiceCue();
    const seq = this.voiceLoadSeq;

    this.runWithReadyContext((ctx) => {
      const playDecoded = (decoded: AudioBuffer) => {
        if (seq !== this.voiceLoadSeq || !this.ctx) return;
        const src = ctx.createBufferSource();
        src.buffer = decoded;
        const g = ctx.createGain();
        g.gain.value = this.masterMuted ? 0.0001 : Math.max(0.0001, Math.min(1, this.masterVolume * 0.92));
        const target = this.limiter ?? ctx.destination;
        src.connect(g);
        g.connect(target);

        this.activeVoiceSrc = src;
        this.activeVoiceGain = g;

        if (this.duckGain && this.isPlaying) {
          this.duckGain.gain.setTargetAtTime(0.38, ctx.currentTime, 0.25);
        }

        src.onended = () => {
          if (this.activeVoiceSrc === src) {
            this.activeVoiceSrc = null;
            this.activeVoiceGain = null;
          }
          if (this.ctx && this.duckGain) {
            this.duckGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.45);
          }
          if (!this.isPlaying) {
            this.scheduleChimeSuspend(800);
          }
        };
        src.start();
      };

      const cached = this.voiceBufferCache.get(url);
      if (cached) {
        playDecoded(cached);
        return;
      }

      fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.arrayBuffer();
        })
        .then((buf) => ctx.decodeAudioData(buf))
        .then((decoded) => {
          this.voiceBufferCache.set(url, decoded);
          playDecoded(decoded);
        })
        .catch(() => {
          // Offline without pack or decode error — fail silently
        });
    });
  }

  public dispose(): void {
    this.stopPreview();
    this.stopVoiceCue();
    if (this.chimeSuspendTimeoutId !== null) {
      window.clearTimeout(this.chimeSuspendTimeoutId);
      this.chimeSuspendTimeoutId = null;
    }
    if (this.suspendTimeoutId !== null) {
      window.clearTimeout(this.suspendTimeoutId);
      this.suspendTimeoutId = null;
    }
    if (this.fadeTimeoutId !== null) {
      window.clearTimeout(this.fadeTimeoutId);
      this.fadeTimeoutId = null;
    }
    this.intervals.forEach((id) => window.clearInterval(id));
    this.intervals = [];
    this.timeouts.forEach((id) => window.clearTimeout(id));
    this.timeouts = [];
    this.atmosphereListeners.clear();
    this.playbackListeners.clear();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
