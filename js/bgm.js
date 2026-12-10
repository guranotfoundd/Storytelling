// =========================================================
// BGM CONTROLLER + AUTO AUDIO DUCKING
// Hỗ trợ phát ./bgm.mp3 nếu có trong thư mục gốc,
// hoặc tự tạo giai điệu hộp nhạc pastel nhẹ nhàng nếu chưa có file mp3.
// =========================================================
(function () {
  const bgmBtn = document.getElementById('bgmToggleBtn');
  const bgmLabel = document.getElementById('bgmLabel');
  const NORMAL_VOL = 0.28;
  const DUCKED_VOL = 0.035;

  let isPlaying = false;
  let isDucked = false;
  let useHtmlAudio = false;
  let htmlAudio = new Audio('./bgm.mp3');
  htmlAudio.loop = true;
  htmlAudio.volume = NORMAL_VOL;

  htmlAudio.addEventListener('canplaythrough', () => {
    useHtmlAudio = true;
  });
  htmlAudio.addEventListener('error', () => {
    useHtmlAudio = false;
  });

  // Fallback gentle Web Audio music-box loop
  let audioCtx = null;
  let synthTimer = null;
  const notes = [523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 783.99];
  let step = 0;

  function playMusicBoxStep() {
    if (!isPlaying || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(notes[step % notes.length], now);
    step++;

    const targetGain = isDucked ? 0.006 : 0.045;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(targetGain, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.75);
  }

  function startBgm() {
    isPlaying = true;
    bgmBtn.classList.add('is-playing');
    bgmLabel.textContent = 'BGM: Bật';

    if (useHtmlAudio) {
      htmlAudio.volume = isDucked ? DUCKED_VOL : NORMAL_VOL;
      htmlAudio.play().catch(() => {});
    } else {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      playMusicBoxStep();
      clearInterval(synthTimer);
      synthTimer = setInterval(playMusicBoxStep, 760);
    }
  }

  function stopBgm() {
    isPlaying = false;
    bgmBtn.classList.remove('is-playing');
    bgmLabel.textContent = 'BGM: Tắt';
    htmlAudio.pause();
    clearInterval(synthTimer);
  }

  bgmBtn.addEventListener('click', () => {
    if (isPlaying) stopBgm();
    else startBgm();
  });

  // Expose ducking & off-screen media pause helpers
  window.JourneyBGM = {
    duck() {
      isDucked = true;
      if (useHtmlAudio) htmlAudio.volume = DUCKED_VOL;
    },
    unduck() {
      isDucked = false;
      if (useHtmlAudio) htmlAudio.volume = NORMAL_VOL;
    },
    pauseAllNodeMedia() {
      document.querySelectorAll('#dynamicNodesMount audio, #dynamicNodesMount video').forEach((m) => {
        if (!m.paused) m.pause();
      });
      this.unduck();
    }
  };
})();
