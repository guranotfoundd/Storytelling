    (function () {
      const toastEl = document.getElementById('toastNotice');
      let toastTimer = null;

      window.showJourneyToast = function (message, durationMs) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.classList.add('is-show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          toastEl.classList.remove('is-show');
        }, durationMs || 2800);
      };
    })();

    (function () {
      const content = window.STORY_CONTENT || {};
      const welcomeCfg = window.JOURNEY_WELCOME_CONFIG || {};
      const displayCfg = window.JOURNEY_DISPLAY_CONFIG || {};
      const finaleCfg = window.JOURNEY_FINALE_CONFIG || {};
      const milestones = Array.isArray(window.JOURNEY_MILESTONES) ? window.JOURNEY_MILESTONES : [];

      const container = document.getElementById('journeyContainer');
      const introEl = document.getElementById('node-intro');
      const finaleSection = document.getElementById('node-finale');
      const dynamicMount = document.getElementById('dynamicNodesMount');
      const topBar = document.getElementById('topTimelineBar');
      const trackFillEl = document.getElementById('timelineTrackFill');
      const horizontalNodesEl = document.getElementById('horizontalNodes');
      const stageBadgeEl = document.getElementById('stageBadgePill');
      const bgmBtn = document.getElementById('bgmToggleBtn');

      const netflixOverlay = document.getElementById('netflixIntroOverlay');
      const netflixStage = document.getElementById('netflixStage');
      const netflixBeams = document.getElementById('netflixBeams');

      const lightboxModal = document.getElementById('lightboxModal');
      const lightboxImg = document.getElementById('lightboxImg');
      const lightboxCaption = document.getElementById('lightboxCaption');
      const lightboxCounter = document.getElementById('lightboxCounter');
      const lightboxClose = document.getElementById('lightboxClose');
      const lightboxPrev = document.getElementById('lightboxPrev');
      const lightboxNext = document.getElementById('lightboxNext');

      const screenBlockerEl = document.getElementById('screenBlocker');
      const screenBlockerSizeBadge = document.getElementById('screenBlockerSizeBadge');

      const finaleBgImg = document.getElementById('finaleBgImg');
      const finaleBgOverlay = document.getElementById('finaleBgOverlay');
      const finaleIntroProgressFill = document.getElementById('finaleIntroProgressFill');
      const finaleCreditsViewport = document.getElementById('finaleCreditsViewport');
      const finaleCreditsTrack = document.getElementById('finaleCreditsTrack');
      const finaleCreditsSkipBtn = document.getElementById('finaleCreditsSkipBtn');
      const finaleButtonsGroup = document.getElementById('finaleButtonsGroup');

      const RESPECT_SYSTEM_REDUCED_MOTION = false;
      const reducedMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
      const prefersReducedMotion = () =>
        RESPECT_SYSTEM_REDUCED_MOTION && Boolean(reducedMotionQuery && reducedMotionQuery.matches);

      let screens = [];
      let milestoneEls = [];
      let morphGroups = [];
      let nodeCenters = [];
      let currentScreenIdx = 0;
      let glideRafId = null;
      let scrollFxRaf = null;
      let isJumping = false;
      let jumpTargetEl = null;
      let isWelcomeLocked = welcomeCfg.lockWelcomeScroll !== false;
      let isWelcomeDismissed = false;
      let isNetflixIntroPlaying = false;
      let netflixTimers = [];
      let netflixRafIds = [];
      let isViewportBlocked = false;

      let activeLightboxItems = [];
      let activeLightboxIdx = 0;
      let lightboxTriggerEl = null;
      let lightboxClearToken = 0;
      let welcomePanApi = null;

      let finaleStage = 'idle';
      let finaleIntroTimer = null;
      let finaleIntroRaf = null;
      let creditsRafId = null;
      let creditsRunId = 0;
      let creditsLoaded = false;
      let creditsTextCache = '';
      let creditsOffsetY = 0;
      let creditsMinY = 0;
      let creditsSpeedPx = 60;
      let creditsFastForward = false;
      let creditsLastTs = 0;

      const ratios = new Map();
      const lastVarValues = new WeakMap();

      // =========================================================================
      // HELPERS CƠ BẢN
      // =========================================================================
      function clamp(v, min, max) {
        return Math.max(min, Math.min(max, v));
      }

      function escapeHtml(str) {
        return String(str == null ? '' : str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function safeCssVal(raw) {
        if (raw === undefined || raw === null || raw === '') return '';
        const s = String(raw).trim();
        if (!s || /[;{}<>]|url\s*\(|expression\s*\(/i.test(s)) return '';
        return s;
      }

      function setCssVarIfChanged(el, name, nextVal) {
        if (!el) return;
        let map = lastVarValues.get(el);
        if (!map) {
          map = Object.create(null);
          lastVarValues.set(el, map);
        }
        if (map[name] === nextVal) return;
        map[name] = nextVal;
        el.style.setProperty(name, nextVal);
      }

      function parseCssValue(raw, fallbackNum, fallbackUnit) {
        if (raw === undefined || raw === null || raw === '') {
          return { num: fallbackNum, unit: fallbackUnit };
        }
        if (typeof raw === 'number' && Number.isFinite(raw)) {
          return { num: raw, unit: fallbackUnit };
        }
        const m = String(raw).trim().match(/^(-?\d+(?:\.\d+)?)([a-z%]*)$/i);
        if (!m) return { num: fallbackNum, unit: fallbackUnit };
        return { num: Number(m[1]), unit: m[2] || fallbackUnit };
      }

      function lerpCssUnit(valA, valB, t, fallbackUnit) {
        const a = parseCssValue(valA, 0, fallbackUnit || 'px');
        const b = parseCssValue(valB, 0, fallbackUnit || 'px');
        if (a.unit === b.unit) {
          return `${(a.num + (b.num - a.num) * t).toFixed(2)}${a.unit}`;
        }
        if (a.num === 0) return `${(b.num * t).toFixed(2)}${b.unit}`;
        if (b.num === 0) return `${(a.num * (1 - t)).toFixed(2)}${a.unit}`;
        return `calc(${a.num * (1 - t)}${a.unit} + ${b.num * t}${b.unit})`;
      }

      function buildCharStyleVars(m) {
        const vars = [];
        const s = Number(m.characterScale);
        if (Number.isFinite(s) && s > 0) vars.push(`--char-scale:${s}`);
        if (m.characterOffsetX !== undefined && m.characterOffsetX !== null && m.characterOffsetX !== '') {
          const val = parseCssValue(m.characterOffsetX, 0, 'px');
          vars.push(`--char-x:${val.num}${val.unit}`);
        }
        if (m.characterOffsetY !== undefined && m.characterOffsetY !== null && m.characterOffsetY !== '') {
          const val = parseCssValue(m.characterOffsetY, 0, 'px');
          vars.push(`--char-y:${val.num}${val.unit}`);
        }
        return vars.length ? ` style="${escapeHtml(vars.join(';'))}"` : '';
      }

      function setSafeUrl(el, rawUrl) {
        if (!el || !rawUrl) return false;
        const s = String(rawUrl).trim();
        if (!s || /^javascript:/i.test(s)) return false;
        el.setAttribute('src', s);
        return true;
      }

      // =========================================================================
      // HELPERS ẢNH CHÍNH & STICKER CHO CÁC CHẶNG CẮT CHÉO (CHẶNG 01 / 02)
      // =========================================================================
      function hasDiagMediaBlock(m) {
        if (!m) return false;
        if (m.sideImage && m.sideImage.src) return true;
        return Array.isArray(m.stickers) && m.stickers.some((s) => s && s.src && s.anchor !== 'stage');
      }

      function hasDiagStageStickers(m) {
        if (!m || !Array.isArray(m.stickers)) return false;
        return m.stickers.some((s) => s && s.src && s.anchor === 'stage');
      }

      function buildDiagLightboxMap(m) {
        const items = [];
        let sideIdx = -1;
        const stickerIdxMap = new Map();
        if (!m) return { items, sideIdx, stickerIdxMap };

        if (m.sideImage && m.sideImage.src && m.sideImage.clickable !== false) {
          sideIdx = items.length;
          items.push({ src: m.sideImage.src, caption: m.sideImage.caption || m.title || '' });
        }
        if (Array.isArray(m.stickers)) {
          m.stickers.forEach((stk, i) => {
            if (stk && stk.src && stk.clickable === true) {
              stickerIdxMap.set(i, items.length);
              items.push({ src: stk.src, caption: stk.caption || stk.alt || m.title || '' });
            }
          });
        }
        return { items, sideIdx, stickerIdxMap };
      }

      function getDiagPhotosForStage(stageIdx) {
        return buildDiagLightboxMap(milestones[stageIdx]).items;
      }

      function buildStickerInlineStyle(stk) {
        const styles = [];
        ['left', 'right', 'top', 'bottom'].forEach((prop) => {
          const val = safeCssVal(stk[prop]);
          if (val) styles.push(`${prop}:${val}`);
        });
        const w = safeCssVal(stk.width);
        if (w) styles.push(`--stk-w:${w}`);
        const maxH = safeCssVal(stk.maxHeight);
        if (maxH) styles.push(`--stk-max-h:${maxH}`);
        if (stk.rotate !== undefined && stk.rotate !== null && stk.rotate !== '') {
          const num = Number(stk.rotate);
          if (Number.isFinite(num)) styles.push(`--stk-rot:${num}deg`);
        }
        if (Number.isFinite(Number(stk.zIndex))) {
          styles.push(`z-index:${Math.round(Number(stk.zIndex))}`);
        }
        return styles.length ? ` style="${escapeHtml(styles.join(';'))}"` : '';
      }

      function renderStickerElement(stk, stkIdx, m, stageIdx, lbMap, extraClass) {
        const lbIdx = lbMap.stickerIdxMap.get(stkIdx);
        const alt = stk.caption || stk.alt || m.title || 'Sticker';
        const styleAttr = buildStickerInlineStyle(stk);
        const cls = `diag-sticker${extraClass ? ' ' + extraClass : ''}`;
        if (lbIdx !== undefined) {
          const lbPrefix = (content.lightbox && content.lightbox.zoomAriaPrefix) || 'Phóng to ảnh: ';
          return `
            <button type="button" class="${cls} is-clickable diag-media-lightbox-btn" data-diag-stage-idx="${stageIdx}" data-diag-photo-idx="${lbIdx}" aria-label="${escapeHtml(lbPrefix + alt)}"${styleAttr}>
              <img src="${escapeHtml(stk.src)}" alt="${escapeHtml(alt)}" loading="eager" decoding="async" draggable="false" />
            </button>
          `;
        }
        return `
          <div class="${cls}" aria-hidden="true"${styleAttr}>
            <img src="${escapeHtml(stk.src)}" alt="" loading="eager" decoding="async" draggable="false" />
          </div>
        `;
      }

      function renderDiagMediaHtml(m, stageIdx) {
        if (!hasDiagMediaBlock(m)) return '';
        const lbMap = buildDiagLightboxMap(m);
        const lbPrefix = (content.lightbox && content.lightbox.zoomAriaPrefix) || 'Phóng to ảnh: ';
        const hasSideImg = Boolean(m.sideImage && m.sideImage.src);
        let sideHtml = '';

        if (hasSideImg) {
          const si = m.sideImage;
          const caption = si.caption || m.title || '';
          const pStyles = [];
          const w = safeCssVal(si.width);
          const maxH = safeCssVal(si.maxHeight);
          if (w) pStyles.push(`--diag-photo-w:${w}`);
          if (maxH) pStyles.push(`--diag-photo-max-h:${maxH}`);
          if (si.rotate !== undefined && si.rotate !== null && si.rotate !== '') {
            const num = Number(si.rotate);
            if (Number.isFinite(num)) pStyles.push(`--diag-photo-rot:${num}deg`);
          }
          const frameCls = si.frame === 'none' ? '' : ' has-frame';
          const styleAttr = pStyles.length ? ` style="${escapeHtml(pStyles.join(';'))}"` : '';

          if (lbMap.sideIdx !== -1) {
            sideHtml = `
              <button type="button" class="diag-side-photo${frameCls} diag-media-lightbox-btn" data-diag-stage-idx="${stageIdx}" data-diag-photo-idx="${lbMap.sideIdx}" aria-label="${escapeHtml(lbPrefix + caption)}"${styleAttr}>
                <img src="${escapeHtml(si.src)}" alt="${escapeHtml(caption)}" loading="eager" decoding="async" draggable="false" />
                ${caption ? `<span class="photo-hover-caption">${escapeHtml(caption)}</span>` : ''}
              </button>
            `;
          } else {
            sideHtml = `
              <div class="diag-side-photo${frameCls}"${styleAttr}>
                <img src="${escapeHtml(si.src)}" alt="${escapeHtml(caption)}" loading="eager" decoding="async" draggable="false" />
              </div>
            `;
          }
        }

        const mediaStickersHtml = Array.isArray(m.stickers)
          ? m.stickers
              .map((stk, i) => (stk && stk.src && stk.anchor !== 'stage' ? renderStickerElement(stk, i, m, stageIdx, lbMap, '') : ''))
              .join('')
          : '';

        return `
          <div class="diag-media-wrap${hasSideImg ? '' : ' is-stickers-only'}">
            ${sideHtml}
            ${mediaStickersHtml}
          </div>
        `;
      }

      function renderDiagStageStickersHtml(m, stageIdx, slotClass, wrapEntry) {
        if (!hasDiagStageStickers(m)) return '';
        const lbMap = buildDiagLightboxMap(m);
        const stickersHtml = m.stickers
          .map((stk, i) => (stk && stk.src && stk.anchor === 'stage' ? renderStickerElement(stk, i, m, stageIdx, lbMap, 'diag-stage-sticker') : ''))
          .join('');
        const inner = `<div class="diag-stage-stickers ${escapeHtml(slotClass)}"${slotClass === 'is-slot-1' ? ' aria-hidden="true" inert' : ''}>${stickersHtml}</div>`;
        return wrapEntry ? `<div class="diag-stage-stickers-entry">${inner}</div>` : inner;
      }

      function resetInitialDomState() {
        isWelcomeDismissed = false;
        isWelcomeLocked = welcomeCfg.lockWelcomeScroll !== false;
        currentScreenIdx = 0;

        if ('scrollRestoration' in history) {
          try { history.scrollRestoration = 'manual'; } catch (_err) {}
        }

        if (introEl) {
          introEl.classList.remove('is-welcome-dismissed', 'is-synced-enter', 'is-netflix-reveal');
          introEl.classList.add('is-active');
        }
        if (container) {
          container.classList.remove('is-gliding', 'is-intro-transitioning');
          container.classList.toggle('is-welcome-locked', isWelcomeLocked);
          container.scrollTop = 0;
        }
        if (finaleSection) {
          finaleSection.classList.remove('is-active');
        }
        resetFinaleSequence();
        updateTimelineUI(null, false);

        const toastNode = document.getElementById('toastNotice');
        if (toastNode) toastNode.classList.remove('is-show');
      }

      // =========================================================================
      // ÁP DỤNG NỘI DUNG CHỮ TỪ content.js
      // =========================================================================
      function applyContentTexts() {
        const w = content.welcome || {};
        const tagEl = document.getElementById('welcomeTag');
        const titleEl = document.getElementById('welcomeTitle');
        const subEl = document.getElementById('welcomeSubtitle');
        const startBtn = document.getElementById('startJourneyBtn');
        const prevBtn = document.getElementById('welcomePanPrev');
        const nextBtn = document.getElementById('welcomePanNext');
        const viewportEl = document.getElementById('welcomeBgViewport');

        if (tagEl && w.tag) tagEl.textContent = w.tag;
        if (titleEl && w.title) titleEl.textContent = w.title;
        if (subEl && w.subtitle) subEl.textContent = w.subtitle;
        if (startBtn && w.startButton) startBtn.textContent = w.startButton;
        if (prevBtn && w.navPrevAria) prevBtn.setAttribute('aria-label', w.navPrevAria);
        if (nextBtn && w.navNextAria) nextBtn.setAttribute('aria-label', w.navNextAria);
        if (viewportEl && w.viewportAria) viewportEl.setAttribute('aria-label', w.viewportAria);

        const tl = content.timeline || {};
        if (topBar && tl.aria) topBar.setAttribute('aria-label', tl.aria);
        if (horizontalNodesEl && tl.navAria) horizontalNodesEl.setAttribute('aria-label', tl.navAria);

        const b = content.bgm || {};
        const bgmLabel = document.getElementById('bgmLabel');
        if (bgmBtn && b.toggleAria) bgmBtn.setAttribute('aria-label', b.toggleAria);
        if (bgmLabel && !bgmBtn.classList.contains('is-playing') && b.off) bgmLabel.textContent = b.off;

        const lb = content.lightbox || {};
        if (lightboxModal && lb.dialogAria) lightboxModal.setAttribute('aria-label', lb.dialogAria);
        if (lightboxClose && lb.closeAria) lightboxClose.setAttribute('aria-label', lb.closeAria);
        if (lightboxPrev && lb.prevAria) lightboxPrev.setAttribute('aria-label', lb.prevAria);
        if (lightboxNext && lb.nextAria) lightboxNext.setAttribute('aria-label', lb.nextAria);

        const sb = content.screenBlocker || {};
        const sbTitle = document.getElementById('screenBlockerTitle');
        const sbDesc = document.getElementById('screenBlockerDesc');
        const sbHint = document.getElementById('screenBlockerHint');
        if (sbTitle && sb.title) sbTitle.textContent = sb.title;
        if (sbDesc && sb.description) sbDesc.textContent = sb.description;
        if (sbHint && sb.hint) sbHint.textContent = sb.hint;

        const fin = content.finale || {};
        const fIntroTag = document.getElementById('finaleIntroTag');
        const fIntroTitle = document.getElementById('finaleIntroTitle');
        const fIntroSub = document.getElementById('finaleIntroSubtitle');
        const fEndTag = document.getElementById('finaleEndTag');
        const fEndTitle = document.getElementById('finaleEndTitle');
        const fEndSub = document.getElementById('finaleEndSubtitle');
        const fHint = document.getElementById('finaleCreditsHint');

        if (fIntroTag && fin.introTag) fIntroTag.textContent = fin.introTag;
        if (fIntroTitle && fin.introTitle) fIntroTitle.textContent = fin.introTitle;
        if (fIntroSub && fin.introSubtitle) fIntroSub.textContent = fin.introSubtitle;
        if (fEndTag && fin.endTag) fEndTag.textContent = fin.endTag;
        if (fEndTitle && fin.endTitle) fEndTitle.textContent = fin.endTitle;
        if (fEndSub && fin.endSubtitle) fEndSub.textContent = fin.endSubtitle;
        if (finaleCreditsSkipBtn && fin.skipCreditsBtn) finaleCreditsSkipBtn.textContent = fin.skipCreditsBtn;
        if (fHint && fin.fastForwardHint) fHint.textContent = fin.fastForwardHint;

        renderFinaleButtons();
        setupFinaleBackground();
      }

      // =========================================================================
      // CHẶN MÀN HÌNH DỌC & MÀN HÌNH NHỎ
      // =========================================================================
      function syncViewportBlocker() {
        const minW = Math.max(320, Number(displayCfg.minWidth) || 960);
        const minH = Math.max(320, Number(displayCfg.minHeight) || 540);
        const blockPortrait = displayCfg.blockPortrait !== false;
        const w = window.innerWidth || document.documentElement.clientWidth || 1280;
        const h = window.innerHeight || document.documentElement.clientHeight || 720;
        const isPortrait = blockPortrait && h > w;
        const tooSmall = w < minW || h < minH;
        const shouldBlock = isPortrait || tooSmall;

        if (screenBlockerSizeBadge) {
          const sb = content.screenBlocker || {};
          screenBlockerSizeBadge.textContent =
            `${sb.currentLabel || 'Hiện tại'}: ${w} × ${h} px · ${sb.minLabel || 'Tối thiểu'}: ${minW} × ${minH} px`;
        }

        const prevBlocked = isViewportBlocked;
        isViewportBlocked = shouldBlock;
        document.body.classList.toggle('is-viewport-blocked', shouldBlock);
        if (screenBlockerEl) screenBlockerEl.setAttribute('aria-hidden', String(!shouldBlock));

        if (shouldBlock && window.JourneyBGM) {
          window.JourneyBGM.pauseAllNodeMedia();
        } else if (prevBlocked && !shouldBlock) {
          requestAnimationFrame(() => {
            if (welcomePanApi) welcomePanApi.recalc();
            measureNodeCenters();
            runScrollFx();
            syncMorphGroupStates();
          });
        }
      }

      // =========================================================================
      // WELCOME HERO (5 MẢNH X/Y/GAPS, 3 ẢNH LEFT-CENTER-RIGHT, HOẶC 21:9)
      // =========================================================================
      function setupWelcomeHero() {
        const viewport = document.getElementById('welcomeBgViewport');
        const track = document.getElementById('welcomeBgTrack');
        const prevBtn = document.getElementById('welcomePanPrev');
        const nextBtn = document.getElementById('welcomePanNext');
        const controlsEl = document.getElementById('welcomeControls');
        const progressEl = document.getElementById('welcomePanProgress');
        const progressThumb = document.getElementById('welcomePanThumb');
        if (!viewport || !track) return;

        const wText = content.welcome || {};
        const PANORAMA_MIN_RATIO = 2.1;
        const MAX_SPLIT_PANELS = 8;

        const rawImages = (Array.isArray(welcomeCfg.images) ? welcomeCfg.images : [])
          .map((item) => {
            if (typeof item === 'string') return { src: item, name: '', caption: wText.defaultCaption || '' };
            if (!item || !item.src) return null;
            return { src: item.src, name: item.name || '', caption: item.caption || wText.defaultCaption || '' };
          })
          .filter(Boolean);

        const useSplitPanels = welcomeCfg.splitPanels !== false;
        const splitOffsetMode = welcomeCfg.splitOffsetMode === 'window' ? 'window' : 'strip';

        function clampSplitCount(val) {
          const n = Math.round(Number(val));
          if (!Number.isFinite(n)) return 5;
          return Math.max(1, Math.min(MAX_SPLIT_PANELS, n));
        }

        const rawWeights = Array.isArray(welcomeCfg.splitWeights)
          ? welcomeCfg.splitWeights.map(Number).filter((w) => Number.isFinite(w) && w > 0)
          : [];
        const hasExplicitCount = welcomeCfg.splitCount !== undefined && welcomeCfg.splitCount !== null && welcomeCfg.splitCount !== '';
        const defaultCount = hasExplicitCount
          ? clampSplitCount(welcomeCfg.splitCount)
          : (rawWeights.length >= 1 ? clampSplitCount(rawWeights.length) : 5);

        function resolveWeights(count) {
          const safe = clampSplitCount(count);
          return rawWeights.length === safe ? rawWeights : Array(safe).fill(1);
        }

        const staticWeights = resolveWeights(defaultCount);
        const cfgDefaultGap = Number.isFinite(Number(welcomeCfg.splitGap)) ? Math.max(0, Number(welcomeCfg.splitGap)) : 8;
        const rawGaps = Array.isArray(welcomeCfg.splitGaps)
          ? welcomeCfg.splitGaps.map((g) => (Number.isFinite(Number(g)) ? Math.max(0, Number(g)) : cfgDefaultGap))
          : [];
        const rawOffsets = Array.isArray(welcomeCfg.splitOffsets) ? welcomeCfg.splitOffsets : [];
        const cfgRadius = Number.isFinite(Number(welcomeCfg.splitRadius)) ? Math.max(0, Number(welcomeCfg.splitRadius)) : 18;
        const cfgPadY = Number.isFinite(Number(welcomeCfg.splitPadY)) ? Math.max(0, Number(welcomeCfg.splitPadY)) : 18;

        if (introEl && welcomeCfg.splitGapColor) {
          introEl.style.setProperty('--welcome-gutter', String(welcomeCfg.splitGapColor));
        }

        function resolveGaps(count, scaleFactor) {
          const needed = Math.max(0, count - 1);
          const gaps = [];
          for (let i = 0; i < needed; i++) {
            const base = i < rawGaps.length ? rawGaps[i] : cfgDefaultGap;
            gaps.push(Math.max(0, Math.round(base * scaleFactor)));
          }
          return gaps;
        }

        function resolveOffsetFor(idx, scaleFactor) {
          const item = rawOffsets[idx];
          if (!item || typeof item !== 'object') return { x: 0, y: 0 };
          const x = Number.isFinite(Number(item.x)) ? Math.round(Number(item.x) * scaleFactor) : 0;
          const y = Number.isFinite(Number(item.y)) ? Math.round(Number(item.y) * scaleFactor) : 0;
          return { x, y };
        }

        function getSplitMetrics(totalW, panelCount) {
          const refW = Math.max(1, totalW || window.innerWidth || 1280);
          const scaleFactor = clamp(refW / 1440, 0.72, 1.0);
          const gaps = resolveGaps(panelCount, scaleFactor);
          const padX = Math.max(4, Math.round(cfgDefaultGap * scaleFactor));
          const padY = Math.max(6, Math.round(cfgPadY * scaleFactor));
          const sumGaps = gaps.reduce((a, b) => a + b, 0);
          const approxPaneW = (Math.max(1, totalW) - padX * 2 - sumGaps) / Math.max(1, panelCount);
          const maxNiceRadius = Math.max(4, Math.floor(approxPaneW * 0.28));
          const radius = panelCount >= 2 ? Math.min(Math.round(cfgRadius * scaleFactor), maxNiceRadius) : cfgRadius;
          return { gaps, padX, padY, radius, scaleFactor };
        }

        function computeSplitLayout(totalW, totalH, weights, gaps, padX, padY) {
          const count = weights.length;
          const sumGaps = gaps.reduce((a, b) => a + b, 0);
          const innerW = Math.max(count, Math.round(totalW) - padX * 2 - sumGaps);
          const innerH = Math.max(10, Math.round(totalH) - padY * 2);
          const weightSum = weights.reduce((a, b) => a + b, 0) || count;

          const widths = weights.map((w) => Math.max(1, Math.floor((innerW * w) / weightSum)));
          let rem = innerW - widths.reduce((a, b) => a + b, 0);
          let cursor = 0;
          while (rem > 0) {
            widths[cursor % count] += 1;
            rem--;
            cursor++;
          }

          let x = padX;
          return widths.map((w, idx) => {
            const pane = { left: x, top: padY, width: w, height: innerH };
            x += w + (idx < gaps.length ? gaps[idx] : 0);
            return pane;
          });
        }

        function buildSplitStripHtml(src, altText, count) {
          const safeCount = clampSplitCount(count);
          const staggerStep = safeCount >= 5 ? '0.06s' : '0.07s';
          const panes = [];
          for (let i = 0; i < safeCount; i++) {
            const enterDir = i % 2 === 0 ? 'from-down' : 'from-up';
            panes.push(`
              <div class="welcome-split-pane ${enterDir}" data-split-idx="${i}" style="--split-i:${i};">
                <img src="${escapeHtml(src)}" alt="${escapeHtml(i === 0 ? altText : '')}"${i === 0 ? '' : ' aria-hidden="true"'} data-welcome-managed="1" loading="eager" decoding="async" draggable="false" />
              </div>
            `);
          }
          return `<div class="welcome-split-strip" style="--split-step:${staggerStep};">${panes.join('')}</div>`;
        }

        function applySplitStripLayout(stripEl, totalW, totalH, weights) {
          if (!stripEl) return;
          const { gaps, padX, padY, radius, scaleFactor } = getSplitMetrics(totalW, weights.length);
          viewport.style.setProperty('--split-radius', `${radius}px`);
          const safeW = Math.max(1, Math.round(totalW));
          const safeH = Math.max(1, Math.round(totalH));
          stripEl.style.width = `${safeW}px`;
          stripEl.style.height = `${safeH}px`;

          const panes = computeSplitLayout(safeW, safeH, weights, gaps, padX, padY);
          stripEl.dataset.gaps = JSON.stringify(gaps);
          stripEl.dataset.radius = String(radius);

          stripEl.querySelectorAll('.welcome-split-pane').forEach((paneEl, i) => {
            const geom = panes[i];
            if (!geom) return;
            const off = resolveOffsetFor(i, scaleFactor);
            paneEl.style.left = `${geom.left}px`;
            paneEl.style.top = `${geom.top}px`;
            paneEl.style.width = `${geom.width}px`;
            paneEl.style.height = `${geom.height}px`;
            paneEl.style.setProperty('--off-x', `${off.x}px`);
            paneEl.style.setProperty('--off-y', `${off.y}px`);
            paneEl.dataset.offX = String(off.x);
            paneEl.dataset.offY = String(off.y);

            const img = paneEl.querySelector('img');
            if (img) {
              const imgShiftX = splitOffsetMode === 'window' ? -off.x : 0;
              const imgShiftY = splitOffsetMode === 'window' ? -off.y : 0;
              img.style.left = `${-geom.left + imgShiftX}px`;
              img.style.top = `${-geom.top + imgShiftY}px`;
              img.style.width = `${safeW}px`;
              img.style.height = `${safeH}px`;
            }
          });
        }

        function extractFileName(item) {
          if (item.name) return String(item.name);
          if (/^data:/i.test(String(item.src || ''))) return '';
          const clean = String(item.src || '').split(/[?#]/)[0];
          const last = clean.split('/').pop() || '';
          try { return decodeURIComponent(last); } catch (_e) { return last; }
        }

        function detectPanelSlot(fileName) {
          const base = String(fileName || '').replace(/\.[^.]+$/, '').toLowerCase();
          const hasLeft = /(^|[^a-z0-9])left([^a-z0-9]|$)/.test(base);
          const hasCenter = /(^|[^a-z0-9])(center|centre|mid|middle)([^a-z0-9]|$)/.test(base);
          const hasRight = /(^|[^a-z0-9])right([^a-z0-9]|$)/.test(base);
          if (Number(hasLeft) + Number(hasCenter) + Number(hasRight) !== 1) return null;
          if (hasLeft) return 'left';
          if (hasCenter) return 'center';
          return 'right';
        }

        function getOrderedThreePanels(list) {
          if (list.length !== 3) return null;
          const slots = { left: null, center: null, right: null };
          for (const item of list) {
            const slot = detectPanelSlot(extractFileName(item));
            if (!slot || slots[slot]) return null;
            slots[slot] = item;
          }
          return slots.left && slots.center && slots.right ? [slots.left, slots.center, slots.right] : null;
        }

        function isUltrawide(imgEl) {
          return Boolean(imgEl && imgEl.naturalWidth && imgEl.naturalHeight && (imgEl.naturalWidth / imgEl.naturalHeight) >= PANORAMA_MIN_RATIO);
        }

        let mode = 'static';
        let isPanEnabled = false;
        let lightboxItems = rawImages.length
          ? rawImages
          : [{ src: window.JOURNEY_FALLBACK_IMG, caption: wText.defaultCaption || '' }];
        let activePanel = 0;
        let panelRestingX = [0, 0, 0];
        let currentX = 0;
        let minX = 0;
        let maxX = 0;
        let viewportW = viewport.clientWidth || window.innerWidth;
        let viewportH = viewport.clientHeight || window.innerHeight;
        let panoramaRatio = 0;
        let panoramaWeights = [];
        let suppressClick = false;
        let suppressTimer = null;

        function setTrackX(x, instant, keepInstant) {
          if (instant) track.classList.add('is-instant');
          else track.classList.remove('is-instant');
          currentX = x;
          track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
          if (instant && !keepInstant) {
            void track.offsetWidth;
            track.classList.remove('is-instant');
          }
        }

        function updatePanUI() {
          viewport.classList.toggle('is-pannable', isPanEnabled);
          if (controlsEl) controlsEl.classList.toggle('is-hidden', mode !== 'panorama' || !isPanEnabled);
          if (prevBtn) prevBtn.classList.toggle('is-hidden', !isPanEnabled);
          if (nextBtn) nextBtn.classList.toggle('is-hidden', !isPanEnabled);
          if (progressEl) progressEl.classList.toggle('is-hidden', mode !== 'panorama' || !isPanEnabled);

          if (!isPanEnabled) return;
          if (mode === 'three-panel') {
            if (prevBtn) prevBtn.disabled = activePanel <= 0;
            if (nextBtn) nextBtn.disabled = activePanel >= 2;
          } else if (mode === 'panorama') {
            if (prevBtn) prevBtn.disabled = currentX >= maxX - 4;
            if (nextBtn) nextBtn.disabled = currentX <= minX + 4;
            if (progressThumb) {
              const span = Math.max(1, maxX - minX);
              const ratio = clamp((maxX - currentX) / span, 0, 1);
              progressThumb.style.transform = `translateX(${(ratio * ((100 / 38 - 1) * 100)).toFixed(1)}%)`;
            }
          }
        }

        function syncThreeCards() {
          track.querySelectorAll('.welcome-split-card').forEach((card, i) => {
            card.classList.toggle('is-center-card', i === activePanel);
          });
        }

        function goToPanel(idx, instant) {
          if (mode !== 'three-panel') return;
          activePanel = clamp(idx, 0, 2);
          viewportW = viewport.clientWidth || window.innerWidth;
          syncThreeCards();
          setTrackX(panelRestingX[activePanel] ?? -activePanel * viewportW, Boolean(instant));
          updatePanUI();
        }

        function recalcLayout(preserveRatio) {
          viewportW = viewport.clientWidth || window.innerWidth;
          viewportH = viewport.clientHeight || window.innerHeight;

          if (mode === 'three-panel') {
            if (useSplitPanels) {
              const { gaps, padY, radius } = getSplitMetrics(viewportW, 3);
              const gap = gaps[0] !== undefined ? gaps[0] : cfgDefaultGap;
              viewport.style.setProperty('--split-radius', `${radius}px`);
              const peek = Math.round(clamp(viewportW * 0.078, 28, 118));
              const cardW = Math.max(120, Math.round(viewportW - peek * 2 - gap * 2));
              const cardH = Math.max(120, Math.round(viewportH - padY * 2));
              const totalTrackW = gap * 2 + cardW * 3 + gap * 2;

              track.style.width = `${totalTrackW}px`;
              track.style.padding = `${padY}px ${gap}px`;
              track.style.gap = `${gap}px`;
              track.querySelectorAll('.welcome-split-card').forEach((card) => {
                card.style.width = `${cardW}px`;
                card.style.height = `${cardH}px`;
                card.style.flex = `0 0 ${cardW}px`;
              });

              panelRestingX = [0, Math.round((viewportW - totalTrackW) / 2), Math.round(viewportW - totalTrackW)];
              maxX = panelRestingX[0];
              minX = panelRestingX[2];
            } else {
              track.style.width = '';
              track.style.padding = '';
              track.style.gap = '';
              panelRestingX = [0, -viewportW, -2 * viewportW];
              maxX = 0;
              minX = -2 * viewportW;
            }
            isPanEnabled = true;
            syncThreeCards();
            setTrackX(panelRestingX[activePanel], true);
          } else if (mode === 'panorama') {
            track.style.width = '';
            track.style.padding = '';
            track.style.gap = '';
            const stripEl = track.querySelector('.welcome-split-strip');
            let renderedW = viewportW;
            if (useSplitPanels && stripEl && panoramaRatio > 0) {
              renderedW = Math.max(viewportW, Math.round(viewportH * panoramaRatio));
              applySplitStripLayout(stripEl, renderedW, viewportH, panoramaWeights);
            } else {
              const pImg = track.querySelector('.welcome-panorama-img');
              renderedW = pImg ? pImg.getBoundingClientRect().width : viewportW;
            }
            const overflow = Math.max(0, renderedW - viewportW);
            if (overflow > 4) {
              const oldSpan = maxX - minX;
              const prevProgress = preserveRatio && oldSpan > 0 ? (maxX - currentX) / oldSpan : 0.5;
              minX = -overflow;
              maxX = 0;
              isPanEnabled = true;
              setTrackX(-overflow * clamp(prevProgress, 0, 1), true);
            } else {
              minX = 0;
              maxX = 0;
              isPanEnabled = false;
              setTrackX(0, true);
            }
          } else {
            track.style.width = '';
            track.style.padding = '';
            track.style.gap = '';
            const stripEl = track.querySelector('.welcome-split-strip');
            if (useSplitPanels && stripEl) {
              applySplitStripLayout(stripEl, viewportW, viewportH, staticWeights);
            }
            minX = 0;
            maxX = 0;
            isPanEnabled = false;
            setTrackX(0, true);
          }
          updatePanUI();
        }

        function renderStaticFallback(caption) {
          mode = 'static';
          isPanEnabled = false;
          track.className = 'welcome-bg-track mode-static';
          track.innerHTML = `
            <div class="welcome-bg-panel">
              <img src="${escapeHtml(window.JOURNEY_FALLBACK_IMG)}" alt="${escapeHtml(caption)}" data-welcome-managed="1" data-fallback-applied="1" loading="eager" decoding="async" draggable="false" />
            </div>
          `;
          recalcLayout(false);
        }

        const orderedThree = getOrderedThreePanels(rawImages);
        if (orderedThree) {
          mode = 'three-panel';
          isPanEnabled = true;
          lightboxItems = orderedThree;
          activePanel = 1;
          track.className = useSplitPanels ? 'welcome-bg-track mode-three-panel mode-three-panel-split' : 'welcome-bg-track mode-three-panel';
          track.innerHTML = orderedThree
            .map((item, idx) => `
              <div class="${useSplitPanels ? 'welcome-split-card' : 'welcome-bg-panel'}" data-panel-idx="${idx}" style="--split-i:${idx};">
                <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption)}" loading="eager" decoding="async" draggable="false" />
              </div>
            `)
            .join('');
          recalcLayout(false);
        } else {
          const primary = rawImages[0] || {
            src: window.JOURNEY_FALLBACK_IMG,
            name: '',
            caption: wText.defaultCaption || 'Ảnh mở đầu hành trình'
          };
          mode = 'static';
          isPanEnabled = false;
          lightboxItems = rawImages.length ? rawImages : [primary];

          if (useSplitPanels) {
            track.className = 'welcome-bg-track mode-static-split';
            track.innerHTML = buildSplitStripHtml(primary.src, primary.caption, staticWeights.length);
          } else {
            track.className = 'welcome-bg-track mode-static';
            track.innerHTML = `
              <div class="welcome-bg-panel">
                <img src="${escapeHtml(primary.src)}" alt="${escapeHtml(primary.caption)}" data-welcome-managed="1" loading="eager" decoding="async" draggable="false" />
              </div>
            `;
          }

          const probeImg = track.querySelector('img');
          let evaluated = false;
          const evaluateRatio = () => {
            if (evaluated || !probeImg) return;
            evaluated = true;
            if (isUltrawide(probeImg)) {
              mode = 'panorama';
              panoramaRatio = probeImg.naturalWidth / probeImg.naturalHeight;
              if (useSplitPanels) {
                const estW = (viewport.clientHeight || window.innerHeight) * panoramaRatio;
                const hasCustomPano = welcomeCfg.panoramaSplitCount !== undefined && welcomeCfg.panoramaSplitCount !== null && welcomeCfg.panoramaSplitCount !== '';
                const panoCount = hasCustomPano
                  ? clampSplitCount(welcomeCfg.panoramaSplitCount)
                  : clamp(Math.round(estW / Math.max(1, (viewport.clientWidth || window.innerWidth) * 0.44)), 3, 5);
                panoramaWeights = Array(panoCount).fill(1);
                track.className = 'welcome-bg-track mode-panorama mode-panorama-split';
                track.innerHTML = buildSplitStripHtml(primary.src, primary.caption, panoCount);
                recalcLayout(false);
              } else {
                track.className = 'welcome-bg-track mode-panorama';
                probeImg.className = 'welcome-panorama-img';
                requestAnimationFrame(() => recalcLayout(false));
              }
            } else {
              mode = 'static';
              recalcLayout(false);
            }
          };

          if (probeImg) {
            probeImg.addEventListener('load', evaluateRatio);
            probeImg.addEventListener('error', () => renderStaticFallback(primary.caption));
            if (probeImg.complete && probeImg.naturalWidth > 0) evaluateRatio();
          }
          if (!evaluated) recalcLayout(false);
        }

        function openCurrentLightbox(triggerEl) {
          openLightboxWithItems(lightboxItems, mode === 'three-panel' ? activePanel : 0, triggerEl);
        }

        function stepPan(direction) {
          if (!isPanEnabled) return;
          if (mode === 'three-panel') {
            goToPanel(activePanel + direction, false);
          } else if (mode === 'panorama') {
            const step = Math.max(180, viewportW * 0.55);
            setTrackX(clamp(currentX - direction * step, minX, maxX), false);
            updatePanUI();
          }
        }

        if (prevBtn && !prevBtn.dataset.bound) {
          prevBtn.dataset.bound = '1';
          prevBtn.addEventListener('click', () => stepPan(-1));
        }
        if (nextBtn && !nextBtn.dataset.bound) {
          nextBtn.dataset.bound = '1';
          nextBtn.addEventListener('click', () => stepPan(1));
        }

        let pointerActive = false;
        let pointerId = null;
        let startX = 0;
        let startY = 0;
        let startTrackX = 0;
        let lastX = 0;
        let lastTs = 0;
        let velocityX = 0;
        let gestureAxis = null;

        viewport.addEventListener('pointerdown', (e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          pointerActive = true;
          pointerId = e.pointerId;
          startX = e.clientX;
          startY = e.clientY;
          lastX = e.clientX;
          lastTs = performance.now();
          velocityX = 0;
          startTrackX = currentX;
          gestureAxis = null;
        });

        viewport.addEventListener('pointermove', (e) => {
          if (!pointerActive || e.pointerId !== pointerId || !isPanEnabled) return;
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          if (gestureAxis === null && Math.hypot(dx, dy) > 6) {
            if (Math.abs(dx) > Math.abs(dy) * 1.15) {
              gestureAxis = 'x';
              suppressClick = true;
              clearTimeout(suppressTimer);
              viewport.classList.add('is-dragging');
              if (viewport.setPointerCapture) {
                try { viewport.setPointerCapture(e.pointerId); } catch (_) {}
              }
            } else {
              gestureAxis = 'y';
              pointerActive = false;
              pointerId = null;
              return;
            }
          }
          if (gestureAxis !== 'x') return;
          if (e.cancelable) e.preventDefault();
          const now = performance.now();
          velocityX = (e.clientX - lastX) / Math.max(1, now - lastTs);
          lastX = e.clientX;
          lastTs = now;
          let nextX = startTrackX + dx;
          if (nextX > maxX) nextX = maxX + (nextX - maxX) * 0.22;
          else if (nextX < minX) nextX = minX + (nextX - minX) * 0.22;
          setTrackX(nextX, true, true);
          if (mode === 'panorama') updatePanUI();
        });

        function onPointerEnd(e) {
          if (!pointerActive || e.pointerId !== pointerId) return;
          const wasDrag = gestureAxis === 'x';
          const dx = e.clientX - startX;
          pointerActive = false;
          pointerId = null;
          gestureAxis = null;
          viewport.classList.remove('is-dragging');
          if (viewport.releasePointerCapture) {
            try { viewport.releasePointerCapture(e.pointerId); } catch (_) {}
          }
          if (!wasDrag) return;
          if (track.classList.contains('is-instant')) {
            void track.offsetWidth;
            track.classList.remove('is-instant');
          }
          if (mode === 'three-panel') {
            const threshold = Math.min(85, viewportW * 0.16);
            if (dx < -threshold || velocityX < -0.45) goToPanel(activePanel + 1, false);
            else if (dx > threshold || velocityX > 0.45) goToPanel(activePanel - 1, false);
            else goToPanel(activePanel, false);
          } else if (mode === 'panorama') {
            setTrackX(clamp(currentX + velocityX * 190, minX, maxX), false);
            updatePanUI();
          }
          clearTimeout(suppressTimer);
          suppressTimer = setTimeout(() => { suppressClick = false; }, 90);
        }

        viewport.addEventListener('pointerup', onPointerEnd);
        viewport.addEventListener('pointercancel', onPointerEnd);

        viewport.addEventListener('click', (e) => {
          if (suppressClick || e.target.closest('button, a')) return;
          if (mode === 'three-panel') {
            const card = e.target.closest('.welcome-split-card, .welcome-bg-panel');
            if (card) {
              const cardIdx = Number(card.dataset.panelIdx);
              if (Number.isFinite(cardIdx) && cardIdx !== activePanel) {
                goToPanel(cardIdx, false);
                return;
              }
            }
          }
          openCurrentLightbox(viewport);
        });

        viewport.addEventListener('keydown', (e) => {
          if (e.target !== viewport) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openCurrentLightbox(viewport);
          }
        });

        welcomePanApi = {
          recalc: () => recalcLayout(true),
          step: stepPan,
          canPan: () => isPanEnabled
        };
      }

      // =========================================================================
      // KHÓA MỘT CHIỀU WELCOME + HIỆU ỨNG NETFLIX (KHÔNG TIẾNG, KHÔNG CHỮ)
      // =========================================================================
      function dismissWelcomeHard() {
        isWelcomeLocked = false;
        isWelcomeDismissed = true;
        container.classList.remove('is-welcome-locked');
        if (introEl) introEl.classList.add('is-welcome-dismissed');
        container.scrollTop = 0;
      }

      function relockWelcome() {
        cancelGlide(true);
        isJumping = false;
        jumpTargetEl = null;
        stopNetflixIntro();
        isWelcomeDismissed = false;
        isWelcomeLocked = welcomeCfg.lockWelcomeScroll !== false;
        if (introEl) introEl.classList.remove('is-welcome-dismissed');
        container.classList.toggle('is-welcome-locked', isWelcomeLocked);
        container.scrollTop = 0;
        currentScreenIdx = 0;
        updateTimelineUI(null, false);
        resetFinaleSequence();

        screens.forEach((s) => {
          if (s === introEl) {
            ratios.set(s, 1);
            s.classList.add('is-active');
          } else {
            ratios.set(s, 0);
            s.classList.remove('is-active', 'is-synced-enter');
          }
        });
        morphGroups.forEach((g) => applyMorphProgress(g, 0));
        syncMorphGroupStates();

        if (window.JourneyBGM) window.JourneyBGM.pauseAllNodeMedia();
        requestAnimationFrame(() => {
          if (welcomePanApi) welcomePanApi.recalc();
          runScrollFx();
        });
      }

      function stopNetflixIntro() {
        netflixTimers.forEach((id) => clearTimeout(id));
        netflixTimers = [];
        netflixRafIds.forEach((id) => cancelAnimationFrame(id));
        netflixRafIds = [];
        isNetflixIntroPlaying = false;
        container.classList.remove('is-intro-transitioning');
        document.querySelectorAll('.is-netflix-reveal').forEach((el) => {
          el.classList.remove('is-netflix-reveal');
        });
        if (netflixOverlay) {
          netflixOverlay.classList.remove('is-running', 'is-zooming', 'is-spotlight', 'is-parting', 'is-slash', 'is-fading-out');
          netflixOverlay.querySelectorAll('.netflix-welcome-fade').forEach((n) => n.remove());
        }
        if (netflixStage) {
          netflixStage.querySelectorAll('.netflix-clone-pane').forEach((n) => n.remove());
        }
        if (netflixBeams) netflixBeams.innerHTML = '';
      }

      function playNetflixIntro(targetScreenEl) {
        if (!targetScreenEl) return;
        if (!netflixOverlay || !netflixStage || welcomeCfg.enableNetflixIntro === false || prefersReducedMotion()) {
          dismissWelcomeHard();
          activateScreen(targetScreenEl);
          runScrollFx();
          return;
        }

        stopNetflixIntro();
        isNetflixIntroPlaying = true;

        if (welcomeCfg.splitGapColor) {
          netflixOverlay.style.setProperty('--welcome-gutter', String(welcomeCfg.splitGapColor));
        }
        const firstStage = milestones[0] || {};
        const isDiagTarget =
          targetScreenEl.classList.contains('screen-diagonal-split') ||
          targetScreenEl.classList.contains('diag-morph-anchor');
        const slashTop = Number.isFinite(Number(firstStage.diagTopX)) ? clamp(Number(firstStage.diagTopX), 0, 100) : 58;
        const slashBot = Number.isFinite(Number(firstStage.diagBotX)) ? clamp(Number(firstStage.diagBotX), 0, 100) : 44;
        netflixOverlay.style.setProperty('--nfx-slash-top', `${slashTop}%`);
        netflixOverlay.style.setProperty('--nfx-slash-bot', `${slashBot}%`);

        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 720;
        const stripEl = document.querySelector('#welcomeBgTrack .welcome-split-strip');
        const stripRect = stripEl ? stripEl.getBoundingClientRect() : null;
        const sourcePanes = Array.from(document.querySelectorAll('#welcomeBgTrack .welcome-split-pane, #welcomeBgTrack .welcome-split-card, #welcomeBgTrack .welcome-bg-panel'));
        const clones = [];

        if (sourcePanes.length > 0) {
          const radius = stripEl ? Number(stripEl.dataset.radius) || 18 : 18;
          netflixOverlay.style.setProperty('--nfx-radius', `${radius}px`);

          sourcePanes.forEach((srcPane, idx) => {
            const rect = srcPane.getBoundingClientRect();
            if (rect.width < 2 || rect.height < 2) return;
            const img = srcPane.querySelector('img');
            if (!img) return;
            const imgRect = img.getBoundingClientRect();
            const offX = Number(srcPane.dataset.offX) || 0;
            const offY = Number(srcPane.dataset.offY) || 0;

            const restLeft = stripRect && srcPane.style.left ? stripRect.left + parseFloat(srcPane.style.left) : rect.left - offX;
            const restTop = stripRect && srcPane.style.top ? stripRect.top + parseFloat(srcPane.style.top) : rect.top - offY;
            const alignDx = restLeft - rect.left;
            const alignDy = restTop - rect.top;

            const clone = document.createElement('div');
            clone.className = 'netflix-clone-pane';
            clone.style.left = `${rect.left.toFixed(1)}px`;
            clone.style.top = `${rect.top.toFixed(1)}px`;
            clone.style.width = `${rect.width.toFixed(1)}px`;
            clone.style.height = `${rect.height.toFixed(1)}px`;
            clone.style.zIndex = '2';

            const cImg = document.createElement('img');
            cImg.src = img.currentSrc || img.src;
            cImg.alt = '';
            cImg.style.left = `${(imgRect.left - rect.left).toFixed(1)}px`;
            cImg.style.top = `${(imgRect.top - rect.top).toFixed(1)}px`;
            cImg.style.width = `${imgRect.width.toFixed(1)}px`;
            cImg.style.height = `${imgRect.height.toFixed(1)}px`;

            clone.appendChild(cImg);
            netflixStage.appendChild(clone);
            clones.push({
              el: clone,
              idx,
              restLeft,
              restRight: restLeft + rect.width,
              width: rect.width,
              alignDx,
              alignDy
            });
          });

          if (netflixBeams && clones.length > 1) {
            const beamsHtml = [];
            for (let i = 0; i < clones.length - 1; i++) {
              const gapLeft = clones[i].restRight;
              const gapRight = clones[i + 1].restLeft;
              const gapW = Math.max(4, gapRight - gapLeft);
              beamsHtml.push(`<div class="netflix-beam" style="left:${gapLeft.toFixed(1)}px;width:${gapW.toFixed(1)}px;"></div>`);
            }
            netflixBeams.innerHTML = beamsHtml.join('');
          }
        }

        const origScrim = introEl ? introEl.querySelector('.welcome-scrim') : null;
        const origContent = introEl ? introEl.querySelector('.welcome-content') : null;
        if (origScrim || origContent) {
          const fadeWrap = document.createElement('div');
          fadeWrap.className = 'netflix-welcome-fade';
          fadeWrap.setAttribute('aria-hidden', 'true');
          if (origScrim) {
            const scrimClone = origScrim.cloneNode(true);
            scrimClone.removeAttribute('id');
            scrimClone.style.zIndex = '1';
            fadeWrap.appendChild(scrimClone);
          }
          if (origContent) {
            const contentClone = origContent.cloneNode(true);
            contentClone.removeAttribute('id');
            contentClone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
            fadeWrap.appendChild(contentClone);
          }
          netflixOverlay.appendChild(fadeWrap);
        }

        netflixOverlay.classList.add('is-running');
        void netflixOverlay.offsetWidth;

        container.classList.add('is-intro-transitioning');
        dismissWelcomeHard();

        const morphGroupId = targetScreenEl.dataset.morphGroup;
        if (morphGroupId !== undefined) {
          document.querySelectorAll(`.diag-morph-anchor[data-morph-group="${morphGroupId}"]`).forEach((a) => {
            a.classList.remove('is-active');
          });
        }
        targetScreenEl.classList.remove('is-active');
        targetScreenEl.classList.add('is-synced-enter');
        if (isDiagTarget) targetScreenEl.classList.add('is-netflix-reveal');
        syncMorphGroupStates();
        container.classList.add('is-gliding');
        container.scrollTop = 0;
        runScrollFx();

        const raf1 = requestAnimationFrame(() => {
          const raf2 = requestAnimationFrame(() => {
            if (!isNetflixIntroPlaying) return;
            clones.forEach((c) => {
              c.el.style.transform = `translate3d(${c.alignDx.toFixed(1)}px, ${c.alignDy.toFixed(1)}px, 0)`;
            });
            netflixOverlay.classList.add('is-zooming');
          });
          netflixRafIds.push(raf2);
        });
        netflixRafIds.push(raf1);

        netflixTimers.push(setTimeout(() => {
          netflixOverlay.classList.add('is-spotlight');
        }, 320));

        netflixTimers.push(setTimeout(() => {
          netflixOverlay.classList.add('is-parting');
          const mid = (clones.length - 1) / 2;
          clones.forEach((c) => {
            const rel = c.idx - mid;
            const spreadX = rel === 0 ? 0 : Math.sign(rel) * (vw * 0.16 + Math.abs(rel) * vw * 0.11);
            const spreadY = (c.idx % 2 === 0 ? -1 : 1) * (vh * 0.92);
            const delayMs = Math.abs(rel) * 45;
            c.el.style.transitionDelay = `${delayMs}ms, ${delayMs + 120}ms, ${delayMs}ms`;
            c.el.style.transform = `translate3d(${(c.alignDx + spreadX).toFixed(1)}px, ${(c.alignDy + spreadY).toFixed(1)}px, 0) scale(1.04)`;
          });
        }, 760));

        netflixTimers.push(setTimeout(() => {
          if (isDiagTarget) netflixOverlay.classList.add('is-slash');
          targetScreenEl.classList.add('is-active');
          syncMorphGroupStates();
        }, 800));

        netflixTimers.push(setTimeout(() => {
          netflixOverlay.classList.add('is-fading-out');
        }, 1280));

        netflixTimers.push(setTimeout(() => {
          stopNetflixIntro();
          container.classList.remove('is-gliding');
          targetScreenEl.classList.remove('is-synced-enter');
          activateScreen(targetScreenEl);
          syncMorphGroupStates();
          if (isWelcomeDismissed) container.scrollTop = 0;
          runScrollFx();
        }, 1720));
      }

      // =========================================================================
      // SÂN KHẤU MORPH LIÊN TỤC CHẶNG 01 → CHẶNG 02 (HỖ TRỢ ẢNH + STICKER)
      // =========================================================================
      function syncMorphGroupStates() {
        morphGroups.forEach((g) => {
          if (!g.stageEl) return;
          const hasActive = g.anchors.some((a) => a.classList.contains('is-active'));
          const hasSyncedEnter = !hasActive && g.anchors.some((a) => a.classList.contains('is-synced-enter'));
          const hasNetflixReveal = g.anchors.some((a) => a.classList.contains('is-netflix-reveal'));
          g.stageEl.classList.toggle('is-active', hasActive);
          g.stageEl.classList.toggle('is-synced-enter', hasSyncedEnter);
          g.stageEl.classList.toggle('is-netflix-reveal', hasNetflixReveal);
        });
      }

      function toggleMorphSlotA11y(el, isVisible) {
        if (!el) return;
        el.style.pointerEvents = isVisible ? 'auto' : 'none';
        el.setAttribute('aria-hidden', String(!isVisible));
        if (isVisible) el.removeAttribute('inert');
        else el.setAttribute('inert', '');
      }

      function applyMorphProgress(g, rawT) {
        if (!g || !g.stageEl || !g.m0 || !g.m1) return;
        const clamped = clamp(rawT, 0, 1);
        const rounded = Math.round(clamped * 1000) / 1000;
        if (g.lastT === rounded) return;
        g.lastT = rounded;

        const eased = clamped * clamped * (3 - 2 * clamped);
        const inv = 1 - eased;
        const m0 = g.m0;
        const m1 = g.m1;
        const el = g.stageEl;

        const w0Top = Number.isFinite(Number(m0.diagTopX)) ? clamp(Number(m0.diagTopX), 0, 100) : 58;
        const w0Bot = Number.isFinite(Number(m0.diagBotX)) ? clamp(Number(m0.diagBotX), 0, 100) : 44;
        const w1Top = Number.isFinite(Number(m1.diagTopX)) ? clamp(Number(m1.diagTopX), 0, 100) : 48;
        const w1Bot = Number.isFinite(Number(m1.diagBotX)) ? clamp(Number(m1.diagBotX), 0, 100) : 60;

        const sxTop = w0Top + (w1Top - w0Top) * eased;
        const sxBot = w0Bot + (w1Bot - w0Bot) * eased;

        const syLeft = 64 - eased * 12;
        const syRight = 56 + eased * 12;

        const c0s = Number(m0.characterScale) > 0 ? Number(m0.characterScale) : 1;
        const c1s = Number(m1.characterScale) > 0 ? Number(m1.characterScale) : 1.28;
        const cScale = c0s + (c1s - c0s) * eased;
        const cX = lerpCssUnit(m0.characterOffsetX, m1.characterOffsetX, eased, 'px');
        const cY = lerpCssUnit(m0.characterOffsetY, m1.characterOffsetY, eased, '%');

        const c1xObj = parseCssValue(m1.characterOffsetX, 0, 'px');
        const cMobX = `calc(50% + ${(c1xObj.num * 0.45 * eased).toFixed(1)}${c1xObj.unit})`;
        const cMobY = lerpCssUnit('0px', m1.characterOffsetY, eased * 0.5, '%');
        const cMobS = 1 + (Math.min(c1s, 1.16) - 1) * eased;

        const b0s = Number(m0.diagBackScale) > 0 ? Number(m0.diagBackScale) : 1.06;
        const b1s = Number(m1.diagBackScale) > 0 ? Number(m1.diagBackScale) : 1.22;
        const b0op = Number.isFinite(Number(m0.diagBackOpacity)) ? clamp(Number(m0.diagBackOpacity), 0, 1) : 0.2;
        const b1op = Number.isFinite(Number(m1.diagBackOpacity)) ? clamp(Number(m1.diagBackOpacity), 0, 1) : 0.26;
        const b0hue = Number.isFinite(Number(m0.diagBackHue)) ? Number(m0.diagBackHue) : 0;
        const b1hue = Number.isFinite(Number(m1.diagBackHue)) ? Number(m1.diagBackHue) : -26;

        setCssVarIfChanged(el, '--t', eased.toFixed(3));
        setCssVarIfChanged(el, '--t-inv', inv.toFixed(3));
        setCssVarIfChanged(el, '--sx-top', `${sxTop.toFixed(2)}%`);
        setCssVarIfChanged(el, '--sx-bot', `${sxBot.toFixed(2)}%`);
        setCssVarIfChanged(el, '--sy-left', `${syLeft.toFixed(2)}%`);
        setCssVarIfChanged(el, '--sy-right', `${syRight.toFixed(2)}%`);

        setCssVarIfChanged(el, '--c-x', cX);
        setCssVarIfChanged(el, '--c-y', cY);
        setCssVarIfChanged(el, '--c-s', cScale.toFixed(3));
        setCssVarIfChanged(el, '--c-mob-x', cMobX);
        setCssVarIfChanged(el, '--c-mob-y', cMobY);
        setCssVarIfChanged(el, '--c-mob-s', cMobS.toFixed(3));

        setCssVarIfChanged(el, '--b-x', lerpCssUnit(m0.diagBackOffsetX, m1.diagBackOffsetX, eased, '%'));
        setCssVarIfChanged(el, '--b-y', lerpCssUnit(m0.diagBackOffsetY, m1.diagBackOffsetY, eased, '%'));
        setCssVarIfChanged(el, '--b-s', (b0s + (b1s - b0s) * eased).toFixed(3));
        setCssVarIfChanged(el, '--b-op', (b0op + (b1op - b0op) * eased).toFixed(3));
        setCssVarIfChanged(el, '--b0-fade', (b0op * inv).toFixed(3));
        setCssVarIfChanged(el, '--b1-fade', (b1op * eased).toFixed(3));
        setCssVarIfChanged(el, '--b-hue', `${(b0hue + (b1hue - b0hue) * eased).toFixed(1)}deg`);
        setCssVarIfChanged(el, '--b-blur', `${(1.5 + eased * 1.1).toFixed(2)}px`);
        setCssVarIfChanged(el, '--b-sat', (1.15 + eased * 0.22).toFixed(2));

        setCssVarIfChanged(el, '--s-x', lerpCssUnit(m0.diagStoryOffsetX, m1.diagStoryOffsetX, eased, 'px'));
        setCssVarIfChanged(el, '--s-y', lerpCssUnit(m0.diagStoryOffsetY, m1.diagStoryOffsetY, eased, 'px'));

        setCssVarIfChanged(el, '--aura-x', `${(-8 * eased).toFixed(2)}%`);
        setCssVarIfChanged(el, '--aura-y', `${(14 * eased).toFixed(2)}%`);
        setCssVarIfChanged(el, '--aura-s', (0.92 + 0.22 * eased).toFixed(3));

        // Tách nhịp ẩn/hiện 2 đoạn chữ + ảnh/sticker để không bao giờ chồng đè
        const p0Op = clamp(1 - clamped / 0.42, 0, 1);
        const p0Y = -(1 - p0Op) * 26;
        const p1Op = clamp((clamped - 0.56) / 0.42, 0, 1);
        const p1Y = (1 - p1Op) * 26;
        const p0PeekY = (1 - p0Op) * 54;
        const p1PeekY = (1 - p1Op) * 54;

        setCssVarIfChanged(el, '--p0-op', p0Op.toFixed(3));
        setCssVarIfChanged(el, '--p0-y', `${p0Y.toFixed(1)}px`);
        setCssVarIfChanged(el, '--p0-peek-y', `${p0PeekY.toFixed(1)}px`);
        setCssVarIfChanged(el, '--p1-op', p1Op.toFixed(3));
        setCssVarIfChanged(el, '--p1-y', `${p1Y.toFixed(1)}px`);
        setCssVarIfChanged(el, '--p1-peek-y', `${p1PeekY.toFixed(1)}px`);

        const showSecond = clamped >= 0.5;
        toggleMorphSlotA11y(g.panel0, !showSecond);
        toggleMorphSlotA11y(g.panel1, showSecond);
        if (g.stageStickers0) {
          g.stageStickers0.setAttribute('aria-hidden', String(showSecond));
          if (showSecond) g.stageStickers0.setAttribute('inert', '');
          else g.stageStickers0.removeAttribute('inert');
        }
        if (g.stageStickers1) {
          g.stageStickers1.setAttribute('aria-hidden', String(!showSecond));
          if (showSecond) g.stageStickers1.removeAttribute('inert');
          else g.stageStickers1.setAttribute('inert', '');
        }
      }

      function buildDiagPanelInner(m, stageIdx, slotNum) {
        const hasMedia = hasDiagMediaBlock(m);
        const cls = `diag-story-panel diag-story-panel-${slotNum}${hasMedia ? ' has-diag-media' : ''}`;
        const ariaHidden = slotNum === 1 ? ' aria-hidden="true" inert' : ' aria-hidden="false"';
        return `
          <div class="${cls}"${ariaHidden}>
            <span class="diag-stage-label">${escapeHtml(m.label)}</span>
            <h2 class="diag-title">${escapeHtml(m.title)}</h2>
            <p class="diag-desc">${escapeHtml(m.description)}</p>
            ${m.quote ? `<p class="diag-quote">${escapeHtml(m.quote)}</p>` : ''}
            ${renderOptionalAudio(m, true)}
            ${renderDiagMediaHtml(m, stageIdx)}
          </div>
        `;
      }

      function renderDiagonalMorphGroup(m0, idx0, m1, idx1, groupIdx) {
        const bgVars = [];
        if (m0.diagBg) bgVars.push(`--diag-bg-0:${String(m0.diagBg)}`);
        if (m1.diagBg) bgVars.push(`--diag-bg-1:${String(m1.diagBg)}`);
        if (m0.diagWedgeBg) bgVars.push(`--diag-wedge-0:${String(m0.diagWedgeBg)}`);
        if (m1.diagWedgeBg) bgVars.push(`--diag-wedge-1:${String(m1.diagWedgeBg)}`);
        const styleAttr = bgVars.length ? ` style="${escapeHtml(bgVars.join(';'))}"` : '';

        const sameChar = String(m0.characterImage || '') === String(m1.characterImage || '');
        const backImgsHtml = sameChar
          ? `<img class="diag-morph-back" src="${escapeHtml(m0.characterImage)}" alt="" aria-hidden="true" loading="eager" decoding="async" />`
          : `<img class="diag-morph-back is-pair-0" src="${escapeHtml(m0.characterImage)}" alt="" aria-hidden="true" loading="eager" decoding="async" />
             <img class="diag-morph-back is-pair-1" src="${escapeHtml(m1.characterImage)}" alt="" aria-hidden="true" loading="eager" decoding="async" />`;
        const frontImgsHtml = sameChar
          ? `<img class="diag-morph-front" src="${escapeHtml(m0.characterImage)}" alt="${escapeHtml(m0.title)}" loading="eager" decoding="async" />`
          : `<img class="diag-morph-front is-pair-0" src="${escapeHtml(m0.characterImage)}" alt="${escapeHtml(m0.title)}" loading="eager" decoding="async" />
             <img class="diag-morph-front is-pair-1" src="${escapeHtml(m1.characterImage)}" alt="${escapeHtml(m1.title)}" loading="eager" decoding="async" />`;

        // Panel nào có ảnh chính/sticker sẽ được tách ra hộp neo từ trên xuống dưới timeline
        // để KHÔNG làm lệch vị trí căn giữa dọc của Chặng 01!
        const m0HasMedia = hasDiagMediaBlock(m0);
        const m1HasMedia = hasDiagMediaBlock(m1);

        const centeredPanels = [];
        const topPanels = [];
        if (m0HasMedia) {
          topPanels.push(`
            <div class="diag-story-box-top diag-story-box-slot-0">
              <div class="diag-story-box-top-entry">
                <div class="diag-story-box-top-pos">${buildDiagPanelInner(m0, idx0, 0)}</div>
              </div>
            </div>
          `);
        } else {
          centeredPanels.push(buildDiagPanelInner(m0, idx0, 0));
        }
        if (m1HasMedia) {
          topPanels.push(`
            <div class="diag-story-box-top diag-story-box-slot-1">
              <div class="diag-story-box-top-entry">
                <div class="diag-story-box-top-pos">${buildDiagPanelInner(m1, idx1, 1)}</div>
              </div>
            </div>
          `);
        } else {
          centeredPanels.push(buildDiagPanelInner(m1, idx1, 1));
        }

        const centeredBoxHtml = centeredPanels.length
          ? `
            <div class="diag-story-box diag-morph-story-box">
              <div class="diag-morph-story-entry">
                <div class="diag-morph-story-pos">${centeredPanels.join('')}</div>
              </div>
            </div>
          `
          : '';

        const stageStickers0Html = renderDiagStageStickersHtml(m0, idx0, 'is-slot-0', true);
        const stageStickers1Html = renderDiagStageStickersHtml(m1, idx1, 'is-slot-1', true);

        return `
          <div class="diag-morph-group" data-morph-group="${groupIdx}" data-stage-a="${idx0}" data-stage-b="${idx1}">
            <section id="node-${escapeHtml(m0.id)}" class="journey-screen diag-morph-anchor" data-screen-type="milestone" data-stage-idx="${idx0}" data-hero-mode="true" data-morph-group="${groupIdx}"></section>
            <section id="node-${escapeHtml(m1.id)}" class="journey-screen diag-morph-anchor" data-screen-type="milestone" data-stage-idx="${idx1}" data-hero-mode="true" data-morph-group="${groupIdx}"></section>
            <div class="diag-morph-sticky-layer">
              <div class="diag-morph-stage" data-morph-stage="${groupIdx}"${styleAttr}>
                <div class="diag-morph-bg diag-morph-bg-0" aria-hidden="true"></div>
                <div class="diag-morph-bg diag-morph-bg-1" aria-hidden="true"></div>
                <div class="diag-morph-aura" aria-hidden="true">
                  <div class="diag-morph-aura-0"></div>
                  <div class="diag-morph-aura-1"></div>
                </div>
                <div class="diag-morph-back-wrap" aria-hidden="true">
                  ${backImgsHtml}
                </div>
                <div class="diag-morph-wedge" aria-hidden="true">
                  <div class="diag-wedge-fill-0"></div>
                  <div class="diag-wedge-fill-1"></div>
                </div>
                <div class="diag-morph-slash-glow" aria-hidden="true">
                  <div class="diag-slash-glow-0"></div>
                  <div class="diag-slash-glow-1"></div>
                </div>
                <div class="diag-morph-slash" aria-hidden="true"></div>
                <div class="diag-morph-front-wrap">
                  ${frontImgsHtml}
                </div>
                ${stageStickers0Html}
                ${stageStickers1Html}
                ${centeredBoxHtml}
                ${topPanels.join('')}
              </div>
            </div>
          </div>
        `;
      }

      // =========================================================================
      // FINALE 3 GIAI ĐOẠN (CẢM ƠN → CREDIT TXT → 2 NÚT + ẢNH NỀN)
      // =========================================================================
      function setupFinaleBackground() {
        if (!finaleSection) return;
        const overlayOp = Number.isFinite(Number(finaleCfg.backgroundOverlayOpacity))
          ? clamp(Number(finaleCfg.backgroundOverlayOpacity), 0, 0.85)
          : 0.36;
        if (finaleBgOverlay) finaleBgOverlay.style.setProperty('--finale-bg-overlay', String(overlayOp));

        const rawBg = String(finaleCfg.backgroundImage || '').trim();
        if (!rawBg || !finaleBgImg) {
          finaleSection.classList.remove('has-end-bg');
          return;
        }
        finaleBgImg.onload = () => finaleSection.classList.add('has-end-bg');
        finaleBgImg.onerror = () => finaleSection.classList.remove('has-end-bg');
        setSafeUrl(finaleBgImg, rawBg);
      }

      function renderFinaleButtons() {
        if (!finaleButtonsGroup) return;
        const fin = content.finale || {};
        const btns = Array.isArray(fin.buttons) ? fin.buttons.slice(0, 2) : [];
        const fallbackBtns = [
          { label: 'Quay lại từ đầu ↑', style: 'primary', action: 'replay' },
          { label: 'Xem lại credit ♪', style: 'secondary', action: 'replayCredits' }
        ];
        const list = btns.length ? btns : fallbackBtns;

        finaleButtonsGroup.innerHTML = list
          .map((b, i) => {
            const cls = b.style === 'secondary' ? 'btn-secondary-pill' : 'btn-primary-pill';
            const label = escapeHtml(b.label || `Nút ${i + 1}`);
            if (b.href && !/^javascript:/i.test(String(b.href).trim())) {
              return `<a class="${cls}" href="${escapeHtml(b.href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
            }
            return `<button type="button" class="${cls}" data-finale-action="${escapeHtml(b.action || 'replay')}">${label}</button>`;
          })
          .join('');
      }

      function parseCreditsText(raw) {
        let align = ['left', 'center', 'right'].includes(finaleCfg.creditsAlign) ? finaleCfg.creditsAlign : 'center';
        const lines = String(raw || '').replace(/\r\n/g, '\n').split('\n');
        const html = [];

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) {
            html.push('<div class="credit-spacer"></div>');
            continue;
          }
          if (line.startsWith('#')) continue;

          const alignMatch = line.match(/^\[ALIGN:\s*(left|center|right)\]$/i);
          if (alignMatch) {
            align = alignMatch[1].toLowerCase();
            continue;
          }
          if (/^-{3,}$/.test(line)) {
            html.push('<hr class="credit-divider" />');
            continue;
          }
          const titleMatch = line.match(/^===\s*(.+?)\s*===$/);
          if (titleMatch) {
            html.push(`<h3 class="credit-title">${escapeHtml(titleMatch[1])}</h3>`);
            continue;
          }
          const secMatch = line.match(/^\[([^\]]+)\]$/);
          if (secMatch) {
            html.push(`<div class="credit-section">${escapeHtml(secMatch[1])}</div>`);
            continue;
          }
          if (line.startsWith('>')) {
            html.push(`<p class="credit-quote">${escapeHtml(line.slice(1).trim())}</p>`);
            continue;
          }
          if (line.includes('|')) {
            const parts = line.split('|');
            const role = parts.shift().trim();
            const name = parts.join('|').trim();
            html.push(`<div class="credit-pair"><span class="credit-role">${escapeHtml(role)}</span><span class="credit-name">${escapeHtml(name)}</span></div>`);
            continue;
          }
          html.push(`<p class="credit-line">${escapeHtml(line)}</p>`);
        }

        return { align, html: html.join('') };
      }

      async function loadCreditsText() {
        if (creditsLoaded) return creditsTextCache;
        creditsLoaded = true;
        const filePath = String(finaleCfg.creditsFile || './credits.txt').trim();

        if (filePath && window.location.protocol !== 'file:') {
          try {
            const res = await fetch(filePath, { cache: 'no-store' });
            const contentType = (res.headers.get('content-type') || '').toLowerCase();
            if (res.ok && !contentType.includes('text/html')) {
              const fetchedText = await res.text();
              if (!/^\s*<!doctype\s+html/i.test(fetchedText) && !/^\s*<html[\s>]/i.test(fetchedText)) {
                creditsTextCache = fetchedText;
                return creditsTextCache;
              }
            }
          } catch (_err) {
            // Rơi về #story-credits khi chạy preview 1 file
          }
        }
        const inlineEl = document.getElementById('story-credits');
        creditsTextCache = inlineEl ? inlineEl.textContent || '' : '';
        return creditsTextCache;
      }

      function stopCreditsLoop() {
        creditsRunId++;
        if (creditsRafId !== null) {
          cancelAnimationFrame(creditsRafId);
          creditsRafId = null;
        }
        creditsFastForward = false;
        creditsLastTs = 0;
      }

      async function startCreditsRoll() {
        const runId = ++creditsRunId;
        if (!finaleCreditsTrack || !finaleCreditsViewport) {
          showFinaleStage('end');
          return;
        }
        const raw = await loadCreditsText();
        if (finaleStage !== 'credits' || runId !== creditsRunId) return;
        const parsed = parseCreditsText(raw);
        finaleCreditsTrack.className = `finale-credits-track align-${parsed.align}`;
        finaleCreditsTrack.innerHTML = parsed.html;

        const vpH = finaleCreditsViewport.clientHeight || window.innerHeight || 720;
        const trackH = finaleCreditsTrack.scrollHeight || 480;
        creditsOffsetY = vpH * 0.92;
        creditsMinY = -(trackH + 40);
        const durSec = Math.max(8, Number(finaleCfg.creditsDurationSec) || 22);
        creditsSpeedPx = (creditsOffsetY - creditsMinY) / durSec;
        finaleCreditsTrack.style.transform = `translate3d(0, ${creditsOffsetY.toFixed(1)}px, 0)`;

        stopCreditsLoop();
        const tick = (ts) => {
          if (finaleStage !== 'credits') return;
          if (!creditsLastTs) creditsLastTs = ts;
          const dt = Math.min(0.08, (ts - creditsLastTs) / 1000);
          creditsLastTs = ts;
          const rate = creditsFastForward ? Math.max(1.5, Number(finaleCfg.fastForwardRate) || 3) : 1;
          creditsOffsetY -= creditsSpeedPx * rate * dt;
          finaleCreditsTrack.style.transform = `translate3d(0, ${creditsOffsetY.toFixed(1)}px, 0)`;

          if (creditsOffsetY <= creditsMinY) {
            stopCreditsLoop();
            showFinaleStage('end');
            return;
          }
          creditsRafId = requestAnimationFrame(tick);
        };
        creditsRafId = requestAnimationFrame(tick);
      }

      function showFinaleStage(nextStage) {
        if (!finaleSection) return;
        clearTimeout(finaleIntroTimer);
        if (finaleIntroRaf !== null) {
          cancelAnimationFrame(finaleIntroRaf);
          finaleIntroRaf = null;
        }
        stopCreditsLoop();

        finaleStage = nextStage;
        finaleSection.classList.remove('stage-intro', 'stage-credits', 'stage-end');
        if (nextStage === 'intro') {
          finaleSection.classList.add('stage-intro');
          const dur = clamp(Number(finaleCfg.introDurationMs) || 3600, 1800, 7000);
          const start = performance.now();
          if (finaleIntroProgressFill) finaleIntroProgressFill.style.transform = 'scaleX(0)';
          const prog = (now) => {
            if (finaleStage !== 'intro') return;
            const p = clamp((now - start) / dur, 0, 1);
            if (finaleIntroProgressFill) finaleIntroProgressFill.style.transform = `scaleX(${p.toFixed(3)})`;
            if (p < 1) finaleIntroRaf = requestAnimationFrame(prog);
          };
          finaleIntroRaf = requestAnimationFrame(prog);
          finaleIntroTimer = setTimeout(() => {
            if (finaleStage === 'intro') showFinaleStage('credits');
          }, dur);
        } else if (nextStage === 'credits') {
          finaleSection.classList.add('stage-credits');
          startCreditsRoll();
        } else if (nextStage === 'end') {
          finaleSection.classList.add('stage-end');
        }
      }

      function startFinaleSequence() {
        if (finaleStage === 'idle') showFinaleStage('intro');
      }

      function resetFinaleSequence() {
        clearTimeout(finaleIntroTimer);
        if (finaleIntroRaf !== null) {
          cancelAnimationFrame(finaleIntroRaf);
          finaleIntroRaf = null;
        }
        stopCreditsLoop();
        finaleStage = 'idle';
        if (finaleSection) finaleSection.classList.remove('stage-intro', 'stage-credits', 'stage-end');
        if (finaleIntroProgressFill) finaleIntroProgressFill.style.transform = 'scaleX(0)';
      }

      // =========================================================================
      // LIGHTBOX & ẢNH DỰ PHÒNG
      // =========================================================================
      function attachImageFallbacks() {
        if (!window.JOURNEY_FALLBACK_IMG) return;
        container.querySelectorAll('img').forEach((img) => {
          if (img === finaleBgImg || img.dataset.welcomeManaged === '1' || img.dataset.fallbackBound === '1') return;
          img.dataset.fallbackBound = '1';
          img.addEventListener('error', () => {
            if (img.dataset.fallbackApplied === '1') return;
            img.dataset.fallbackApplied = '1';
            img.src = window.JOURNEY_FALLBACK_IMG;
          });
        });
      }

      function getPhotosForStage(stageIdx) {
        const m = milestones[stageIdx];
        if (!m || !Array.isArray(m.photos)) return [];
        return m.photos
          .filter((item) => item && item.src && item.type !== 'video' && !/\.(mp4|webm|ogg)(\?.*)?$/i.test(String(item.src)))
          .map((item) => ({ src: item.src, caption: item.caption || m.title || '' }));
      }

      function renderLightboxSlide() {
        const item = activeLightboxItems[activeLightboxIdx];
        if (!item) return;
        const hasMany = activeLightboxItems.length > 1;
        lightboxPrev.classList.toggle('is-hidden', !hasMany);
        lightboxNext.classList.toggle('is-hidden', !hasMany);
        lightboxCounter.classList.toggle('is-hidden', !hasMany);
        if (hasMany) lightboxCounter.textContent = `${activeLightboxIdx + 1} / ${activeLightboxItems.length}`;
        lightboxCaption.textContent = item.caption || '';
        lightboxImg.alt = item.caption || 'Xem phóng to';
        const targetSrc = item.src || window.JOURNEY_FALLBACK_IMG;
        if (lightboxImg.getAttribute('src') === targetSrc && lightboxImg.complete) {
          lightboxImg.style.opacity = '1';
          return;
        }
        lightboxImg.style.opacity = '0.35';
        lightboxImg.src = targetSrc;
        if (lightboxImg.complete && lightboxImg.naturalWidth > 0) lightboxImg.style.opacity = '1';
      }

      function stepLightbox(delta) {
        if (activeLightboxItems.length <= 1) return;
        activeLightboxIdx = (activeLightboxIdx + delta + activeLightboxItems.length) % activeLightboxItems.length;
        renderLightboxSlide();
      }

      function closeLightbox() {
        if (!lightboxModal.classList.contains('is-open')) return;
        lightboxModal.classList.remove('is-open');
        lightboxModal.setAttribute('aria-hidden', 'true');
        const token = ++lightboxClearToken;
        setTimeout(() => {
          if (token === lightboxClearToken && !lightboxModal.classList.contains('is-open')) {
            lightboxImg.removeAttribute('src');
            lightboxImg.style.opacity = '1';
          }
        }, 300);
        if (lightboxTriggerEl && typeof lightboxTriggerEl.focus === 'function') {
          lightboxTriggerEl.focus({ preventScroll: true });
        }
        lightboxTriggerEl = null;
      }

      function openLightboxWithItems(items, startIdx, triggerEl) {
        if (!Array.isArray(items) || !items.length) return;
        lightboxClearToken++;
        activeLightboxItems = items;
        activeLightboxIdx = clamp(startIdx, 0, items.length - 1);
        lightboxTriggerEl = triggerEl || null;
        renderLightboxSlide();
        lightboxModal.classList.add('is-open');
        lightboxModal.setAttribute('aria-hidden', 'false');
        lightboxClose.focus({ preventScroll: true });
      }

      // =========================================================================
      // RENDER TIMELINE & 9 CHẶNG
      // =========================================================================
      function renderOptionalAudio(m, isHero) {
        if (!m.audio) return '';
        if (isHero) {
          return `<div class="hero-audio-wrap"><audio class="hero-media-audio" controls preload="metadata" src="${escapeHtml(m.audio)}"></audio></div>`;
        }
        const label = m.audioLabel ? `<span class="collage-audio-label">🎧 ${escapeHtml(m.audioLabel)}</span>` : '';
        return `<div class="collage-audio-card">${label}<audio class="collage-audio" controls preload="metadata" src="${escapeHtml(m.audio)}"></audio></div>`;
      }

      function renderOptionalVideoEmbed(m) {
        if (!m.video) return '';
        const posterAttr = m.videoPoster ? ` poster="${escapeHtml(m.videoPoster)}"` : '';
        return `<div class="collage-video-embed"><video controls playsinline preload="metadata"${posterAttr} src="${escapeHtml(m.video)}"></video></div>`;
      }

      function renderTopTimeline() {
        horizontalNodesEl.innerHTML = milestones
          .map((m, idx) => `
            <button type="button" class="h-node-btn" data-target-id="node-${escapeHtml(m.id)}" data-stage-idx="${idx}" aria-label="${escapeHtml(m.label)}: ${escapeHtml(m.title)}" title="${escapeHtml(m.label)}: ${escapeHtml(m.title)}">
              ${escapeHtml(m.stageNumber)}
            </button>
          `)
          .join('');
      }

      function renderMilestoneSection(m, idx) {
        const layout = m.layout || 'collage';
        const charStyle = buildCharStyleVars(m);
        const lbPrefix = (content.lightbox && content.lightbox.zoomAriaPrefix) || 'Phóng to ảnh: ';

        if (layout === 'diagonal-split') {
          const dVars = [];
          if (m.diagBg) dVars.push(`--diag-bg:${String(m.diagBg)}`);
          if (m.diagWedgeBg) dVars.push(`--diag-wedge-bg:${String(m.diagWedgeBg)}`);
          const sStyle = dVars.length ? ` style="${escapeHtml(dVars.join(';'))}"` : '';
          const hasMedia = hasDiagMediaBlock(m);
          return `
            <section id="node-${escapeHtml(m.id)}" class="journey-screen screen-diagonal-split${hasMedia ? ' has-diag-media' : ''}" data-screen-type="milestone" data-stage-idx="${idx}" data-hero-mode="true"${sStyle}>
              <img class="diag-char-back" src="${escapeHtml(m.characterImage)}" alt="" aria-hidden="true" loading="eager" decoding="async" />
              <div class="diag-pink-wedge" aria-hidden="true"></div>
              <div class="diag-slash-line" aria-hidden="true"></div>
              <img class="diag-char-front" src="${escapeHtml(m.characterImage)}" alt="${escapeHtml(m.title)}" loading="eager" decoding="async"${charStyle} />
              ${renderDiagStageStickersHtml(m, idx, 'is-solo', false)}
              <div class="diag-story-box">
                <div class="diag-story-inner">
                  <span class="diag-stage-label">${escapeHtml(m.label)}</span>
                  <h2 class="diag-title">${escapeHtml(m.title)}</h2>
                  <p class="diag-desc">${escapeHtml(m.description)}</p>
                  ${m.quote ? `<p class="diag-quote">${escapeHtml(m.quote)}</p>` : ''}
                  ${renderOptionalAudio(m, true)}
                  ${renderDiagMediaHtml(m, idx)}
                </div>
              </div>
            </section>
          `;
        }

        if (layout === 'hero-magazine') {
          return `
            <section id="node-${escapeHtml(m.id)}" class="journey-screen screen-hero-magazine" data-screen-type="milestone" data-stage-idx="${idx}" data-hero-mode="true">
              <img class="mag-bg-img" src="${escapeHtml(m.backgroundImage)}" alt="" aria-hidden="true" loading="lazy" decoding="async" />
              <div class="mag-giant-word" aria-hidden="true">${escapeHtml(m.giantWord || m.stageNumber)}</div>
              <img class="mag-subject-img" src="${escapeHtml(m.characterImage)}" alt="${escapeHtml(m.title)}" loading="lazy" decoding="async"${charStyle} />
              <div class="mag-bottom-caption">
                <h2>${escapeHtml(m.label)} — ${escapeHtml(m.title)}</h2>
                <p>${escapeHtml(m.description)}</p>
                ${m.quote ? `<p class="hero-quote-inline">${escapeHtml(m.quote)}</p>` : ''}
                ${renderOptionalAudio(m, true)}
              </div>
            </section>
          `;
        }

        if (layout === 'hero-cinema') {
          return `
            <section id="node-${escapeHtml(m.id)}" class="journey-screen screen-hero-cinema" data-screen-type="milestone" data-stage-idx="${idx}" data-hero-mode="true">
              <img class="cinema-parallax-layer" src="${escapeHtml(m.backgroundImage)}" alt="${escapeHtml(m.title)}" loading="lazy" decoding="async" />
              <div class="cinema-vignette" aria-hidden="true"></div>
              <div class="cinema-curtain-top" aria-hidden="true"></div>
              <div class="cinema-curtain-bottom" aria-hidden="true"></div>
              <div class="cinema-story-overlay">
                <span class="classic-hero-kicker">${escapeHtml(m.label)}</span>
                <h2>${escapeHtml(m.title)}</h2>
                <p>${escapeHtml(m.description)}</p>
                ${m.quote ? `<p class="hero-quote-inline">${escapeHtml(m.quote)}</p>` : ''}
                ${renderOptionalAudio(m, true)}
              </div>
            </section>
          `;
        }

        if (layout === 'hero') {
          return `
            <section id="node-${escapeHtml(m.id)}" class="journey-screen screen-hero-classic" data-screen-type="milestone" data-stage-idx="${idx}" data-hero-mode="true">
              <img class="classic-hero-img" src="${escapeHtml(m.backgroundImage)}" alt="${escapeHtml(m.title)}" loading="lazy" decoding="async" />
              <div class="classic-hero-gradient" aria-hidden="true"></div>
              <div class="classic-hero-text">
                <span class="classic-hero-kicker">${escapeHtml(m.label)}</span>
                <h2>${escapeHtml(m.title)}</h2>
                <p>${escapeHtml(m.description)}</p>
                ${m.quote ? `<p class="hero-quote-inline">${escapeHtml(m.quote)}</p>` : ''}
                ${renderOptionalAudio(m, true)}
              </div>
            </section>
          `;
        }

        const items = Array.isArray(m.photos) ? m.photos.filter((item) => item && item.src) : [];
        const animClass = m.animation || 'anim-zoom-pop';
        const countAttr = items.length >= 4 ? 'many' : String(items.length);
        const isReversed = m.reverse === true || m.mediaPosition === 'left';
        const layoutClass = items.length === 0
          ? 'collage-layout is-single-col'
          : `collage-layout${isReversed ? ' is-reversed' : ''}`;
        let photoOrder = 0;

        const mediaHtml = items
          .map((item) => {
            const isVideo = item.type === 'video' || /\.(mp4|webm|ogg)(\?.*)?$/i.test(String(item.src || ''));
            if (isVideo) {
              const posterAttr = item.poster ? ` poster="${escapeHtml(item.poster)}"` : '';
              return `<div class="collage-media-item"><video controls playsinline preload="metadata"${posterAttr} src="${escapeHtml(item.src)}" aria-label="${escapeHtml(item.caption || m.title)}"></video></div>`;
            }
            const pIdx = photoOrder++;
            const caption = item.caption || m.title;
            return `
              <button type="button" class="collage-media-item collage-photo-item" data-stage-idx="${idx}" data-photo-idx="${pIdx}" aria-label="${escapeHtml(lbPrefix + caption)}">
                <img src="${escapeHtml(item.src)}" alt="${escapeHtml(caption)}" loading="lazy" decoding="async" />
                <span class="photo-hover-caption">${escapeHtml(caption)}</span>
              </button>
            `;
          })
          .join('');

        return `
          <section id="node-${escapeHtml(m.id)}" class="journey-screen screen-collage ${escapeHtml(animClass)}" data-screen-type="milestone" data-stage-idx="${idx}" data-hero-mode="false">
            <div class="${layoutClass}">
              <div class="collage-text-col">
                <span class="collage-kicker">${escapeHtml(m.label)}</span>
                <h2 class="collage-title">${escapeHtml(m.title)}</h2>
                <p class="collage-desc">${escapeHtml(m.description)}</p>
                ${m.quote ? `<p class="collage-quote">${escapeHtml(m.quote)}</p>` : ''}
                ${renderOptionalAudio(m, false)}
                ${renderOptionalVideoEmbed(m)}
              </div>
              <div class="collage-gallery" data-count="${countAttr}">${mediaHtml}</div>
            </div>
          </section>
        `;
      }

      function renderAll() {
        applyContentTexts();
        setupWelcomeHero();
        renderTopTimeline();

        const chunks = [];
        let morphCount = 0;
        for (let i = 0; i < milestones.length; i++) {
          const cur = milestones[i];
          const next = milestones[i + 1];
          if (cur && next && cur.layout === 'diagonal-split' && next.layout === 'diagonal-split' && cur.morphWithNext !== false) {
            chunks.push(renderDiagonalMorphGroup(cur, i, next, i + 1, morphCount++));
            i++;
          } else {
            chunks.push(renderMilestoneSection(cur, i));
          }
        }

        dynamicMount.innerHTML = chunks.join('');
        screens = Array.from(container.querySelectorAll('.journey-screen'));
        milestoneEls = Array.from(dynamicMount.querySelectorAll('.journey-screen'));
        morphGroups = Array.from(dynamicMount.querySelectorAll('.diag-morph-group')).map((groupEl) => {
          const idxA = Number(groupEl.dataset.stageA);
          const idxB = Number(groupEl.dataset.stageB);
          return {
            groupEl,
            stageEl: groupEl.querySelector('.diag-morph-stage'),
            anchors: Array.from(groupEl.querySelectorAll('.diag-morph-anchor')),
            panel0: groupEl.querySelector('.diag-story-panel-0'),
            panel1: groupEl.querySelector('.diag-story-panel-1'),
            stageStickers0: groupEl.querySelector('.diag-stage-stickers.is-slot-0'),
            stageStickers1: groupEl.querySelector('.diag-stage-stickers.is-slot-1'),
            m0: milestones[idxA] || null,
            m1: milestones[idxB] || null,
            lastT: -1
          };
        });
        morphGroups.forEach((g) => applyMorphProgress(g, 0));
        measureNodeCenters();
        attachImageFallbacks();
      }

      // =========================================================================
      // SCROLL FX, TIMELINE & ĐIỀU HƯỚNG
      // =========================================================================
      function measureNodeCenters() {
        const buttons = horizontalNodesEl.querySelectorAll('.h-node-btn');
        nodeCenters = Array.from(buttons).map((btn) => btn.offsetLeft + btn.offsetWidth / 2);
      }

      function updateTrackFillSmooth(containerTop, tops) {
        if (nodeCenters.length < 2 || milestoneEls.length < 2) return;
        if (nodeCenters[0] === 0 && nodeCenters[1] === 0) measureNodeCenters();
        if (nodeCenters[0] === nodeCenters[1]) return;

        const relTops = tops.map((t) => t - containerTop);
        const lastIdx = milestoneEls.length - 1;
        let floatIdx = 0;

        if (relTops[0] >= 0) {
          floatIdx = 0;
        } else if (relTops[lastIdx] <= 0) {
          floatIdx = lastIdx;
        } else {
          for (let i = 0; i < lastIdx; i++) {
            if (relTops[i] <= 0 && relTops[i + 1] >= 0) {
              const span = Math.max(1, relTops[i + 1] - relTops[i]);
              floatIdx = i + clamp(-relTops[i] / span, 0, 1);
              break;
            }
          }
        }

        const lo = Math.floor(floatIdx);
        const hi = Math.min(lastIdx, Math.ceil(floatIdx));
        const frac = floatIdx - lo;
        const startCenter = nodeCenters[0];
        const targetCenter = nodeCenters[lo] + (nodeCenters[hi] - nodeCenters[lo]) * frac;

        trackFillEl.classList.add('is-scrubbing');
        trackFillEl.style.left = `${startCenter}px`;
        trackFillEl.style.width = `${Math.max(0, targetCenter - startCenter).toFixed(1)}px`;
      }

      function updateTrackFillPosition(activeStageIdx) {
        measureNodeCenters();
        if (nodeCenters.length < 2) {
          trackFillEl.style.width = '0px';
          return;
        }
        const startCenter = nodeCenters[0];
        trackFillEl.classList.remove('is-scrubbing');
        trackFillEl.style.left = `${startCenter}px`;
        if (activeStageIdx <= 0) {
          trackFillEl.style.width = '0px';
          return;
        }
        const activeCenter = nodeCenters[Math.min(activeStageIdx, nodeCenters.length - 1)];
        trackFillEl.style.width = `${Math.max(0, activeCenter - startCenter)}px`;
      }

      function updateTimelineUI(activeStageIdx, isHeroMode) {
        if (activeStageIdx === null || activeStageIdx === undefined || Number.isNaN(activeStageIdx)) {
          topBar.classList.remove('is-visible');
          topBar.classList.add('is-hidden');
          if (bgmBtn) bgmBtn.classList.remove('is-compact');
          return;
        }
        topBar.classList.remove('is-hidden');
        topBar.classList.add('is-visible');
        topBar.classList.toggle('is-hero-mode', Boolean(isHeroMode));
        if (bgmBtn) bgmBtn.classList.add('is-compact');

        const sep = (content.timeline && content.timeline.badgeSeparator) || ' / ';
        const currentItem = milestones[activeStageIdx];
        if (currentItem) {
          stageBadgeEl.textContent = `${currentItem.label}${sep}${String(milestones.length).padStart(2, '0')}`;
        }

        horizontalNodesEl.querySelectorAll('.h-node-btn').forEach((btn) => {
          const idx = Number(btn.dataset.stageIdx);
          const isActive = idx === activeStageIdx;
          btn.classList.toggle('is-active', isActive);
          btn.classList.toggle('is-passed', idx < activeStageIdx);
          if (isActive) btn.setAttribute('aria-current', 'step');
          else btn.removeAttribute('aria-current');
        });

        updateTrackFillPosition(activeStageIdx);
      }

      function runScrollFx() {
        scrollFxRaf = null;
        if (!screens.length) return;
        const cRect = container.getBoundingClientRect();
        const vh = Math.max(1, cRect.height);
        const reduce = prefersReducedMotion();

        const screenTops = screens.map((el) => el.getBoundingClientRect().top);
        const milestoneTops = milestoneEls.map((el) => el.getBoundingClientRect().top);

        for (let i = 0; i < screens.length; i++) {
          const el = screens[i];
          const rawP = (screenTops[i] - cRect.top) / vh;
          const p = clamp(rawP, -1.2, 1.2);
          if (reduce) {
            el.classList.remove('has-scroll-fx');
            continue;
          }
          if (el.id === 'node-intro') {
            setCssVarIfChanged(el, '--welcome-p', clamp(rawP, -1, 0).toFixed(3));
          } else if (el.classList.contains('screen-hero-magazine') || el.classList.contains('screen-hero-classic')) {
            setCssVarIfChanged(el, '--p', p.toFixed(3));
          } else if (el.classList.contains('screen-hero-cinema')) {
            el.classList.add('has-scroll-fx');
            const t = clamp((0.85 - Math.abs(rawP)) / (0.85 - 0.12), 0, 1);
            const open = t * t * (3 - 2 * t);
            const textT = clamp((open - 0.25) / 0.75, 0, 1);
            setCssVarIfChanged(el, '--cinema-open', open.toFixed(3));
            setCssVarIfChanged(el, '--cinema-text-op', textT.toFixed(3));
            setCssVarIfChanged(el, '--cinema-text-scale', (0.94 + textT * 0.06).toFixed(3));
          }
        }

        if (topBar.classList.contains('is-visible')) {
          updateTrackFillSmooth(cRect.top, milestoneTops);
        }

        if (morphGroups.length) {
          morphGroups.forEach((g) => {
            if (g.anchors.length < 2) return;
            const idx0 = screens.indexOf(g.anchors[0]);
            const idx1 = screens.indexOf(g.anchors[1]);
            if (idx0 === -1 || idx1 === -1) return;
            const top0 = screenTops[idx0];
            const top1 = screenTops[idx1];
            const span = Math.max(1, top1 - top0);
            const rawT = clamp((cRect.top - top0) / span, 0, 1);
            applyMorphProgress(g, reduce ? (rawT >= 0.5 ? 1 : 0) : rawT);
          });
        }
      }

      function scheduleScrollFx() {
        if (scrollFxRaf === null) scrollFxRaf = requestAnimationFrame(runScrollFx);
      }

      function activateScreen(el) {
        if (!el) return;
        const nextIdx = screens.indexOf(el);
        if (nextIdx !== -1 && nextIdx !== currentScreenIdx) {
          currentScreenIdx = nextIdx;
          if (window.JourneyBGM) window.JourneyBGM.pauseAllNodeMedia();
        }
        el.classList.add('is-active');
        syncMorphGroupStates();

        if (el.dataset.screenType === 'milestone') {
          updateTimelineUI(Number(el.dataset.stageIdx), el.dataset.heroMode === 'true');
        } else if (el.dataset.screenType === 'finale') {
          updateTimelineUI(null, false);
          startFinaleSequence();
        } else {
          updateTimelineUI(null, false);
        }
      }

      function syncActiveFromRatios() {
        let bestEl = null;
        let bestScore = 0;
        ratios.forEach((score, el) => {
          if (el === introEl && isWelcomeDismissed) return;
          if (score > bestScore) {
            bestScore = score;
            bestEl = el;
          }
        });
        if (bestEl && bestScore >= 0.25) activateScreen(bestEl);
      }

      function cancelGlide(keepJumpState) {
        if (glideRafId !== null) {
          cancelAnimationFrame(glideRafId);
          glideRafId = null;
        }
        container.classList.remove('is-gliding');
        if (!keepJumpState && isJumping) {
          isJumping = false;
          jumpTargetEl = null;
          trackFillEl.classList.remove('is-scrubbing');
          syncActiveFromRatios();
        }
      }

      function smoothGlideTo(targetEl, onComplete) {
        cancelGlide(true);
        const startTop = container.scrollTop;
        const targetTop = Math.max(
          0,
          startTop + (targetEl.getBoundingClientRect().top - container.getBoundingClientRect().top)
        );
        const dist = targetTop - startTop;

        if (Math.abs(dist) < 2 || prefersReducedMotion()) {
          container.scrollTop = targetTop;
          runScrollFx();
          if (onComplete) onComplete();
          return;
        }

        const steps = Math.abs(dist) / Math.max(1, container.clientHeight);
        const duration = Math.min(900, Math.max(480, 400 + steps * 70));
        const startTime = performance.now();
        container.classList.add('is-gliding');

        function frame(now) {
          const t = clamp((now - startTime) / duration, 0, 1);
          const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          container.scrollTop = startTop + dist * eased;
          runScrollFx();
          if (t < 1) {
            glideRafId = requestAnimationFrame(frame);
          } else {
            glideRafId = null;
            container.scrollTop = targetTop;
            container.classList.remove('is-gliding');
            runScrollFx();
            if (onComplete) onComplete();
          }
        }
        glideRafId = requestAnimationFrame(frame);
      }

      function scrollToScreen(screenEl, stageIdxOverride) {
        if (!screenEl) return;
        const targetIdx = screens.indexOf(screenEl);
        const isSwitching = targetIdx !== -1 && targetIdx !== currentScreenIdx;
        if (targetIdx !== -1) currentScreenIdx = targetIdx;

        screenEl.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });

        isJumping = true;
        jumpTargetEl = screenEl;
        if (isSwitching && window.JourneyBGM) window.JourneyBGM.pauseAllNodeMedia();

        if (typeof stageIdxOverride === 'number') {
          updateTimelineUI(stageIdxOverride, screenEl.dataset.heroMode === 'true');
        } else if (screenEl.dataset.screenType === 'milestone') {
          updateTimelineUI(Number(screenEl.dataset.stageIdx), screenEl.dataset.heroMode === 'true');
        } else {
          updateTimelineUI(null, false);
        }

        smoothGlideTo(screenEl, () => {
          isJumping = false;
          jumpTargetEl = null;
          activateScreen(screenEl);
          runScrollFx();
        });
      }

      function setupCinemaParallax() {
        if (prefersReducedMotion()) return;
        dynamicMount.querySelectorAll('.screen-hero-cinema').forEach((cinemaEl) => {
          const layer = cinemaEl.querySelector('.cinema-parallax-layer');
          if (!layer) return;
          let rafId = null;
          let targetX = 0;
          let targetY = 0;
          const apply = () => {
            rafId = null;
            layer.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0) scale(1.06)`;
          };
          cinemaEl.addEventListener('mousemove', (e) => {
            const rect = cinemaEl.getBoundingClientRect();
            targetX = -((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 24;
            targetY = -((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 18;
            if (rafId === null) rafId = requestAnimationFrame(apply);
          });
          cinemaEl.addEventListener('mouseleave', () => {
            targetX = 0;
            targetY = 0;
            if (rafId === null) rafId = requestAnimationFrame(apply);
          });
        });
      }

      // =========================================================================
      // GẮN TOÀN BỘ SỰ KIỆN
      // =========================================================================
      function bindEvents() {
        horizontalNodesEl.addEventListener('click', (e) => {
          if (isViewportBlocked || isWelcomeLocked || isNetflixIntroPlaying) return;
          const btn = e.target.closest('.h-node-btn');
          if (!btn) return;
          const target = document.getElementById(btn.dataset.targetId);
          if (target) scrollToScreen(target, Number(btn.dataset.stageIdx));
        });

        const startBtn = document.getElementById('startJourneyBtn');
        if (startBtn) {
          startBtn.addEventListener('click', () => {
            if (isViewportBlocked || isNetflixIntroPlaying) return;
            const first = milestones[0] && document.getElementById(`node-${milestones[0].id}`);
            if (first) playNetflixIntro(first);
          });
        }

        if (finaleButtonsGroup) {
          finaleButtonsGroup.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-finale-action]');
            if (!btn) return;
            const action = btn.dataset.finaleAction;
            if (action === 'replayCredits') {
              showFinaleStage('credits');
            } else {
              relockWelcome();
            }
          });
        }

        if (finaleCreditsSkipBtn) {
          finaleCreditsSkipBtn.addEventListener('click', () => showFinaleStage('end'));
        }

        if (finaleCreditsViewport) {
          const ffOn = () => { creditsFastForward = true; };
          const ffOff = () => { creditsFastForward = false; };
          finaleCreditsViewport.addEventListener('pointerdown', ffOn);
          finaleCreditsViewport.addEventListener('pointerup', ffOff);
          finaleCreditsViewport.addEventListener('pointercancel', ffOff);
          finaleCreditsViewport.addEventListener('pointerleave', ffOff);
          window.addEventListener('pointerup', ffOff);
          window.addEventListener('pointercancel', ffOff);
          window.addEventListener('blur', ffOff);
        }

        container.addEventListener(
          'wheel',
          (e) => {
            if (isViewportBlocked || isWelcomeLocked || isNetflixIntroPlaying) {
              if (e.cancelable) e.preventDefault();
              return;
            }
            cancelGlide(false);
          },
          { passive: false }
        );

        let touchStartYLock = 0;
        container.addEventListener(
          'touchstart',
          (e) => {
            if (e.touches.length === 1) touchStartYLock = e.touches[0].clientY;
            if (!isViewportBlocked && !isWelcomeLocked && !isNetflixIntroPlaying) cancelGlide(false);
          },
          { passive: true }
        );

        container.addEventListener(
          'touchmove',
          (e) => {
            if (isViewportBlocked || isNetflixIntroPlaying) {
              if (e.cancelable) e.preventDefault();
              return;
            }
            if (isWelcomeLocked && e.touches.length === 1) {
              const dy = Math.abs(e.touches[0].clientY - touchStartYLock);
              if (dy > 4 && e.cancelable) e.preventDefault();
            }
          },
          { passive: false }
        );

        container.addEventListener('mousedown', (e) => {
          if (e.button === 1 && (isViewportBlocked || isWelcomeLocked || isNetflixIntroPlaying)) {
            e.preventDefault();
          }
        });

        const observer = new IntersectionObserver(
          (entries) => {
            const vh = Math.max(1, container.clientHeight);
            entries.forEach((entry) => {
              if (entry.target === introEl && isWelcomeDismissed) {
                ratios.set(entry.target, 0);
                return;
              }
              const visibleRatio = entry.intersectionRatio;
              const visibleViewportFrac = entry.intersectionRect ? entry.intersectionRect.height / vh : 0;
              ratios.set(entry.target, Math.max(visibleRatio, visibleViewportFrac));
              if (isNetflixIntroPlaying) return;
              const isMorphAnchor = entry.target.classList.contains('diag-morph-anchor');
              if (visibleRatio >= 0.32 || visibleViewportFrac >= 0.42 || (isMorphAnchor && entry.isIntersecting)) {
                if (!isJumping || entry.target === jumpTargetEl) entry.target.classList.add('is-active');
              } else if (!entry.isIntersecting && entry.target !== introEl) {
                entry.target.classList.remove('is-active');
                if (entry.target === finaleSection) resetFinaleSequence();
              }
            });
            if (isNetflixIntroPlaying) return;
            syncMorphGroupStates();
            if (isJumping || isWelcomeLocked || isViewportBlocked) return;
            syncActiveFromRatios();
          },
          {
            root: container,
            threshold: [0, 0.01, 0.15, 0.32, 0.45, 0.6, 0.8]
          }
        );

        screens.forEach((s) => {
          ratios.set(s, s === introEl ? 1 : 0);
          observer.observe(s);
        });

        container.addEventListener('scroll', scheduleScrollFx, { passive: true });

        let resizeRaf = null;
        window.addEventListener('resize', () => {
          if (resizeRaf) cancelAnimationFrame(resizeRaf);
          resizeRaf = requestAnimationFrame(() => {
            syncViewportBlocker();
            if (welcomePanApi) welcomePanApi.recalc();
            measureNodeCenters();
            runScrollFx();
            const active = screens[currentScreenIdx];
            if (active && active.dataset.screenType === 'milestone') {
              updateTrackFillPosition(Number(active.dataset.stageIdx));
            }
          });
        });

        window.addEventListener('load', () => {
          syncViewportBlocker();
          if (isWelcomeLocked && !isWelcomeDismissed) container.scrollTop = 0;
          if (welcomePanApi) welcomePanApi.recalc();
          measureNodeCenters();
          runScrollFx();
        });

        window.addEventListener('keydown', (e) => {
          if (isViewportBlocked || isNetflixIntroPlaying) {
            if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) {
              e.preventDefault();
            }
            return;
          }

          if (lightboxModal.classList.contains('is-open')) {
            if (e.key === 'Escape') closeLightbox();
            else if (e.key === 'ArrowLeft') stepLightbox(-1);
            else if (e.key === 'ArrowRight') stepLightbox(1);
            else if (e.key === 'Tab') {
              const focusables = [lightboxClose, lightboxPrev, lightboxNext].filter((el) => el && !el.classList.contains('is-hidden'));
              if (!focusables.length) return;
              const first = focusables[0];
              const last = focusables[focusables.length - 1];
              if (!focusables.includes(document.activeElement)) { e.preventDefault(); first.focus(); }
              else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
              else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
            return;
          }

          if (finaleStage === 'credits' && e.key === 'Escape') {
            showFinaleStage('end');
            return;
          }

          const tag = e.target && e.target.tagName ? e.target.tagName : '';
          if (['INPUT', 'TEXTAREA', 'SELECT', 'AUDIO', 'VIDEO'].includes(tag) || (e.target && e.target.isContentEditable)) return;

          if (isWelcomeLocked) {
            if (e.key === 'ArrowLeft' && welcomePanApi && welcomePanApi.canPan()) { e.preventDefault(); welcomePanApi.step(-1); }
            else if (e.key === 'ArrowRight' && welcomePanApi && welcomePanApi.canPan()) { e.preventDefault(); welcomePanApi.step(1); }
            else if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) {
              e.preventDefault();
            } else if (e.key === ' ' && tag !== 'BUTTON' && e.target.id !== 'welcomeBgViewport') {
              e.preventDefault();
            }
            return;
          }

          const minIdx = isWelcomeDismissed ? 1 : 0;
          if (e.key === 'ArrowDown' || e.key === 'PageDown') {
            if (currentScreenIdx < screens.length - 1) {
              e.preventDefault();
              scrollToScreen(screens[currentScreenIdx + 1]);
            }
          } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
            if (currentScreenIdx > minIdx) {
              e.preventDefault();
              scrollToScreen(screens[currentScreenIdx - 1]);
            }
          } else if (e.key === 'Home') {
            e.preventDefault();
            scrollToScreen(screens[minIdx]);
          } else if (e.key === 'End') {
            e.preventDefault();
            scrollToScreen(screens[screens.length - 1]);
          }
        });

        container.addEventListener('play', (e) => {
          if ((e.target.tagName === 'AUDIO' || e.target.tagName === 'VIDEO') && window.JourneyBGM) {
            window.JourneyBGM.duckFor(e.target);
          }
        }, true);

        ['pause', 'ended'].forEach((evt) => {
          container.addEventListener(evt, (e) => {
            if ((e.target.tagName === 'AUDIO' || e.target.tagName === 'VIDEO') && window.JourneyBGM) {
              window.JourneyBGM.unduckFor(e.target);
            }
          }, true);
        });

        dynamicMount.addEventListener('click', (e) => {
          const diagBtn = e.target.closest('.diag-media-lightbox-btn');
          if (diagBtn) {
            openLightboxWithItems(
              getDiagPhotosForStage(Number(diagBtn.dataset.diagStageIdx)),
              Number(diagBtn.dataset.diagPhotoIdx),
              diagBtn
            );
            return;
          }
          const btn = e.target.closest('.collage-photo-item');
          if (!btn) return;
          openLightboxWithItems(getPhotosForStage(Number(btn.dataset.stageIdx)), Number(btn.dataset.photoIdx), btn);
        });

        lightboxImg.addEventListener('load', () => { lightboxImg.style.opacity = '1'; });
        lightboxImg.addEventListener('error', () => {
          if (!lightboxModal.classList.contains('is-open')) return;
          if (lightboxImg.getAttribute('src') !== window.JOURNEY_FALLBACK_IMG) lightboxImg.src = window.JOURNEY_FALLBACK_IMG;
          lightboxImg.style.opacity = '1';
        });

        lightboxClose.addEventListener('click', closeLightbox);
        lightboxPrev.addEventListener('click', () => stepLightbox(-1));
        lightboxNext.addEventListener('click', () => stepLightbox(1));
        lightboxModal.addEventListener('click', (e) => { if (e.target === lightboxModal) closeLightbox(); });

        let touchStartX = null;
        let touchStartY = null;
        lightboxModal.addEventListener('touchstart', (e) => {
          if (e.touches.length === 1) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
          }
        }, { passive: true });
        lightboxModal.addEventListener('touchend', (e) => {
          if (touchStartX === null || touchStartY === null || e.changedTouches.length !== 1) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          touchStartX = null;
          touchStartY = null;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) stepLightbox(dx < 0 ? 1 : -1);
        }, { passive: true });

        setupCinemaParallax();
        runScrollFx();
      }

      resetInitialDomState();
      syncViewportBlocker();
      renderAll();
      bindEvents();
    })();
