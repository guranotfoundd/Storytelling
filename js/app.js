// =========================================================================
// TOAST HELPER + JOURNEY RENDERER, SCROLL CONTROLLER, PARALLAX & LIGHTBOX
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
    }, durationMs || 3000);
  };
})();

(function () {
  const milestones = Array.isArray(window.JOURNEY_MILESTONES) ? window.JOURNEY_MILESTONES : [];
  const container = document.getElementById('journeyContainer');
  const dynamicMount = document.getElementById('dynamicNodesMount');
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

  if (!container || !dynamicMount || !topBar || !trackFillEl || !horizontalNodesEl || !stageBadgeEl) {
    return;
  }

  // Giữ false để animation vẫn chạy bình thường khi máy tắt Visual Effects
  const RESPECT_SYSTEM_REDUCED_MOTION = false;
  const reducedMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () =>
    RESPECT_SYSTEM_REDUCED_MOTION && Boolean(reducedMotionQuery && reducedMotionQuery.matches);

  let screens = [];
  let milestoneEls = [];
  let currentScreenIdx = 0;
  let glideRafId = null;
  let scrollFxRaf = null;
  let isJumping = false;
  let jumpTargetEl = null;
  let activeLightboxItems = [];
  let activeLightboxIdx = 0;
  let lightboxTriggerEl = null;
  let lightboxClearToken = 0;
  let welcomePanApi = null;
  const ratios = new Map();
  const lastVarValues = new WeakMap();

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

  function buildCharStyleVars(m) {
    const vars = [];
    if (m.characterScale !== undefined && m.characterScale !== null && m.characterScale !== '') {
      const numScale = Number(m.characterScale);
      if (Number.isFinite(numScale) && numScale > 0) {
        vars.push(`--char-scale:${numScale}`);
      }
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
      .map((item) => ({
        src: item.src,
        caption: item.caption || m.title || ''
      }));
  }

  // Khởi tạo màn hình mở đầu (Full Background + Split Panels + Conditional Pan)
  function setupWelcomeHero() {
    const cfg = window.JOURNEY_WELCOME_CONFIG || {};
    const introSection = document.getElementById('node-intro');
    const viewport = document.getElementById('welcomeBgViewport');
    const track = document.getElementById('welcomeBgTrack');
    const prevBtn = document.getElementById('welcomePanPrev');
    const nextBtn = document.getElementById('welcomePanNext');
    const controlsEl = document.getElementById('welcomeControls');
    const progressEl = document.getElementById('welcomePanProgress');
    const progressThumb = document.getElementById('welcomePanProgressThumb');
    const tagEl = document.getElementById('welcomeTag');
    const titleEl = document.getElementById('welcomeTitle');
    const subtitleEl = document.getElementById('welcomeSubtitle');

    if (tagEl && cfg.tag) tagEl.textContent = cfg.tag;
    if (titleEl && cfg.title) titleEl.textContent = cfg.title;
    if (subtitleEl && cfg.subtitle) subtitleEl.textContent = cfg.subtitle;

    if (!introSection || !viewport || !track) return;

    let useSplitPanels = cfg.splitPanels !== false;
    const MAX_SPLIT_PANELS = 8;

    function clampSplitCount(val) {
      const n = Math.round(Number(val));
      if (!Number.isFinite(n)) return 3;
      return Math.max(1, Math.min(MAX_SPLIT_PANELS, n));
    }

    const rawWeights = Array.isArray(cfg.splitWeights)
      ? cfg.splitWeights.map(Number).filter((w) => Number.isFinite(w) && w > 0)
      : [];
    const hasExplicitSplitCount = cfg.splitCount !== undefined && cfg.splitCount !== null && cfg.splitCount !== '';
    const defaultSplitCount = hasExplicitSplitCount
      ? clampSplitCount(cfg.splitCount)
      : (rawWeights.length >= 1 ? clampSplitCount(rawWeights.length) : 3);

    function resolveWeightsForCount(count) {
      const safeCount = clampSplitCount(count);
      if (rawWeights.length === safeCount) {
        return rawWeights;
      }
      return Array(safeCount).fill(1);
    }

    let staticWeights = hasExplicitSplitCount
      ? resolveWeightsForCount(defaultSplitCount)
      : (rawWeights.length >= 1 ? rawWeights.slice(0, MAX_SPLIT_PANELS) : Array(defaultSplitCount).fill(1));
    let activeSplitCount = staticWeights.length;
    const cfgGap = Number.isFinite(Number(cfg.splitGap)) ? Math.max(0, Number(cfg.splitGap)) : 8;
    const cfgRadius = Number.isFinite(Number(cfg.splitRadius)) ? Math.max(0, Number(cfg.splitRadius)) : 18;
    const cfgPadY = Number.isFinite(Number(cfg.splitPadY)) ? Math.max(0, Number(cfg.splitPadY)) : 10;

    if (introSection && cfg.splitGapColor) {
      introSection.style.setProperty('--welcome-gutter', String(cfg.splitGapColor));
    }

    const rawImages = Array.isArray(cfg.images)
      ? cfg.images
          .map((item) => {
            if (typeof item === 'string') return { src: item, name: '', caption: cfg.title || 'Ảnh mở đầu' };
            if (item && item.src) return { src: item.src, name: item.name || '', caption: item.caption || cfg.title || 'Ảnh mở đầu' };
            return null;
          })
          .filter(Boolean)
      : [];

    const PANORAMA_MIN_RATIO = 2.1;

    function getViewportSize() {
      return {
        w: Math.max(1, viewport.clientWidth || window.innerWidth || 1280),
        h: Math.max(1, viewport.clientHeight || window.innerHeight || 720)
      };
    }

    function getSplitMetrics(totalW, panelCount) {
      const refW = Math.max(1, viewportW || totalW || window.innerWidth || 1280);
      const isCompact = refW <= 860;
      const safeCount = Math.max(1, panelCount || 1);
      let gap = isCompact ? Math.min(cfgGap, 6) : cfgGap;
      const padY = isCompact ? Math.min(cfgPadY, 8) : cfgPadY;

      // Tự siết nhẹ khe hở & bo góc khi chẻ 6–8 mảnh để ảnh không bị bóp quá hẹp trên màn nhỏ
      if (isCompact && safeCount >= 6) {
        gap = Math.min(gap, 4);
      } else if (!isCompact && safeCount >= 7) {
        gap = Math.min(gap, 6);
      }

      const padX = gap;
      const approxPaneW = (Math.max(1, totalW) - padX * 2 - gap * Math.max(0, safeCount - 1)) / safeCount;
      const maxNiceRadius = Math.max(4, Math.floor(approxPaneW * 0.28));
      const baseRadius = isCompact ? Math.min(cfgRadius, 14) : cfgRadius;
      const radius = safeCount >= 2 ? Math.min(baseRadius, maxNiceRadius) : baseRadius;

      return { gap, radius, padX, padY };
    }

    function computeSplitLayout(totalW, totalH, weights, gap, padX, padY) {
      const count = weights.length;
      const innerW = Math.max(count, Math.round(totalW) - padX * 2 - gap * (count - 1));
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
      return widths.map((w) => {
        const pane = { left: x, top: padY, width: w, height: innerH };
        x += w + gap;
        return pane;
      });
    }

    function buildSplitStripHtml(src, altText, count) {
      const safeCount = clampSplitCount(count);
      const staggerStep = safeCount >= 6 ? '0.055s' : '0.08s';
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
      const { gap, radius, padX, padY } = getSplitMetrics(totalW, weights.length);
      viewport.style.setProperty('--split-radius', `${radius}px`);
      const safeW = Math.max(1, Math.round(totalW));
      const safeH = Math.max(1, Math.round(totalH));
      stripEl.style.width = `${safeW}px`;
      stripEl.style.height = `${safeH}px`;

      const panes = computeSplitLayout(safeW, safeH, weights, gap, padX, padY);
      stripEl.querySelectorAll('.welcome-split-pane').forEach((paneEl, i) => {
        const geom = panes[i];
        if (!geom) return;
        paneEl.style.left = `${geom.left}px`;
        paneEl.style.top = `${geom.top}px`;
        paneEl.style.width = `${geom.width}px`;
        paneEl.style.height = `${geom.height}px`;

        const img = paneEl.querySelector('img');
        if (img) {
          img.style.left = `${-geom.left}px`;
          img.style.top = `${-geom.top}px`;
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
      try {
        return decodeURIComponent(last);
      } catch (_err) {
        return last;
      }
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
      : [{ src: window.JOURNEY_FALLBACK_IMG, caption: cfg.title || 'Ảnh mở đầu' }];
    let activePanel = 0;
    let panelRestingX = [0, 0, 0];
    let currentX = 0;
    let minX = 0;
    let maxX = 0;
    let { w: viewportW, h: viewportH } = getViewportSize();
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
      viewportW = getViewportSize().w;
      const targetX = panelRestingX[activePanel] !== undefined
        ? panelRestingX[activePanel]
        : -activePanel * viewportW;
      syncThreePanelActiveClasses();
      setTrackX(targetX, Boolean(instant));
      updatePanUI();
    }

    function recalcLayout(preserveRatio) {
      const sz = getViewportSize();
      viewportW = sz.w;
      viewportH = sz.h;

      if (mode === 'three-panel') {
        if (useSplitPanels) {
          const { gap, radius, padY } = getSplitMetrics(viewportW, 3);
          viewport.style.setProperty('--split-radius', `${radius}px`);
          const peek = Math.round(clamp(viewportW * 0.078, 28, 118));
          const cardW = Math.max(120, Math.round(viewportW - peek * 2 - gap * 2));
          const cardH = Math.max(120, Math.round(viewportH - padY * 2));
          const padX = gap;
          const totalTrackW = padX * 2 + cardW * 3 + gap * 2;

          track.style.width = `${totalTrackW}px`;
          track.style.padding = `${padY}px ${padX}px`;
          track.style.gap = `${gap}px`;

          track.querySelectorAll('.welcome-split-card').forEach((card) => {
            card.style.width = `${cardW}px`;
            card.style.height = `${cardH}px`;
            card.style.flex = `0 0 ${cardW}px`;
          });

          panelRestingX = [
            0,
            Math.round((viewportW - totalTrackW) / 2),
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
        caption: cfg.title || 'Ảnh mở đầu'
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
            const sz = getViewportSize();
            const estRenderedW = sz.h * panoramaRatio;
            const hasCustomPanoCount = cfg.panoramaSplitCount !== undefined && cfg.panoramaSplitCount !== null && cfg.panoramaSplitCount !== '';
            const panoCount = hasCustomPanoCount
              ? clampSplitCount(cfg.panoramaSplitCount)
              : Math.max(3, Math.min(5, Math.round(estRenderedW / Math.max(1, sz.w * 0.44))));
            panoramaWeights = Array(panoCount).fill(1);
            activeSplitCount = panoCount;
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
          activeSplitCount = staticWeights.length;
          recalcLayout(false);
        }
      };

      if (probeImg) {
        probeImg.addEventListener('load', evaluateSingleRatio);
        probeImg.addEventListener('error', () => renderStaticFallback(primary.caption));
        if (probeImg.complete && probeImg.naturalWidth > 0) {
          evaluateSingleRatio();
        }
      }
      if (!singleEvaluated) {
        recalcLayout(false);
      }
    }

    function openCurrentWelcomeLightbox(triggerEl) {
      const startIdx = mode === 'three-panel' ? activePanel : 0;
      openLightboxWithItems(lightboxItems, startIdx, triggerEl);
    }

    function stepPan(direction) {
      if (!isPanEnabled) return;
      if (mode === 'three-panel') {
        goToPanel(activePanel + direction, false);
      } else if (mode === 'panorama') {
        const step = Math.max(180, viewportW * 0.55);
        const target = clamp(currentX - direction * step, minX, maxX);
        setTrackX(target, false);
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

    function onPointerDown(e) {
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
    }

    function onPointerMove(e) {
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
      const dt = Math.max(1, now - lastTs);
      velocityX = (e.clientX - lastX) / dt;
      lastX = e.clientX;
      lastTs = now;

      let nextX = startTrackX + dx;
      if (nextX > maxX) nextX = maxX + (nextX - maxX) * 0.22;
      else if (nextX < minX) nextX = minX + (nextX - minX) * 0.22;

      setTrackX(nextX, true, true);
      if (mode === 'panorama') updatePanUI();
    }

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
        const momentum = velocityX * 190;
        const target = clamp(currentX + momentum, minX, maxX);
        setTrackX(target, false);
        updatePanUI();
      }

      clearTimeout(suppressTimer);
      suppressTimer = setTimeout(() => { suppressClick = false; }, 90);
    }

    viewport.addEventListener('pointerdown', onPointerDown);
    viewport.addEventListener('pointermove', onPointerMove);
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

    // Theo dõi cả thay đổi kích thước khung preview iframe (ResizeObserver)
    if (window.ResizeObserver) {
      let roRaf = null;
      const ro = new ResizeObserver(() => {
        if (roRaf) cancelAnimationFrame(roRaf);
        roRaf = requestAnimationFrame(() => recalcLayout(true));
      });
      ro.observe(viewport);
    }

    welcomePanApi = {
      recalc: () => recalcLayout(true),
      step: stepPan,
      canPan: () => isPanEnabled
    };
  }

  function renderLightboxSlide() {
    const item = activeLightboxItems[activeLightboxIdx];
    if (!item || !lightboxImg) return;

    const total = activeLightboxItems.length;
    const hasMany = total > 1;
    if (lightboxPrev) lightboxPrev.classList.toggle('is-hidden', !hasMany);
    if (lightboxNext) lightboxNext.classList.toggle('is-hidden', !hasMany);
    if (lightboxCounter) {
      lightboxCounter.classList.toggle('is-hidden', !hasMany);
      if (hasMany) lightboxCounter.textContent = `${activeLightboxIdx + 1} / ${total}`;
    }

    if (lightboxCaption) lightboxCaption.textContent = item.caption || '';
    lightboxImg.alt = item.caption || 'Xem phóng to';

    const targetSrc = item.src || window.JOURNEY_FALLBACK_IMG;
    if (lightboxImg.getAttribute('src') === targetSrc && lightboxImg.complete) {
      lightboxImg.style.opacity = '1';
      return;
    }
    lightboxImg.style.opacity = '0.35';
    lightboxImg.src = targetSrc;
    if (lightboxImg.complete && lightboxImg.naturalWidth > 0) {
      lightboxImg.style.opacity = '1';
    }
  }

  function stepLightbox(delta) {
    if (activeLightboxItems.length <= 1) return;
    activeLightboxIdx = (activeLightboxIdx + delta + activeLightboxItems.length) % activeLightboxItems.length;
    renderLightboxSlide();
  }

  function closeLightbox() {
    if (!lightboxModal || !lightboxModal.classList.contains('is-open')) return;
    lightboxModal.classList.remove('is-open');
    lightboxModal.setAttribute('aria-hidden', 'true');

    const token = ++lightboxClearToken;
    setTimeout(() => {
      if (token === lightboxClearToken && !lightboxModal.classList.contains('is-open') && lightboxImg) {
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
    if (!lightboxModal || !Array.isArray(items) || !items.length) return;
    lightboxClearToken++;
    activeLightboxItems = items;
    activeLightboxIdx = clamp(startIdx, 0, items.length - 1);
    lightboxTriggerEl = triggerEl || null;

    renderLightboxSlide();
    lightboxModal.classList.add('is-open');
    lightboxModal.setAttribute('aria-hidden', 'false');
    if (lightboxClose) lightboxClose.focus({ preventScroll: true });
  }

  function openLightbox(stageIdx, photoIdx, triggerEl) {
    openLightboxWithItems(getPhotosForStage(stageIdx), photoIdx, triggerEl);
  }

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
            aria-label="Phóng to ảnh: ${escapeHtml(caption)}"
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
    setupWelcomeHero();
    renderTopTimeline();
    dynamicMount.innerHTML = milestones.map((m, idx) => renderMilestoneSection(m, idx)).join('');
    screens = Array.from(container.querySelectorAll('.journey-screen'));
    milestoneEls = Array.from(dynamicMount.querySelectorAll('.journey-screen'));
    attachImageFallbacks();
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

  // GPU scaleX mượt tuyệt đối (không reflow layout)
  function setTrackFillRatio(ratio, scrub) {
    const safeRatio = clamp(ratio, 0, 1);
    trackFillEl.classList.toggle('is-scrubbing', Boolean(scrub));
    trackFillEl.style.transform = `translateY(-50%) scaleX(${safeRatio.toFixed(4)})`;
  }

  function updateTrackFillSmooth(containerTop, tops) {
    if (milestoneEls.length < 2) {
      setTrackFillRatio(0, false);
      return;
    }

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

    setTrackFillRatio(floatIdx / lastIdx, true);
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
        if (el.classList.contains('has-scroll-fx')) el.classList.remove('has-scroll-fx');
        continue;
      }

      if (el.id === 'node-intro') {
        const welcomeP = clamp(rawP, -1, 0);
        setCssVarIfChanged(el, '--welcome-p', welcomeP.toFixed(3));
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
    if (scrollFxRaf === null) {
      scrollFxRaf = requestAnimationFrame(runScrollFx);
    }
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

    const pct = total > 1 ? activeStageIdx / (total - 1) : 1;
    setTrackFillRatio(pct, false);
  }

  function activateScreen(el) {
    if (!el) return;
    const nextIdx = screens.indexOf(el);
    if (nextIdx !== -1 && nextIdx !== currentScreenIdx) {
      currentScreenIdx = nextIdx;
      if (window.JourneyBGM) {
        window.JourneyBGM.pauseAllNodeMedia();
      }
    }
    el.classList.add('is-active');
    if (el.dataset.screenType === 'milestone') {
      updateTimelineUI(Number(el.dataset.stageIdx), el.dataset.heroMode === 'true');
    } else {
      updateTimelineUI(null, false);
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
    if (bestEl && bestScore >= 0.22) {
      activateScreen(bestEl);
    }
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
    const duration = Math.min(880, Math.max(460, 390 + steps * 68));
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
    const isSwitchingScreen = targetIdx !== -1 && targetIdx !== currentScreenIdx;
    if (targetIdx !== -1) currentScreenIdx = targetIdx;

    screenEl.querySelectorAll('img[loading="lazy"]').forEach((img) => {
      img.loading = 'eager';
    });

    isJumping = true;
    jumpTargetEl = screenEl;
    if (isSwitchingScreen && window.JourneyBGM) {
      window.JourneyBGM.pauseAllNodeMedia();
    }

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

  // Mouse parallax Mốc 05 nội suy lerp mượt như lụa (tự dừng khi tới đích)
  function setupCinemaParallax() {
    if (prefersReducedMotion()) return;
    dynamicMount.querySelectorAll('.screen-hero-cinema').forEach((cinemaEl) => {
      const layer = cinemaEl.querySelector('.cinema-parallax-layer');
      if (!layer) return;
      let rafId = null;
      let curX = 0;
      let curY = 0;
      let targetX = 0;
      let targetY = 0;

      const step = () => {
        curX += (targetX - curX) * 0.12;
        curY += (targetY - curY) * 0.12;
        layer.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) scale(1.06)`;
        if (Math.abs(targetX - curX) > 0.1 || Math.abs(targetY - curY) > 0.1) {
          rafId = requestAnimationFrame(step);
        } else {
          curX = targetX;
          curY = targetY;
          rafId = null;
        }
      };

      const kick = () => {
        if (rafId === null) rafId = requestAnimationFrame(step);
      };

      cinemaEl.addEventListener('mousemove', (e) => {
        const rect = cinemaEl.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        targetX = -nx * 26;
        targetY = -ny * 18;
        kick();
      });

      cinemaEl.addEventListener('mouseleave', () => {
        targetX = 0;
        targetY = 0;
        kick();
      });
    });
  }

  function bindEvents() {
    horizontalNodesEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.h-node-btn');
      if (!btn) return;
      const target = document.getElementById(btn.dataset.targetId);
      if (target) scrollToScreen(target, Number(btn.dataset.stageIdx));
    });

    const startBtn = document.getElementById('startJourneyBtn');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        const first = milestones[0] && document.getElementById(`node-${milestones[0].id}`);
        scrollToScreen(first, 0);
      });
    }

    const replayBtn = document.getElementById('replayJourneyBtn');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        scrollToScreen(screens[0], null);
      });
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const vh = Math.max(1, container.clientHeight);
        entries.forEach((entry) => {
          const visibleRatio = entry.intersectionRatio;
          const visibleViewportFrac = entry.intersectionRect ? entry.intersectionRect.height / vh : 0;
          ratios.set(entry.target, Math.max(visibleRatio, visibleViewportFrac));

          if (visibleRatio >= 0.22 || visibleViewportFrac >= 0.32) {
            if (!isJumping || entry.target === jumpTargetEl) {
              entry.target.classList.add('is-active');
            }
          } else if (!entry.isIntersecting && entry.target.id !== 'node-intro') {
            entry.target.classList.remove('is-active');
          }
        });

        if (isJumping) return;
        syncActiveFromRatios();
      },
      {
        root: container,
        threshold: [0, 0.01, 0.12, 0.22, 0.35, 0.55, 0.8]
      }
    );

    screens.forEach((s) => {
      ratios.set(s, s.id === 'node-intro' ? 1 : 0);
      observer.observe(s);
    });

    container.addEventListener('scroll', scheduleScrollFx, { passive: true });
    container.addEventListener('wheel', () => cancelGlide(false), { passive: true });
    container.addEventListener('touchstart', () => cancelGlide(false), { passive: true });

    let resizeRaf = null;
    window.addEventListener('resize', () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (welcomePanApi) welcomePanApi.recalc();
        runScrollFx();
      });
    });

    window.addEventListener('load', () => {
      if (welcomePanApi) welcomePanApi.recalc();
      runScrollFx();
    });

    window.addEventListener('keydown', (e) => {
      if (lightboxModal && lightboxModal.classList.contains('is-open')) {
        if (e.key === 'Escape') {
          closeLightbox();
        } else if (e.key === 'ArrowLeft') {
          stepLightbox(-1);
        } else if (e.key === 'ArrowRight') {
          stepLightbox(1);
        } else if (e.key === 'Tab') {
          const focusables = [lightboxClose, lightboxPrev, lightboxNext].filter(
            (el) => el && !el.classList.contains('is-hidden')
          );
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (!focusables.includes(document.activeElement)) {
            e.preventDefault();
            first.focus();
          } else if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }

      const tag = e.target && e.target.tagName ? e.target.tagName : '';
      if (['INPUT', 'TEXTAREA', 'SELECT', 'AUDIO', 'VIDEO'].includes(tag) || (e.target && e.target.isContentEditable)) {
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        if (currentScreenIdx < screens.length - 1) {
          e.preventDefault();
          scrollToScreen(screens[currentScreenIdx + 1]);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        if (currentScreenIdx > 0) {
          e.preventDefault();
          scrollToScreen(screens[currentScreenIdx - 1]);
        }
      } else if (e.key === 'ArrowLeft' && currentScreenIdx === 0 && welcomePanApi && welcomePanApi.canPan()) {
        e.preventDefault();
        welcomePanApi.step(-1);
      } else if (e.key === 'ArrowRight' && currentScreenIdx === 0 && welcomePanApi && welcomePanApi.canPan()) {
        e.preventDefault();
        welcomePanApi.step(1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToScreen(screens[0], null);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToScreen(screens[screens.length - 1], null);
      }
    });

    container.addEventListener(
      'play',
      (e) => {
        if ((e.target.tagName === 'AUDIO' || e.target.tagName === 'VIDEO') && window.JourneyBGM) {
          window.JourneyBGM.duckFor(e.target);
        }
      },
      true
    );

    ['pause', 'ended'].forEach((evt) => {
      container.addEventListener(
        evt,
        (e) => {
          if ((e.target.tagName === 'AUDIO' || e.target.tagName === 'VIDEO') && window.JourneyBGM) {
            window.JourneyBGM.unduckFor(e.target);
          }
        },
        true
      );
    });

    dynamicMount.addEventListener('click', (e) => {
      const btn = e.target.closest('.collage-photo-item');
      if (!btn) return;
      openLightbox(Number(btn.dataset.stageIdx), Number(btn.dataset.photoIdx), btn);
    });

    if (lightboxImg) {
      lightboxImg.addEventListener('load', () => {
        lightboxImg.style.opacity = '1';
      });
      lightboxImg.addEventListener('error', () => {
        if (!lightboxModal || !lightboxModal.classList.contains('is-open')) return;
        if (lightboxImg.getAttribute('src') !== window.JOURNEY_FALLBACK_IMG) {
          lightboxImg.src = window.JOURNEY_FALLBACK_IMG;
        }
        lightboxImg.style.opacity = '1';
      });
    }

    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightboxPrev) lightboxPrev.addEventListener('click', () => stepLightbox(-1));
    if (lightboxNext) lightboxNext.addEventListener('click', () => stepLightbox(1));
    if (lightboxModal) {
      lightboxModal.addEventListener('click', (e) => {
        if (e.target === lightboxModal) closeLightbox();
      });

      let touchStartX = null;
      let touchStartY = null;
      lightboxModal.addEventListener(
        'touchstart',
        (e) => {
          if (e.touches.length === 1) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
          }
        },
        { passive: true }
      );
      lightboxModal.addEventListener(
        'touchend',
        (e) => {
          if (touchStartX === null || touchStartY === null || e.changedTouches.length !== 1) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          touchStartX = null;
          touchStartY = null;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            stepLightbox(dx < 0 ? 1 : -1);
          }
        },
        { passive: true }
      );
    }

    setupCinemaParallax();
    runScrollFx();
  }

  try {
    renderAll();
    bindEvents();
  } catch (err) {
    console.error('Journey init error:', err);
    if (window.showJourneyToast) {
      window.showJourneyToast('Có lỗi khi khởi tạo trang — vui lòng mở Console (F12) để kiểm tra.');
    }
  }
})();
