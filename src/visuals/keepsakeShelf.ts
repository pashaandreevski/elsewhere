import { ROOMS } from '../data/catalog';
import { ProgressionState, SealId, getLanternKind } from '../data/atelier';
import { FocusSessionEntry, getLocalDateKey, isValidLocalDateKey } from '../state/storage';

export const EMBER_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.4c1.3 4.3 3.7 6.7 8 8-4.3 1.3-6.7 3.7-8 8-1.3-4.3-3.7-6.7-8-8 4.3-1.3 6.7-3.7 8-8z"/></svg>`;

export const SEAL_ICONS: Record<SealId, string> = {
  'first-ember': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c1.2 4.1 3.6 6.5 7.6 7.8-4 1.3-6.4 3.7-7.6 7.8-1.2-4.1-3.6-6.5-7.6-7.8 4-1.3 6.4-3.7 7.6-7.8z"/></svg>`,
  'quarter-hour': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v4.5l3.2 2"/></svg>`,
  'half-hour': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10"/><path d="M7 20h10"/><path d="M8.5 4c0 4 3.5 5.5 3.5 8s-3.5 4-3.5 8"/><path d="M15.5 4c0 4-3.5 5.5-3.5 8s3.5 4 3.5 8"/></svg>`,
  'deep-study': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H12v16H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M20 6.5A2.5 2.5 0 0 0 17.5 4H12v16h5.5A2.5 2.5 0 0 0 20 17.5z"/></svg>`,
  'full-hour': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9l5-4 5 4"/><rect x="8.5" y="9" width="7" height="7" rx="1"/><path d="M6.5 19.5h11"/><path d="M10.5 16v3.5M13.5 16v3.5"/></svg>`,
  'room-wanderer': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5"/></svg>`,
  'mix-alchemist': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><line x1="6" y1="5" x2="6" y2="19"/><circle cx="6" cy="10" r="2.2" fill="currentColor"/><line x1="12" y1="5" x2="12" y2="19"/><circle cx="12" cy="15" r="2.2" fill="currentColor"/><line x1="18" y1="5" x2="18" y2="19"/><circle cx="18" cy="9" r="2.2" fill="currentColor"/></svg>`,
  'three-hours': `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="12" r="6" opacity="0.75"/><circle cx="12" cy="12" r="9.2" opacity="0.45"/></svg>`,
  keeper: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="8.5" ry="3.5" transform="rotate(-28 12 12)"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>`,
};

function roomAccentForName(roomName: string): string {
  const found = ROOMS.find((r) => r.name === roomName || r.shortName === roomName);
  return found?.accent ?? '#e7a968';
}

