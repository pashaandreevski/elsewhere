import { ATELIER_CHANNELS, AtelierChannelId, ChannelId, ROOMS } from '../data/catalog';
import {
  LIGHTING_MODES,
  LightingModeId,
  ProgressionState,
  SANCTUARY_SEALS,
  formatFocusHours,
  getSealProgress,
} from '../data/atelier';
import { EMBER_SVG, SEAL_ICONS, renderCedarShelfSvg, renderQuietDaysMosaicSvg } from '../visuals/keepsakeShelf';
import type { FocusSessionEntry } from '../state/storage';

export type AtelierTab = 'shop' | 'keepsakes';

export interface AtelierRenderContext {
  tab: AtelierTab;
  progress: ProgressionState;
  sessions: FocusSessionEntry[];
  customMixesCount: number;
  mix: Record<ChannelId, number>;
  muted: Record<ChannelId, boolean>;
  previewSoundId: AtelierChannelId | null;
  previewLightId: LightingModeId | null;
  hasBackup: boolean;
  confirmReset: boolean;
  demoOpen: boolean;
  blurPostcardGoal: boolean;
  hasIntention: boolean;
  channelIcons: Record<ChannelId, string>;
}

const PREVIEW_PLAY_SVG = `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg>`;
const PREVIEW_STOP_SVG = `<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>`;
const LOCK_SVG = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
const POSTCARD_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m21 15-4.5-4.5L9 18"/></svg>`;

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

function renderDemoStrip(ctx: AtelierRenderContext): string {
  return `
    <details class="demo-details" ${ctx.demoOpen ? 'open' : ''}>
      <summary class="demo-summary">
        <span>Demo &amp; Testing</span>
        ${ctx.progress.demoActive ? '<span class="demo-badge">Demo Active</span>' : ''}
      </summary>
      <div class="demo-controls">
        <div class="demo-btn-row">
          <button type="button" class="btn-secondary demo-btn" data-demo-action="sim-30">Simulate 30m</button>
          <button type="button" class="btn-secondary demo-btn" data-demo-action="sim-60">Simulate 60m</button>
          <button type="button" class="btn-secondary demo-btn" data-demo-action="grant-150">+150 Embers</button>
          ${
            ctx.hasBackup
              ? `<button type="button" class="btn-secondary demo-btn" data-demo-action="restore">Restore Real Progress</button>`
              : `<button type="button" class="btn-secondary demo-btn ${ctx.confirmReset ? 'active' : ''}" data-demo-action="reset">
                  ${ctx.confirmReset ? 'Confirm Reset?' : 'Reset Progress'}
                </button>`
          }
        </div>
      </div>
    </details>
  `;
}

