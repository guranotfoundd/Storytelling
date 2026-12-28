// =========================================================================
// TOAST HELPER + JOURNEY RENDERER, WELCOME 5 MẢNH, NETFLIX INTRO & LIGHTBOX
// (js/app.js)
// =========================================================================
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
  const C = window.STORY_CONTENT || {};
  const WC = C.welcome || {};
  const TLC = C.timeline || {};
  const LBC = C.lightbox || {};
  const SBC = C.screenBlocker || {};
  const FC = C.finale || {};

  const displayCfg = window.JOURNEY_DISPLAY_CONFIG || {};
  const milestones = Array.isArray(window.JOURNEY_MILESTONES) ? window.JOURNEY_MILESTONES : [];
  const container = document.getElementById('journeyContainer');
  const dynamicMount = document.getElementById('dynamicNodesMount');
  const finaleSection = document.getElementById('node-finale');
  const finaleBgImg = document.getElementById('finaleBgImg');
  const finaleIntroStage = document.getElementById('finaleIntroStage');
  const finaleCreditsStage = document.getElementById('finaleCreditsStage');
  const finaleCreditsViewport = document.getElementById('finaleCreditsViewport');
  const finaleCreditsRoll = document.getElementById('finaleCreditsRoll');
  const finaleCreditsHint = document.getElementById('finaleCreditsHint');
  const finaleEndStage = document.getElementById('finaleEndStage');
  const finaleButtonsRow = document.getElementById('finaleButtonsRow');
  const finaleSkipBtn = document.getElementById('finaleSkipBtn');
  const topBar = document.getElementById('topTimelineBar');
  const trackFillEl = document.getElementById('timelineTrackFill');
  const horizontalNodesEl = document.getElementById('horizontalNodes');
  const stageBadgeEl = document.getElementById('stageBadgePill');
  const bgmBtn = document.getElementById('bgmToggleBtn');

  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  const screenBlocker = document.getElementById('screenBlocker');
  const blockerTagEl = document.getElementById('screenBlockerTag');
  const blockerTitleEl = document.getElementById('screenBlockerTitle');
  const blockerDescEl = document.getElementById('screenBlockerDesc');
  const blockerSizeEl = document.getElementById('screenBlockerSizeBadge');

  const RESPECT_SYSTEM_REDUCED_MOTION = false;
  const reducedMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () =>
    RESPECT_SYSTEM_REDUCED_MOTION && Boolean(reducedMotionQuery && reducedMotionQuery.matches);

  let screens = [];
  let milestoneEls = [];
  let nodeCenters = [];
  let currentScreenIdx = 0;
  let glideRafId = null;
  let scrollFxRaf = null;
  let isJumping = false;
  let jumpTargetEl = null;
  const welcomeCfg = window.JOURNEY_WELCOME_CONFIG || {};
  const finaleCfg = window.JOURNEY_FINALE_CONFIG || {};
  const lockWelcomeEnabled = welcomeCfg.lockWelcomeScroll !== false;
  const lockWelcomeOneWay = welcomeCfg.lockWelcomeOneWay !== false;
  let isWelcomeLocked = lockWelcomeEnabled;
  let isWelcomeDismissed = false;
  let isScreenBlocked = false;
  let isNetflixIntroPlaying = false;
  let activeNetflixCleanup = null;
  let activeLightboxItems = [];
  let activeLightboxIdx = 0;
  let lightboxTriggerEl = null;
  let lightboxClearToken = 0;
  let welcomePanApi = null;
  let resizeObserver = null;
  let finaleState = 'idle'; // 'idle' | 'intro' | 'credits' | 'end'
  let finaleIntroTimer = null;
  let finaleCreditDelayTimer = null;
  let finaleCreditFallbackTimer = null;
  let finaleCreditAnim = null;
  let finaleHasBg = false;
  let creditsRawText = '';
  let creditsLoadPromise = null;
  let creditsResolvedAlign = 'center';
  const ratios = new Map();
  const lastVarValues = new WeakMap();

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function isSafeHref(raw) {
    const val = String(raw || '').trim();
    if (!val) return false;
    return /^(https?:\/\/|mailto:|#|\.?\/)/i.test(val);
  }

  // Khóa / mở khóa cuộn màn Welcome (kèm inert để phím Tab không trượt xuống chặng dưới)
  function setWelcomeLocked(locked) {
    const nextLocked = Boolean(locked && lockWelcomeEnabled);
    isWelcomeLocked = nextLocked;
    container.classList.toggle('is-welcome-locked', nextLocked);

    [dynamicMount, finaleSection].forEach((el) => {
      if (!el) return;
      if (nextLocked) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });

    if (nextLocked) {
      container.scrollTop = 0;
      const introEl = document.getElementById('node-intro');
      if (introEl) setCssVarIfChanged(introEl, '--welcome-p', '0');
    }
  }

  // Kiểm tra và chặn màn hình dọc hoặc cửa sổ quá nhỏ theo JOURNEY_DISPLAY_CONFIG
  function syncViewportBlocker() {
    if (!screenBlocker) return;
    screenBlocker.classList.remove('is-css-auto');

    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    const blockPortrait = displayCfg.blockPortrait !== false;
    const blockSmall = displayCfg.blockSmallScreen !== false;
    const minW = Number.isFinite(Number(displayCfg.minWidth)) ? Math.max(0, Number(displayCfg.minWidth)) : 960;
    const minH = Number.isFinite(Number(displayCfg.minHeight)) ? Math.max(0, Number(displayCfg.minHeight)) : 540;

    const isPortrait = blockPortrait && vh > vw;
    const isTooSmall = blockSmall && (vw < minW || vh < minH);
    const shouldBlock = isPortrait || isTooSmall;

    const wasBlocked = isScreenBlocked;
    isScreenBlocked = shouldBlock;

    document.body.classList.toggle('is-screen-blocked', shouldBlock);
    screenBlocker.classList.toggle('is-visible', shouldBlock);
    screenBlocker.classList.toggle('is-portrait-mode', isPortrait);
    screenBlocker.classList.toggle('is-small-mode', !isPortrait && isTooSmall);
    screenBlocker.setAttribute('aria-hidden', String(!shouldBlock));

    [container, topBar, bgmBtn, lightboxModal].forEach((el) => {
      if (!el) return;
      if (shouldBlock) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });

    if (shouldBlock) {
      if (blockerTagEl) {
        blockerTagEl.textContent = isPortrait
          ? (SBC.tagPortrait || '📱 XOAY NGANG MÀN HÌNH')
          : (SBC.tagSmall || '💻 MỞ RỘNG CỬA SỔ');
      }
      if (blockerTitleEl) {
        blockerTitleEl.textContent = isPortrait
          ? (SBC.titlePortrait || 'Hãy xoay ngang hoặc mở trên máy tính nhé')
          : (SBC.titleSmall || 'Cửa sổ hiện tại hơi nhỏ');
      }
      if (blockerDescEl) {
        blockerDescEl.textContent = isPortrait
          ? (SBC.descPortrait || 'Hành trình này được thiết kế cho màn hình ngang rộng để hiển thị trọn vẹn hiệu ứng và bố cục từng chặng.')
          : (SBC.descSmall || 'Bạn hãy phóng to cửa sổ trình duyệt hoặc mở trên máy tính/laptop để có trải nghiệm đẹp nhất nhé!');
      }
      if (blockerSizeEl) {
        const curPrefix = SBC.currentSizePrefix || 'Hiện tại:';
        const minPrefix = SBC.minSizePrefix || 'Tối thiểu:';
        blockerSizeEl.textContent = `${curPrefix} ${vw} × ${vh} px • ${minPrefix} ${minW} × ${minH} px`;
      }

      if (!wasBlocked) {
        if (window.JourneyBGM) window.JourneyBGM.pauseAllNodeMedia();
        if (isNetflixIntroPlaying && activeNetflixCleanup) activeNetflixCleanup();
        if (finaleState === 'intro' || finaleState === 'credits') resetFinaleSequence();
        cancelGlide(true);
      }
    } else if (wasBlocked) {
      if (isWelcomeLocked) container.scrollTop = 0;
      if (welcomePanApi) welcomePanApi.recalc();
      measureNodeCenters();
      runScrollFx();
      if (finaleSection && finaleSection.classList.contains('is-active') && finaleState === 'idle') {
        startFinaleSequence();
      }
    }
  }

  // Ẩn hẳn màn Welcome khỏi luồng cuộn để Chặng 01 trở thành đỉnh trang (scrollTop = 0)
  function dismissWelcomeHard() {
    if (!lockWelcomeOneWay || isWelcomeDismissed) return;
    const introEl = document.getElementById('node-intro');
    isWelcomeDismissed = true;
    setWelcomeLocked(false);
    if (introEl) {
      introEl.classList.remove('is-active', 'is-intro-launching', 'is-welcome-restoring');
      introEl.classList.add('is-welcome-dismissed');
      ratios.set(introEl, 0);
    }
  }

  // Mở lại màn Welcome khi bấm "Quay lại từ đầu ↑" từ màn Finale
  function restoreWelcomeFromReplay() {
    const introEl = document.getElementById('node-intro');
    if (!introEl) return;
    cancelGlide(true);
    resetFinaleSequence();
    isWelcomeDismissed = false;
    introEl.classList.remove('is-welcome-dismissed', 'is-intro-launching');
    introEl.classList.add('is-active', 'is-welcome-restoring');

    container.classList.add('is-gliding');
    container.scrollTop = 0;
    void container.offsetHeight;
    container.classList.remove('is-gliding');

    currentScreenIdx = 0;
    screens.forEach((s) => {
      if (s === introEl) {
        ratios.set(s, 1);
      } else {
        ratios.set(s, 0);
        s.classList.remove('is-active', 'is-synced-enter');
      }
    });

    if (window.JourneyBGM) window.JourneyBGM.pauseAllNodeMedia();
    updateTimelineUI(null, false);
    setWelcomeLocked(lockWelcomeEnabled);
    if (welcomePanApi) welcomePanApi.recalc();
    runScrollFx();

    setTimeout(() => {
      introEl.classList.remove('is-welcome-restoring');
    }, 620);
  }

  // Đổ toàn bộ chữ tĩnh từ content.js vào HTML để người không biết code sửa 1 nơi duy nhất
  function applyContentTexts() {
    if (C.pageTitle) document.title = C.pageTitle;
    if (TLC.ariaLabel && topBar) topBar.setAttribute('aria-label', TLC.ariaLabel);
    if (TLC.navAria && horizontalNodesEl) horizontalNodesEl.setAttribute('aria-label', TLC.navAria);

    const setOrHide = (id, text) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (text === undefined || text === null) return;
      const val = String(text);
      el.textContent = val;
      if (val.trim() === '' && (el.classList.contains('pill-tag') || el.classList.contains('hero-subtext'))) {
        el.classList.add('is-hidden');
      } else {
        el.classList.remove('is-hidden');
      }
    };

    setOrHide('introTag', WC.tag);
    setOrHide('introTitle', WC.title);
    setOrHide('introSubtitle', WC.subtitle);
    setOrHide('startJourneyBtn', WC.startButton);

    setOrHide('finaleTag', FC.tag);
    setOrHide('finaleTitle', FC.title);
    setOrHide('finaleSubtitle', FC.subtitle);
    setOrHide('finaleEndTag', FC.endTag);
    setOrHide('finaleEndTitle', FC.endTitle);
    setOrHide('finaleEndSubtitle', FC.endSubtitle);
    if (finaleCreditsHint && FC.creditsHoldHint) {
      finaleCreditsHint.textContent = String(FC.creditsHoldHint);
    }
    renderFinaleButtons();

    const vp = document.getElementById('welcomeBgViewport');
    const prevBtn = document.getElementById('welcomePanPrev');
    const nextBtn = document.getElementById('welcomePanNext');
    if (vp && WC.viewportAria) vp.setAttribute('aria-label', WC.viewportAria);
    if (prevBtn && WC.prevAria) prevBtn.setAttribute('aria-label', WC.prevAria);
    if (nextBtn && WC.nextAria) nextBtn.setAttribute('aria-label', WC.nextAria);

    if (lightboxClose && LBC.closeAria) lightboxClose.setAttribute('aria-label', LBC.closeAria);
    if (lightboxPrev && LBC.prevAria) lightboxPrev.setAttribute('aria-label', LBC.prevAria);
    if (lightboxNext && LBC.nextAria) lightboxNext.setAttribute('aria-label', LBC.nextAria);
    if (lightboxImg && LBC.defaultAlt) lightboxImg.alt = LBC.defaultAlt;
  }

  function buildCharStyleVars(m) {
    const vars = [];
    if (m.characterScale !== undefined && m.characterScale !== null && m.characterScale !== '') {
      const numScale = Number(m.characterScale);
      if (Number.isFinite(numScale) && numScale > 0) vars.push(`--char-scale:${numScale}`);
    }
    if (m.characterOffsetX !== undefined && m.characterOffsetX !== null && m.characterOffsetX !== '') {
      const valX = typeof m.characterOffsetX === 'number' ? `${m.characterOffsetX}px` : String(m.characterOffsetX);
      vars.push(`--char-x:${valX}`);
    }
    if (m.characterOffsetY !== undefined && m.characterOffsetY !== null && m.characterOffsetY !== '') {
      const valY = typeof m.characterOffsetY === 'number' ? `${m.characterOffsetY}px` : String(m.characterOffsetY);
      vars.push(`--char-y:${valY}`);
    }
    return vars.length ? ` style="${escapeHtml(vars.join(';'))}"` : '';
  }

  function attachImageFallbacks() {
    if (!window.JOURNEY_FALLBACK_IMG) return;
    container.querySelectorAll('img').forEach((img) => {
      if (img.dataset.welcomeManaged === '1' || img.dataset.fallbackBound === '1') return;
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
      .filter((item) => {
        if (!item || !item.src) return false;
        const isVideo = item.type === 'video' || /\.(mp4|webm|ogg)(\?.*)?$/i.test(String(item.src));
        return !isVideo;
      })
      .map((item) => ({ src: item.src, caption: item.caption || m.title || '' }));
  }

  /* =========================================================================
     1. WELCOME 5 MẢNH — HỖ TRỢ CHỈNH X/Y TỪNG MẢNH & ĐỘ DÀY TỪNG KHE
     ========================================================================= */
  function setupWelcomeHero() {
    const introSection = document.getElementById('node-intro');
    const viewport = document.getElementById('welcomeBgViewport');
    const track = document.getElementById('welcomeBgTrack');
    const prevBtn = document.getElementById('welcomePanPrev');
    const nextBtn = document.getElementById('welcomePanNext');
    const controlsEl = document.getElementById('welcomeControls');
    const progressEl = document.getElementById('welcomePanProgress');
    const progressThumb = document.getElementById('welcomePanProgressThumb');
    if (!viewport || !track) return;

    const cfg = window.JOURNEY_WELCOME_CONFIG || {};
    const rawImages = Array.isArray(cfg.images)
      ? cfg.images
          .map((item) => (typeof item === 'string' ? { src: item, name: '', caption: '' } : item))
          .filter((item) => item && item.src)
          .map((item) => ({
            src: String(item.src),
            name: item.name ? String(item.name) : '',
            caption: item.caption !== undefined ? String(item.caption) : (WC.imageCaption || '')
          }))
      : [];

    const PANORAMA_MIN_RATIO = 2.1;
    const MAX_SPLIT_PANELS = 8;
    const useSplitPanels = cfg.splitPanels !== false;
    const offsetMode = cfg.splitOffsetMode === 'window' ? 'window' : 'strip';

    function clampSplitCount(val) {
      const n = Math.round(Number(val));
      if (!Number.isFinite(n)) return 5;
      return Math.max(1, Math.min(MAX_SPLIT_PANELS, n));
    }

    const rawWeights = Array.isArray(cfg.splitWeights)
      ? cfg.splitWeights.map(Number).filter((w) => Number.isFinite(w) && w > 0)
      : [];
    const hasExplicitSplitCount = cfg.splitCount !== undefined && cfg.splitCount !== null && cfg.splitCount !== '';
    const defaultSplitCount = hasExplicitSplitCount
      ? clampSplitCount(cfg.splitCount)
      : (rawWeights.length >= 1 ? clampSplitCount(rawWeights.length) : 5);

    const staticWeights = rawWeights.length === defaultSplitCount
      ? rawWeights
      : Array(defaultSplitCount).fill(1);

    const cfgGap = Number.isFinite(Number(cfg.splitGap)) ? Math.max(0, Number(cfg.splitGap)) : 8;
    const cfgGapsRaw = Array.isArray(cfg.splitGaps)
      ? cfg.splitGaps.map((g) => (Number.isFinite(Number(g)) ? Math.max(0, Number(g)) : cfgGap))
      : [];
    const cfgOffsetsRaw = Array.isArray(cfg.splitOffsets) ? cfg.splitOffsets : [];
    const cfgRadius = Number.isFinite(Number(cfg.splitRadius)) ? Math.max(0, Number(cfg.splitRadius)) : 18;
    const cfgPadX = Number.isFinite(Number(cfg.splitPadX)) ? Math.max(0, Number(cfg.splitPadX)) : cfgGap;
    const cfgPadY = Number.isFinite(Number(cfg.splitPadY)) ? Math.max(0, Number(cfg.splitPadY)) : 20;

    if (introSection && cfg.splitGapColor) {
      introSection.style.setProperty('--welcome-gutter', String(cfg.splitGapColor));
    }

    // Lấy mảng độ dày đúng (panelCount - 1) khe giữa các mảnh
    function resolveGaps(panelCount, scaleFactor) {
      const gapCount = Math.max(0, panelCount - 1);
      const out = [];
      for (let i = 0; i < gapCount; i++) {
        const baseGap = i < cfgGapsRaw.length ? cfgGapsRaw[i] : cfgGap;
        out.push(Math.max(0, Math.round(baseGap * scaleFactor)));
      }
      return out;
    }

    // Lấy tọa độ dịch chuyển { x, y } của từng mảnh
    function resolveOffsets(panelCount, scaleFactor) {
      const out = [];
      for (let i = 0; i < panelCount; i++) {
        const raw = cfgOffsetsRaw[i] || {};
        const ox = Number.isFinite(Number(raw.x)) ? Math.round(Number(raw.x) * scaleFactor) : 0;
        const oy = Number.isFinite(Number(raw.y)) ? Math.round(Number(raw.y) * scaleFactor) : 0;
        out.push({ x: ox, y: oy });
      }
      return out;
    }

    function getSplitMetrics(totalW, panelCount) {
      const refW = Math.max(1, viewportW || totalW || window.innerWidth || 1280);
      const isCompact = refW <= 860;
      const safeCount = Math.max(1, panelCount || 1);
      const gapScale = isCompact ? (safeCount >= 5 ? 0.55 : 0.72) : 1;
      const offsetScale = isCompact ? 0.45 : 1;

      const gaps = resolveGaps(safeCount, gapScale);
      const offsets = resolveOffsets(safeCount, offsetScale);
      const padX = isCompact ? Math.min(cfgPadX, 8) : cfgPadX;
      const padY = isCompact ? Math.min(cfgPadY, 14) : cfgPadY;

      const totalGap = gaps.reduce((acc, g) => acc + g, 0);
      const approxPaneW = (Math.max(1, totalW) - padX * 2 - totalGap) / safeCount;
      const maxNiceRadius = Math.max(4, Math.floor(approxPaneW * 0.28));
      const baseRadius = isCompact ? Math.min(cfgRadius, 14) : cfgRadius;
      const radius = safeCount >= 2 ? Math.min(baseRadius, maxNiceRadius) : baseRadius;

      return { gaps, offsets, radius, padX, padY };
    }

    function computeSplitLayout(totalW, totalH, weights, gaps, padX, padY) {
      const count = weights.length;
      const totalGap = gaps.reduce((acc, g) => acc + g, 0);
      const innerW = Math.max(count, Math.round(totalW) - padX * 2 - totalGap);
      const innerH = Math.max(10, Math.round(totalH) - padY * 2);
      const weightSum = weights.reduce((acc, w) => acc + w, 0) || count;

      const widths = weights.map((w) => Math.max(1, Math.floor((innerW * w) / weightSum)));
      let rem = innerW - widths.reduce((acc, w) => acc + w, 0);
      let cursorIdx = 0;
      while (rem > 0) {
        widths[cursorIdx % count] += 1;
        rem--;
        cursorIdx++;
      }

      let x = padX;
      return widths.map((w, i) => {
        const pane = { left: x, top: padY, width: w, height: innerH };
        x += w + (i < gaps.length ? gaps[i] : 0);
        return pane;
      });
    }

    function buildSplitStripHtml(src, altText, count) {
      const safeCount = clampSplitCount(count);
      const staggerStep = safeCount >= 6 ? '0.055s' : '0.07s';
      const panes = [];
      for (let i = 0; i < safeCount; i++) {
        const enterDir = i % 2 === 0 ? 'from-down' : 'from-up';
        const imgAlt = i === 0 ? altText : '';
        const ariaHidden = i === 0 ? '' : ' aria-hidden="true"';
        panes.push(`
          <div class="welcome-split-pane ${enterDir}" data-split-idx="${i}" style="--split-i:${i};">
            <img src="${escapeHtml(src)}" alt="${escapeHtml(imgAlt)}"${ariaHidden} data-welcome-managed="1" loading="eager" decoding="async" draggable="false" />
          </div>
        `);
      }
      return `<div class="welcome-split-strip" style="--split-step:${staggerStep};">${panes.join('')}</div>`;
    }

    function applySplitStripLayout(stripEl, totalW, totalH, weights) {
      if (!stripEl) return;
      const { gaps, offsets, radius, padX, padY } = getSplitMetrics(totalW, weights.length);
      viewport.style.setProperty('--split-radius', `${radius}px`);
      const safeW = Math.max(1, Math.round(totalW));
      const safeH = Math.max(1, Math.round(totalH));
      stripEl.style.width = `${safeW}px`;
      stripEl.style.height = `${safeH}px`;

      const maxBleed = offsetMode === 'window'
        ? offsets.reduce((m, o) => Math.max(m, Math.abs(o.x), Math.abs(o.y)), 0)
        : 0;

      const panes = computeSplitLayout(safeW, safeH, weights, gaps, padX, padY);
      stripEl.querySelectorAll('.welcome-split-pane').forEach((paneEl, i) => {
        const geom = panes[i];
        const off = offsets[i] || { x: 0, y: 0 };
        if (!geom) return;

        paneEl.style.left = `${geom.left}px`;
        paneEl.style.top = `${geom.top}px`;
        paneEl.style.width = `${geom.width}px`;
        paneEl.style.height = `${geom.height}px`;
        paneEl.style.setProperty('--ox', `${off.x}px`);
        paneEl.style.setProperty('--oy', `${off.y}px`);

        const img = paneEl.querySelector('img');
        if (img) {
          if (offsetMode === 'window') {
            img.style.left = `${-geom.left - off.x - maxBleed}px`;
            img.style.top = `${-geom.top - off.y - maxBleed}px`;
            img.style.width = `${safeW + maxBleed * 2}px`;
            img.style.height = `${safeH + maxBleed * 2}px`;
          } else {
            img.style.left = `${-geom.left}px`;
            img.style.top = `${-geom.top}px`;
            img.style.width = `${safeW}px`;
            img.style.height = `${safeH}px`;
          }
        }
      });
    }

    function extractFileName(item) {
      if (item.name) return String(item.name);
      if (/^data:/i.test(String(item.src || ''))) return '';
      const clean = String(item.src || '').split(/[?#]/)[0];
      const last = clean.split('/').pop() || '';
      try { return decodeURIComponent(last); } catch (_err) { return last; }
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
      if (slots.left && slots.center && slots.right) {
        return [slots.left, slots.center, slots.right];
      }
      return null;
    }

    function isUltrawide21x9(imgEl) {
      if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return false;
      return imgEl.naturalWidth / imgEl.naturalHeight >= PANORAMA_MIN_RATIO;
    }

    let mode = 'static';
    let isPanEnabled = false;
    let lightboxItems = rawImages.length
      ? rawImages
      : [{ src: window.JOURNEY_FALLBACK_IMG, caption: WC.title || '' }];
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
          const ratio = Math.max(0, Math.min(1, (maxX - currentX) / span));
          const thumbTravel = (100 / 38 - 1) * 100;
          progressThumb.style.transform = `translateX(${(ratio * thumbTravel).toFixed(1)}%)`;
        }
      }
    }

    function syncThreePanelActiveClasses() {
      track.querySelectorAll('.welcome-split-card').forEach((card, i) => {
        card.classList.toggle('is-center-card', i === activePanel);
      });
    }

    function goToPanel(idx, instant) {
      if (mode !== 'three-panel') return;
      activePanel = Math.max(0, Math.min(2, idx));
      viewportW = viewport.clientWidth || window.innerWidth;
      const targetX = panelRestingX[activePanel] !== undefined ? panelRestingX[activePanel] : -activePanel * viewportW;
      syncThreePanelActiveClasses();
      setTrackX(targetX, Boolean(instant));
      updatePanUI();
    }

    function recalcLayout(preserveRatio) {
      viewportW = viewport.clientWidth || window.innerWidth;
      viewportH = viewport.clientHeight || window.innerHeight;

      if (mode === 'three-panel') {
        if (useSplitPanels) {
          const { gaps, offsets, radius, padX, padY } = getSplitMetrics(viewportW, 3);
          viewport.style.setProperty('--split-radius', `${radius}px`);
          const g0 = gaps[0] !== undefined ? gaps[0] : cfgGap;
          const g1 = gaps[1] !== undefined ? gaps[1] : g0;
          const peek = Math.round(clamp(viewportW * 0.078, 28, 118));
          const cardW = Math.max(120, Math.round(viewportW - peek * 2 - g0 - g1));
          const cardH = Math.max(120, Math.round(viewportH - padY * 2));
          const totalTrackW = padX * 2 + cardW * 3 + g0 + g1;

          track.style.width = `${totalTrackW}px`;
          track.style.padding = `${padY}px ${padX}px`;
          track.style.columnGap = '0px';
          track.style.gap = '0px';

          const cards = track.querySelectorAll('.welcome-split-card');
          cards.forEach((card, i) => {
            const off = offsets[i] || { x: 0, y: 0 };
            card.style.width = `${cardW}px`;
            card.style.height = `${cardH}px`;
            card.style.flex = `0 0 ${cardW}px`;
            card.style.marginRight = i === 0 ? `${g0}px` : (i === 1 ? `${g1}px` : '0px');
            card.style.setProperty('--ox', `${off.x}px`);
            card.style.setProperty('--oy', `${off.y}px`);
          });

          const centerStartX = padX + cardW + g0;
          panelRestingX = [
            0,
            Math.round((viewportW - cardW) / 2 - centerStartX),
            Math.round(viewportW - totalTrackW)
          ];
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
        syncThreePanelActiveClasses();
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
          const panoImg = track.querySelector('.welcome-panorama-img');
          renderedW = panoImg ? panoImg.getBoundingClientRect().width : viewportW;
        }

        const overflow = Math.max(0, renderedW - viewportW);
        if (overflow > 4) {
          const oldSpan = maxX - minX;
          const prevProgress = preserveRatio && oldSpan > 0 ? (maxX - currentX) / oldSpan : 0.5;
          minX = -overflow;
          maxX = 0;
          isPanEnabled = true;
          setTrackX(-overflow * Math.max(0, Math.min(1, prevProgress)), true);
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

      track.className = useSplitPanels
        ? 'welcome-bg-track mode-three-panel mode-three-panel-split'
        : 'welcome-bg-track mode-three-panel';
      track.innerHTML = orderedThree
        .map((item, idx) => {
          const itemClass = useSplitPanels ? 'welcome-split-card' : 'welcome-bg-panel';
          return `
            <div class="${itemClass}" data-panel-idx="${idx}" style="--split-i:${idx};">
              <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption)}" loading="eager" decoding="async" draggable="false" />
            </div>`;
        })
        .join('');

      recalcLayout(false);
    } else {
      const primary = rawImages[0] || {
        src: window.JOURNEY_FALLBACK_IMG,
        name: '',
        caption: WC.imageCaption || ''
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
            <img id="welcomeSingleImg" src="${escapeHtml(primary.src)}" alt="${escapeHtml(primary.caption)}" data-welcome-managed="1" loading="eager" decoding="async" draggable="false" />
          </div>
        `;
      }

      const probeImg = track.querySelector('img');
      let singleEvaluated = false;

      const evaluateSingleRatio = () => {
        if (singleEvaluated || !probeImg) return;
        singleEvaluated = true;

        if (isUltrawide21x9(probeImg)) {
          mode = 'panorama';
          panoramaRatio = probeImg.naturalWidth / probeImg.naturalHeight;
          if (useSplitPanels) {
            const estRenderedW = (viewport.clientHeight || window.innerHeight) * panoramaRatio;
            const hasCustomPano = cfg.panoramaSplitCount !== undefined && cfg.panoramaSplitCount !== null && cfg.panoramaSplitCount !== '';
            const panoCount = hasCustomPano
              ? clampSplitCount(cfg.panoramaSplitCount)
              : Math.max(3, Math.min(MAX_SPLIT_PANELS, Math.round(estRenderedW / Math.max(1, (viewport.clientWidth || window.innerWidth) * 0.44))));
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
        probeImg.addEventListener('load', evaluateSingleRatio);
        probeImg.addEventListener('error', () => renderStaticFallback(primary.caption));
        if (probeImg.complete && probeImg.naturalWidth > 0) evaluateSingleRatio();
      }
      if (!singleEvaluated) recalcLayout(false);
    }

    function openCurrentWelcomeLightbox(triggerEl) {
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

    if (prevBtn) prevBtn.addEventListener('click', () => stepPan(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepPan(1));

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
            try { viewport.setPointerCapture(e.pointerId); } catch (_err) {}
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
      const wasHorizontalDrag = gestureAxis === 'x';
      const dx = e.clientX - startX;
      pointerActive = false;
      pointerId = null;
      gestureAxis = null;
      viewport.classList.remove('is-dragging');

      if (viewport.releasePointerCapture) {
        try { viewport.releasePointerCapture(e.pointerId); } catch (_err) {}
      }
      if (!wasHorizontalDrag) return;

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
        const clickedCard = e.target.closest('.welcome-split-card, .welcome-bg-panel');
        if (clickedCard) {
          const cardIdx = Number(clickedCard.dataset.panelIdx);
          if (Number.isFinite(cardIdx) && cardIdx !== activePanel) {
            goToPanel(cardIdx, false);
            return;
          }
        }
      }
      openCurrentWelcomeLightbox(viewport);
    });

    viewport.addEventListener('keydown', (e) => {
      if (e.target !== viewport) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCurrentWelcomeLightbox(viewport);
      }
    });

    if (typeof ResizeObserver === 'function') {
      if (resizeObserver) resizeObserver.disconnect();
      resizeObserver = new ResizeObserver(() => {
        if (welcomePanApi) welcomePanApi.recalc();
      });
      resizeObserver.observe(viewport);
    }

    welcomePanApi = {
      recalc: () => recalcLayout(true),
      step: stepPan,
      canPan: () => isPanEnabled
    };
  }

  /* =========================================================================
     2. INTRO ĐỒNG BỘ 5 MẢNH → CHẶNG 01 (Wordmark cong + TA-DUM + Diagonal Slash)
     ========================================================================= */
  function captureWelcomePanels(trackEl) {
    const vw = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1280);
    const vh = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 720);
    if (!trackEl) return [];
    const cfg = window.JOURNEY_WELCOME_CONFIG || {};
    const offsetMode = cfg.splitOffsetMode === 'window' ? 'window' : 'strip';

    let candidates = Array.from(trackEl.querySelectorAll('.welcome-split-pane'));
    let isContinuous = true;
    if (!candidates.length) {
      candidates = Array.from(trackEl.querySelectorAll('.welcome-split-card'));
      isContinuous = false;
    }
    if (!candidates.length) {
      candidates = Array.from(trackEl.querySelectorAll('.welcome-bg-panel'));
      isContinuous = true;
    }

    // Ảnh đơn chưa chia mảnh -> cắt ảo 5 dải dọc đều nhau để giữ nhịp chuyển cảnh đồng bộ
    if (candidates.length === 1 && !candidates[0].classList.contains('welcome-split-pane')) {
      const singleImg = candidates[0].querySelector('img');
      if (singleImg && singleImg.src) {
        const imgRect = singleImg.getBoundingClientRect();
        const slices = 5;
        const sliceW = vw / slices;
        return Array.from({ length: slices }, (_, i) => {
          const left = i * sliceW;
          const width = i === slices - 1 ? vw - left : sliceW;
          return {
            src: singleImg.currentSrc || singleImg.src,
            left,
            top: 0,
            width,
            height: vh,
            radius: '0px',
            alignX: 0,
            alignY: 0,
            imgLeft: imgRect.left - left,
            imgTop: imgRect.top,
            imgWidth: imgRect.width,
            imgHeight: imgRect.height,
            originX: vw / 2 - imgRect.left,
            originY: vh / 2 - imgRect.top,
            imgAlignX: 0,
            imgAlignY: 0,
            isContinuous: true
          };
        });
      }
    }

    const captured = [];
    candidates.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4 || rect.right <= 0 || rect.left >= vw) return;
      const img = el.querySelector('img');
      if (!img) return;
      const imgRect = img.getBoundingClientRect();
      const computed = getComputedStyle(el);
      const rawOx = parseFloat(el.style.getPropertyValue('--ox')) || 0;
      const rawOy = parseFloat(el.style.getPropertyValue('--oy')) || 0;

      captured.push({
        src: img.currentSrc || img.src,
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        radius: computed.borderRadius || '0px',
        alignX: -rawOx,
        alignY: -rawOy,
        imgLeft: imgRect.left - rect.left,
        imgTop: imgRect.top - rect.top,
        imgWidth: imgRect.width,
        imgHeight: imgRect.height,
        // Giữ cùng tâm phóng giữa màn hình để cành hoa vắt qua 4 khe không bị lệch nét
        originX: isContinuous ? vw / 2 - imgRect.left : imgRect.width / 2,
        originY: isContinuous ? vh / 2 - imgRect.top : imgRect.height / 2,
        imgAlignX: isContinuous && offsetMode === 'window' ? rawOx : 0,
        imgAlignY: isContinuous && offsetMode === 'window' ? rawOy : 0,
        isContinuous
      });
    });

    return captured;
  }

  function playNetflixIntro(targetScreenEl) {
    const cfg = window.JOURNEY_WELCOME_CONFIG || {};
    if (isNetflixIntroPlaying) return;
    if (
      cfg.enableNetflixIntro === false ||
      prefersReducedMotion() ||
      currentScreenIdx !== 0 ||
      !targetScreenEl
    ) {
      scrollToScreen(targetScreenEl, 0, { dismissWelcomeOnArrive: true });
      return;
    }

    isNetflixIntroPlaying = true;
    cancelGlide(true);

    // Nạp sớm ảnh Chặng 01 để lộ ra sắc nét ngay khi 5 mảnh tách mở
    targetScreenEl.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });

    const introEl = document.getElementById('node-intro');
    const trackEl = document.getElementById('welcomeBgTrack');
    const panels = captureWelcomePanels(trackEl);
    const gutterColor = String(cfg.splitGapColor || '#1f0915');
    const skipText = String(WC.netflixSkipButton || 'Bỏ qua ✕');
    const accent = String(cfg.netflixAccentColor || '#e50914');

    // Sinh bản sao 5 mảnh thật khớp vị trí từng pixel + độ lệch từ giữa ra 2 bên
    const centerIdx = (panels.length - 1) / 2;
    const maxDist = Math.max(1, centerIdx);
    const colPalette = [accent, '#ec4899', '#ff6b9d', '#db2777', '#fb7185'];

    const panelsHtml = panels.map((p, i) => {
      const dist = Math.abs(i - centerIdx);
      const distNorm = dist / maxDist;
      const exitClass = i % 2 === 0 ? 'nf-exit-up' : 'nf-exit-down';
      const exitDelay = (dist * 0.068).toFixed(3);
      const sheenDelay = (dist * 0.055).toFixed(3);
      // Giữ mảnh giữa sáng rõ, hai bên dịu tối nhẹ tạo chiều sâu điện ảnh
      const tintOp = (0.14 + distNorm * 0.34).toFixed(2);
      return `
        <div
          class="nf-panel-clone ${exitClass}"
          style="left:${p.left.toFixed(1)}px;top:${p.top.toFixed(1)}px;width:${p.width.toFixed(1)}px;height:${p.height.toFixed(1)}px;border-radius:${escapeHtml(p.radius)};--align-x:${p.alignX.toFixed(1)}px;--align-y:${p.alignY.toFixed(1)}px;--img-align-x:${p.imgAlignX.toFixed(1)}px;--img-align-y:${p.imgAlignY.toFixed(1)}px;--exit-delay:${exitDelay}s;--sheen-delay:${sheenDelay}s;--tint-op:${tintOp};"
        >
          <div class="nf-panel-media">
            <img src="${escapeHtml(p.src)}" alt="" decoding="sync" draggable="false" style="left:${p.imgLeft.toFixed(2)}px;top:${p.imgTop.toFixed(2)}px;width:${p.imgWidth.toFixed(2)}px;height:${p.imgHeight.toFixed(2)}px;transform-origin:${p.originX.toFixed(2)}px ${p.originY.toFixed(2)}px;" />
          </div>
          <div class="nf-panel-tint"></div>
          <div class="nf-panel-sheen"></div>
          <div class="nf-panel-edge"></div>
        </div>
      `;
    }).join('');

    // Sinh tia sáng mảnh ngay trong từng khe dọc giữa 5 mảnh + hào quang cột đồng bộ
    const seamBeams = [];
    for (let i = 0; i < panels.length - 1; i++) {
      const rightEdge = panels[i].left + panels[i].width;
      const nextLeft = panels[i + 1].left;
      const gapW = Math.max(4, nextLeft - rightEdge);
      const centerX = (rightEdge + nextLeft) / 2;
      const seamDist = Math.abs(i + 0.5 - centerIdx);
      seamBeams.push(
        `<span class="nf-seam-beam" style="--sx-pos:${centerX.toFixed(1)}px;--sw:${gapW.toFixed(1)}px;--sc:${colPalette[i % colPalette.length]};--sdelay:${(seamDist * 0.055).toFixed(3)}s;"></span>`
      );
    }

    const colWashes = panels.map((p, i) => {
      const dist = Math.abs(i - centerIdx);
      return `<span class="nf-col-wash" style="--cx:${p.left.toFixed(1)}px;--cw:${p.width.toFixed(1)}px;--cc:${colPalette[i % colPalette.length]};--cdelay:${(dist * 0.068).toFixed(3)}s;"></span>`;
    });

    const overlay = document.createElement('div');
    overlay.className = 'netflix-intro-overlay';
    overlay.style.setProperty('--nf-gutter', gutterColor);
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', String(WC.title || 'Chuyển cảnh mở đầu'));
    overlay.innerHTML = `
      <div class="nf-gutter-bg" aria-hidden="true"></div>
      <div class="nf-panels-layer" aria-hidden="true">${panelsHtml}</div>
      <div class="nf-radial-glow" aria-hidden="true"></div>
      <div class="nf-spectrum-layer" aria-hidden="true">${seamBeams.join('')}${colWashes.join('')}</div>
      <div class="nf-diag-slash-wrap" aria-hidden="true">
        <div class="nf-diag-slash-line"></div>
      </div>
      <div class="nf-flash" aria-hidden="true"></div>
      <button type="button" class="nf-skip-btn">${escapeHtml(skipText)}</button>
    `;

    // Hạ nhẹ UI trên màn Welcome thật ngay khi lớp bản sao phủ kín
    if (introEl) introEl.classList.add('is-intro-launching');
    document.body.appendChild(overlay);
    void overlay.offsetWidth;

    const blockScroll = (e) => { if (e.cancelable) e.preventDefault(); };
    container.addEventListener('wheel', blockScroll, { passive: false });
    container.addEventListener('touchmove', blockScroll, { passive: false });

    const timers = [];
    let finished = false;
    let jumpedToTarget = false;

    const commitEnterChapter1BehindOverlay = () => {
      if (jumpedToTarget) return;
      jumpedToTarget = true;
      dismissWelcomeHard();
      targetScreenEl.classList.remove('is-active');
      targetScreenEl.classList.add('is-synced-enter');
      container.classList.add('is-gliding');
      const targetTop = Math.max(
        0,
        container.scrollTop + (targetScreenEl.getBoundingClientRect().top - container.getBoundingClientRect().top)
      );
      container.scrollTop = targetTop;
      void container.offsetHeight;
      container.classList.remove('is-gliding');
      currentScreenIdx = screens.indexOf(targetScreenEl);
      screens.forEach((s) => ratios.set(s, s === targetScreenEl ? 1 : 0));
      runScrollFx();
    };

    const finishIntro = () => {
      if (finished) return;
      finished = true;
      timers.forEach((id) => clearTimeout(id));
      container.removeEventListener('wheel', blockScroll);
      container.removeEventListener('touchmove', blockScroll);
      commitEnterChapter1BehindOverlay();
      targetScreenEl.classList.remove('is-synced-enter');
      activateScreen(targetScreenEl);
      if (isWelcomeDismissed) container.scrollTop = 0;
      runScrollFx();
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      isNetflixIntroPlaying = false;
      activeNetflixCleanup = null;
    };

    activeNetflixCleanup = () => finishIntro();

    const skipBtn = overlay.querySelector('.nf-skip-btn');
    if (skipBtn) skipBtn.addEventListener('click', () => finishIntro());

    // Nhịp chuyển cảnh gọn mắt (không tiếng, không chữ): căn thẳng -> zoom & quét sáng -> tách rèm + đường cắt chéo Chặng 01
    requestAnimationFrame(() => {
      overlay.classList.add('is-align');
    });
    timers.push(setTimeout(() => {
      commitEnterChapter1BehindOverlay();
    }, 140));
    timers.push(setTimeout(() => {
      overlay.classList.add('is-glow');
    }, 240));
    timers.push(setTimeout(() => {
      overlay.classList.add('is-spectrum', 'is-flash');
    }, 780));
    timers.push(setTimeout(() => {
      overlay.classList.add('is-slash');
      targetScreenEl.classList.add('is-active');
    }, 880));
    timers.push(setTimeout(() => {
      updateTimelineUI(0, targetScreenEl.dataset.heroMode === 'true');
    }, 1180));
    timers.push(setTimeout(() => {
      overlay.classList.add('is-exiting');
    }, 1760));
    timers.push(setTimeout(() => {
      finishIntro();
    }, 2120));
  }

  /* =========================================================================
     3. LIGHTBOX
     ========================================================================= */
  function renderLightboxSlide() {
    const item = activeLightboxItems[activeLightboxIdx];
    if (!item) return;

    const total = activeLightboxItems.length;
    const hasMany = total > 1;
    lightboxPrev.classList.toggle('is-hidden', !hasMany);
    lightboxNext.classList.toggle('is-hidden', !hasMany);
    lightboxCounter.classList.toggle('is-hidden', !hasMany);
    if (hasMany) lightboxCounter.textContent = `${activeLightboxIdx + 1} / ${total}`;

    lightboxCaption.textContent = item.caption || '';
    lightboxImg.alt = item.caption || LBC.defaultAlt || 'Xem phóng to';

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

  function openLightbox(stageIdx, photoIdx, triggerEl) {
    openLightboxWithItems(getPhotosForStage(stageIdx), photoIdx, triggerEl);
  }

  /* =========================================================================
     3B. MÀN HÌNH KẾT (FINALE): CẢM ƠN 3–4s → CREDIT (credits.txt) → 2 NÚT & ẢNH NỀN
     ========================================================================= */
  function renderFinaleButtons() {
    if (!finaleButtonsRow) return;
    const rawList = Array.isArray(FC.buttons) && FC.buttons.length
      ? FC.buttons.slice(0, 2)
      : [
          { label: FC.replayButton || 'Quay lại từ đầu ↑', action: 'replay', href: '', style: 'primary' },
          { label: 'Xem lại credit ↺', action: 'replayCredits', href: '', style: 'secondary' }
        ];

    finaleButtonsRow.innerHTML = rawList
      .map((btn, idx) => {
        const label = String((btn && btn.label) || (idx === 0 ? 'Quay lại từ đầu ↑' : 'Xem lại credit ↺'));
        const isPrimary = (btn && btn.style) ? btn.style === 'primary' : idx === 0;
        const cls = `${isPrimary ? 'btn-primary-pink' : 'btn-secondary-pastel'} finale-action-btn`;
        const href = btn && btn.href ? String(btn.href).trim() : '';
        const action = (btn && btn.action) || (idx === 0 ? 'replay' : 'replayCredits');

        if (href && isSafeHref(href)) {
          const isExternal = /^https?:\/\//i.test(href);
          const extra = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
          return `<a class="${cls}" href="${escapeHtml(href)}"${extra}>${escapeHtml(label)}</a>`;
        }

        const idAttr = action === 'replay' && idx === 0 ? ' id="replayJourneyBtn"' : '';
        return `<button${idAttr} class="${cls}" type="button" data-finale-action="${escapeHtml(action)}">${escapeHtml(label)}</button>`;
      })
      .join('');
  }

  function preloadFinaleBackground() {
    if (!finaleSection || !finaleBgImg) return;
    const src = String(finaleCfg.backgroundImage || '').trim();
    finaleHasBg = false;
    finaleSection.classList.remove('has-finale-bg');

    if (!src) {
      finaleBgImg.removeAttribute('src');
      return;
    }

    const scrimOp = Number.isFinite(Number(finaleCfg.backgroundOverlayOpacity))
      ? clamp(Number(finaleCfg.backgroundOverlayOpacity), 0, 0.9)
      : 0.46;
    const blurVal = String(finaleCfg.backgroundBlur || '0px').trim() || '0px';
    finaleSection.style.setProperty('--finale-scrim-op', String(scrimOp));
    finaleSection.style.setProperty('--finale-bg-blur', blurVal);

    const probe = new Image();
    probe.onload = () => {
      if (probe.naturalWidth > 0) {
        finaleBgImg.src = src;
        finaleHasBg = true;
        finaleSection.classList.add('has-finale-bg');
      }
    };
    probe.onerror = () => {
      finaleHasBg = false;
      finaleSection.classList.remove('has-finale-bg');
      finaleBgImg.removeAttribute('src');
    };
    probe.src = src;
  }

  function loadCreditsText() {
    if (creditsLoadPromise) return creditsLoadPromise;
    const embeddedEl = document.getElementById('story-credits-txt');
    const embeddedRaw = embeddedEl ? embeddedEl.textContent : '';
    const filePath = String(finaleCfg.creditsFile || './credits.txt').trim();

    creditsLoadPromise = (async () => {
      if (filePath && window.location.protocol !== 'file:') {
        try {
          const res = await fetch(filePath, { cache: 'no-store' });
          if (res.ok) {
            const txt = await res.text();
            const probe = txt.trimStart().toLowerCase();
            // Chặn trường hợp server trả trang HTML 404/SPA thay vì file .txt
            if (txt.trim() && !probe.startsWith('<!doctype') && !probe.startsWith('<html')) {
              creditsRawText = txt;
              return creditsRawText;
            }
          }
        } catch (_err) {
          // Chuyển mượt sang nội dung dự phòng khi chạy Preview không có file riêng
        }
      }
      creditsRawText = embeddedRaw;
      return creditsRawText;
    })();

    return creditsLoadPromise;
  }

  function parseCreditsText(raw) {
    const defaultAlign = ['left', 'center', 'right'].includes(String(finaleCfg.creditsAlign || '').toLowerCase())
      ? String(finaleCfg.creditsAlign).toLowerCase()
      : 'center';

    let align = defaultAlign;
    const cleaned = String(raw || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const rawLines = cleaned.split('\n');
    const blocks = [];

    for (let i = 0; i < rawLines.length; i++) {
      const trimmed = rawLines[i].trim();
      if (trimmed.startsWith('#')) continue;

      const alignMatch = trimmed.match(/^\[ALIGN:\s*(left|center|right)\s*\]$/i);
      if (alignMatch) {
        align = alignMatch[1].toLowerCase();
        continue;
      }

      if (!trimmed) {
        if (blocks.length > 0 && blocks[blocks.length - 1].type !== 'gap') {
          blocks.push({ type: 'gap' });
        }
        continue;
      }

      if (/^-{3,}$/.test(trimmed)) {
        blocks.push({ type: 'divider' });
        continue;
      }

      const eqMatch = trimmed.match(/^={2,}\s*(.+?)\s*={2,}$/);
      if (eqMatch) {
        blocks.push({ type: 'heading', text: eqMatch[1] });
        continue;
      }

      const titleMatch = trimmed.match(/^\[TITLE\]\s*(.+)$/i);
      if (titleMatch) {
        blocks.push({ type: 'heading', text: titleMatch[1] });
        continue;
      }

      const secMatch = trimmed.match(/^\[SECTION\]\s*(.+)$/i);
      if (secMatch) {
        blocks.push({ type: 'section', text: secMatch[1] });
        continue;
      }

      const quoteMatch = trimmed.match(/^(?:\[QUOTE\]|>)\s*(.+)$/i);
      if (quoteMatch) {
        blocks.push({ type: 'quote', text: quoteMatch[1] });
        continue;
      }

      const pipeIdx = trimmed.indexOf('|');
      if (pipeIdx > 0 && pipeIdx < trimmed.length - 1) {
        blocks.push({
          type: 'pair',
          role: trimmed.slice(0, pipeIdx).trim(),
          name: trimmed.slice(pipeIdx + 1).trim()
        });
        continue;
      }

      blocks.push({ type: 'line', text: trimmed });
    }

    while (blocks.length > 0 && blocks[blocks.length - 1].type === 'gap') {
      blocks.pop();
    }
    return { align, blocks };
  }

  function renderCreditsRoll(parsed) {
    if (!finaleCreditsRoll) return 0;
    creditsResolvedAlign = parsed.align || 'center';
    finaleCreditsRoll.className = `finale-credits-roll credit-align-${creditsResolvedAlign}`;

    finaleCreditsRoll.innerHTML = parsed.blocks
      .map((b) => {
        if (b.type === 'gap') return '<div class="credit-gap" aria-hidden="true"></div>';
        if (b.type === 'divider') return '<div class="credit-divider" aria-hidden="true"></div>';
        if (b.type === 'heading') return `<h3 class="credit-heading">${escapeHtml(b.text)}</h3>`;
        if (b.type === 'section') return `<div class="credit-section">${escapeHtml(b.text)}</div>`;
        if (b.type === 'quote') return `<p class="credit-quote">${escapeHtml(b.text)}</p>`;
        if (b.type === 'pair') {
          return `<div class="credit-pair"><span class="credit-role">${escapeHtml(b.role)}</span><span class="credit-name">${escapeHtml(b.name)}</span></div>`;
        }
        return `<p class="credit-line">${escapeHtml(b.text)}</p>`;
      })
      .join('');

    return parsed.blocks.length;
  }

  function clearFinaleTimersAndAnim() {
    clearTimeout(finaleIntroTimer);
    clearTimeout(finaleCreditDelayTimer);
    clearTimeout(finaleCreditFallbackTimer);
    finaleIntroTimer = null;
    finaleCreditDelayTimer = null;
    finaleCreditFallbackTimer = null;
    if (finaleCreditAnim) {
      try { finaleCreditAnim.cancel(); } catch (_err) {}
      finaleCreditAnim = null;
    }
    if (finaleCreditsRoll) {
      finaleCreditsRoll.style.transform = '';
    }
  }

  function syncFinaleAria() {
    if (finaleIntroStage) finaleIntroStage.setAttribute('aria-hidden', String(finaleState !== 'intro'));
    if (finaleCreditsStage) finaleCreditsStage.setAttribute('aria-hidden', String(finaleState !== 'credits'));
    if (finaleEndStage) finaleEndStage.setAttribute('aria-hidden', String(finaleState !== 'end'));
    if (finaleSkipBtn) {
      if (finaleState === 'intro') {
        finaleSkipBtn.textContent = String(FC.skipToCreditsButton || 'Xem credit ›');
      } else if (finaleState === 'credits') {
        finaleSkipBtn.textContent = String(FC.skipCreditsButton || 'Bỏ qua credit ›');
      }
    }
  }

  function resetFinaleSequence() {
    clearFinaleTimersAndAnim();
    finaleState = 'idle';
    if (finaleSection) {
      finaleSection.classList.remove('is-phase-intro', 'is-phase-credits', 'is-phase-end');
    }
    syncFinaleAria();
  }

  function enterFinaleEndPhase() {
    if (!finaleSection) return;
    clearFinaleTimersAndAnim();
    finaleState = 'end';
    finaleSection.classList.remove('is-phase-intro', 'is-phase-credits');
    finaleSection.classList.add('is-phase-end');
    syncFinaleAria();
  }

  async function startFinaleCreditsPhase() {
    if (!finaleSection || !finaleCreditsViewport || !finaleCreditsRoll) {
      enterFinaleEndPhase();
      return;
    }
    clearFinaleTimersAndAnim();
    finaleState = 'credits';
    finaleSection.classList.remove('is-phase-intro', 'is-phase-end');
    finaleSection.classList.add('is-phase-credits');
    syncFinaleAria();

    await loadCreditsText();
    if (finaleState !== 'credits') return;

    const parsed = parseCreditsText(creditsRawText);
    const count = renderCreditsRoll(parsed);
    if (!count) {
      enterFinaleEndPhase();
      return;
    }

    // Đặt credit xuất phát ngay dưới mép đáy để không bị chớp hiện giữa màn hình
    const vpH = Math.max(240, finaleCreditsViewport.clientHeight || window.innerHeight);
    finaleCreditsRoll.style.transform = `translate3d(0, ${vpH}px, 0)`;

    finaleCreditDelayTimer = setTimeout(() => {
      if (finaleState !== 'credits') return;
      const contentH = Math.max(160, finaleCreditsRoll.scrollHeight || 420);
      const startY = Math.max(240, finaleCreditsViewport.clientHeight || window.innerHeight);
      const endY = -contentH;
      const totalDist = startY - endY;
      const speed = Number(finaleCfg.creditsSpeedPxPerSec) > 10 ? Number(finaleCfg.creditsSpeedPxPerSec) : 64;
      const minMs = Number(finaleCfg.creditsMinDurationMs) >= 3000 ? Number(finaleCfg.creditsMinDurationMs) : 11000;
      const maxMs = Number(finaleCfg.creditsMaxDurationMs) >= minMs ? Number(finaleCfg.creditsMaxDurationMs) : 65000;
      const durationMs = clamp(Math.round((totalDist / speed) * 1000), minMs, maxMs);

      if (typeof finaleCreditsRoll.animate === 'function') {
        finaleCreditAnim = finaleCreditsRoll.animate(
          [
            { transform: `translate3d(0, ${startY}px, 0)` },
            { transform: `translate3d(0, ${endY}px, 0)` }
          ],
          { duration: durationMs, easing: 'linear', fill: 'forwards' }
        );
        finaleCreditAnim.onfinish = () => {
          if (finaleState === 'credits') enterFinaleEndPhase();
        };
      } else {
        // Fallback nếu trình duyệt quá cũ không hỗ trợ Web Animations API
        finaleCreditsRoll.style.transition = `transform ${durationMs}ms linear`;
        void finaleCreditsRoll.offsetHeight;
        finaleCreditsRoll.style.transform = `translate3d(0, ${endY}px, 0)`;
        finaleCreditFallbackTimer = setTimeout(() => {
          finaleCreditsRoll.style.transition = '';
          if (finaleState === 'credits') enterFinaleEndPhase();
        }, durationMs + 120);
      }
    }, 180);
  }

  function startFinaleSequence() {
    if (!finaleSection || finaleState !== 'idle' || isScreenBlocked) return;
    clearFinaleTimersAndAnim();
    const introMs = Number.isFinite(Number(finaleCfg.introDurationMs))
      ? clamp(Number(finaleCfg.introDurationMs), 1000, 12000)
      : 3600;

    finaleSection.style.setProperty('--finale-intro-ms', `${introMs}ms`);
    finaleState = 'intro';
    finaleSection.classList.remove('is-phase-credits', 'is-phase-end');
    finaleSection.classList.add('is-phase-intro');
    syncFinaleAria();

    // Tải trước file credits.txt trong lúc chữ Cảm ơn đang hiện 3–4s
    loadCreditsText();

    finaleIntroTimer = setTimeout(() => {
      if (finaleState === 'intro') startFinaleCreditsPhase();
    }, introMs);
  }

  function advanceFinalePhase() {
    if (finaleState === 'intro') startFinaleCreditsPhase();
    else if (finaleState === 'credits') enterFinaleEndPhase();
  }

  function setCreditsSpeedMultiplier(rate) {
    if (!finaleCreditAnim) return;
    try {
      finaleCreditAnim.playbackRate = rate;
    } catch (_err) {}
  }

  /* =========================================================================
     4. RENDER 9 CHƯƠNG & TIMELINE
     ========================================================================= */
  function renderOptionalAudio(m, isHero) {
    if (!m.audio) return '';
    if (isHero) {
      return `
        <div class="hero-audio-wrap">
          <audio class="hero-media-audio" controls preload="metadata" src="${escapeHtml(m.audio)}"></audio>
        </div>
      `;
    }
    const label = m.audioLabel ? `<span class="collage-audio-label">🎧 ${escapeHtml(m.audioLabel)}</span>` : '';
    return `
      <div class="collage-audio-card">
        ${label}
        <audio class="collage-audio" controls preload="metadata" src="${escapeHtml(m.audio)}"></audio>
      </div>
    `;
  }

  function renderOptionalVideoEmbed(m) {
    if (!m.video) return '';
    const posterAttr = m.videoPoster ? ` poster="${escapeHtml(m.videoPoster)}"` : '';
    return `
      <div class="collage-video-embed">
        <video controls playsinline preload="metadata"${posterAttr} src="${escapeHtml(m.video)}"></video>
      </div>
    `;
  }

  function renderTopTimeline() {
    horizontalNodesEl.innerHTML = milestones
      .map(
        (m, idx) => `
        <button
          type="button"
          class="h-node-btn"
          data-target-id="node-${escapeHtml(m.id)}"
          data-stage-idx="${idx}"
          aria-label="${escapeHtml(m.label)}: ${escapeHtml(m.title)}"
          title="${escapeHtml(m.label)}: ${escapeHtml(m.title)}"
        >
          ${escapeHtml(m.stageNumber)}
        </button>`
      )
      .join('');
  }

  function renderMilestoneSection(m, idx) {
    const layout = m.layout || 'collage';
    const charStyle = buildCharStyleVars(m);
    const openPrefix = LBC.openPhotoPrefix || 'Phóng to ảnh:';

    if (layout === 'diagonal-split') {
      return `
        <section id="node-${escapeHtml(m.id)}" class="journey-screen screen-diagonal-split" data-screen-type="milestone" data-stage-idx="${idx}" data-hero-mode="true">
          <img class="diag-char-back" src="${escapeHtml(m.characterImage)}" alt="" aria-hidden="true" loading="eager" decoding="async" />
          <div class="diag-pink-wedge" aria-hidden="true"></div>
          <div class="diag-slash-line" aria-hidden="true"></div>
          <img class="diag-char-front" src="${escapeHtml(m.characterImage)}" alt="${escapeHtml(m.title)}" loading="eager" decoding="async"${charStyle} />
          <div class="diag-story-box">
            <div class="diag-story-inner">
              <span class="diag-stage-label">${escapeHtml(m.label)}</span>
              <h2 class="diag-title">${escapeHtml(m.title)}</h2>
              <p class="diag-desc">${escapeHtml(m.description)}</p>
              ${m.quote ? `<p class="diag-quote">${escapeHtml(m.quote)}</p>` : ''}
              ${renderOptionalAudio(m, true)}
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
    const layoutClass = items.length === 0 ? 'collage-layout is-single-col' : 'collage-layout';

    let photoOrder = 0;
    const mediaHtml = items
      .map((item) => {
        const isVideo = item.type === 'video' || /\.(mp4|webm|ogg)(\?.*)?$/i.test(String(item.src || ''));
        if (isVideo) {
          const posterAttr = item.poster ? ` poster="${escapeHtml(item.poster)}"` : '';
          return `
            <div class="collage-media-item">
              <video controls playsinline preload="metadata"${posterAttr} src="${escapeHtml(item.src)}" aria-label="${escapeHtml(item.caption || m.title)}"></video>
            </div>
          `;
        }
        const pIdx = photoOrder++;
        const caption = item.caption || m.title;
        return `
          <button
            type="button"
            class="collage-media-item collage-photo-item"
            data-stage-idx="${idx}"
            data-photo-idx="${pIdx}"
            aria-label="${escapeHtml(openPrefix)} ${escapeHtml(caption)}"
          >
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
          <div class="collage-gallery" data-count="${countAttr}">
            ${mediaHtml}
          </div>
        </div>
      </section>
    `;
  }

  function renderAll() {
    applyContentTexts();
    setupWelcomeHero();
    renderTopTimeline();
    dynamicMount.innerHTML = milestones.map((m, idx) => renderMilestoneSection(m, idx)).join('');
    screens = Array.from(container.querySelectorAll('.journey-screen'));
    milestoneEls = Array.from(dynamicMount.querySelectorAll('.journey-screen'));
    measureNodeCenters();
    attachImageFallbacks();
  }

  function measureNodeCenters() {
    const buttons = horizontalNodesEl.querySelectorAll('.h-node-btn');
    nodeCenters = Array.from(buttons).map((btn) => btn.offsetLeft + btn.offsetWidth / 2);
  }

  function setCssVarIfChanged(el, name, nextVal) {
    let map = lastVarValues.get(el);
    if (!map) {
      map = Object.create(null);
      lastVarValues.set(el, map);
    }
    if (map[name] === nextVal) return;
    map[name] = nextVal;
    el.style.setProperty(name, nextVal);
  }

  function updateTrackFillSmooth(containerTop, tops) {
    if (nodeCenters.length < 2 || milestoneEls.length < 2) return;
    if (nodeCenters[0] === 0 && nodeCenters[1] === 0) measureNodeCenters();
    if (nodeCenters[0] === nodeCenters[1]) return;

    const relTops = tops.map((t) => t - containerTop);
    const lastIdx = milestoneEls.length - 1;
    let floatIdx = 0;

    if (relTops[0] >= 0) floatIdx = 0;
    else if (relTops[lastIdx] <= 0) floatIdx = lastIdx;
    else {
      for (let i = 0; i < lastIdx; i++) {
        if (relTops[i] <= 0 && relTops[i + 1] >= 0) {
          floatIdx = i + clamp(-relTops[i] / Math.max(1, relTops[i + 1] - relTops[i]), 0, 1);
          break;
        }
      }
    }

    const lo = Math.floor(floatIdx);
    const hi = Math.min(lastIdx, Math.ceil(floatIdx));
    const startCenter = nodeCenters[0];
    const targetCenter = nodeCenters[lo] + (nodeCenters[hi] - nodeCenters[lo]) * (floatIdx - lo);
    trackFillEl.classList.add('is-scrubbing');
    trackFillEl.style.left = `${startCenter}px`;
    trackFillEl.style.width = `${Math.max(0, targetCenter - startCenter).toFixed(1)}px`;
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
        if (isWelcomeDismissed) continue;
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
  }

  function scheduleScrollFx() {
    if (scrollFxRaf === null) scrollFxRaf = requestAnimationFrame(runScrollFx);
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

    const total = milestones.length;
    const currentItem = milestones[activeStageIdx];
    if (currentItem) {
      stageBadgeEl.textContent = `${currentItem.label} / ${String(total).padStart(2, '0')}`;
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

  function activateScreen(el) {
    if (!el) return;
    const nextIdx = screens.indexOf(el);
    if (nextIdx !== -1 && nextIdx !== currentScreenIdx) {
      currentScreenIdx = nextIdx;
      if (window.JourneyBGM) window.JourneyBGM.pauseAllNodeMedia();
    }
    el.classList.add('is-active');
    if (el.dataset.screenType === 'milestone') {
      updateTimelineUI(Number(el.dataset.stageIdx), el.dataset.heroMode === 'true');
    } else {
      updateTimelineUI(null, false);
      if (el === finaleSection && !isScreenBlocked) {
        startFinaleSequence();
      }
    }
  }

  function syncActiveFromRatios() {
    let bestEl = null;
    let bestScore = 0;
    ratios.forEach((score, el) => {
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

      if (t < 1) glideRafId = requestAnimationFrame(frame);
      else {
        glideRafId = null;
        container.scrollTop = targetTop;
        container.classList.remove('is-gliding');
        runScrollFx();
        if (onComplete) onComplete();
      }
    }

    glideRafId = requestAnimationFrame(frame);
  }

  function scrollToScreen(screenEl, stageIdxOverride, opts) {
    if (!screenEl) return;
    const targetIdx = screens.indexOf(screenEl);
    const isSwitching = targetIdx !== -1 && targetIdx !== currentScreenIdx;
    if (targetIdx > 0 || (typeof stageIdxOverride === 'number' && stageIdxOverride >= 0)) {
      setWelcomeLocked(false);
    }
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
      if (opts && opts.dismissWelcomeOnArrive && lockWelcomeOneWay) {
        dismissWelcomeHard();
        container.classList.add('is-gliding');
        container.scrollTop = 0;
        void container.offsetHeight;
        container.classList.remove('is-gliding');
        currentScreenIdx = screens.indexOf(screenEl);
        screens.forEach((s) => ratios.set(s, s === screenEl ? 1 : 0));
      }
      activateScreen(screenEl);
      if (opts && opts.relockWelcome && targetIdx === 0 && lockWelcomeEnabled) {
        setWelcomeLocked(true);
      }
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

  function bindEvents() {
    // Chuyển nhanh đến chặng tương ứng khi bấm nút tròn trên thanh timeline
    if (horizontalNodesEl) {
      horizontalNodesEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.h-node-btn');
        if (!btn) return;
        const target = document.getElementById(btn.dataset.targetId);
        if (target) scrollToScreen(target, Number(btn.dataset.stageIdx));
      });
    }

    // Chạy hiệu ứng mở màn đồng bộ 5 mảnh -> Chặng 01 khi bấm "Bắt đầu hành trình"
    const startBtn = document.getElementById('startJourneyBtn');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        if (isScreenBlocked || isNetflixIntroPlaying) return;
        const first = milestones[0] && document.getElementById(`node-${milestones[0].id}`);
        if (first) playNetflixIntro(first);
      });
    }

    if (finaleButtonsRow) {
      finaleButtonsRow.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-finale-action]');
        if (!btn) return;
        const action = btn.dataset.finaleAction;
        if (action === 'replay') {
          if (lockWelcomeOneWay) restoreWelcomeFromReplay();
          else scrollToScreen(screens[0], null, { relockWelcome: true });
        } else if (action === 'replayCredits') {
          startFinaleCreditsPhase();
        }
      });
    }

    if (finaleSkipBtn) {
      finaleSkipBtn.addEventListener('click', () => advanceFinalePhase());
    }

    if (finaleCreditsViewport) {
      const speedUp = () => setCreditsSpeedMultiplier(3);
      const speedNormal = () => setCreditsSpeedMultiplier(1);
      finaleCreditsViewport.addEventListener('pointerdown', speedUp);
      window.addEventListener('pointerup', speedNormal);
      window.addEventListener('pointercancel', speedNormal);
      finaleCreditsViewport.addEventListener('pointerleave', speedNormal);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const vh = Math.max(1, container.clientHeight);
        entries.forEach((entry) => {
          if (entry.target.id === 'node-intro' && isWelcomeDismissed) {
            ratios.set(entry.target, 0);
            return;
          }
          const visibleRatio = entry.intersectionRatio;
          const visibleViewportFrac = entry.intersectionRect ? entry.intersectionRect.height / vh : 0;
          ratios.set(entry.target, Math.max(visibleRatio, visibleViewportFrac));

          if (visibleRatio >= 0.32 || visibleViewportFrac >= 0.42) {
            if (!isJumping || entry.target === jumpTargetEl) entry.target.classList.add('is-active');
          } else if (!entry.isIntersecting && entry.target.id !== 'node-intro') {
            entry.target.classList.remove('is-active');
            if (entry.target === finaleSection) {
              resetFinaleSequence();
            }
          }
        });
        if (isJumping || isNetflixIntroPlaying || isWelcomeLocked) return;
        syncActiveFromRatios();
      },
      { root: container, threshold: [0, 0.01, 0.15, 0.32, 0.45, 0.6, 0.8] }
    );

    screens.forEach((s) => {
      ratios.set(s, s.id === 'node-intro' ? 1 : 0);
      observer.observe(s);
    });

    container.addEventListener('scroll', () => {
      if (isWelcomeLocked && container.scrollTop !== 0) {
        container.scrollTop = 0;
        return;
      }
      scheduleScrollFx();
    }, { passive: true });
    container.addEventListener('wheel', (e) => {
      if (isWelcomeLocked) {
        if (!e.ctrlKey && e.cancelable) e.preventDefault();
        return;
      }
      cancelGlide(false);
    }, { passive: false });
    container.addEventListener('touchmove', (e) => {
      if (isWelcomeLocked && e.cancelable) e.preventDefault();
    }, { passive: false });
    container.addEventListener('mousedown', (e) => {
      if (isWelcomeLocked && e.button === 1) e.preventDefault();
    });
    container.addEventListener('touchstart', () => {
      if (!isWelcomeLocked) cancelGlide(false);
    }, { passive: true });

    let resizeRaf = null;
    window.addEventListener('resize', () => {
      syncViewportBlocker();
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (isWelcomeLocked) container.scrollTop = 0;
        if (isWelcomeDismissed && currentScreenIdx === 0 && screens.length > 1) {
          currentScreenIdx = 1;
        }
        if (welcomePanApi) welcomePanApi.recalc();
        measureNodeCenters();
        runScrollFx();
        const active = screens[currentScreenIdx];
        if (active && active.dataset.screenType === 'milestone') {
          updateTrackFillPosition(Number(active.dataset.stageIdx));
        }
      });
    });

    window.addEventListener('orientationchange', () => {
      setTimeout(syncViewportBlocker, 80);
    });

    window.addEventListener('load', () => {
      syncViewportBlocker();
      if (isWelcomeLocked) container.scrollTop = 0;
      if (welcomePanApi) welcomePanApi.recalc();
      measureNodeCenters();
      runScrollFx();
    });

    window.addEventListener('keydown', (e) => {
      if (isScreenBlocked) return;

      if (isNetflixIntroPlaying) {
        if (e.key === 'Escape' && activeNetflixCleanup) activeNetflixCleanup();
        return;
      }

      if (e.key === 'Escape' && finaleSection && finaleSection.classList.contains('is-active') && !lightboxModal.classList.contains('is-open')) {
        if (finaleState === 'intro' || finaleState === 'credits') {
          e.preventDefault();
          advanceFinalePhase();
          return;
        }
      }

      if (lightboxModal.classList.contains('is-open')) {
        if (e.key === 'Escape') closeLightbox();
        else if (e.key === 'ArrowLeft') stepLightbox(-1);
        else if (e.key === 'ArrowRight') stepLightbox(1);
        else if (e.key === 'Tab') {
          const focusables = [lightboxClose, lightboxPrev, lightboxNext].filter(
            (el) => el && !el.classList.contains('is-hidden')
          );
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (!focusables.includes(document.activeElement)) { e.preventDefault(); first.focus(); }
          else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
        return;
      }

      const tag = e.target && e.target.tagName ? e.target.tagName : '';
      if (['INPUT', 'TEXTAREA', 'SELECT', 'AUDIO', 'VIDEO'].includes(tag) || (e.target && e.target.isContentEditable)) {
        return;
      }

      if (isWelcomeLocked) {
        if (e.key === 'ArrowLeft' && welcomePanApi && welcomePanApi.canPan()) {
          e.preventDefault();
          welcomePanApi.step(-1);
        } else if (e.key === 'ArrowRight' && welcomePanApi && welcomePanApi.canPan()) {
          e.preventDefault();
          welcomePanApi.step(1);
        } else if (
          ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key) ||
          (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A' && !(e.target && e.target.id === 'welcomeBgViewport'))
        ) {
          e.preventDefault();
        }
        return;
      }

      const minNavIdx = isWelcomeDismissed ? 1 : 0;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        if (currentScreenIdx < screens.length - 1) {
          e.preventDefault();
          scrollToScreen(screens[currentScreenIdx + 1]);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        if (currentScreenIdx > minNavIdx) {
          e.preventDefault();
          scrollToScreen(screens[currentScreenIdx - 1]);
        }
      } else if (e.key === 'ArrowLeft' && currentScreenIdx === 0 && !isWelcomeDismissed && welcomePanApi && welcomePanApi.canPan()) {
        e.preventDefault();
        welcomePanApi.step(-1);
      } else if (e.key === 'ArrowRight' && currentScreenIdx === 0 && !isWelcomeDismissed && welcomePanApi && welcomePanApi.canPan()) {
        e.preventDefault();
        welcomePanApi.step(1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        if (isWelcomeDismissed && screens[1]) {
          scrollToScreen(screens[1], 0);
        } else {
          scrollToScreen(screens[0], null, { relockWelcome: true });
        }
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToScreen(screens[screens.length - 1], null);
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
      const btn = e.target.closest('.collage-photo-item');
      if (!btn) return;
      openLightbox(Number(btn.dataset.stageIdx), Number(btn.dataset.photoIdx), btn);
    });

    lightboxImg.addEventListener('load', () => { lightboxImg.style.opacity = '1'; });
    lightboxImg.addEventListener('error', () => {
      if (!lightboxModal.classList.contains('is-open')) return;
      if (lightboxImg.getAttribute('src') !== window.JOURNEY_FALLBACK_IMG) {
        lightboxImg.src = window.JOURNEY_FALLBACK_IMG;
      }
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

  renderAll();
  preloadFinaleBackground();
  loadCreditsText();
  setWelcomeLocked(lockWelcomeEnabled);
  bindEvents();
  syncViewportBlocker();
})();
