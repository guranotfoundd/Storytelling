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
    }, durationMs || 2800);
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

  // Đổi thành true nếu muốn tôn trọng cài đặt giảm chuyển động của hệ điều hành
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
  let activeLightboxItems = [];
  let activeLightboxIdx = 0;
  let lightboxTriggerEl = null;
  let lightboxClearToken = 0;
  let welcomePanApi = null;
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

  // Gắn fallback cho ảnh trong các chặng (tránh gắn trùng và bỏ qua lightboxImg)
  function attachImageFallbacks() {
    container.querySelectorAll('img').forEach((img) => {
      if (img.dataset.fallbackBound === '1') return;
      img.dataset.fallbackBound = '1';
      img.addEventListener('error', () => {
        if (img.dataset.fallbackApplied === '1') return;
        img.dataset.fallbackApplied = '1';
        img.src = window.JOURNEY_FALLBACK_IMG;
      });
    });
  }

  // Lấy danh sách chỉ gồm ảnh (bỏ qua video) để mở trong Lightbox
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

  /* =========================================================================
     WELCOME FULL-BACKGROUND HERO + ĐIỀU KIỆN "IF" KÉO TRÁI / PHẢI
     - Đủ 3 ảnh có tên file "left - center - right" => Bật kéo 3 tấm (mở tại center)
     - Hoặc ảnh đơn có tỉ lệ >= 2.1 (~21:9) => Bật kéo panorama ngang
     - Mặc định còn lại => Ảnh nền tĩnh full web (ẩn mũi tên), vẫn nhấn xem chi tiết
     ========================================================================= */
  function setupWelcomeHero() {
    const cfg = window.JOURNEY_WELCOME_CONFIG || {};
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

    if (!viewport || !track) return;

    if (tagEl && cfg.tag) tagEl.textContent = cfg.tag;
    if (titleEl && cfg.title) titleEl.textContent = cfg.title;
    if (subtitleEl && cfg.subtitle) subtitleEl.textContent = cfg.subtitle;

    const rawImages = Array.isArray(cfg.images)
      ? cfg.images
          .map((item) => {
            if (typeof item === 'string') return { src: item, name: '', caption: cfg.title || 'Ảnh mở đầu' };
            if (item && item.src) return { src: item.src, name: item.name || '', caption: item.caption || cfg.title || 'Ảnh mở đầu' };
            return null;
          })
          .filter(Boolean)
      : [];

    const PANORAMA_MIN_RATIO = 2.1; // Chuẩn 21:9 (~2.33), tách biệt rõ với 16:9 (~1.78)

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

    let mode = 'static'; // 'three-panel' | 'panorama' | 'static'
    let isPanEnabled = false;
    let lightboxItems = rawImages.length
      ? rawImages
      : [{ src: window.JOURNEY_FALLBACK_IMG, caption: cfg.title || 'Ảnh mở đầu' }];
    let activePanel = 0;
    let currentX = 0;
    let minX = 0;
    let maxX = 0;
    let viewportW = viewport.clientWidth || window.innerWidth;
    let suppressClick = false;
    let suppressTimer = null;

    function setTrackX(x, instant) {
      if (instant) track.classList.add('is-instant');
      else track.classList.remove('is-instant');
      currentX = x;
      track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      if (instant) {
        void track.offsetWidth;
        track.classList.remove('is-instant');
      }
    }

    function updatePanUI() {
      viewport.classList.toggle('is-pannable', isPanEnabled);
      controlsEl.classList.toggle('is-hidden', mode !== 'panorama' || !isPanEnabled);
      prevBtn.classList.toggle('is-hidden', !isPanEnabled);
      nextBtn.classList.toggle('is-hidden', !isPanEnabled);
      progressEl.classList.toggle('is-hidden', mode !== 'panorama' || !isPanEnabled);

      if (!isPanEnabled) return;

      if (mode === 'three-panel') {
        prevBtn.disabled = activePanel <= 0;
        nextBtn.disabled = activePanel >= 2;
      } else if (mode === 'panorama') {
        prevBtn.disabled = currentX >= maxX - 4;
        nextBtn.disabled = currentX <= minX + 4;
        const span = Math.max(1, maxX - minX);
        const ratio = Math.max(0, Math.min(1, (maxX - currentX) / span));
        const thumbTravel = (100 / 38 - 1) * 100; // ứng với width: 38%
        progressThumb.style.transform = `translateX(${(ratio * thumbTravel).toFixed(1)}%)`;
      }
    }

    function goToPanel(idx, instant) {
      if (mode !== 'three-panel') return;
      activePanel = Math.max(0, Math.min(2, idx));
      viewportW = viewport.clientWidth || window.innerWidth;
      setTrackX(-activePanel * viewportW, Boolean(instant));
      updatePanUI();
    }

    function recalcLayout(preserveRatio) {
      viewportW = viewport.clientWidth || window.innerWidth;
      if (mode === 'three-panel') {
        minX = -2 * viewportW;
        maxX = 0;
        isPanEnabled = true;
        setTrackX(-activePanel * viewportW, true);
      } else if (mode === 'panorama') {
        const panoImg = track.querySelector('.welcome-panorama-img');
        const renderedW = panoImg ? panoImg.getBoundingClientRect().width : viewportW;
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
        minX = 0;
        maxX = 0;
        isPanEnabled = false;
        setTrackX(0, true);
      }
      updatePanUI();
    }

    // Nhánh IF 1: đủ 3 ảnh mang tên left - center - right
    const orderedThree = getOrderedThreePanels(rawImages);
    if (orderedThree) {
      mode = 'three-panel';
      isPanEnabled = true;
      lightboxItems = orderedThree;
      activePanel = 1; // Mở web dừng đúng ở bức CENTER làm tâm điểm

      track.className = 'welcome-bg-track mode-three-panel';
      track.innerHTML = orderedThree
        .map(
          (item, idx) => `
          <div class="welcome-bg-panel">
            <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption)}" loading="eager" decoding="async" draggable="false" data-panel-idx="${idx}" />
          </div>`
        )
        .join('');

      goToPanel(1, true);
    } else {
      // Nhánh IF 2: ảnh đơn — kiểm tra tỉ lệ 21:9
      const primary = rawImages[0] || {
        src: window.JOURNEY_FALLBACK_IMG,
        name: '',
        caption: cfg.title || 'Ảnh mở đầu'
      };
      mode = 'static';
      isPanEnabled = false;
      lightboxItems = rawImages.length ? rawImages : [primary];

      track.className = 'welcome-bg-track mode-static';
      track.innerHTML = `
        <div class="welcome-bg-panel">
          <img id="welcomeSingleImg" src="${escapeHtml(primary.src)}" alt="${escapeHtml(primary.caption)}" loading="eager" decoding="async" draggable="false" />
        </div>
      `;

      const singleImg = document.getElementById('welcomeSingleImg');
      const evaluateSingleRatio = () => {
        if (singleImg.dataset.fallbackApplied === '1') {
          mode = 'static';
          track.className = 'welcome-bg-track mode-static';
          singleImg.className = '';
          recalcLayout(false);
          return;
        }
        if (isUltrawide21x9(singleImg)) {
          mode = 'panorama';
          track.className = 'welcome-bg-track mode-panorama';
          singleImg.className = 'welcome-panorama-img';
          requestAnimationFrame(() => recalcLayout(false));
        } else {
          mode = 'static';
          track.className = 'welcome-bg-track mode-static';
          singleImg.className = '';
          recalcLayout(false);
        }
      };

      if (singleImg) {
        singleImg.addEventListener('load', evaluateSingleRatio);
        if (singleImg.complete && singleImg.naturalWidth > 0) {
          evaluateSingleRatio();
        }
      }
      updatePanUI();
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
        const target = Math.max(minX, Math.min(maxX, currentX - direction * step));
        setTrackX(target, false);
        updatePanUI();
      }
    }

    prevBtn.addEventListener('click', () => stepPan(-1));
    nextBtn.addEventListener('click', () => stepPan(1));

    // Kéo chuột / vuốt ngang bằng Pointer Events (tự nhường cuộn dọc cho scroll-snap)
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

      setTrackX(nextX, true);
      if (mode === 'panorama') updatePanUI();
    }

    function onPointerEnd(e) {
      if (e.pointerId !== pointerId) return;
      const wasHorizontalDrag = gestureAxis === 'x';
      const dx = e.clientX - startX;
      pointerActive = false;
      gestureAxis = null;
      viewport.classList.remove('is-dragging');

      if (viewport.releasePointerCapture) {
        try { viewport.releasePointerCapture(e.pointerId); } catch (_err) {}
      }

      if (!wasHorizontalDrag) return;

      if (mode === 'three-panel') {
        const threshold = Math.min(85, viewportW * 0.16);
        if (dx < -threshold || velocityX < -0.45) goToPanel(activePanel + 1, false);
        else if (dx > threshold || velocityX > 0.45) goToPanel(activePanel - 1, false);
        else goToPanel(activePanel, false);
      } else if (mode === 'panorama') {
        const momentum = velocityX * 190;
        const target = Math.max(minX, Math.min(maxX, currentX + momentum));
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

    // Nhấn trực tiếp vào nền để xem chi tiết toàn bộ ảnh
    viewport.addEventListener('click', (e) => {
      if (suppressClick || e.target.closest('button, a')) return;
      openCurrentWelcomeLightbox(viewport);
    });

    viewport.addEventListener('keydown', (e) => {
      if (e.target !== viewport) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCurrentWelcomeLightbox(viewport);
      }
    });

    welcomePanApi = {
      recalc: () => recalcLayout(true),
      step: stepPan,
      canPan: () => isPanEnabled
    };
  }

  function renderLightboxSlide() {
    const item = activeLightboxItems[activeLightboxIdx];
    if (!item) return;

    const total = activeLightboxItems.length;
    const hasMany = total > 1;
    lightboxPrev.classList.toggle('is-hidden', !hasMany);
    lightboxNext.classList.toggle('is-hidden', !hasMany);
    lightboxCounter.classList.toggle('is-hidden', !hasMany);
    if (hasMany) {
      lightboxCounter.textContent = `${activeLightboxIdx + 1} / ${total}`;
    }

    lightboxCaption.textContent = item.caption || '';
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
    activeLightboxIdx = Math.max(0, Math.min(startIdx, items.length - 1));
    lightboxTriggerEl = triggerEl || null;

    renderLightboxSlide();
    lightboxModal.classList.add('is-open');
    lightboxModal.setAttribute('aria-hidden', 'false');
    lightboxClose.focus({ preventScroll: true });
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

    // 1. Mốc 01: Tách lớp nhân vật 3 tầng qua đường cắt chéo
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

    // 2. Mốc 02: Tạp chí — chữ khổng lồ kẹp giữa nền & nhân vật PNG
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

    // 3. Mốc 05: Rạp phim letterbox + parallax mượt bằng rAF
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

    // 4. Mốc 08: Classic full-screen hero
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

    // 5. Collage Nodes (03, 04, 06, 07, 09) — hỗ trợ cả ảnh và video, không border
    const items = Array.isArray(m.photos) ? m.photos : [];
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

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // Cập nhật thanh tiến trình timeline bám sát vị trí cuộn giữa các chặng
  function updateTrackFillSmooth(containerTop, tops) {
    if (nodeCenters.length < 2 || milestoneEls.length < 2) return;
    if (nodeCenters[0] === 0 && nodeCenters[1] === 0) measureNodeCenters();
    if (nodeCenters[0] === nodeCenters[1]) return;

    let floatIdx = 0;
    const relTops = tops.map((t) => t - containerTop);
    const lastIdx = milestoneEls.length - 1;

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

  // Parallax nhẹ theo lực cuộn + rèm Chặng 05 tách/khép mượt liên tục
  function runScrollFx() {
    scrollFxRaf = null;
    if (!screens.length) return;

    const cRect = container.getBoundingClientRect();
    const vh = Math.max(1, cRect.height);
    const reduce = prefersReducedMotion();

    // Pha đọc layout toàn bộ 1 lượt để tránh layout thrashing
    const screenTops = screens.map((el) => el.getBoundingClientRect().top);
    const milestoneTops = milestoneEls.map((el) => el.getBoundingClientRect().top);

    // Pha ghi CSS variables cho parallax & rèm Chặng 05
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
        // Smoothstep: |p| >= 0.85 đóng kín, |p| <= 0.12 mở hết cỡ letterbox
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

  // Tính chính xác left & width của vạch fill dựa trên tâm nút đầu và nút đang đứng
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
      if (isActive) {
        btn.setAttribute('aria-current', 'step');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    updateTrackFillPosition(activeStageIdx);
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
    if (bestEl && bestScore >= 0.25) {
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

    // Kéo dài mượt theo khoảng cách nhưng giới hạn <= 900ms để nhảy xa không bị lê thê
    const steps = Math.abs(dist) / Math.max(1, container.clientHeight);
    const duration = Math.min(900, Math.max(480, 400 + steps * 70));
    const startTime = performance.now();

    container.classList.add('is-gliding');

    function frame(now) {
      const t = clamp((now - startTime) / duration, 0, 1);
      // easeInOutCubic: tăng tốc mềm ở đầu, hạ cánh rất êm ở cuối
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

    // Nạp sớm ảnh của chặng đích để nhảy thẳng trên timeline không bị chớp trống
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

  // Parallax theo chuột cho Mốc 05 (hero-cinema) mượt bằng rAF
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
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        targetX = -nx * 24;
        targetY = -ny * 18;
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

    // IntersectionObserver kích hoạt animation khi chặng thực sự vào khung hình
    // (hỗ trợ cả chặng collage rất cao trên mobile bằng visibleViewportFrac)
    // và gỡ .is-active khi khuất hẳn để cuộn lại vẫn thấy animation chạy mượt
    const observer = new IntersectionObserver(
      (entries) => {
        const vh = Math.max(1, container.clientHeight);
        entries.forEach((entry) => {
          const visibleRatio = entry.intersectionRatio;
          const visibleViewportFrac = entry.intersectionRect ? entry.intersectionRect.height / vh : 0;
          ratios.set(entry.target, Math.max(visibleRatio, visibleViewportFrac));

          if (visibleRatio >= 0.32 || visibleViewportFrac >= 0.42) {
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
        threshold: [0, 0.01, 0.15, 0.32, 0.45, 0.6, 0.8]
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
        measureNodeCenters();
        runScrollFx();
        const active = screens[currentScreenIdx];
        if (active && active.dataset.screenType === 'milestone') {
          updateTrackFillPosition(Number(active.dataset.stageIdx));
        }
      });
    });

    // Căn lại khung nền Welcome và parallax sau khi toàn bộ stylesheet/ảnh ổn định
    window.addEventListener('load', () => {
      if (welcomePanApi) welcomePanApi.recalc();
      measureNodeCenters();
      runScrollFx();
    });

    window.addEventListener('keydown', (e) => {
      if (lightboxModal.classList.contains('is-open')) {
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

      // Không cướp phím mũi tên khi đang tua audio/video hoặc gõ input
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

    // Auto audio ducking đếm theo Set element để nhiều media không xung đột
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

    lightboxImg.addEventListener('load', () => {
      lightboxImg.style.opacity = '1';
    });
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

    setupCinemaParallax();
    runScrollFx();
  }

  renderAll();
  bindEvents();
})();