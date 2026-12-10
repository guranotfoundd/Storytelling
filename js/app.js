// =========================================================
// JOURNEY TIMELINE RENDERER & INTERACTION CONTROLLER
// =========================================================
(function () {
  const milestones = Array.isArray(window.JOURNEY_MILESTONES) ? window.JOURNEY_MILESTONES : [];
  const container = document.getElementById('journeyContainer');
  const dynamicMount = document.getElementById('dynamicNodesMount');
  const topBar = document.getElementById('topTimelineBar');
  const horizontalNodesEl = document.getElementById('horizontalNodes');
  const trackFillEl = document.getElementById('timelineTrackFill');
  const stageBadgeEl = document.getElementById('stageBadgePill');

  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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
          title="${escapeHtml(m.label)}: ${escapeHtml(m.title)}"
        >
          ${escapeHtml(m.stageNumber)}
        </button>`
      )
      .join('');
  }

  function renderMilestoneSection(m, idx) {
    const layout = m.layout || 'collage';

    // 1. Milestone 01: 3-Layer Diagonal Character Split
    if (layout === 'diagonal-split') {
      return `
        <section id="node-${escapeHtml(m.id)}" class="journey-screen screen-diagonal-split" data-screen-type="milestone" data-stage-idx="${idx}" data-hero-mode="true">
          <img class="diag-char-back" src="${escapeHtml(m.characterImage)}" alt="" aria-hidden="true" />
          <div class="diag-pink-wedge"></div>
          <div class="diag-slash-line"></div>
          <img class="diag-char-front" src="${escapeHtml(m.characterImage)}" alt="${escapeHtml(m.title)}" />
          <div class="diag-story-box">
            <div class="diag-story-inner">
              <span class="diag-stage-label">${escapeHtml(m.label)}</span>
              <h2 class="diag-title">${escapeHtml(m.title)}</h2>
              <p class="diag-desc">${escapeHtml(m.description)}</p>
              ${m.quote ? `<p class="diag-quote">${escapeHtml(m.quote)}</p>` : ''}
            </div>
          </div>
        </section>
      `;
    }

    // 2. Milestone 02: Magazine Text-Behind-Subject Hero
    if (layout === 'hero-magazine') {
      return `
        <section id="node-${escapeHtml(m.id)}" class="journey-screen screen-hero-magazine" data-screen-type="milestone" data-stage-idx="${idx}" data-hero-mode="true">
          <img class="mag-bg-img" src="${escapeHtml(m.backgroundImage)}" alt="" aria-hidden="true" />
          <div class="mag-giant-word">${escapeHtml(m.giantWord || m.stageNumber)}</div>
          <img class="mag-subject-img" src="${escapeHtml(m.characterImage)}" alt="${escapeHtml(m.title)}" />
          <div class="mag-bottom-caption">
            <h2>${escapeHtml(m.label)} — ${escapeHtml(m.title)}</h2>
            <p>${escapeHtml(m.description)}</p>
          </div>
        </section>
      `;
    }

    // 3. Milestone 05: Cinema Letterbox + Mouse Parallax Hero
    if (layout === 'hero-cinema') {
      return `
        <section id="node-${escapeHtml(m.id)}" class="journey-screen screen-hero-cinema" data-screen-type="milestone" data-stage-idx="${idx}" data-hero-mode="true">
          <img class="cinema-parallax-layer" src="${escapeHtml(m.backgroundImage)}" alt="${escapeHtml(m.title)}" />
          <div class="cinema-vignette"></div>
          <div class="cinema-curtain-top"></div>
          <div class="cinema-curtain-bottom"></div>
          <div class="cinema-story-overlay">
            <span class="classic-hero-kicker">${escapeHtml(m.label)}</span>
            <h2>${escapeHtml(m.title)}</h2>
            <p>${escapeHtml(m.description)}</p>
          </div>
        </section>
      `;
    }

    // 4. Milestone 08: Classic Full-Screen Hero
    if (layout === 'hero') {
      return `
        <section id="node-${escapeHtml(m.id)}" class="journey-screen screen-hero-classic" data-screen-type="milestone" data-stage-idx="${idx}" data-hero-mode="true">
          <img class="classic-hero-img" src="${escapeHtml(m.backgroundImage)}" alt="${escapeHtml(m.title)}" />
          <div class="classic-hero-gradient"></div>
          <div class="classic-hero-text">
            <span class="classic-hero-kicker">${escapeHtml(m.label)}</span>
            <h2>${escapeHtml(m.title)}</h2>
            <p>${escapeHtml(m.description)}</p>
          </div>
        </section>
      `;
    }

    // 5. Collage Nodes (03, 04, 06, 07, 09) — Borderless multi-photo layout
    const photos = Array.isArray(m.photos) ? m.photos : [];
    const animClass = m.animation || 'anim-zoom-pop';
    const galleryClass = photos.length >= 3 ? 'collage-gallery has-three' : 'collage-gallery';

    const photosHtml = photos
      .map(
        (p) => `
        <div class="collage-photo-item" data-full-src="${escapeHtml(p.src)}" data-caption="${escapeHtml(p.caption || m.title)}">
          <img src="${escapeHtml(p.src)}" alt="${escapeHtml(p.caption || m.title)}" loading="lazy" />
        </div>`
      )
      .join('');

    const audioHtml = m.audio
      ? `<audio class="collage-audio" controls preload="metadata" src="${escapeHtml(m.audio)}"></audio>`
      : '';

    return `
      <section id="node-${escapeHtml(m.id)}" class="journey-screen screen-collage ${escapeHtml(animClass)}" data-screen-type="milestone" data-stage-idx="${idx}" data-hero-mode="false">
        <div class="collage-layout">
          <div class="collage-text-col">
            <span class="collage-kicker">${escapeHtml(m.label)}</span>
            <h2 class="collage-title">${escapeHtml(m.title)}</h2>
            <p class="collage-desc">${escapeHtml(m.description)}</p>
            ${m.quote ? `<p class="collage-quote">${escapeHtml(m.quote)}</p>` : ''}
            ${audioHtml}
          </div>
          <div class="${galleryClass}">
            ${photosHtml}
          </div>
        </div>
      </section>
    `;
  }

  function renderAll() {
    renderTopTimeline();
    dynamicMount.innerHTML = milestones.map((m, idx) => renderMilestoneSection(m, idx)).join('');
  }

  function updateTimelineUI(activeStageIdx, isHeroMode) {
    if (activeStageIdx === null || activeStageIdx === undefined) {
      topBar.classList.remove('is-visible');
      topBar.classList.add('is-hidden');
      return;
    }

    topBar.classList.remove('is-hidden');
    topBar.classList.add('is-visible');
    topBar.classList.toggle('is-hero-mode', Boolean(isHeroMode));

    const total = milestones.length;
    const pct = total > 1 ? (activeStageIdx / (total - 1)) * 100 : 100;
    trackFillEl.style.width = `${pct}%`;

    const currentItem = milestones[activeStageIdx];
    if (currentItem) {
      stageBadgeEl.textContent = `${currentItem.label} / 0${total}`;
    }

    document.querySelectorAll('.h-node-btn').forEach((btn) => {
      const idx = Number(btn.dataset.stageIdx);
      btn.classList.toggle('is-active', idx === activeStageIdx);
      btn.classList.toggle('is-passed', idx < activeStageIdx);
    });
  }

  function bindEvents() {
    // Top horizontal node clicks
    horizontalNodesEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.h-node-btn');
      if (!btn) return;
      const target = document.getElementById(btn.dataset.targetId);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });

    // Start & Replay buttons
    document.getElementById('startJourneyBtn').addEventListener('click', () => {
      const first = milestones[0] && document.getElementById(`node-${milestones[0].id}`);
      if (first) first.scrollIntoView({ behavior: 'smooth' });
    });

    document.getElementById('replayJourneyBtn').addEventListener('click', () => {
      document.getElementById('node-intro').scrollIntoView({ behavior: 'smooth' });
    });

    // IntersectionObserver for fullscreen scroll-snap nodes
    const screens = Array.from(document.querySelectorAll('.journey-screen'));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.classList.add('is-active');

          if (window.JourneyBGM) {
            window.JourneyBGM.pauseAllNodeMedia();
          }

          const type = el.dataset.screenType;
          if (type === 'milestone') {
            updateTimelineUI(Number(el.dataset.stageIdx), el.dataset.heroMode === 'true');
          } else {
            updateTimelineUI(null, false);
          }
        });
      },
      { root: container, threshold: 0.55 }
    );

    screens.forEach((s) => observer.observe(s));

    // Keyboard Up/Down navigation between full-screen nodes
    window.addEventListener('keydown', (e) => {
      if (lightboxModal.classList.contains('is-open')) {
        if (e.key === 'Escape') closeLightbox();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        container.scrollBy({ top: window.innerHeight, behavior: 'smooth' });
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        container.scrollBy({ top: -window.innerHeight, behavior: 'smooth' });
      }
    });

    // Cinema Hero (Node 05) mouse parallax
    document.querySelectorAll('.screen-hero-cinema').forEach((cinemaEl) => {
      const layer = cinemaEl.querySelector('.cinema-parallax-layer');
      if (!layer) return;
      cinemaEl.addEventListener('mousemove', (e) => {
        const rect = cinemaEl.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        layer.style.transform = `translate(${-nx * 24}px, ${-ny * 18}px) scale(1.04)`;
      });
    });

    // Audio ducking for any audio/video inside nodes
    dynamicMount.addEventListener(
      'play',
      (e) => {
        if ((e.target.tagName === 'AUDIO' || e.target.tagName === 'VIDEO') && window.JourneyBGM) {
          window.JourneyBGM.duck();
        }
      },
      true
    );

    ['pause', 'ended'].forEach((evt) => {
      dynamicMount.addEventListener(
        evt,
        (e) => {
          if ((e.target.tagName === 'AUDIO' || e.target.tagName === 'VIDEO') && window.JourneyBGM) {
            window.JourneyBGM.unduck();
          }
        },
        true
      );
    });

    // Lightbox for collage images
    dynamicMount.addEventListener('click', (e) => {
      const card = e.target.closest('.collage-photo-item');
      if (!card) return;
      lightboxImg.src = card.dataset.fullSrc;
      lightboxCaption.textContent = card.dataset.caption || '';
      lightboxModal.classList.add('is-open');
      lightboxModal.setAttribute('aria-hidden', 'false');
    });

    function closeLightbox() {
      lightboxModal.classList.remove('is-open');
      lightboxModal.setAttribute('aria-hidden', 'true');
    }

    lightboxClose.addEventListener('click', closeLightbox);
    lightboxModal.addEventListener('click', (e) => {
      if (e.target === lightboxModal) closeLightbox();
    });
  }

  renderAll();
  bindEvents();
})();
