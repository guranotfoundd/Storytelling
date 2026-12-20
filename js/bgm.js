// =========================================================================
// BGM CONTROLLER + SMOOTH GAINNODE AUTO-DUCKING (js/bgm.js)
// - Không gửi request mp3 sớm gây đỏ 404 khi chưa khai báo src
// - Hỗ trợ fade mượt bằng GainNode (ăn cả trên iOS Safari)
// - Chống câm tiếng khi mở qua file:// hoặc cross-origin
// - Đếm bằng Set: không tự vọt âm lượng sớm khi có >= 2 audio/video phát nối tiếp
// - Có bgmSession chống race condition khi bấm bật/tắt nhanh
// =========================================================================
(function () {
  const cfg = window.JOURNEY_BGM_CONFIG || {};
  const NORMAL_VOL = typeof cfg.normalVolume === 'number' ? cfg.normalVolume : 0.28;
  const DUCKED_VOL = typeof cfg.duckedVolume === 'number' ? cfg.duckedVolume : 0.035;
  const FADE_TIME = typeof cfg.fadeSeconds === 'number' ? cfg.fadeSeconds : 0.1;
  const CUSTOM_SRC = String(cfg.src || '').trim();

  const bgmBtn = document.getElementById('bgmToggleBtn');
  const bgmLabel = document.getElementById('bgmLabel');
  if (!bgmBtn || !bgmLabel) return;

  let isPlaying = false;
  let isStarting = false;
  let useSynth = !CUSTOM_SRC;
  let audioCtx = null;
  let masterGain = null;
  let htmlAudio = null;
  let mediaNodeConnected = false;
  let synthTimer = null;
  let volumeRampTimer = null;
  let step = 0;
  let bgmSession = 0;

  // Lưu tập hợp các thẻ <audio>/<video> đang chạy trong các chặng
  const activeMedia = new Set();

  // Giai điệu hộp nhạc pastel 16 nốt (C major 7 ấm áp)
  const melody = [
    523.25, 659.25, 783.99, 987.77,
    783.99, 659.25, 587.33, 783.99,
    493.88, 659.25, 739.99, 987.77,
    659.25, 587.33, 523.25, 659.25
  ];

  function ensureAudioContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(NORMAL_VOL, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
    }
    return audioCtx;
  }

  // Không nối MediaElementSource khi mở qua file:// hoặc cross-origin để tránh bị Chromium câm tiếng
  function canUseMediaElementSource(src) {
    if (!src || window.location.protocol === 'file:') return false;
    try {
      const resolved = new URL(src, window.location.href);
      return resolved.origin === window.location.origin;
    } catch (_err) {
      return false;
    }
  }

  function getTargetVolume() {
    return activeMedia.size > 0 ? DUCKED_VOL : NORMAL_VOL;
  }

  function applyGainSmooth() {
    const target = getTargetVolume();
    bgmBtn.classList.toggle('is-ducked', isPlaying && activeMedia.size > 0);

    // Ưu tiên ramp mượt qua Web Audio GainNode (iOS Safari cũng nhận)
    if (masterGain && audioCtx && (useSynth || mediaNodeConnected)) {
      try {
        masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
        masterGain.gain.setTargetAtTime(target, audioCtx.currentTime, FADE_TIME);
      } catch (_err) {
        masterGain.gain.value = target;
      }
      return;
    }

    // Fallback ramp thủ công cho HTMLAudio khi không nối được MediaElementSource
    if (htmlAudio) {
      clearInterval(volumeRampTimer);
      const startVol = htmlAudio.volume;
      const diff = target - startVol;
      const steps = 10;
      let count = 0;
      volumeRampTimer = setInterval(() => {
        count++;
        const next = startVol + (diff * count) / steps;
        htmlAudio.volume = Math.max(0, Math.min(1, next));
        if (count >= steps) clearInterval(volumeRampTimer);
      }, 26);
    }
  }

  function syncButtonUI() {
    bgmBtn.classList.toggle('is-playing', isPlaying);
    bgmBtn.classList.toggle('is-ducked', isPlaying && activeMedia.size > 0);
    bgmBtn.setAttribute('aria-pressed', String(isPlaying));
    bgmLabel.textContent = isPlaying ? 'BGM: Bật' : 'BGM: Tắt';
  }

  function playMusicBoxStep() {
    if (!isPlaying || !useSynth || !audioCtx || !masterGain || document.hidden) return;
    const now = audioCtx.currentTime + 0.02;
    const freq = melody[step % melody.length];
    step++;

    // Fundamental (sine) + harmonic (triangle) qua bộ lọc ấm tạo tiếng hộp nhạc dễ chịu
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const noteGain = audioCtx.createGain();
    const overtoneGain = audioCtx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);

    const amp = 0.24;
    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.exponentialRampToValueAtTime(amp, now + 0.035);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

    overtoneGain.gain.setValueAtTime(0.18, now);

    osc1.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);

    filter.connect(noteGain);
    noteGain.connect(masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.0);
    osc2.stop(now + 1.0);
  }

  function startSynthLoop() {
    useSynth = true;
    const ctx = ensureAudioContext();
    if (!ctx) {
      isPlaying = false;
      syncButtonUI();
      if (window.showJourneyToast) {
        window.showJourneyToast('Trình duyệt không hỗ trợ phát âm thanh nền.');
      }
      return false;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    isPlaying = true;
    applyGainSmooth();
    syncButtonUI();
    playMusicBoxStep();
    clearInterval(synthTimer);
    synthTimer = setInterval(playMusicBoxStep, 760);
    return true;
  }

  async function tryStartCustomAudio(session) {
    if (!CUSTOM_SRC) return false;
    try {
      if (!htmlAudio) {
        htmlAudio = new Audio(CUSTOM_SRC);
        htmlAudio.loop = true;
        htmlAudio.preload = 'auto';
      }
      const ctx = ensureAudioContext();
      if (ctx && !mediaNodeConnected && canUseMediaElementSource(CUSTOM_SRC)) {
        try {
          const source = ctx.createMediaElementSource(htmlAudio);
          source.connect(masterGain);
          mediaNodeConnected = true;
        } catch (_err) {
          mediaNodeConnected = false;
        }
      }
      if (ctx && ctx.state === 'suspended' && mediaNodeConnected) {
        await ctx.resume();
      }
      htmlAudio.volume = mediaNodeConnected ? 1 : getTargetVolume();
      await htmlAudio.play();
      if (session !== bgmSession) {
        try { htmlAudio.pause(); } catch (_) {}
        return false;
      }
      useSynth = false;
      isPlaying = true;
      applyGainSmooth();
      syncButtonUI();
      return true;
    } catch (_err) {
      if (htmlAudio) {
        try { htmlAudio.pause(); } catch (_) {}
      }
      return false;
    }
  }

  async function startBgm() {
    if (isStarting || isPlaying) return;
    const session = ++bgmSession;
    isStarting = true;
    try {
      if (CUSTOM_SRC) {
        const ok = await tryStartCustomAudio(session);
        if (session !== bgmSession) return;
        if (!ok) {
          if (window.showJourneyToast) {
            window.showJourneyToast('Không mở được file nhạc riêng — chuyển sang hộp nhạc pastel ♪');
          }
          startSynthLoop();
        }
      } else {
        startSynthLoop();
      }
    } finally {
      if (session === bgmSession) {
        isStarting = false;
      }
    }
  }

  function stopBgm() {
    bgmSession++;
    isStarting = false;
    isPlaying = false;
    clearInterval(synthTimer);
    clearInterval(volumeRampTimer);
    if (htmlAudio) {
      try { htmlAudio.pause(); } catch (_) {}
    }
    syncButtonUI();
  }

  bgmBtn.addEventListener('click', () => {
    if (isPlaying || isStarting) stopBgm();
    else startBgm();
  });

  // Tự tạm nghỉ vòng lặp synth khi chuyển tab để tiết kiệm CPU
  document.addEventListener('visibilitychange', () => {
    if (!isPlaying || !useSynth) return;
    if (document.hidden) {
      clearInterval(synthTimer);
    } else {
      playMusicBoxStep();
      clearInterval(synthTimer);
      synthTimer = setInterval(playMusicBoxStep, 760);
    }
  });

  window.JourneyBGM = {
    duckFor(el) {
      if (el) activeMedia.add(el);
      applyGainSmooth();
    },
    unduckFor(el) {
      if (el) activeMedia.delete(el);
      applyGainSmooth();
    },
    duck() {
      activeMedia.add('manual');
      applyGainSmooth();
    },
    unduck() {
      activeMedia.delete('manual');
      applyGainSmooth();
    },
    pauseAllNodeMedia() {
      document.querySelectorAll('#dynamicNodesMount audio, #dynamicNodesMount video').forEach((m) => {
        if (!m.paused) {
          try { m.pause(); } catch (_) {}
        }
        activeMedia.delete(m);
      });
      applyGainSmooth();
    }
  };
})();