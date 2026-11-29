import { CHANNELS, ChannelId, ROOMS } from '../data/catalog';
import { LIGHTING_MODES, LightingModeId, ProgressionState, SANCTUARY_SEALS, formatFocusHours } from '../data/atelier';
import { getLocalDateKey } from '../state/storage';

export interface PostcardOptions {
  room: (typeof ROOMS)[number];
  activeLight: LightingModeId;
  mix: Record<ChannelId, number>;
  muted: Record<ChannelId, boolean>;
  tone: number;
  intention: string;
  blurGoal: boolean;
  progress: ProgressionState;
}

const WIDTH = 1200;
const HEIGHT = 630;

function loadImageWithTimeout(url: string, timeoutMs = 3000): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    try {
      const resolved = new URL(url, window.location.href);
      if (resolved.origin !== window.location.origin) {
        resolve(null);
        return;
      }
      const img = new Image();
      let settled = false;
      const done = (result: HTMLImageElement | null) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(result);
      };
      const timer = window.setTimeout(() => done(null), timeoutMs);
      img.onload = () => {
        if (typeof img.decode === 'function') {
          void img.decode().then(() => done(img)).catch(() => done(img));
        } else {
          done(img);
        }
      };
      img.onerror = () => done(null);
      img.src = resolved.href;
    } catch {
      resolve(null);
    }
  });
}

