import { ChannelId, RoomId } from '../data/catalog';
import { LightingModeId } from '../data/atelier';

/**
 * 6 bespoke architectural-editorial illustrated room backdrops (16:9 SVG).
 * Strictly zero text, zero logos, zero people — serene atmospheric sanctuaries.
 */
export const ROOM_SVGS: Record<RoomId, string> = {
  'rainy-study': `
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="rs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b1324"/>
          <stop offset="55%" stop-color="#15243d"/>
          <stop offset="100%" stop-color="#1e3148"/>
        </linearGradient>
        <radialGradient id="rs-lamp" cx="0.28" cy="0.62" r="0.46">
          <stop offset="0%" stop-color="#ffd59a" stop-opacity="0.72"/>
          <stop offset="35%" stop-color="#e5974f" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#0d111a" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="rs-cedar" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2b1e16"/>
          <stop offset="100%" stop-color="#16100c"/>
        </linearGradient>
        <linearGradient id="rs-desk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#473022"/>
          <stop offset="100%" stop-color="#211610"/>
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#rs-sky)"/>
      <ellipse cx="1050" cy="340" rx="520" ry="220" fill="#2a4365" opacity="0.25"/>
      <path d="M520 680 L590 420 L650 560 L720 350 L795 540 L870 310 L960 520 L1050 280 L1140 500 L1240 330 L1340 520 L1440 360 L1560 560 L1600 480 L1600 900 L520 900 Z" fill="#0d192b" opacity="0.72"/>
      <path d="M540 720 L630 490 L700 610 L785 430 L880 600 L975 400 L1080 590 L1190 420 L1300 610 L1410 450 L1530 620 L1600 560 L1600 900 L540 900 Z" fill="#08101c" opacity="0.88"/>
      <rect x="0" y="0" width="560" height="900" fill="url(#rs-cedar)"/>
      <rect x="1480" y="0" width="120" height="900" fill="#18120e"/>
      <rect x="560" y="0" width="920" height="82" fill="#1b140f"/>
      <rect x="560" y="82" width="20" height="630" fill="#241913"/>
      <rect x="1010" y="82" width="16" height="630" fill="#211711"/>
      <rect x="1464" y="82" width="20" height="630" fill="#241913"/>
      <rect x="560" y="420" width="920" height="12" fill="#201610" opacity="0.9"/>
      <polygon points="0,700 1600,700 1600,900 0,900" fill="url(#rs-desk)"/>
      <rect x="0" y="698" width="1600" height="6" fill="#6b4b35" opacity="0.55"/>
      <ellipse cx="445" cy="726" rx="56" ry="12" fill="#1a120d"/>
      <rect x="439" y="548" width="10" height="178" rx="4" fill="#b78852"/>
      <path d="M365 556 Q444 486 523 556 Z" fill="#d3a165"/>
      <ellipse cx="444" cy="556" rx="76" ry="14" fill="#ffe7bc" opacity="0.92"/>
      <rect x="652" y="662" width="54" height="48" rx="10" fill="#c7bdb0"/>
      <path d="M706 672 C724 672 724 698 706 698" fill="none" stroke="#b6aba0" stroke-width="6"/>
      <ellipse cx="679" cy="662" rx="27" ry="6" fill="#4b3526"/>
      <rect width="1600" height="900" fill="url(#rs-lamp)"/>
    </svg>
  `,

  'alpine-cabin': `
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="ac-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#101c34"/>
          <stop offset="55%" stop-color="#22375a"/>
          <stop offset="100%" stop-color="#3c5476"/>
        </linearGradient>
        <radialGradient id="ac-fire" cx="0.22" cy="0.72" r="0.45">
          <stop offset="0%" stop-color="#ffb86c" stop-opacity="0.82"/>
          <stop offset="38%" stop-color="#d96b2b" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#130f0d" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="ac-timber" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#221712"/>
          <stop offset="100%" stop-color="#150f0c"/>
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#ac-sky)"/>
      <polygon points="560,680 790,310 1010,680" fill="#2c4468"/>
      <polygon points="790,310 855,418 815,435 790,395 752,440 732,405" fill="#d9e6f4" opacity="0.72"/>
      <polygon points="880,680 1160,250 1480,680" fill="#233858"/>
      <polygon points="1160,250 1235,380 1188,395 1160,348 1110,402 1085,365" fill="#e5eef8" opacity="0.78"/>
      <polygon points="1240,680 1480,340 1650,680" fill="#1a2c47"/>
      <rect x="0" y="0" width="600" height="900" fill="url(#ac-timber)"/>
      <rect x="1480" y="0" width="120" height="900" fill="#17100c"/>
      <rect x="600" y="0" width="880" height="96" fill="#1b130f"/>
      <rect x="1030" y="96" width="18" height="584" fill="#1e1510"/>
      <rect x="130" y="340" width="380" height="390" rx="8" fill="#2d2927"/>
      <rect x="112" y="328" width="416" height="28" rx="4" fill="#463224"/>
      <path d="M210 730 L210 520 Q320 460 430 520 L430 730 Z" fill="#120c0a"/>
      <ellipse cx="320" cy="692" rx="82" ry="26" fill="#ff7b29" opacity="0.75"/>
      <path d="M268 690 Q296 590 322 652 Q346 570 368 690 Z" fill="#ffbe6b" opacity="0.88"/>
      <path d="M292 690 Q315 620 338 690 Z" fill="#fff0c2" opacity="0.9"/>
      <rect x="0" y="680" width="1600" height="220" fill="#211610"/>
      <rect x="600" y="676" width="880" height="8" fill="#5a4030" opacity="0.5"/>
      <rect width="1600" height="900" fill="url(#ac-fire)"/>
    </svg>
  `,

  'coastal-loft': `
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="cl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#070d19"/>
          <stop offset="52%" stop-color="#102036"/>
          <stop offset="100%" stop-color="#19324e"/>
        </linearGradient>
        <linearGradient id="cl-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#11273f"/>
          <stop offset="100%" stop-color="#081321"/>
        </linearGradient>
        <radialGradient id="cl-moon" cx="0.72" cy="0.28" r="0.28">
          <stop offset="0%" stop-color="#dcecff" stop-opacity="0.55"/>
          <stop offset="45%" stop-color="#7ba7d6" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#070d19" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="cl-shelf" cx="0.16" cy="0.48" r="0.34">
          <stop offset="0%" stop-color="#f2b26e" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#0a0e14" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1600" height="510" fill="url(#cl-sky)"/>
      <rect y="510" width="1600" height="390" fill="url(#cl-sea)"/>
      <circle cx="1152" cy="248" r="46" fill="#edf4ff" opacity="0.92"/>
      <rect width="1600" height="900" fill="url(#cl-moon)"/>
      <ellipse cx="1152" cy="545" rx="95" ry="6" fill="#c7e0f9" opacity="0.35"/>
      <ellipse cx="1152" cy="585" rx="130" ry="7" fill="#a8cce8" opacity="0.24"/>
      <ellipse cx="1152" cy="635" rx="165" ry="8" fill="#8bb4d6" opacity="0.16"/>
      <rect x="0" y="0" width="420" height="900" fill="#151921"/>
      <rect x="420" y="0" width="1180" height="68" fill="#12161d"/>
      <rect x="980" y="68" width="14" height="632" fill="#141922" opacity="0.8"/>
      <rect x="64" y="390" width="290" height="14" rx="3" fill="#4f3928"/>
      <rect x="74" y="404" width="270" height="4" fill="#ffcf91" opacity="0.82"/>
      <rect x="64" y="510" width="290" height="14" rx="3" fill="#4f3928"/>
      <rect x="74" y="524" width="270" height="4" fill="#ffcf91" opacity="0.62"/>
      <rect x="0" y="700" width="1600" height="200" fill="#1c1917"/>
      <rect x="0" y="698" width="1600" height="6" fill="#4a4038" opacity="0.5"/>
      <rect width="1600" height="900" fill="url(#cl-shelf)"/>
    </svg>
  `,

  'botanical-cafe': `
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bc-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#192824"/>
          <stop offset="50%" stop-color="#274036"/>
          <stop offset="100%" stop-color="#3a5241"/>
        </linearGradient>
        <radialGradient id="bc-sun" cx="0.78" cy="0.22" r="0.56">
          <stop offset="0%" stop-color="#ffe8b6" stop-opacity="0.58"/>
          <stop offset="45%" stop-color="#d5a96a" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#15211d" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#bc-sky)"/>
      <path d="M120 720 L120 280 Q460 60 800 280 L800 720" fill="none" stroke="#182420" stroke-width="24"/>
      <path d="M800 720 L800 280 Q1140 60 1480 280 L1480 720" fill="none" stroke="#182420" stroke-width="24"/>
      <line x1="460" y1="168" x2="460" y2="720" stroke="#182420" stroke-width="10"/>
      <line x1="1140" y1="168" x2="1140" y2="720" stroke="#182420" stroke-width="10"/>
      <ellipse cx="220" cy="620" rx="180" ry="150" fill="#183024" opacity="0.9"/>
      <ellipse cx="380" cy="660" rx="140" ry="110" fill="#214030" opacity="0.85"/>
      <ellipse cx="1360" cy="590" rx="210" ry="180" fill="#162b21" opacity="0.92"/>
      <ellipse cx="1210" cy="650" rx="150" ry="110" fill="#234232" opacity="0.82"/>
      <polygon points="1180,0 1520,0 920,900 480,900" fill="#ffe4ad" opacity="0.09"/>
      <rect x="0" y="704" width="1600" height="196" fill="#2a1f17"/>
      <rect x="0" y="700" width="1600" height="7" fill="#6d533c" opacity="0.6"/>
      <rect width="1600" height="900" fill="url(#bc-sun)"/>
    </svg>
  `,

  'cloud-library': `
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="clb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1a182b"/>
          <stop offset="48%" stop-color="#3c2a42"/>
          <stop offset="82%" stop-color="#8b5560"/>
          <stop offset="100%" stop-color="#cf8a74"/>
        </linearGradient>
        <radialGradient id="clb-glow" cx="0.5" cy="0.52" r="0.52">
          <stop offset="0%" stop-color="#ffcab0" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#14111c" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#clb-sky)"/>
      <ellipse cx="520" cy="640" rx="340" ry="95" fill="#e5a38d" opacity="0.35"/>
      <ellipse cx="960" cy="610" rx="420" ry="110" fill="#d98c7c" opacity="0.38"/>
      <ellipse cx="1320" cy="660" rx="310" ry="90" fill="#f0b79e" opacity="0.32"/>
      <path d="M0 0 L1600 0 L1600 900 L0 900 Z M360 720 L1240 720 L1240 380 A440 310 0 0 0 360 380 Z" fill="#1c1514" fill-rule="evenodd"/>
      <g opacity="0.72">
        <rect x="64" y="210" width="26" height="96" rx="2" fill="#5e3e38"/>
        <rect x="96" y="222" width="22" height="84" rx="2" fill="#7c5b4b"/>
        <rect x="124" y="204" width="30" height="102" rx="2" fill="#47505c"/>
        <rect x="160" y="218" width="24" height="88" rx="2" fill="#8b6954"/>
        <rect x="190" y="212" width="28" height="94" rx="2" fill="#503a45"/>
        <rect x="52" y="306" width="210" height="12" fill="#2f221e"/>
        <rect x="1340" y="212" width="28" height="94" rx="2" fill="#503a45"/>
        <rect x="1374" y="204" width="30" height="102" rx="2" fill="#47505c"/>
        <rect x="1410" y="220" width="24" height="86" rx="2" fill="#8b6954"/>
        <rect x="1440" y="210" width="26" height="96" rx="2" fill="#6a453e"/>
        <rect x="1328" y="306" width="210" height="12" fill="#2f221e"/>
      </g>
      <circle cx="290" cy="430" r="14" fill="#ffe1b0"/>
      <circle cx="1310" cy="430" r="14" fill="#ffe1b0"/>
      <rect width="1600" height="900" fill="url(#clb-glow)"/>
    </svg>
  `,

  'zen-courtyard': `
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="zc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b151c"/>
          <stop offset="55%" stop-color="#14262e"/>
          <stop offset="100%" stop-color="#1b3536"/>
        </linearGradient>
        <radialGradient id="zc-lantern" cx="0.68" cy="0.54" r="0.34">
          <stop offset="0%" stop-color="#ffd58f" stop-opacity="0.72"/>
          <stop offset="40%" stop-color="#d6954c" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#0b151c" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#zc-sky)"/>
      <ellipse cx="420" cy="570" rx="460" ry="130" fill="#173028"/>
      <ellipse cx="1180" cy="560" rx="520" ry="145" fill="#142923"/>
      <ellipse cx="780" cy="650" rx="560" ry="115" fill="#0b1821"/>
      <rect x="1064" y="476" width="48" height="84" rx="4" fill="#3a403f"/>
      <rect x="1074" y="492" width="28" height="32" rx="3" fill="#ffe0a3"/>
      <polygon points="1044,478 1088,444 1132,478" fill="#464d4c"/>
      <rect x="1054" y="556" width="68" height="16" rx="3" fill="#323837"/>
      <rect x="0" y="730" width="1600" height="170" fill="#1e1612"/>
      <rect x="0" y="726" width="1600" height="7" fill="#543e2e" opacity="0.6"/>
      <rect x="0" y="0" width="1600" height="72" fill="#16110e"/>
      <rect x="110" y="72" width="24" height="658" fill="#1c1511"/>
      <rect x="1466" y="72" width="24" height="658" fill="#1c1511"/>
      <rect width="1600" height="900" fill="url(#zc-lantern)"/>
    </svg>
  `,
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface StarPoint {
  x: number;
  y: number;
  r: number;
  phase: number;
}

/**
 * Audio-coupled HTML5 Canvas atmospheric weather & Atelier lighting overlay (v2).
 * Single RAF loop pauses cleanly when hidden or Motion: Still / prefers-reduced-motion is active.
 */
export class RoomAtmosphereCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private roomId: RoomId = 'rainy-study';
  private lightingMode: LightingModeId = 'natural';
  private enabled: boolean;
  private rafId = 0;
  private particles: Particle[] = [];
  private stars: StarPoint[] = [];
  private width = 1280;
  private height = 720;
  private rainLevel = 0.74;
  private windLevel = 0.18;
  private hearthLevel = 0;
  private tick = 0;
  private lightningAlpha = 0;
  private lightningPan = 0;

  constructor(canvas: HTMLCanvasElement, initialEnabled = true) {
    this.canvas = canvas;
    this.enabled = initialEnabled;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.seedParticles();
    this.seedStars();
    if (this.enabled && !document.hidden) {
      this.loop();
    }
  }

  private onVisibility = (): void => {
    if (document.hidden && this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    } else if (!document.hidden && !this.rafId && this.enabled) {
      this.loop();
    }
  };

  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.seedStars();
  };

  private seedStars(): void {
    this.stars = [];
    for (let i = 0; i < 24; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.height * 0.48),
        r: 0.7 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public setRoom(roomId: RoomId): void {
    this.roomId = roomId;
    this.seedParticles();
  }

  public setLightingMode(mode: LightingModeId): void {
    this.lightingMode = mode;
  }

  public triggerLightning(intensity = 0.7, pan = 0): void {
    if (!this.enabled) return;
    this.lightningAlpha = Math.min(0.16, Math.max(0.06, intensity * 0.16));
    this.lightningPan = pan;
  }

  public setAudioLevels(mix: Record<ChannelId, number>, muted: Record<ChannelId, boolean>): void {
    this.rainLevel = muted.rain ? 0 : (mix.rain ?? 0);
    this.windLevel = muted.wind ? 0 : (mix.wind ?? 0);
    this.hearthLevel = muted.hearth ? 0 : (mix.hearth ?? 0);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.lightningAlpha = 0;
      this.ctx.clearRect(0, 0, this.width, this.height);
    } else if (!this.rafId && !document.hidden) {
      this.loop();
    }
  }

  private seedParticles(): void {
    this.particles = [];
    const count = this.roomId === 'rainy-study' ? 110 : this.roomId === 'zen-courtyard' ? 22 : 56;
    for (let i = 0; i < count; i++) {
      this.particles.push(this.spawnParticle(true));
    }
  }

  private spawnParticle(randomY: boolean): Particle {
    const w = this.width;
    const h = this.height;
    switch (this.roomId) {
      case 'rainy-study':
        return {
          x: w * 0.1 + Math.random() * (w * 0.56),
          y: randomY ? Math.random() * h : -20,
          vx: -0.9 - this.windLevel * 3.4,
          vy: 7 + this.rainLevel * 9 + Math.random() * 5,
          size: 10 + this.rainLevel * 12 + Math.random() * 10,
          alpha: 0.12 + Math.random() * 0.24,
          life: 0,
          maxLife: 200,
        };
      case 'alpine-cabin': {
        const isEmber = Math.random() < 0.35 + this.hearthLevel * 0.35;
        return isEmber
          ? {
              x: w * 0.12 + Math.random() * (w * 0.16),
              y: randomY ? h * 0.55 + Math.random() * (h * 0.25) : h * 0.78,
              vx: (Math.random() - 0.5) * 0.7,
              vy: -0.6 - this.hearthLevel * 1.1 - Math.random() * 0.8,
              size: 1.4 + Math.random() * 2.2,
              alpha: 0.4 + Math.random() * 0.5,
              life: 0,
              maxLife: 110 + Math.random() * 90,
            }
          : {
              x: w * 0.42 + Math.random() * (w * 0.38),
              y: randomY ? Math.random() * h * 0.78 : -10,
              vx: -0.35 - this.windLevel * 2.2 - Math.random() * 0.4,
              vy: 0.65 + Math.random() * 0.85,
              size: 1.5 + Math.random() * 2.4,
              alpha: 0.2 + Math.random() * 0.28,
              life: 0,
              maxLife: 300,
            };
      }
      case 'zen-courtyard':
        return {
          x: w * 0.56 + Math.random() * (w * 0.3),
          y: h * 0.64 + Math.random() * (h * 0.14),
          vx: 0,
          vy: 0,
          size: 3 + Math.random() * 7,
          alpha: 0.26 + this.rainLevel * 0.25,
          life: randomY ? Math.random() * 140 : 0,
          maxLife: 130 + Math.random() * 90,
        };
      default:
        return {
          x: Math.random() * w,
          y: randomY ? Math.random() * h : h + 10,
          vx: (Math.random() - 0.5) * 0.35 - this.windLevel * 0.9,
          vy: -0.18 - Math.random() * 0.32,
          size: 1.4 + Math.random() * 2.5,
          alpha: 0.14 + Math.random() * 0.24,
          life: 0,
          maxLife: 240 + Math.random() * 160,
        };
    }
  }

  private drawLightingShader(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const h = this.height;

    if (this.lightingMode === 'candlelight') {
      const breath = 0.88 + Math.sin(this.tick * 0.045) * 0.07 + Math.sin(this.tick * 0.11) * 0.05;
      const rad = ctx.createRadialGradient(w * 0.34, h * 0.68, 24, w * 0.34, h * 0.68, w * 0.48);
      rad.addColorStop(0, `rgba(255, 178, 92, ${(0.14 * breath).toFixed(3)})`);
      rad.addColorStop(0.55, `rgba(228, 128, 52, ${(0.06 * breath).toFixed(3)})`);
      rad.addColorStop(1, 'rgba(255, 140, 60, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);
    } else if (this.lightingMode === 'golden-hour') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const drift = Math.sin(this.tick * 0.008) * 32;
      for (let i = 0; i < 3; i++) {
        const x0 = w * (0.18 + i * 0.24) + drift;
        const grad = ctx.createLinearGradient(x0, 0, x0 + w * 0.22, h);
        grad.addColorStop(0, 'rgba(255, 214, 146, 0.09)');
        grad.addColorStop(0.5, 'rgba(242, 162, 108, 0.045)');
        grad.addColorStop(1, 'rgba(242, 162, 108, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.lineTo(x0 + w * 0.11, 0);
        ctx.lineTo(x0 + w * 0.36, h);
        ctx.lineTo(x0 + w * 0.2, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (this.lightingMode === 'midnight-aurora') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const t = this.tick * 0.011;
      for (let band = 0; band < 2; band++) {
        const yBase = h * (0.14 + band * 0.12);
        const grad = ctx.createLinearGradient(0, yBase - 80, 0, yBase + h * 0.34);
        if (band === 0) {
          grad.addColorStop(0, 'rgba(92, 224, 184, 0)');
          grad.addColorStop(0.45, 'rgba(92, 224, 184, 0.11)');
          grad.addColorStop(1, 'rgba(72, 168, 214, 0)');
        } else {
          grad.addColorStop(0, 'rgba(156, 128, 232, 0)');
          grad.addColorStop(0.5, 'rgba(156, 128, 232, 0.085)');
          grad.addColorStop(1, 'rgba(84, 206, 180, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, yBase);
        for (let x = 0; x <= w; x += 64) {
          const wave = Math.sin(x * 0.004 + t + band * 1.9) * 34 + Math.cos(x * 0.0022 - t * 0.7) * 20;
          ctx.lineTo(x, yBase + wave);
        }
        ctx.lineTo(w, yBase + h * 0.34);
        ctx.lineTo(0, yBase + h * 0.34);
        ctx.closePath();
        ctx.fill();
      }
      // Subtle twilight stars
      for (const s of this.stars) {
        const a = 0.14 + 0.18 * (0.5 + 0.5 * Math.sin(this.tick * 0.025 + s.phase));
        ctx.fillStyle = `rgba(228, 245, 255, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Subtle indirect window sheet-lightning (from Distant Thunder or occasional Passing Storm)
    if (this.lightingMode === 'passing-storm' && this.lightningAlpha <= 0.001 && this.tick % 1650 === 900) {
      this.triggerLightning(0.55, (Math.random() - 0.5) * 0.8);
    }
    if (this.lightningAlpha > 0.002) {
      const cx = w * (0.5 + this.lightningPan * 0.28);
      const rad = ctx.createRadialGradient(cx, h * 0.22, 10, cx, h * 0.22, w * 0.6);
      rad.addColorStop(0, `rgba(210, 230, 255, ${this.lightningAlpha.toFixed(3)})`);
      rad.addColorStop(1, 'rgba(180, 210, 255, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);
      this.lightningAlpha *= 0.88;
      if (this.lightningAlpha < 0.003) this.lightningAlpha = 0;
    }
  }

  private loop = (): void => {
    if (!this.enabled || document.hidden) {
      this.rafId = 0;
      return;
    }
    this.rafId = window.requestAnimationFrame(this.loop);
    this.tick += 1;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Subtle live firelight ambient wash driven by Hearth slider
    if (this.hearthLevel > 0.04) {
      const pulse = 0.86 + Math.sin(this.tick * 0.08) * 0.08 + Math.sin(this.tick * 0.19) * 0.06;
      const rad = ctx.createRadialGradient(
        this.width * 0.22,
        this.height * 0.72,
        20,
        this.width * 0.22,
        this.height * 0.72,
        this.width * 0.45
      );
      rad.addColorStop(0, `rgba(255, 168, 88, ${(0.18 * this.hearthLevel * pulse).toFixed(3)})`);
      rad.addColorStop(1, 'rgba(255, 140, 60, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    this.drawLightingShader(ctx);

    const activeCount =
      this.roomId === 'rainy-study'
        ? Math.floor(this.particles.length * Math.max(0.05, this.rainLevel))
        : this.particles.length;

    for (let i = 0; i < activeCount; i++) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life += 1;

      if (this.roomId === 'rainy-study') {
        if (this.rainLevel <= 0.02) continue;
        ctx.strokeStyle = `rgba(186, 218, 250, ${(p.alpha * Math.min(1, this.rainLevel + 0.25)).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 1.4, p.y + p.size);
        ctx.stroke();
        if (p.y > this.height * 0.82) {
          this.particles[i] = this.spawnParticle(false);
        }
      } else if (this.roomId === 'zen-courtyard') {
        const scale = Math.max(0.15, this.rainLevel);
        const t = p.life / p.maxLife;
        const r = p.size + t * 52;
        const a = (1 - t) * p.alpha * scale;
        ctx.strokeStyle = `rgba(176, 224, 214, ${a.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r, r * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (p.life >= p.maxLife) {
          this.particles[i] = this.spawnParticle(false);
        }
      } else if (this.roomId === 'alpine-cabin' && p.vy < 0) {
        if (this.hearthLevel <= 0.02) continue;
        const fade = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = `rgba(255, 190, 110, ${(p.alpha * fade * this.hearthLevel).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        if (p.life >= p.maxLife) {
          this.particles[i] = this.spawnParticle(false);
        }
      } else {
        const color =
          this.lightingMode === 'candlelight'
            ? '255, 206, 134'
            : this.roomId === 'botanical-cafe'
              ? '255, 234, 180'
              : this.roomId === 'cloud-library'
                ? '255, 214, 196'
                : '216, 232, 250';
        ctx.fillStyle = `rgba(${color}, ${p.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        if (p.y < -15 || p.y > this.height + 15 || p.life > p.maxLife) {
          this.particles[i] = this.spawnParticle(false);
        }
      }
    }
  };

  public dispose(): void {
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }
}