export function renderAtelierDialogContent(ctx: AtelierRenderContext): string {
  const { progress, tab } = ctx;
  const sealsEarnedCount = Object.keys(progress.unlockedSeals).length;
  const completedCount = ctx.sessions.filter((s) => s.completed).length;
  const shelfCuriosCount =
    progress.unlockedSounds.length + (progress.unlockedLights.includes('midnight-aurora') ? 1 : 0);
  const shelfMeta =
    shelfCuriosCount > 0
      ? `${completedCount} ${completedCount === 1 ? 'vessel' : 'vessels'} · ${shelfCuriosCount} ${shelfCuriosCount === 1 ? 'curio' : 'curios'}`
      : `${completedCount} ${completedCount === 1 ? 'vessel lit' : 'vessels lit'}`;

  return `
    <div class="atelier-shell">
      <div class="sheet-handle atelier-sheet-handle" aria-hidden="true"></div>
      <div class="atelier-header">
        <div class="atelier-title-group">
          <h1 id="atelier-dialog-title" class="modal-title atelier-heading">The Atelier</h1>
          <div class="atelier-balance-pill" aria-label="${progress.embers} Embers available">
            <span class="ember-glyph">${EMBER_SVG}</span>
            <span class="mono">${progress.embers}</span>
            <span class="atelier-balance-unit">Embers</span>
          </div>
        </div>
        <button id="btn-atelier-close" type="button" class="drawer-close-btn" aria-label="Close The Atelier">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <div class="atelier-tabs" role="tablist" aria-label="Atelier sections">
        <button
          type="button"
          role="tab"
          id="tab-atelier-shop"
          class="atelier-tab"
          data-atelier-tab="shop"
          aria-selected="${tab === 'shop' ? 'true' : 'false'}"
        >
          Shop
        </button>
        <button
          type="button"
          role="tab"
          id="tab-atelier-keepsakes"
          class="atelier-tab"
          data-atelier-tab="keepsakes"
          aria-selected="${tab === 'keepsakes' ? 'true' : 'false'}"
        >
          Keepsakes <span class="tab-count">${sealsEarnedCount}/${SANCTUARY_SEALS.length}</span>
        </button>
      </div>

      <div class="atelier-scroll">
        <div
          id="panel-atelier-shop"
          role="tabpanel"
          aria-labelledby="tab-atelier-shop"
          ${tab !== 'shop' ? 'hidden' : ''}
        >
          <div class="atelier-panel-inner">
            <div class="earn-strip">
              <span class="earn-strip-label">Focus rewards</span>
              <span class="earn-rates mono">15m +18 ✦ · 30m +38 ✦ · 45m +60 ✦ · 60m +85 ✦</span>
            </div>

            <section class="atelier-section" aria-label="Sound Layers">
              <div class="atelier-section-head">
                <h2 class="atelier-section-title">Sound Layers</h2>
                <span class="atelier-section-meta">${progress.unlockedSounds.length} / ${ATELIER_CHANNELS.length}</span>
              </div>
              <div class="atelier-grid sound-grid">
                ${ATELIER_CHANNELS.map((ch) => {
                  const id = ch.id as AtelierChannelId;
                  const owned = progress.unlockedSounds.includes(id);
                  const cost = ch.atelierCost ?? 45;
                  const canAfford = progress.embers >= cost;
                  const isPreviewing = ctx.previewSoundId === id;
                  const activeInMix = owned && (ctx.mix[id] ?? 0) > 0.01 && !ctx.muted[id];
                  const pct = Math.round((ctx.mix[id] ?? 0) * 100);
                  return `
                    <article class="atelier-card sound-tile ${owned ? 'owned' : ''} ${activeInMix ? 'is-live' : ''}" style="--item-accent:${ch.accent};">
                      <div class="atelier-card-top">
                        <div class="atelier-icon-badge ${owned ? 'lit' : ''}" aria-hidden="true">
                          ${ctx.channelIcons[id]}
                        </div>
                        <div class="atelier-card-info">
                          <div class="atelier-card-title">${esc(ch.label)}</div>
                          <div class="atelier-card-sub">${esc(ch.subtitle)}</div>
                        </div>
                      </div>
                      <div class="atelier-card-actions">
                        ${
                          owned
                            ? `
                              <button type="button" class="btn-secondary atelier-btn ${activeInMix ? 'active' : ''}" data-toggle-sound="${id}">
                                ${activeInMix ? `In Mix · ${pct}%` : 'Add to Mix'}
                              </button>
                              <button type="button" class="btn-ghost atelier-link" data-jump-mixer="true">
                                Mixer →
                              </button>
                            `
                            : `
                              <button type="button" class="btn-secondary atelier-btn ${isPreviewing ? 'active' : ''}" data-preview-sound="${id}">
                                ${isPreviewing ? PREVIEW_STOP_SVG : PREVIEW_PLAY_SVG}<span>${isPreviewing ? 'Stop' : 'Preview'}</span>
                              </button>
                              <button
                                type="button"
                                class="${canAfford ? 'btn-primary' : 'atelier-btn-locked'} atelier-btn"
                                data-buy-sound="${id}"
                                aria-label="${canAfford ? `Unlock ${esc(ch.label)} for ${cost} Embers` : `${esc(ch.label)} locked — need ${cost - progress.embers} more Embers`}"
                                title="${canAfford ? `Unlock ${esc(ch.label)}` : `Need ${cost - progress.embers} more Embers`}"
                              >
                                ${canAfford ? `Unlock · ${cost} ✦` : `${LOCK_SVG}<span>${cost} ✦</span>`}
                              </button>
                            `
                        }
                      </div>
                    </article>
                  `;
                }).join('')}
              </div>
            </section>

            <section class="atelier-section" aria-label="Atmospheric Lighting">
              <div class="atelier-section-head">
                <h2 class="atelier-section-title">Room Lighting</h2>
                <span class="atelier-section-meta">${Math.max(0, progress.unlockedLights.length - 1)} / ${LIGHTING_MODES.length - 1}</span>
              </div>
              <div class="lighting-gallery">
                ${LIGHTING_MODES.map((mode) => {
                  const owned = mode.cost === 0 || progress.unlockedLights.includes(mode.id);
                  const equipped = progress.activeLight === mode.id;
                  const isPreviewing = ctx.previewLightId === mode.id;
                  const canAfford = progress.embers >= mode.cost;
                  return `
                    <article class="atelier-card light-tile ${equipped ? 'equipped' : ''} ${owned ? 'owned' : ''}">
                      <div class="light-gel" style="background:${mode.swatch};" aria-hidden="true">
                        <span class="light-gel-sheen"></span>
                      </div>
                      <div class="light-tile-body">
                        <div class="atelier-card-title">${esc(mode.label)}</div>
                        <div class="atelier-card-sub">${esc(mode.subtitle)}</div>
                      </div>
                      <div class="atelier-card-actions">
                        ${
                          owned
                            ? `
                              <button
                                type="button"
                                class="btn-secondary ${equipped ? 'active' : ''} atelier-btn light-full-btn"
                                data-equip-light="${mode.id}"
                                aria-pressed="${equipped}"
                              >
                                ${equipped ? '✓ Equipped' : 'Equip'}
                              </button>
                            `
                            : `
                              <button type="button" class="btn-secondary atelier-btn" data-preview-light="${mode.id}" title="Preview ${esc(mode.label)} for 10s">
                                ${isPreviewing ? 'Stop' : 'Try'}
                              </button>
                              <button
                                type="button"
                                class="${canAfford ? 'btn-primary' : 'atelier-btn-locked'} atelier-btn"
                                data-buy-light="${mode.id}"
                                aria-label="${canAfford ? `Unlock ${esc(mode.label)} for ${mode.cost} Embers` : `${esc(mode.label)} locked — need ${mode.cost - progress.embers} more Embers`}"
                                title="${canAfford ? `Unlock ${esc(mode.label)}` : `Need ${mode.cost - progress.embers} more Embers`}"
                              >
                                ${canAfford ? `Unlock ${mode.cost} ✦` : `${LOCK_SVG}<span>${mode.cost} ✦</span>`}
                              </button>
                            `
                        }
                      </div>
                    </article>
                  `;
                }).join('')}
              </div>
            </section>

            ${renderDemoStrip(ctx)}
          </div>
        </div>

        <div
          id="panel-atelier-keepsakes"
          role="tabpanel"
          aria-labelledby="tab-atelier-keepsakes"
          ${tab !== 'keepsakes' ? 'hidden' : ''}
        >
          <div class="atelier-panel-inner">
            <div class="keepsake-stats" role="group" aria-label="Focus progression summary">
              <div class="kstat-card">
                <span class="kstat-value mono">${formatFocusHours(progress.totalCompletedMinutes)}</span>
                <span class="kstat-label">Focus Gathered</span>
              </div>
              <div class="kstat-card">
                <span class="kstat-value mono">${progress.quietDays.length}</span>
                <span class="kstat-label">Quiet ${progress.quietDays.length === 1 ? 'Day' : 'Days'}</span>
              </div>
              <div class="kstat-card">
                <span class="kstat-value mono">${progress.visitedRooms.length} / ${ROOMS.length}</span>
                <span class="kstat-label">Rooms Visited</span>
              </div>
            </div>

            <section class="shelf-card" aria-label="Cedar Keepsake Shelf">
              <div class="atelier-section-head">
                <h2 class="atelier-section-title">Cedar Keepsake Shelf</h2>
                <span class="atelier-section-meta">${shelfMeta}</span>
              </div>
              ${renderCedarShelfSvg(ctx.sessions, progress)}
              <p class="shelf-caption">
                ${
                  completedCount === 0
                    ? 'Top shelf: Atelier curios · Bottom shelf: Finish a 15m block to light your first brass tea&#8209;light.'
                    : 'Top shelf: Atelier curios · Bottom shelf: <span class="nowrap">Tea&#8209;Light 15m</span> · <span class="nowrap">Taper 30m</span> · <span class="nowrap">Storm 45m</span> · <span class="nowrap">Stone 60m</span>'
                }
              </p>
              <div class="postcard-bar">
                <button type="button" id="btn-export-postcard" class="btn-secondary postcard-btn">
                  ${POSTCARD_SVG}<span>Save Postcard PNG</span>
                </button>
                ${
                  ctx.hasIntention
                    ? `<label class="postcard-blur-toggle">
                        <input id="chk-blur-goal" type="checkbox" ${ctx.blurPostcardGoal ? 'checked' : ''} />
                        <span>Blur focus goal</span>
                      </label>`
                    : `<span class="postcard-hint">1200×630 offline keepsake</span>`
                }
              </div>
            </section>

            ${(() => {
              const mosaic = renderQuietDaysMosaicSvg(ctx.sessions, progress);
              return `
                <section class="shelf-card quiet-mosaic-card" aria-label="12-Week Quiet Days">
                  <div class="atelier-section-head">
                    <h2 class="atelier-section-title">Quiet Days · 12 Weeks</h2>
                    <div class="mosaic-legend" aria-hidden="true">
                      <span>Less</span>
                      <i style="background:rgba(255,244,225,0.07)"></i>
                      <i style="background:#6a4224"></i>
                      <i style="background:#b1703b"></i>
                      <i style="background:#e7a968"></i>
                      <i style="background:#f6cb8b"></i>
                      <span>More</span>
                    </div>
                  </div>
                  ${mosaic.svg}
                  <p id="mosaic-readout" class="shelf-caption mosaic-readout" data-default="${esc(mosaic.defaultReadout)}">${esc(mosaic.defaultReadout)}</p>
                </section>
              `;
            })()}

            <section class="atelier-section" aria-label="Sanctuary Seals">
              <div class="atelier-section-head">
                <h2 class="atelier-section-title">Sanctuary Seals</h2>
                <span class="atelier-section-meta">${sealsEarnedCount} / ${SANCTUARY_SEALS.length}</span>
              </div>
              <div class="seals-grid">
                ${SANCTUARY_SEALS.map((seal) => {
                  const earnedAt = progress.unlockedSeals[seal.id];
                  const prog = getSealProgress(seal.id, progress, ctx.customMixesCount);
                  const pct = Math.round((prog.current / Math.max(1, prog.target)) * 100);
                  return `
                    <article class="seal-card ${earnedAt ? 'earned' : 'locked'}">
                      <div class="seal-medallion ${earnedAt ? 'earned' : ''}" aria-hidden="true">
                        ${SEAL_ICONS[seal.id]}
                      </div>
                      <div class="seal-body">
                        <div class="seal-title-row">
                          <span class="seal-title">${esc(seal.title)}</span>
                          <span class="seal-reward mono">+${seal.reward} ✦</span>
                        </div>
                        <p class="seal-rule">${esc(seal.rule)}</p>
                        ${
                          earnedAt
                            ? `<span class="seal-date">Pressed ${formatShortDate(earnedAt)}</span>`
                            : `
                              <div class="seal-progress-row">
                                <div class="seal-bar"><span style="width:${pct}%;"></span></div>
                                <span class="seal-progress-label mono">${esc(prog.label)}</span>
                              </div>
                            `
                        }
                      </div>
                    </article>
                  `;
                }).join('')}
              </div>
            </section>

            ${renderDemoStrip(ctx)}
          </div>
        </div>
      </div>
    </div>
  `;
}