function renderLanternAt(x: number, baseY: number, minutes: number, accent: string, title: string): string {
  const kind = getLanternKind(minutes);
  const safeTitle = title.replace(/[<>&"]/g, '');
  if (kind === 'stone') {
    return `
      <g class="shelf-lantern" transform="translate(${x}, ${baseY})">
        <title>${safeTitle}</title>
        <ellipse cx="0" cy="-24" rx="18" ry="15" fill="${accent}" opacity="0.18"/>
        <rect x="-8" y="-5" width="16" height="5" rx="1.5" fill="#4f5458"/>
        <rect x="-4.5" y="-16" width="9" height="11" rx="1" fill="#3c4246"/>
        <rect x="-7.5" y="-31" width="15" height="15" rx="1.5" fill="#4c5358"/>
        <rect x="-4.5" y="-28" width="9" height="9" rx="1" fill="${accent}" opacity="0.95"/>
        <polygon points="-12,-30 0,-39 12,-30" fill="#5e656a"/>
        <circle cx="0" cy="-40" r="2" fill="#70777c"/>
      </g>
    `;
  }
  if (kind === 'storm') {
    return `
      <g class="shelf-lantern" transform="translate(${x}, ${baseY})">
        <title>${safeTitle}</title>
        <ellipse cx="0" cy="-19" rx="16" ry="14" fill="${accent}" opacity="0.2"/>
        <rect x="-7.5" y="-4" width="15" height="4" rx="1.5" fill="#8b6844"/>
        <rect x="-6.5" y="-27" width="13" height="23" rx="4" fill="rgba(255,244,225,0.12)" stroke="#b38858" stroke-width="1.2"/>
        <ellipse cx="0" cy="-16" rx="3.4" ry="6.2" fill="${accent}" opacity="0.92"/>
        <ellipse cx="0" cy="-15" rx="1.6" ry="3.2" fill="#fff7e2"/>
        <path d="M-7 -27 Q0 -34 7 -27" fill="none" stroke="#c79b68" stroke-width="1.3"/>
      </g>
    `;
  }
  if (kind === 'taper') {
    return `
      <g class="shelf-lantern" transform="translate(${x}, ${baseY})">
        <title>${safeTitle}</title>
        <ellipse cx="0" cy="-26" rx="13" ry="12" fill="${accent}" opacity="0.18"/>
        <rect x="-7" y="-3.5" width="14" height="3.5" rx="1.5" fill="#9a754d"/>
        <rect x="-3.4" y="-23" width="6.8" height="19.5" rx="1.5" fill="#e9decb"/>
        <path d="M0 -32 C2.8 -28 2.8 -24 0 -23 C-2.8 -24 -2.8 -28 0 -32 Z" fill="${accent}"/>
        <circle cx="0" cy="-26" r="1.4" fill="#fff8e6"/>
      </g>
    `;
  }
  return `
    <g class="shelf-lantern" transform="translate(${x}, ${baseY})">
      <title>${safeTitle}</title>
      <ellipse cx="0" cy="-11" rx="11" ry="9" fill="${accent}" opacity="0.18"/>
      <rect x="-6.5" y="-7.5" width="13" height="7.5" rx="2" fill="#7c5d3f" stroke="#a68158" stroke-width="0.9"/>
      <path d="M0 -15 C2.2 -12 2.2 -9 0 -8.2 C-2.2 -9 -2.2 -12 0 -15 Z" fill="${accent}"/>
      <circle cx="0" cy="-10.5" r="1.1" fill="#fff7e0"/>
    </g>
  `;
}

/**
 * Living Kyoto Cedar Keepsake Shelf (100% inline SVG, zero external assets).
 * Upper ledge materializes unlocked Atelier curios; lower rail lights a vessel for each completed session.
 */
export function renderCedarShelfSvg(sessions: FocusSessionEntry[], progress: ProgressionState): string {
  const completed = sessions.filter((s) => s.completed).slice(0, 10).reverse();
  const hasVinyl = progress.unlockedSounds.includes('vinyl');
  const hasChimes = progress.unlockedSounds.includes('chimes');
  const hasCrickets = progress.unlockedSounds.includes('crickets');
  const hasThunder = progress.unlockedSounds.includes('thunder');
  const hasAurora = progress.unlockedLights.includes('midnight-aurora');

  const railStart = 58;
  const railStep = 44;

  const lanternsSvg =
    completed.length === 0
      ? `
        <g transform="translate(260, 148)" opacity="0.5">
          <rect x="-9" y="-26" width="18" height="26" rx="4" fill="none" stroke="#c8b69c" stroke-width="1.2" stroke-dasharray="3 3"/>
          <path d="M-8 -26 Q0 -33 8 -26" fill="none" stroke="#c8b69c" stroke-width="1.1" stroke-dasharray="2 2"/>
        </g>
      `
      : completed
          .map((s, idx) => {
            const x = railStart + idx * railStep;
            const accent = roomAccentForName(s.roomName);
            const title = `${s.minutes}m · ${s.roomName} · ${s.localDate || s.timestamp.slice(0, 10)}`;
            return renderLanternAt(x, 148, s.minutes, accent, title);
          })
          .join('');

  return `
    <svg class="cedar-shelf-svg" viewBox="0 0 520 176" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sanctuary cedar keepsake shelf showing ${completed.length} lit focus lanterns and unlocked curios">
      <defs>
        <linearGradient id="shelf-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#141112"/>
          <stop offset="100%" stop-color="#0b0c10"/>
        </linearGradient>
        <radialGradient id="shelf-sconce" cx="0.5" cy="0.1" r="0.65">
          <stop offset="0%" stop-color="#f2c48d" stop-opacity="0.22"/>
          <stop offset="65%" stop-color="#e7a968" stop-opacity="0.05"/>
          <stop offset="100%" stop-color="#0b0c10" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="cedar-plank" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4e3626"/>
          <stop offset="45%" stop-color="#332218"/>
          <stop offset="100%" stop-color="#1e140e"/>
        </linearGradient>
      </defs>

      <rect width="520" height="176" rx="14" fill="url(#shelf-wall)"/>
      <rect width="520" height="176" rx="14" fill="url(#shelf-sconce)"/>

      <!-- Recessed alcove side beams -->
      <rect x="10" y="10" width="8" height="156" rx="2" fill="#231812"/>
      <rect x="502" y="10" width="8" height="156" rx="2" fill="#231812"/>

      <!-- Upper Curio Ledge (y = 76) -->
      <rect x="26" y="76" width="468" height="9" rx="2.5" fill="url(#cedar-plank)"/>
      <rect x="26" y="76" width="468" height="1.5" fill="#825f43" opacity="0.55"/>

      <!-- Curio 1: Vinyl Record Sleeve -->
      <g transform="translate(86, 76)" opacity="${hasVinyl ? '1' : '0.48'}">
        <title>Vinyl Crackle ${hasVinyl ? '(Unlocked)' : '(Locked)'}</title>
        <circle cx="10" cy="-19" r="14" fill="${hasVinyl ? '#1c1d24' : 'rgba(6,8,12,0.34)'}" stroke="${hasVinyl ? '#d8a878' : '#a99174'}" stroke-width="1.2" ${hasVinyl ? '' : 'stroke-dasharray="2.5 2.5"'}/>
        ${hasVinyl ? '<circle cx="10" cy="-19" r="4.5" fill="#d8a878"/>' : ''}
        <rect x="-14" y="-33" width="24" height="33" rx="2" fill="${hasVinyl ? '#392a21' : 'rgba(6,8,12,0.42)'}" stroke="${hasVinyl ? '#b0865c' : '#a99174'}" stroke-width="1.2" ${hasVinyl ? '' : 'stroke-dasharray="2.5 2.5"'}/>
        ${hasVinyl ? '<line x1="-9" y1="-22" x2="5" y2="-22" stroke="#d8a878" stroke-width="1.4"/>' : ''}
      </g>

      <!-- Curio 2: Hanging Brass Fūrin Wind Chime -->
      <g transform="translate(174, 76)" opacity="${hasChimes ? '1' : '0.48'}">
        <title>Wind Chimes ${hasChimes ? '(Unlocked)' : '(Locked)'}</title>
        <path d="M-12 0 V-38 H10" fill="none" stroke="${hasChimes ? '#c7a46a' : '#a99174'}" stroke-width="1.4" ${hasChimes ? '' : 'stroke-dasharray="2.5 2.5"'}/>
        <path d="M2 -25 Q8 -35 14 -25 Z" fill="${hasChimes ? '#d9c58e' : 'rgba(6,8,12,0.34)'}" stroke="${hasChimes ? '#e8d7a6' : '#a99174'}" stroke-width="1.1"/>
        <line x1="8" y1="-25" x2="8" y2="-8" stroke="${hasChimes ? '#d9c58e' : '#a99174'}" stroke-width="1.1"/>
        ${hasChimes ? '<rect x="5" y="-14" width="6" height="9" rx="1" fill="#e7a968" opacity="0.85"/>' : ''}
      </g>

      <!-- Curio 3: Moonlit Botanical Jar (Night Crickets) -->
      <g transform="translate(260, 76)" opacity="${hasCrickets ? '1' : '0.48'}">
        <title>Night Crickets ${hasCrickets ? '(Unlocked)' : '(Locked)'}</title>
        <rect x="-11" y="-28" width="22" height="28" rx="7" fill="${hasCrickets ? 'rgba(140,194,158,0.16)' : 'rgba(6,8,12,0.36)'}" stroke="${hasCrickets ? '#8cc29e' : '#a99174'}" stroke-width="1.2" ${hasCrickets ? '' : 'stroke-dasharray="2.5 2.5"'}/>
        <rect x="-7" y="-32" width="14" height="4" rx="1.5" fill="${hasCrickets ? '#9b7b56' : 'rgba(6,8,12,0.36)'}" stroke="${hasCrickets ? '#c5a277' : '#a99174'}" stroke-width="1"/>
        ${hasCrickets ? '<circle cx="-3" cy="-14" r="2" fill="#b7ebd0"/><circle cx="4" cy="-19" r="1.5" fill="#e9f9d4"/>' : ''}
      </g>

      <!-- Curio 4: Storm Barometer Glass (Distant Thunder) -->
      <g transform="translate(346, 76)" opacity="${hasThunder ? '1' : '0.48'}">
        <title>Distant Thunder ${hasThunder ? '(Unlocked)' : '(Locked)'}</title>
        <path d="M0 -34 C8 -22 10 -12 8 -4 C6 0 -6 0 -8 -4 C-10 -12 -8 -22 0 -34 Z" fill="${hasThunder ? 'rgba(143,168,207,0.22)' : 'rgba(6,8,12,0.36)'}" stroke="${hasThunder ? '#9eb8e0' : '#a99174'}" stroke-width="1.2" ${hasThunder ? '' : 'stroke-dasharray="2.5 2.5"'}/>
        ${hasThunder ? '<path d="M1 -21 L-2 -14 H2 L-1 -8" fill="none" stroke="#dbeaff" stroke-width="1.3" stroke-linecap="round"/>' : ''}
      </g>

      <!-- Curio 5: Aurora Glass Prism (Midnight Aurora) -->
      <g transform="translate(432, 76)" opacity="${hasAurora ? '1' : '0.48'}">
        <title>Midnight Aurora ${hasAurora ? '(Unlocked)' : '(Locked)'}</title>
        <polygon points="0,-34 15,-2 -15,-2" fill="${hasAurora ? 'rgba(104,197,168,0.22)' : 'rgba(6,8,12,0.36)'}" stroke="${hasAurora ? '#7ddac0' : '#a99174'}" stroke-width="1.2" ${hasAurora ? '' : 'stroke-dasharray="2.5 2.5"'}/>
        ${hasAurora ? '<line x1="-6" y1="-12" x2="7" y2="-18" stroke="#b99df0" stroke-width="1.5" stroke-linecap="round"/>' : ''}
      </g>

      <!-- Lower Focus Lantern Rail (y = 148) -->
      <rect x="26" y="148" width="468" height="10" rx="2.5" fill="url(#cedar-plank)"/>
      <rect x="26" y="148" width="468" height="1.5" fill="#825f43" opacity="0.6"/>
      <!-- Subtle brass rail brackets -->
      <rect x="42" y="158" width="6" height="8" rx="1.5" fill="#6f5338"/>
      <rect x="472" y="158" width="6" height="8" rx="1.5" fill="#6f5338"/>

      ${lanternsSvg}
    </svg>
  `;
}

export interface QuietDaysMosaicResult {
  svg: string;
  activeDaysCount: number;
  defaultReadout: string;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * 12-Week Warm Amber "Quiet Days" Mosaic (100% inline SVG, DST-safe local dates).
 * Zero streak counters, zero red/missed guilt states.
 */
export function renderQuietDaysMosaicSvg(
  sessions: FocusSessionEntry[],
  progress: ProgressionState
): QuietDaysMosaicResult {
  const byDay = new Map<string, { mins: number; count: number }>();
  for (const s of sessions) {
    if (!s.completed) continue;
    const key = isValidLocalDateKey(s.localDate) ? s.localDate : getLocalDateKey(new Date(s.timestamp));
    const prev = byDay.get(key) ?? { mins: 0, count: 0 };
    byDay.set(key, { mins: prev.mins + Math.max(0, Math.round(s.minutes)), count: prev.count + 1 });
  }
  for (const d of progress.quietDays) {
    if (isValidLocalDateKey(d) && !byDay.has(d)) {
      byDay.set(d, { mins: 15, count: 1 });
    }
  }

  // Calendar-aligned 12 weeks (Mon = 0 .. Sun = 6) ending in the current week (DST-safe local date arithmetic)
  const now = new Date();
  const todayY = now.getFullYear();
  const todayM = now.getMonth();
  const todayD = now.getDate();
  const todayKey = getLocalDateKey(now);
  const todayDow = (now.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const totalCols = 12;
  const startOffset = (totalCols - 1) * 7 + todayDow;

  const leftPad = 22;
  const topPad = 16;
  const cellSize = 12;
  const cellGap = 3.5;
  const step = cellSize + cellGap;
  const width = leftPad + totalCols * step + 4;
  const height = topPad + 7 * step + 4;

  const fills = [
    'rgba(255, 244, 225, 0.055)',
    '#6a4224',
    '#b1703b',
    '#e7a968',
    '#f6cb8b',
  ];

  const monthLabels: string[] = [];
  const cells: string[] = [];
  let lastMonth = -1;
  let activeDaysInWindow = 0;

  for (let col = 0; col < totalCols; col++) {
    for (let row = 0; row < 7; row++) {
      const daysBack = startOffset - (col * 7 + row);
      const cellDate = new Date(todayY, todayM, todayD - daysBack);
      const x = leftPad + col * step;
      const y = topPad + row * step;

      if (row === 0) {
        const m = cellDate.getMonth();
        if (m !== lastMonth) {
          lastMonth = m;
          monthLabels.push(
            `<text x="${x}" y="11" fill="rgba(248,243,235,0.52)" font-family="JetBrains Mono Variable, ui-monospace, monospace" font-size="9.5">${MONTH_SHORT[m]}</text>`
          );
        }
      }

      // Future cells after today in the final week
      if (daysBack < 0) {
        cells.push(
          `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="3.5" fill="none" stroke="rgba(255,244,225,0.06)" stroke-dasharray="2 2" aria-hidden="true"/>`
        );
        continue;
      }

      const key = getLocalDateKey(cellDate);
      const stats = byDay.get(key);
      const mins = stats?.mins ?? 0;
      const count = stats?.count ?? 0;
      if (mins > 0) activeDaysInWindow += 1;

      const level = mins >= 120 ? 4 : mins >= 60 ? 3 : mins >= 30 ? 2 : mins > 0 ? 1 : 0;
      const isToday = key === todayKey;
      const niceDate = `${MONTH_SHORT[cellDate.getMonth()]} ${cellDate.getDate()}`;
      const label =
        mins > 0
          ? `${niceDate} · ${mins}m focused (${count} ${count === 1 ? 'block' : 'blocks'})`
          : `${niceDate}${isToday ? ' (Today)' : ''} · Rest day`;
      const safeLabel = label.replace(/[<>&"']/g, '');

      const stroke = isToday
        ? 'stroke="#f4c382" stroke-width="1.4"'
        : level > 0
          ? 'stroke="rgba(255,248,236,0.16)" stroke-width="0.8"'
          : 'stroke="rgba(255,244,225,0.08)" stroke-width="0.8"';

      cells.push(
        `<rect class="mosaic-cell" tabindex="0" role="button" aria-label="${safeLabel}" data-mosaic-label="${safeLabel}" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="3.5" fill="${fills[level]}" ${stroke}><title>${safeLabel}</title></rect>`
      );
    }
  }

  const weekdayLabels = [
    { row: 0, text: 'M' },
    { row: 2, text: 'W' },
    { row: 4, text: 'F' },
  ]
    .map(
      (d) =>
        `<text x="4" y="${topPad + d.row * step + 11}" fill="rgba(248,243,235,0.44)" font-family="JetBrains Mono Variable, ui-monospace, monospace" font-size="9">${d.text}</text>`
    )
    .join('');

  const defaultReadout =
    activeDaysInWindow === 0
      ? 'Each day you finish a focus block lights an amber tile. No streaks to break.'
      : `Tap or hover any tile · ${activeDaysInWindow} quiet ${activeDaysInWindow === 1 ? 'day' : 'days'} in the last 12 weeks`;

  const svg = `
    <svg class="quiet-mosaic-svg" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="12-week Quiet Days mosaic showing ${activeDaysInWindow} focused days">
      ${monthLabels.join('')}
      ${weekdayLabels}
      ${cells.join('')}
    </svg>
  `;

  return { svg, activeDaysCount: activeDaysInWindow, defaultReadout };
}