async function ensurePostcardFonts(): Promise<void> {
  if (!('fonts' in document)) return;
  const timeout = new Promise<void>((r) => window.setTimeout(r, 1200));
  const loads = Promise.allSettled([
    document.fonts.load('italic 500 44px "Fraunces Variable"'),
    document.fonts.load('600 20px "Manrope Variable"'),
    document.fonts.load('500 14px "JetBrains Mono Variable"'),
    document.fonts.ready,
  ]).then(() => undefined);
  await Promise.race([loads, timeout]);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const targetRatio = dw / dh;
  const srcRatio = iw / ih;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (srcRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / targetRatio;
    sy = (ih - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function applyLightingWash(
  ctx: CanvasRenderingContext2D,
  light: LightingModeId,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  if (light === 'natural') return;
  ctx.save();
  if (light === 'candlelight') {
    const g = ctx.createRadialGradient(x + w * 0.3, y + h * 0.72, 20, x + w * 0.35, y + h * 0.65, w * 0.85);
    g.addColorStop(0, 'rgba(244, 178, 98, 0.34)');
    g.addColorStop(0.6, 'rgba(181, 96, 36, 0.16)');
    g.addColorStop(1, 'rgba(20, 10, 4, 0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  } else if (light === 'golden-hour') {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(247, 199, 130, 0.28)');
    g.addColorStop(0.55, 'rgba(201, 114, 92, 0.22)');
    g.addColorStop(1, 'rgba(32, 18, 28, 0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  } else if (light === 'passing-storm') {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(18, 34, 62, 0.32)');
    g.addColorStop(0.6, 'rgba(42, 70, 112, 0.22)');
    g.addColorStop(1, 'rgba(10, 14, 24, 0.34)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  } else if (light === 'midnight-aurora') {
    const g = ctx.createLinearGradient(x, y, x + w, y + h * 0.75);
    g.addColorStop(0, 'rgba(76, 184, 157, 0.26)');
    g.addColorStop(0.5, 'rgba(141, 118, 209, 0.22)');
    g.addColorStop(1, 'rgba(12, 22, 34, 0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

function truncateLine(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  const clean = text.replace(/[\r\n\t]+/g, ' ').trim();
  if (!clean) return '';
  if (ctx.measureText(clean).width <= maxWidth) return clean;
  let cut = clean;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut.trimEnd()}…`;
}

/**
 * Renders and downloads a 1200×630 museum-print Sanctuary Postcard PNG 100% client-side.
 * Zero external requests; pure 2D Canvas gradient fallback if offline image unavailable.
 */
export async function exportSanctuaryPostcardPng(opts: PostcardOptions): Promise<string> {
  await ensurePostcardFonts();
  const img = await loadImageWithTimeout(opts.room.imageUrl, 3000);

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  try {
    // 1. Matte Obsidian Frame
    ctx.fillStyle = '#090b10';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    drawRoundedRect(ctx, 18, 18, WIDTH - 36, HEIGHT - 36, 22);
    ctx.fillStyle = '#11141c';
    ctx.fill();
    ctx.strokeStyle = 'rgba(231, 169, 104, 0.30)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 2. Left Architectural Window (672 × 554)
    const wx = 38;
    const wy = 38;
    const ww = 672;
    const wh = 554;

    ctx.save();
    drawRoundedRect(ctx, wx, wy, ww, wh, 16);
    ctx.clip();

    if (img) {
      drawCoverImage(ctx, img, wx, wy, ww, wh);
    } else {
      // Pure 2D Canvas architectural gradient fallback (never SVG data-URI — prevents WebKit taint)
      const fb = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      fb.addColorStop(0, '#171d29');
      fb.addColorStop(0.55, '#111520');
      fb.addColorStop(1, '#090c12');
      ctx.fillStyle = fb;
      ctx.fillRect(wx, wy, ww, wh);
      const glow = ctx.createRadialGradient(wx + ww * 0.35, wy + wh * 0.45, 20, wx + ww * 0.35, wy + wh * 0.45, 360);
      glow.addColorStop(0, `${opts.room.accent}44`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(wx, wy, ww, wh);
    }

    applyLightingWash(ctx, opts.activeLight, wx, wy, ww, wh);

    // Bottom legibility vignette
    const vig = ctx.createLinearGradient(wx, wy + wh * 0.35, wx, wy + wh);
    vig.addColorStop(0, 'rgba(6, 8, 12, 0)');
    vig.addColorStop(0.6, 'rgba(6, 8, 12, 0.56)');
    vig.addColorStop(1, 'rgba(6, 8, 12, 0.90)');
    ctx.fillStyle = vig;
    ctx.fillRect(wx, wy, ww, wh);

    // Kicker + Room Title inside Window
    ctx.fillStyle = opts.room.accent;
    ctx.font = '600 13px "JetBrains Mono Variable", ui-monospace, monospace';
    ctx.fillText(opts.room.mood.toUpperCase(), wx + 28, wy + wh - 114);

    ctx.fillStyle = '#f8f3eb';
    ctx.font = 'italic 500 42px "Fraunces Variable", Georgia, serif';
    ctx.fillText(truncateLine(ctx, opts.room.name, ww - 56), wx + 28, wy + wh - 66);

    // Intention Pill (or Privacy Blur Shield)
    const cleanGoal = opts.intention.replace(/[\r\n\t]+/g, ' ').trim();
    if (cleanGoal) {
      drawRoundedRect(ctx, wx + 28, wy + wh - 48, ww - 56, 30, 15);
      ctx.fillStyle = 'rgba(10, 12, 18, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 244, 225, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (opts.blurGoal) {
        // Frosted redaction bars + private label
        ctx.fillStyle = 'rgba(248, 243, 235, 0.24)';
        drawRoundedRect(ctx, wx + 44, wy + wh - 37, 130, 8, 4);
        ctx.fill();
        drawRoundedRect(ctx, wx + 184, wy + wh - 37, 86, 8, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(248, 243, 235, 0.65)';
        ctx.font = '500 12px "JetBrains Mono Variable", ui-monospace, monospace';
        ctx.fillText('Private focus goal', wx + 286, wy + wh - 29);
      } else {
        ctx.fillStyle = '#ebe3d6';
        ctx.font = '500 14px "Manrope Variable", system-ui, sans-serif';
        ctx.fillText(truncateLine(ctx, cleanGoal, ww - 90), wx + 44, wy + wh - 28);
      }
    } else {
      ctx.fillStyle = 'rgba(248, 243, 235, 0.72)';
      ctx.font = '500 15px "Manrope Variable", system-ui, sans-serif';
      ctx.fillText(truncateLine(ctx, opts.room.tagline, ww - 56), wx + 28, wy + wh - 32);
    }
    ctx.restore();

    // Window brass hairline rim
    drawRoundedRect(ctx, wx, wy, ww, wh, 16);
    ctx.strokeStyle = 'rgba(255, 244, 225, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 3. Right Editorial Colophon Panel (432 × 554)
    const px = 734;
    const py = 38;
    const pw = 428;
    const ph = 554;

    drawRoundedRect(ctx, px, py, pw, ph, 16);
    ctx.fillStyle = '#0d1017';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 244, 225, 0.10)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Header: Brand + Date
    ctx.fillStyle = '#f8f3eb';
    ctx.font = 'italic 500 28px "Fraunces Variable", Georgia, serif';
    ctx.fillText('Elsewhere', px + 26, py + 48);

    const dateStamp = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    ctx.fillStyle = 'rgba(248, 243, 235, 0.56)';
    ctx.font = '500 12px "JetBrains Mono Variable", ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(dateStamp.toUpperCase(), px + pw - 26, py + 44);
    ctx.textAlign = 'left';

    const lightDef = LIGHTING_MODES.find((m) => m.id === opts.activeLight) ?? LIGHTING_MODES[0];
    const toneLabel = opts.tone < 0.4 ? 'Cozy Warm' : opts.tone > 0.72 ? 'Crisp Open' : 'Soft';
    ctx.fillStyle = opts.room.accent;
    ctx.font = '500 12px "JetBrains Mono Variable", ui-monospace, monospace';
    ctx.fillText(`${lightDef.label} · ${toneLabel}`, px + 26, py + 72);

    // Divider
    ctx.strokeStyle = 'rgba(255, 244, 225, 0.09)';
    ctx.beginPath();
    ctx.moveTo(px + 26, py + 92);
    ctx.lineTo(px + pw - 26, py + 92);
    ctx.stroke();

    // Active Mix Stems (top 5 active)
    ctx.fillStyle = 'rgba(248, 243, 235, 0.54)';
    ctx.font = '600 11px "JetBrains Mono Variable", ui-monospace, monospace';
    ctx.fillText('SOUND RECIPE', px + 26, py + 120);

    const activeStems = CHANNELS.filter(
      (ch) => (opts.mix[ch.id] ?? 0) > 0.02 && !opts.muted[ch.id]
    )
      .sort((a, b) => (opts.mix[b.id] ?? 0) - (opts.mix[a.id] ?? 0))
      .slice(0, 5);

    if (activeStems.length === 0) {
      ctx.fillStyle = 'rgba(248, 243, 235, 0.52)';
      ctx.font = '500 14px "Manrope Variable", system-ui, sans-serif';
      ctx.fillText('Quiet stillness', px + 26, py + 152);
    } else {
      activeStems.forEach((ch, idx) => {
        const ry = py + 148 + idx * 42;
        const pct = Math.round((opts.mix[ch.id] ?? 0) * 100);

        ctx.fillStyle = '#f2ece2';
        ctx.font = '500 14px "Manrope Variable", system-ui, sans-serif';
        ctx.fillText(ch.label, px + 26, ry);

        ctx.fillStyle = 'rgba(248, 243, 235, 0.58)';
        ctx.font = '500 12px "JetBrains Mono Variable", ui-monospace, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${pct}%`, px + pw - 26, ry);
        ctx.textAlign = 'left';

        // Track
        const trackW = pw - 52;
        drawRoundedRect(ctx, px + 26, ry + 10, trackW, 5, 3);
        ctx.fillStyle = 'rgba(255, 244, 225, 0.08)';
        ctx.fill();

        // Fill
        drawRoundedRect(ctx, px + 26, ry + 10, Math.max(8, (trackW * pct) / 100), 5, 3);
        ctx.fillStyle = ch.accent;
        ctx.fill();
      });
    }

    // Sanctuary Ledger (3 KPI tiles)
    const ledgerY = py + 382;
    ctx.fillStyle = 'rgba(248, 243, 235, 0.54)';
    ctx.font = '600 11px "JetBrains Mono Variable", ui-monospace, monospace';
    ctx.fillText('SANCTUARY LEDGER', px + 26, ledgerY);

    const sealsEarned = Object.keys(opts.progress.unlockedSeals).length;
    const stats = [
      { value: formatFocusHours(opts.progress.totalCompletedMinutes), label: 'Focus' },
      { value: String(opts.progress.quietDays.length), label: 'Quiet Days' },
      { value: `${sealsEarned}/${SANCTUARY_SEALS.length}`, label: 'Seals' },
    ];
    const cardW = (pw - 52 - 16) / 3;
    stats.forEach((st, idx) => {
      const cx = px + 26 + idx * (cardW + 8);
      const cy = ledgerY + 14;
      drawRoundedRect(ctx, cx, cy, cardW, 74, 12);
      ctx.fillStyle = 'rgba(255, 248, 236, 0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 244, 225, 0.10)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#f8f3eb';
      ctx.font = '600 21px "JetBrains Mono Variable", ui-monospace, monospace';
      ctx.fillText(st.value, cx + 12, cy + 38);

      ctx.fillStyle = 'rgba(248, 243, 235, 0.58)';
      ctx.font = '500 12px "Manrope Variable", system-ui, sans-serif';
      ctx.fillText(st.label, cx + 12, cy + 60);
    });

    // Colophon footer
    ctx.fillStyle = 'rgba(248, 243, 235, 0.44)';
    ctx.font = '500 12px "JetBrains Mono Variable", ui-monospace, monospace';
    ctx.fillText('elsewhere · quiet living rooms you can hear', px + 26, py + ph - 26);

    const filename = `elsewhere-${opts.room.id}-${getLocalDateKey()}.png`;
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );

    if (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } else {
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      a.click();
    }

    return filename;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
