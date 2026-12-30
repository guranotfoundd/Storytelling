    (function () {
      const cfg = window.JOURNEY_BGM_CONFIG || {};
      const bgmText = (window.STORY_CONTENT && window.STORY_CONTENT.bgm) || {};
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
      const activeMedia = new Set();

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

      function canUseMediaElementSource(src) {
        if (!src || window.location.protocol === 'file:') return false;
        try {
          return new URL(src, window.location.href).origin === window.location.origin;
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
        if (masterGain && audioCtx && (useSynth || mediaNodeConnected)) {
          try {
            masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
            masterGain.gain.setTargetAtTime(target, audioCtx.currentTime, FADE_TIME);
          } catch (_err) {
            masterGain.gain.value = target;
          }
          return;
        }
        if (htmlAudio) {
          clearInterval(volumeRampTimer);
          const startVol = htmlAudio.volume;
          const diff = target - startVol;
          let count = 0;
          volumeRampTimer = setInterval(() => {
            count++;
            htmlAudio.volume = Math.max(0, Math.min(1, startVol + (diff * count) / 10));
            if (count >= 10) clearInterval(volumeRampTimer);
          }, 26);
        }
      }

      function syncButtonUI() {
        bgmBtn.classList.toggle('is-playing', isPlaying);
        bgmBtn.classList.toggle('is-ducked', isPlaying && activeMedia.size > 0);
        bgmBtn.setAttribute('aria-pressed', String(isPlaying));
        bgmLabel.textContent = isPlaying ? (bgmText.on || 'BGM: Bật') : (bgmText.off || 'BGM: Tắt');
      }

      function playMusicBoxStep() {
        if (!isPlaying || !useSynth || !audioCtx || !masterGain || document.hidden) return;
        const now = audioCtx.currentTime + 0.02;
        const freq = melody[step % melody.length];
        step++;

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

        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.exponentialRampToValueAtTime(0.24, now + 0.035);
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
            window.showJourneyToast(bgmText.unsupportedToast || 'Trình duyệt không hỗ trợ phát âm thanh nền.');
          }
          return false;
        }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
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
              ctx.createMediaElementSource(htmlAudio).connect(masterGain);
              mediaNodeConnected = true;
            } catch (_err) {
              mediaNodeConnected = false;
            }
          }
          if (ctx && ctx.state === 'suspended' && mediaNodeConnected) await ctx.resume();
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
                window.showJourneyToast(bgmText.fallbackToast || 'Không mở được file nhạc riêng — chuyển sang hộp nhạc pastel ♪');
              }
              startSynthLoop();
            }
          } else {
            startSynthLoop();
          }
        } finally {
          if (session === bgmSession) isStarting = false;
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
