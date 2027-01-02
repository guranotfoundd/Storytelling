// =========================================================================
// DỮ LIỆU 9 MỐC HÀNH TRÌNH & TỰ ĐỘNG DÒ ẢNH (js/data.js)
// - Quy ước tên file ảnh (chữ thường, không dấu): 1.<đuôi>, 2.<đuôi>, 3.<đuôi>...
// - Nếu có ảnh thật -> tự động hiển thị ảnh thật (đồng thời cập nhật DOM).
// - Nếu không có ảnh -> tự động giữ nguyên SVG mặc định (hoặc '' ở Finale).
// =========================================================================
(function () {
  const C = window.STORY_CONTENT || {};
  const chMap = C.chapters || {};
  const wText = C.welcome || {};

  function chText(id, fallback) {
    return Object.assign(
      { label: '', title: '', description: '', quote: '', captions: [] },
      fallback || {},
      chMap[id] || {}
    );
  }

  function svgToUri(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
  }

  function escapeXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function isDefaultSvg(src) {
    return /^data:image\/svg\+xml/i.test(String(src || '').trim());
  }

  function isVideoItem(item) {
    if (!item) return false;
    return item.type === 'video' || /\.(mp4|webm|ogg)(\?.*)?$/i.test(String(item.src || ''));
  }

  // =========================================================================
  // 1. CẤU HÌNH TỰ ĐỘNG DÒ ẢNH (CHỈNH TẠI ĐÂY NẾU CẦN)
  // =========================================================================
  // Mẹo: nếu bạn chỉ dùng ảnh .jpg và .png, hãy rút gọn extensions còn
  // ['jpg', 'png'] để giảm các dòng báo 404 vô hại trong Console/Network (F12).
  window.JOURNEY_AUTO_IMAGE_CONFIG = {
    enabled: true,                                      // true = tự dò ảnh, false = chỉ dùng SVG mặc định
    extensions: ['jpg', 'png', 'webp', 'jpeg', 'gif'],  // thứ tự đuôi mở rộng sẽ dò
    checkWelcome: true,                                 // dò ./images/welcome/1.<đuôi>
    checkFinale: true,                                  // dò ./images/finale/1.<đuôi>
    respectCustomSrc: true                              // true = không ghi đè nếu bạn tự điền đường dẫn ảnh riêng
  };

  const autoCfg = window.JOURNEY_AUTO_IMAGE_CONFIG;

  // Thư mục ảnh riêng cho từng màn hình / chặng
  window.JOURNEY_IMAGE_FOLDERS = {
    welcome: './images/welcome',   // 1.<đuôi>
    m1: './images/chuong-01',      // 1.<đuôi> (nhân vật dùng chung với Chặng 02)
    m2: './images/chuong-02',      // 1.<đuôi> (Fact), 2.<đuôi> (Haha), 3.<đuôi> (Dỗi), 4.<đuôi> (Lấp ló)
    m3: './images/chuong-03',      // 1.<đuôi>, 2.<đuôi>, 3.<đuôi>
    m4: './images/chuong-04',      // 1.<đuôi>, 2.<đuôi>
    m5: './images/chuong-05',      // 1.<đuôi>, 2.<đuôi>, 3.<đuôi>
    m6: './images/chuong-06',      // 1.<đuôi>, 2.<đuôi>, 3.<đuôi>
    m7: './images/chuong-07',      // 1.<đuôi>, 2.<đuôi>
    m8: './images/chuong-08',      // 1.<đuôi>, 2.<đuôi>, 3.<đuôi>
    m9: './images/chuong-09',      // 1.<đuôi>, 2.<đuôi>
    finale: './images/finale'      // 1.<đuôi> (ảnh nền màn kết; để trống -> nền hồng pastel)
  };

  // =========================================================================
  // 2. HÀM KIỂM TRA FILE ẢNH & HÀM IF (CÓ ẢNH -> HIỆN | KHÔNG -> SVG MẶC ĐỊNH)
  // Lưu ý: Trên host tĩnh (Lighttpd / GitHub Pages), trình duyệt không thể kiểm tra
  // file đồng bộ kiểu if (fileExists(...)), nên ta dùng new Image() bất đồng bộ
  // rồi rẽ nhánh if (found && found.url) { ... } else { ... }.
  // =========================================================================

  /**
   * Kiểm tra một đường dẫn ảnh cụ thể có tồn tại và tải được hay không.
   * Dùng new Image() để chạy tốt trên cả http/https (Lighttpd, GitHub Pages) lẫn file://.
   */
  function checkImageExists(url) {
    return new Promise(function (resolve) {
      if (typeof Image === 'undefined') {
        resolve(false);
        return;
      }
      try {
        const probe = new Image();
        let settled = false;

        const finish = function (ok) {
          if (settled) return;
          settled = true;
          probe.onload = null;
          probe.onerror = null;
          resolve(ok);
        };

        probe.decoding = 'async';
        probe.onload = function () {
          // Đảm bảo ảnh có kích thước thật (tránh file rỗng 0 byte bị coi là hợp lệ)
          finish(probe.naturalWidth > 0);
        };
        probe.onerror = function () {
          finish(false);
        };
        probe.src = url;
      } catch (_err) {
        resolve(false);
      }
    });
  }

  /**
   * Dò lần lượt từng đuôi mở rộng cho 1 số thứ tự ảnh (ví dụ: 1.jpg -> 1.png -> 1.webp...).
   * Dừng ngay khi tìm thấy file đầu tiên hợp lệ.
   */
  async function findFirstImage(basePath, extensions) {
    const extList = Array.isArray(extensions) ? extensions : [];
    for (let i = 0; i < extList.length; i++) {
      const ext = String(extList[i] || '').replace(/^\.+/, '').trim();
      if (!ext) continue;
      const candidateUrl = `${basePath}.${ext}`;
      const exists = await checkImageExists(candidateUrl);
      if (exists) {
        return { url: candidateUrl, ext: ext };
      }
    }
    return null;
  }

  /**
   * Hàm IF chính:
   * - Nếu có ảnh thật ở <folder>/<fileNumber>.<đuôi> -> cập nhật ảnh thật (gọi onFound).
   * - Nếu không có ảnh -> giữ nguyên SVG mặc định (gọi onFallback).
   */
  async function applyImageIfExists(options) {
    const folder = String(options.folder || '').replace(/\/+$/, '');
    const fileNumber = options.fileNumber;
    const fallbackUrl = options.fallbackUrl || '';
    const basePath = `${folder}/${fileNumber}`;

    // Nếu bạn tự điền đường dẫn ảnh riêng (không phải SVG mặc định / chuỗi rỗng) thì giữ nguyên
    if (autoCfg.respectCustomSrc && options.currentSrc && !isDefaultSvg(options.currentSrc)) {
      return {
        section: options.section,
        slot: options.slot,
        index: options.index,
        fileNumber: fileNumber,
        folder: folder,
        ext: '',
        url: options.currentSrc,
        fallbackUrl: fallbackUrl,
        hasCustomImage: true,
        skipped: true
      };
    }

    const found = await findFirstImage(basePath, autoCfg.extensions);
    let finalUrl = '';
    let hasCustomImage = false;

    if (found && found.url) {
      // CÓ ẢNH THẬT -> HIỆN ẢNH THẬT
      finalUrl = found.url;
      hasCustomImage = true;
      if (typeof options.onFound === 'function') {
        options.onFound(found.url, found.ext);
      }
    } else {
      // KHÔNG CÓ ẢNH -> DÙNG SVG MẶC ĐỊNH (HOẶC '' VỚI NỀN FINALE)
      finalUrl = fallbackUrl;
      hasCustomImage = false;
      if (typeof options.onFallback === 'function') {
        options.onFallback(fallbackUrl);
      }
    }

    const detail = {
      section: options.section,
      slot: options.slot,
      index: options.index,
      fileNumber: fileNumber,
      folder: folder,
      ext: found ? found.ext : '',
      url: finalUrl,
      fallbackUrl: fallbackUrl,
      hasCustomImage: hasCustomImage
    };

    // Phát sự kiện để js/app.js có thể lắng nghe đồng bộ state (vd: Lightbox Welcome)
    try {
      window.dispatchEvent(new CustomEvent('journey:asset-resolved', { detail: detail }));
    } catch (_err) {
      // Bỏ qua nếu môi trường không hỗ trợ CustomEvent
    }

    return detail;
  }

  /**
   * Đợi DOM được app.js render xong (nếu ảnh resolve sớm từ bộ nhớ đệm) rồi mới thay src.
   */
  function runWhenDomMatches(findTargets, onReady, attemptsLeft) {
    const remaining = typeof attemptsLeft === 'number' ? attemptsLeft : 25;
    if (typeof document === 'undefined') return;

    try {
      const matched = findTargets();
      if (matched && ((typeof matched.length === 'number' && matched.length > 0) || matched.nodeType === 1)) {
        onReady(matched);
        return;
      }
    } catch (_err) {
      return;
    }

    if (remaining <= 0) return;

    if (document.readyState === 'loading' && remaining === 25) {
      document.addEventListener(
        'DOMContentLoaded',
        function () {
          runWhenDomMatches(findTargets, onReady, remaining - 1);
        },
        { once: true }
      );
      return;
    }

    setTimeout(function () {
      runWhenDomMatches(findTargets, onReady, remaining - 1);
    }, 40);
  }

  /**
   * Thay src trực tiếp cho danh sách thẻ <img> đã render trên DOM.
   */
  function swapMediaInDom(findImages, nextUrl) {
    if (!nextUrl) return;
    runWhenDomMatches(findImages, function (images) {
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        if (!img) continue;
        if (img.dataset && img.dataset.fallbackApplied) {
          delete img.dataset.fallbackApplied;
        }
        img.setAttribute('src', nextUrl);
      }
    });
  }

  /**
   * Cập nhật ảnh nền màn hình kết (#finaleBgImg) khi tìm thấy ./images/finale/1.<đuôi>.
   */
  function swapFinaleBgInDom(nextUrl) {
    if (!nextUrl) return;
    runWhenDomMatches(
      function () {
        return document.getElementById('finaleBgImg');
      },
      function (bgImg) {
        const finaleSection = document.getElementById('node-finale');
        bgImg.onload = function () {
          if (finaleSection) finaleSection.classList.add('has-end-bg');
        };
        bgImg.onerror = function () {
          if (finaleSection) finaleSection.classList.remove('has-end-bg');
        };
        bgImg.setAttribute('src', nextUrl);
        if (bgImg.complete && bgImg.naturalWidth > 0 && finaleSection) {
          finaleSection.classList.add('has-end-bg');
        }
      }
    );
  }

  // Xuất helper ra window để tiện kiểm tra hoặc tái sử dụng
  window.JOURNEY_IMAGE_HELPERS = {
    checkImageExists: checkImageExists,
    findFirstImage: findFirstImage,
    applyImageIfExists: applyImageIfExists,
    isDefaultSvg: isDefaultSvg
  };

  // =========================================================================
  // 3. CẤU HÌNH HIỂN THỊ & BỘ SVG MẶC ĐỊNH
  // =========================================================================

  // Cấu hình chặn màn hình dọc & màn hình bé
  window.JOURNEY_DISPLAY_CONFIG = {
    blockPortrait: true,   // true = chặn màn hình dọc
    minWidth: 960,         // chiều rộng tối thiểu (px)
    minHeight: 540         // chiều cao tối thiểu (px)
  };

  // Ảnh SVG dự phòng nếu ảnh bị lỗi tải giữa chừng
  window.JOURNEY_FALLBACK_IMG = svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" width="800" height="560">
      <rect width="800" height="560" rx="28" fill="#fce7f3"/>
      <circle cx="400" cy="230" r="95" fill="#fbcfe8"/>
      <text x="400" y="252" text-anchor="middle" font-size="72">🌸</text>
      <text x="400" y="400" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="700" font-size="26" fill="#831843">${escapeXml((C.media && C.media.fallbackImageText) || 'Chưa tải được ảnh')}</text>
    </svg>
  `);

  function makeCardSvg(colorA, colorB, emoji, text) {
    return svgToUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" width="800" height="560">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${escapeXml(colorA)}"/>
            <stop offset="100%" stop-color="${escapeXml(colorB)}"/>
          </linearGradient>
        </defs>
        <rect width="800" height="560" fill="url(#g)"/>
        <circle cx="400" cy="235" r="118" fill="#ffffff" opacity="0.46"/>
        <text x="400" y="260" text-anchor="middle" font-size="88">${escapeXml(emoji)}</text>
        <text x="400" y="432" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="30" fill="#831843">${escapeXml(text)}</text>
      </svg>
    `);
  }

  // Ảnh chính mặc định cho Chặng 02 (tự dò './images/chuong-02/1.<đuôi>')
  function makeDiagFactSvg() {
    return svgToUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400">
        <defs>
          <linearGradient id="dfBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fff1f5"/>
            <stop offset="55%" stop-color="#fce7f3"/>
            <stop offset="100%" stop-color="#f5d0fe"/>
          </linearGradient>
        </defs>
        <rect width="640" height="400" fill="url(#dfBg)"/>
        <g fill="#f9a8d4" opacity="0.28">
          <circle cx="84" cy="76" r="46"/><circle cx="566" cy="318" r="64"/><circle cx="540" cy="72" r="24"/>
        </g>
        <rect x="40" y="42" width="230" height="62" rx="14" fill="#3b1d2e" opacity="0.9" transform="rotate(-6 155 73)"/>
        <rect x="355" y="50" width="240" height="58" rx="14" fill="#3b1d2e" opacity="0.88" transform="rotate(5 475 79)"/>
        <rect x="52" y="218" width="215" height="56" rx="14" fill="#3b1d2e" opacity="0.84" transform="rotate(4 160 246)"/>
        <rect x="372" y="210" width="220" height="56" rx="14" fill="#3b1d2e" opacity="0.86" transform="rotate(-5 482 238)"/>
        <circle cx="320" cy="186" r="78" fill="#ffffff" stroke="#f472b6" stroke-width="5"/>
        <text x="320" y="208" text-anchor="middle" font-size="72">📸</text>
        <rect x="190" y="294" width="260" height="46" rx="23" fill="#be185d"/>
        <text x="320" y="324" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="22" fill="#ffffff" letter-spacing="1.5">ẢNH FACT #02</text>
        <text x="320" y="372" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="600" font-size="16" fill="#831843" opacity="0.8">./images/chuong-02/1.png</text>
      </svg>
    `);
  }

  // Sticker SVG mặc định (tự dò './images/chuong-02/2..4.<đuôi>')
  function makeStickerSvg(kind) {
    if (kind === 'haha') {
      return svgToUri(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180">
          <circle cx="90" cy="96" r="66" fill="#ffffff"/>
          <circle cx="90" cy="96" r="56" fill="#fbcfe8" stroke="#ec4899" stroke-width="4"/>
          <text x="90" y="114" text-anchor="middle" font-size="58">😆</text>
          <rect x="26" y="12" width="128" height="36" rx="18" fill="#ffffff" stroke="#db2777" stroke-width="3.5"/>
          <text x="90" y="37" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="21" fill="#be185d" letter-spacing="1">HAHA!</text>
        </svg>
      `);
    }
    if (kind === 'angry') {
      return svgToUri(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180">
          <circle cx="90" cy="96" r="66" fill="#ffffff"/>
          <circle cx="90" cy="96" r="56" fill="#ffe4e6" stroke="#fb7185" stroke-width="4"/>
          <text x="90" y="115" text-anchor="middle" font-size="58">😤</text>
          <g stroke="#e11d48" stroke-width="5" stroke-linecap="round">
            <path d="M40 38 Q56 46 50 62"/>
            <path d="M68 30 Q58 46 72 56"/>
          </g>
        </svg>
      `);
    }
    // Chibi lấp ló góc dưới trái
    return svgToUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220" width="260" height="220">
        <path d="M48 220 C48 165, 212 165, 212 220 Z" fill="#ffffff" stroke="#f9a8d4" stroke-width="6"/>
        <path d="M56 122 L38 42 L106 78 Z" fill="#fbcfe8" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/>
        <path d="M204 122 L222 42 L154 78 Z" fill="#fbcfe8" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/>
        <ellipse cx="130" cy="128" rx="82" ry="74" fill="#ffe4ef" stroke="#ffffff" stroke-width="7"/>
        <path d="M56 126 C62 66, 198 66, 204 126 C182 96, 152 94, 130 120 C108 94, 78 96, 56 126 Z" fill="#f9a8d4"/>
        <ellipse cx="130" cy="138" rx="64" ry="52" fill="#fff2ea"/>
        <path d="M92 138 Q104 126 116 138" fill="none" stroke="#831843" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M144 138 Q156 126 168 138" fill="none" stroke="#831843" stroke-width="5.5" stroke-linecap="round"/>
        <ellipse cx="86" cy="154" rx="12" ry="7" fill="#f472b6" opacity="0.5"/>
        <ellipse cx="174" cy="154" rx="12" ry="7" fill="#f472b6" opacity="0.5"/>
        <path d="M118 158 Q130 172 142 158" fill="none" stroke="#be185d" stroke-width="4.5" stroke-linecap="round"/>
        <polygon points="82,72 98,64 95,84 78,86" fill="#7dd3fc" stroke="#ffffff" stroke-width="2.5"/>
        <polygon points="178,72 162,64 165,84 182,86" fill="#7dd3fc" stroke="#ffffff" stroke-width="2.5"/>
        <circle cx="44" cy="176" r="16" fill="#fff2ea" stroke="#f9a8d4" stroke-width="4"/>
        <path d="M26 164 L16 126 L44 148 Z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="3" stroke-linejoin="round"/>
      </svg>
    `);
  }

  // Ảnh nền sakura pastel mặc định (16:9) cho Welcome 5 mảnh
  function makeWelcomeSplitSvg() {
    return svgToUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
        <defs>
          <linearGradient id="wsSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#c4b5fd"/>
            <stop offset="28%" stop-color="#fbcfe8"/>
            <stop offset="56%" stop-color="#ffe4e6"/>
            <stop offset="82%" stop-color="#f9a8d4"/>
            <stop offset="100%" stop-color="#fb7185"/>
          </linearGradient>
          <radialGradient id="wsSun" cx="50%" cy="39%" r="36%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.96"/>
            <stop offset="35%" stop-color="#fff1f2" stop-opacity="0.72"/>
            <stop offset="72%" stop-color="#f9a8d4" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#f472b6" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="wsHill1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f472b6" stop-opacity="0.46"/>
            <stop offset="100%" stop-color="#be185d" stop-opacity="0.65"/>
          </linearGradient>
          <linearGradient id="wsHill2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#9d174d" stop-opacity="0.52"/>
            <stop offset="100%" stop-color="#500724" stop-opacity="0.88"/>
          </linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#wsSky)"/>
        <circle cx="800" cy="355" r="460" fill="url(#wsSun)"/>
        <circle cx="800" cy="340" r="142" fill="#ffffff" opacity="0.86"/>
        <circle cx="800" cy="340" r="176" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.4"/>
        <g fill="#ffffff" opacity="0.52">
          <ellipse cx="260" cy="495" rx="220" ry="44"/>
          <ellipse cx="540" cy="472" rx="200" ry="38"/>
          <ellipse cx="1070" cy="462" rx="210" ry="42"/>
          <ellipse cx="1370" cy="505" rx="235" ry="46"/>
        </g>
        <path d="M0 610 Q280 515 560 595 T1140 565 T1600 600 L1600 900 L0 900 Z" fill="url(#wsHill1)"/>
        <path d="M0 690 Q360 610 740 685 T1360 635 T1600 680 L1600 900 L0 900 Z" fill="url(#wsHill2)"/>
        <g fill="none" stroke="#4a1525" stroke-linecap="round" stroke-linejoin="round">
          <path d="M-20 120 Q230 165 480 220 T685 190" stroke-width="22"/>
          <path d="M295 170 Q420 270 570 318" stroke-width="11"/>
          <path d="M1620 92 Q1350 158 1110 212 T925 232" stroke-width="24"/>
          <path d="M1620 420 Q1350 390 1090 442 T890 478" stroke-width="14"/>
          <path d="M1245 175 Q1165 110 1055 78" stroke-width="10"/>
          <path d="M1195 422 Q1125 505 1040 548" stroke-width="8"/>
          <path d="M-10 470 Q250 415 560 458" stroke-width="10"/>
        </g>
        <g>
          <circle cx="150" cy="145" r="44" fill="#fff1f5" opacity="0.92"/>
          <circle cx="260" cy="182" r="36" fill="#fbcfe8" opacity="0.95"/>
          <circle cx="385" cy="198" r="48" fill="#ffe4ef" opacity="0.94"/>
          <circle cx="515" cy="224" r="52" fill="#ffffff" opacity="0.9"/>
          <circle cx="620" cy="202" r="40" fill="#f9a8d4" opacity="0.92"/>
          <circle cx="445" cy="295" r="36" fill="#fbcfe8" opacity="0.92"/>
          <circle cx="505" cy="452" r="34" fill="#ffe4f0" opacity="0.88"/>
          <circle cx="290" cy="432" r="42" fill="#fff1f5" opacity="0.88"/>
          <circle cx="1055" cy="86" r="40" fill="#fce7f3" opacity="0.92"/>
          <circle cx="1105" cy="212" r="56" fill="#ffffff" opacity="0.9"/>
          <circle cx="1175" cy="182" r="44" fill="#f9a8d4" opacity="0.92"/>
          <circle cx="1295" cy="155" r="54" fill="#ffe4ef" opacity="0.94"/>
          <circle cx="1430" cy="128" r="48" fill="#fbcfe8" opacity="0.92"/>
          <circle cx="965" cy="228" r="36" fill="#fff1f5" opacity="0.92"/>
          <circle cx="1100" cy="442" r="44" fill="#ffe4f0" opacity="0.92"/>
          <circle cx="1215" cy="416" r="50" fill="#fbcfe8" opacity="0.9"/>
          <circle cx="1370" cy="405" r="42" fill="#fff1f5" opacity="0.9"/>
        </g>
        <g fill="#ec4899" opacity="0.72">
          <circle cx="515" cy="224" r="8"/><circle cx="385" cy="198" r="7"/>
          <circle cx="1105" cy="212" r="9"/><circle cx="1295" cy="155" r="8"/>
          <circle cx="1100" cy="442" r="7"/><circle cx="620" cy="202" r="6"/>
        </g>
        <g fill="#ffe4f0" opacity="0.92">
          <ellipse cx="320" cy="340" rx="14" ry="7" transform="rotate(18 320 340)"/>
          <ellipse cx="640" cy="360" rx="17" ry="8" transform="rotate(-24 640 360)"/>
          <ellipse cx="960" cy="322" rx="18" ry="9" transform="rotate(-18 960 322)"/>
          <ellipse cx="1280" cy="305" rx="15" ry="7" transform="rotate(-26 1280 305)"/>
          <ellipse cx="480" cy="520" rx="14" ry="7" transform="rotate(28 480 520)"/>
          <ellipse cx="1100" cy="542" rx="16" ry="8" transform="rotate(22 1100 542)"/>
          <ellipse cx="755" cy="485" rx="13" ry="6" transform="rotate(34 755 485)"/>
          <ellipse cx="865" cy="520" rx="12" ry="6" transform="rotate(-30 865 520)"/>
        </g>
        <g fill="#ffffff">
          <circle cx="190" cy="310" r="5" opacity="0.8"/>
          <circle cx="660" cy="125" r="7" opacity="0.72"/>
          <circle cx="885" cy="145" r="5" opacity="0.82"/>
          <circle cx="1450" cy="260" r="6" opacity="0.75"/>
          <circle cx="415" cy="545" r="4" opacity="0.65"/>
          <circle cx="1225" cy="550" r="5" opacity="0.7"/>
        </g>
      </svg>
    `);
  }

  // Nhân vật SVG mặc định dùng chung cho Chặng 01 & Chặng 02 (tự dò './images/chuong-01/1.<đuôi>')
  const CHAR_STAGE_01 = svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 720" width="500" height="720">
      <defs>
        <linearGradient id="hair1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffe4f0"/>
          <stop offset="55%" stop-color="#f9a8d4"/>
          <stop offset="100%" stop-color="#ec4899"/>
        </linearGradient>
        <linearGradient id="coat1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#fce7f3"/>
        </linearGradient>
      </defs>
      <path d="M145 210 C115 330, 105 490, 130 620 L185 600 L180 350 Z" fill="#db2777"/>
      <path d="M355 210 C385 330, 395 490, 370 620 L315 600 L320 350 Z" fill="#db2777"/>
      <path d="M165 340 L335 340 L375 710 L125 710 Z" fill="url(#coat1)" stroke="#f472b6" stroke-width="5"/>
      <path d="M210 340 L250 430 L290 340 Z" fill="#f472b6"/>
      <circle cx="250" cy="455" r="14" fill="#ec4899"/>
      <path d="M250 455 L220 515 M250 455 L280 515" stroke="#ec4899" stroke-width="8" stroke-linecap="round"/>
      <rect x="230" y="285" width="40" height="65" rx="16" fill="#ffe8dc"/>
      <path d="M175 190 C175 115, 325 115, 325 190 C325 265, 295 305, 250 305 C205 305, 175 265, 175 190 Z" fill="#fff1ea" stroke="#f9a8d4" stroke-width="3"/>
      <ellipse cx="218" cy="215" rx="14" ry="18" fill="#831843"/>
      <ellipse cx="282" cy="215" rx="14" ry="18" fill="#831843"/>
      <circle cx="214" cy="209" r="5" fill="#ffffff"/>
      <circle cx="278" cy="209" r="5" fill="#ffffff"/>
      <ellipse cx="198" cy="238" rx="14" ry="7" fill="#f472b6" opacity="0.45"/>
      <ellipse cx="302" cy="238" rx="14" ry="7" fill="#f472b6" opacity="0.45"/>
      <path d="M238 255 Q250 268 262 255" fill="none" stroke="#be185d" stroke-width="4" stroke-linecap="round"/>
      <path d="M160 195 C160 95, 340 95, 340 195 C315 155, 285 150, 255 188 C235 155, 195 160, 160 195 Z" fill="url(#hair1)"/>
      <polygon points="305,145 322,135 318,155 335,165 314,168 308,186 298,168 278,166 294,154 290,135" fill="#fde047" stroke="#f59e0b" stroke-width="2"/>
    </svg>
  `);

  // =========================================================================
  // 4. CẤU HÌNH BGM / WELCOME / FINALE
  // =========================================================================
  window.JOURNEY_BGM_CONFIG = {
    src: '',
    normalVolume: 0.28,
    duckedVolume: 0.035,
    fadeSeconds: 0.1
  };

  window.JOURNEY_WELCOME_CONFIG = {
    splitPanels: true,
    splitCount: 5,
    splitWeights: [1, 1, 1, 1, 1],
    splitGap: 8,
    splitGaps: [8, 14, 14, 8],
    splitOffsets: [
      { x: 0, y: -12 },
      { x: 0, y: 14 },
      { x: 0, y: -4 },
      { x: 0, y: 12 },
      { x: 0, y: -10 }
    ],
    splitOffsetMode: 'strip',
    splitRadius: 18,
    splitPadY: 18,
    splitGapColor: '#1f0915',
    lockWelcomeScroll: true,
    lockWelcomeOneWay: true,
    enableNetflixIntro: true,
    images: [
      // Mặc định SVG sakura 5 mảnh; tự thay bằng ./images/welcome/1.<đuôi> nếu tồn tại
      { src: makeWelcomeSplitSvg(), name: 'welcome.svg', caption: wText.defaultCaption || 'Ảnh mở đầu hành trình' }
    ]
  };

  window.JOURNEY_FINALE_CONFIG = {
    introDurationMs: 3600,
    creditsFile: './credits.txt',
    creditsAlign: 'center',
    creditsDurationSec: 22,
    fastForwardRate: 3,
    backgroundImage: '',             // Tự thay bằng ./images/finale/1.<đuôi> nếu tồn tại
    backgroundOverlayOpacity: 0.36
  };

  // =========================================================================
  // 5. DANH SÁCH 9 CHẶNG HÀNH TRÌNH (m1 -> m9)
  // =========================================================================
  window.JOURNEY_MILESTONES = [
    (function () {
      const t = chText('m1', { label: 'Chặng 01', title: 'Khởi Đầu Hành Trình' });
      return {
        id: 'm1',
        stageNumber: '01',
        folder: window.JOURNEY_IMAGE_FOLDERS.m1,
        layout: 'diagonal-split',
        morphWithNext: true,
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        characterImage: CHAR_STAGE_01, // Tự dò ./images/chuong-01/1.<đuôi>
        characterScale: 1,
        characterOffsetX: '0px',
        characterOffsetY: '0%',
        diagTopX: 58,
        diagBotX: 44,
        diagBackScale: 1.06,
        diagBackOffsetX: '0%',
        diagBackOffsetY: '0%',
        diagBackOpacity: 0.2,
        diagBackHue: 0,
        diagStoryOffsetX: '0px',
        diagStoryOffsetY: '0px',
        diagBg: 'radial-gradient(circle at 76% 42%, rgba(255, 255, 255, 0.86) 0%, rgba(252, 231, 243, 0.8) 44%, #fbcfe8 100%)',
        diagWedgeBg: 'linear-gradient(145deg, #831843 0%, #be185d 44%, #ec4899 100%)'
      };
    })(),
    (function () {
      const t = chText('m2', { label: 'Chặng 02', title: 'Bản Phác Thảo Giấc Mơ' });
      return {
        id: 'm2',
        stageNumber: '02',
        folder: window.JOURNEY_IMAGE_FOLDERS.m2,
        layout: 'diagonal-split',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        characterImage: CHAR_STAGE_01, // Dùng chung với m1 (./images/chuong-01/1.<đuôi>)
        characterScale: 1.28,
        characterOffsetX: '16px',
        characterOffsetY: '11%',
        diagTopX: 48,
        diagBotX: 60,
        diagBackScale: 1.22,
        diagBackOffsetX: '-12%',
        diagBackOffsetY: '4%',
        diagBackOpacity: 0.26,
        diagBackHue: -26,
        diagStoryOffsetX: '0px',
        diagStoryOffsetY: '0px',
        diagBg: 'radial-gradient(circle at 76% 40%, rgba(255, 255, 255, 0.9) 0%, rgba(245, 208, 254, 0.72) 45%, #fbcfe8 100%)',
        diagWedgeBg: 'linear-gradient(145deg, #4c1d95 0%, #9d174d 48%, #e879f9 100%)',

        // Ảnh chính dưới quote -> tự dò ./images/chuong-02/1.<đuôi>
        sideImage: {
          src: makeDiagFactSvg(),
          caption: t.sideImageCaption || 'Ảnh chính Chặng 02',
          frame: 'white',
          width: 'clamp(200px, 23vw, 320px)',
          maxHeight: 'clamp(118px, 24vh, 224px)',
          rotate: 0,
          clickable: true
        },

        // 3 sticker -> tự dò lần lượt ./images/chuong-02/2.<đuôi>, 3.<đuôi>, 4.<đuôi>
        stickers: [
          {
            src: makeStickerSvg('haha'),   // 2.<đuôi>
            caption: 'Sticker Haha',
            anchor: 'media',
            left: 'calc(100% + 12px)',
            top: '-18px',
            width: 'clamp(62px, 6.8vw, 96px)',
            rotate: 10
          },
          {
            src: makeStickerSvg('angry'),  // 3.<đuôi>
            caption: 'Sticker Dỗi',
            anchor: 'media',
            left: 'calc(100% + 28px)',
            bottom: '-14px',
            width: 'clamp(66px, 7.2vw, 102px)',
            rotate: -12
          },
          {
            src: makeStickerSvg('peek'),   // 4.<đuôi>
            caption: 'Sticker Lấp Ló',
            anchor: 'stage',
            left: 'clamp(22px, 5vw, 84px)',
            bottom: '-6px',
            width: 'clamp(110px, 13.5vw, 184px)',
            rotate: 0
          }
        ]
      };
    })(),
    (function () {
      const t = chText('m3', { label: 'Chặng 03', title: 'Những Mảnh Ghép Đầu Tiên' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm3',
        stageNumber: '03',
        folder: window.JOURNEY_IMAGE_FOLDERS.m3, // 1.<đuôi>, 2.<đuôi>, 3.<đuôi>
        layout: 'collage',
        animation: 'anim-slide-left',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#ffe4f0', '#f9a8d4', '🌸', 'Khoảnh khắc #1'), caption: caps[0] || 'Khoảnh khắc #1' },
          { src: makeCardSvg('#fce7f3', '#f472b6', '✨', 'Khoảnh khắc #2'), caption: caps[1] || 'Khoảnh khắc #2' },
          { src: makeCardSvg('#fff1f2', '#fda4af', '🎀', 'Khoảnh khắc #3'), caption: caps[2] || 'Khoảnh khắc #3' }
        ]
      };
    })(),
    (function () {
      const t = chText('m4', { label: 'Chặng 04', title: 'Nhịp Điệu & Hậu Trường' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm4',
        stageNumber: '04',
        folder: window.JOURNEY_IMAGE_FOLDERS.m4, // 1.<đuôi>, 2.<đuôi>
        layout: 'collage',
        animation: 'anim-slide-right',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#fdf2f8', '#f9a8d4', '🎧', 'Hậu trường vui nhộn'), caption: caps[0] || 'Hậu trường vui nhộn' },
          { src: makeCardSvg('#ffe4e6', '#fb7185', '🌙', 'Đêm chạy deadline'), caption: caps[1] || 'Đêm chạy deadline' }
        ]
      };
    })(),
    (function () {
      const t = chText('m5', { label: 'Chặng 05', title: 'Cột Mốc Bứt Phá' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm5',
        stageNumber: '05',
        folder: window.JOURNEY_IMAGE_FOLDERS.m5, // 1.<đuôi>, 2.<đuôi>, 3.<đuôi>
        layout: 'collage',
        mediaPosition: 'left',
        animation: 'anim-slide-left',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#fce7f3', '#f472b6', '🎬', 'Khoảnh khắc #1'), caption: caps[0] || 'Khoảnh khắc #1' },
          { src: makeCardSvg('#ffe4f0', '#ec4899', '✨', 'Khoảnh khắc #2'), caption: caps[1] || 'Khoảnh khắc #2' },
          { src: makeCardSvg('#f5d0fe', '#e879f9', '💫', 'Khoảnh khắc #3'), caption: caps[2] || 'Khoảnh khắc #3' }
        ]
      };
    })(),
    (function () {
      const t = chText('m6', { label: 'Chặng 06', title: 'Sắc Màu Đồng Đội' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm6',
        stageNumber: '06',
        folder: window.JOURNEY_IMAGE_FOLDERS.m6, // 1.<đuôi>, 2.<đuôi>, 3.<đuôi>
        layout: 'collage',
        animation: 'anim-flip-rise',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#fce7f3', '#f472b6', '📸', 'Góc kỷ niệm A'), caption: caps[0] || 'Góc kỷ niệm A' },
          { src: makeCardSvg('#ffe4f0', '#ec4899', '💌', 'Góc kỷ niệm B'), caption: caps[1] || 'Góc kỷ niệm B' },
          { src: makeCardSvg('#fff1f2', '#fda4af', '🌷', 'Góc kỷ niệm C'), caption: caps[2] || 'Góc kỷ niệm C' }
        ]
      };
    })(),
    (function () {
      const t = chText('m7', { label: 'Chặng 07', title: 'Vượt Qua Thử Thách' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm7',
        stageNumber: '07',
        folder: window.JOURNEY_IMAGE_FOLDERS.m7, // 1.<đuôi>, 2.<đuôi>
        layout: 'collage',
        animation: 'anim-collage-fan',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#fdf2f8', '#f9a8d4', '⭐', 'Bức ảnh đáng nhớ'), caption: caps[0] || 'Bức ảnh đáng nhớ' },
          { src: makeCardSvg('#fce7f3', '#db2777', '🚀', 'Cùng nhau bứt phá'), caption: caps[1] || 'Cùng nhau bứt phá' }
        ]
      };
    })(),
    (function () {
      const t = chText('m8', { label: 'Chặng 08', title: 'Khoảnh Khắc Tỏa Sáng' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm8',
        stageNumber: '08',
        folder: window.JOURNEY_IMAGE_FOLDERS.m8, // 1.<đuôi>, 2.<đuôi>, 3.<đuôi>
        layout: 'collage',
        mediaPosition: 'left',
        animation: 'anim-flip-rise',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#ffe4e6', '#fb7185', '🌟', 'Khoảnh khắc #1'), caption: caps[0] || 'Khoảnh khắc #1' },
          { src: makeCardSvg('#fdf2f8', '#f472b6', '🏆', 'Khoảnh khắc #2'), caption: caps[1] || 'Khoảnh khắc #2' },
          { src: makeCardSvg('#fce7f3', '#ec4899', '🎉', 'Khoảnh khắc #3'), caption: caps[2] || 'Khoảnh khắc #3' }
        ]
      };
    })(),
    (function () {
      const t = chText('m9', { label: 'Chặng 09', title: 'Sẵn Sàng Cho Chương Mới' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm9',
        stageNumber: '09',
        folder: window.JOURNEY_IMAGE_FOLDERS.m9, // 1.<đuôi>, 2.<đuôi>
        layout: 'collage',
        animation: 'anim-zoom-pop',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#ffe4f0', '#f472b6', '🎂', 'Tổng kết chặng 09'), caption: caps[0] || 'Tổng kết chặng 09' },
          { src: makeCardSvg('#fff1f2', '#ec4899', '💖', 'Sẵn sàng chương mới'), caption: caps[1] || 'Sẵn sàng chương mới' }
        ]
      };
    })()
  ];

  // =========================================================================
  // 6. CHẠY DÒ ẢNH TỰ ĐỘNG CHO TOÀN BỘ 11 THƯ MỤC & XUẤT window.JOURNEY_ASSETS_READY
  // =========================================================================
  function resolveAllAssets() {
    if (!autoCfg.enabled) {
      return Promise.resolve({ total: 0, found: 0, fallback: 0, assets: [] });
    }

    const tasks = [];
    const folders = window.JOURNEY_IMAGE_FOLDERS;
    const milestones = window.JOURNEY_MILESTONES;

    // 6.1. Welcome: ./images/welcome/1.<đuôi>
    if (
      autoCfg.checkWelcome &&
      window.JOURNEY_WELCOME_CONFIG &&
      Array.isArray(window.JOURNEY_WELCOME_CONFIG.images) &&
      window.JOURNEY_WELCOME_CONFIG.images.length > 0
    ) {
      const wItem = window.JOURNEY_WELCOME_CONFIG.images[0];
      const oldWelcomeSrc = wItem && wItem.src ? wItem.src : '';
      if (wItem && typeof wItem === 'object') {
        tasks.push(
          applyImageIfExists({
            section: 'welcome',
            slot: 'welcome',
            index: 0,
            fileNumber: 1,
            folder: folders.welcome,
            currentSrc: oldWelcomeSrc,
            fallbackUrl: oldWelcomeSrc,
            onFound: function (url, ext) {
              wItem.src = url;
              wItem.name = `1.${ext}`;
              swapMediaInDom(function () {
                const imgs = document.querySelectorAll('#welcomeBgTrack img');
                return Array.prototype.filter.call(imgs, function (img) {
                  return img.getAttribute('src') === oldWelcomeSrc;
                });
              }, url);
            }
          })
        );
      }
    }

    // 6.2. Duyệt từng chặng m1 -> m9
    const m2Ref = milestones.find(function (item) { return item && item.id === 'm2'; }) || null;

    milestones.forEach(function (m, mIdx) {
      if (!m) return;
      const folder = m.folder || folders[m.id] || `./images/${m.id}`;

      // (a) Nhân vật dùng chung m1 -> m2: ./images/chuong-01/1.<đuôi>
      if (m.id === 'm1' && m.characterImage) {
        const oldCharSrc = m.characterImage;
        const m2SharesChar = Boolean(m2Ref && m2Ref.characterImage === oldCharSrc);

        tasks.push(
          applyImageIfExists({
            section: 'm1',
            slot: 'character',
            index: 0,
            fileNumber: 1,
            folder: folder,
            currentSrc: oldCharSrc,
            fallbackUrl: oldCharSrc,
            onFound: function (url) {
              m.characterImage = url;
              if (m2SharesChar && m2Ref) {
                m2Ref.characterImage = url;
              }
              swapMediaInDom(function () {
                const selectors = [
                  `.diag-morph-group[data-stage-a="${mIdx}"] .diag-morph-back`,
                  `.diag-morph-group[data-stage-a="${mIdx}"] .diag-morph-front`,
                  `#node-${m.id} .diag-char-back`,
                  `#node-${m.id} .diag-char-front`,
                  `#node-${m.id} .mag-subject-img`
                ];
                if (m2SharesChar && m2Ref) {
                  selectors.push(
                    `#node-${m2Ref.id} .diag-char-back`,
                    `#node-${m2Ref.id} .diag-char-front`,
                    `#node-${m2Ref.id} .mag-subject-img`
                  );
                }
                const imgs = document.querySelectorAll(selectors.join(', '));
                return Array.prototype.filter.call(imgs, function (img) {
                  return img.getAttribute('src') === oldCharSrc;
                });
              }, url);
            }
          })
        );
      }

      // (b) Chặng 02: ảnh chính Fact = 1.<đuôi>, 3 sticker = 2.<đuôi>, 3.<đuôi>, 4.<đuôi>
      if (m.id === 'm2') {
        if (m.sideImage && m.sideImage.src) {
          const oldSideSrc = m.sideImage.src;
          tasks.push(
            applyImageIfExists({
              section: 'm2',
              slot: 'sideImage',
              index: 0,
              fileNumber: 1,
              folder: folder,
              currentSrc: oldSideSrc,
              fallbackUrl: oldSideSrc,
              onFound: function (url) {
                m.sideImage.src = url;
                swapMediaInDom(function () {
                  const selectors = [
                    `.diag-morph-group[data-stage-b="${mIdx}"] .diag-story-panel-1 .diag-side-photo img`,
                    `#node-${m.id} .diag-side-photo img`
                  ];
                  const imgs = document.querySelectorAll(selectors.join(', '));
                  const exact = Array.prototype.filter.call(imgs, function (img) {
                    return img.getAttribute('src') === oldSideSrc;
                  });
                  return exact.length > 0 ? exact : imgs;
                }, url);
              }
            })
          );
        }

        if (Array.isArray(m.stickers)) {
          m.stickers.forEach(function (stk, stkIdx) {
            if (!stk || !stk.src) return;
            const oldStkSrc = stk.src;
            const fileNumber = stkIdx + 2; // 2.<đuôi> (Haha), 3.<đuôi> (Dỗi), 4.<đuôi> (Lấp ló)
            tasks.push(
              applyImageIfExists({
                section: 'm2',
                slot: 'sticker',
                index: stkIdx,
                fileNumber: fileNumber,
                folder: folder,
                currentSrc: oldStkSrc,
                fallbackUrl: oldStkSrc,
                onFound: function (url) {
                  stk.src = url;
                  swapMediaInDom(function () {
                    const selectors = [
                      `.diag-morph-group[data-stage-b="${mIdx}"] .diag-story-panel-1 .diag-sticker img`,
                      `.diag-morph-group[data-stage-b="${mIdx}"] .diag-stage-stickers.is-slot-1 .diag-sticker img`,
                      `#node-${m.id} .diag-sticker img`
                    ];
                    const imgs = document.querySelectorAll(selectors.join(', '));
                    return Array.prototype.filter.call(imgs, function (img) {
                      return img.getAttribute('src') === oldStkSrc;
                    });
                  }, url);
                }
              })
            );
          });
        }
      }

      // (c) Các chặng Collage (m3 -> m9): tự dò 1.<đuôi>, 2.<đuôi>, 3.<đuôi> tùy số ảnh mỗi chặng
      if (Array.isArray(m.photos) && m.photos.length > 0) {
        let photoCounter = 0;
        m.photos.forEach(function (photoItem) {
          if (!photoItem || isVideoItem(photoItem)) return;
          const photoOrderIdx = photoCounter;
          const fileNumber = photoCounter + 1;
          photoCounter++;

          const oldPhotoSrc = photoItem.src || '';
          tasks.push(
            applyImageIfExists({
              section: m.id,
              slot: 'photo',
              index: photoOrderIdx,
              fileNumber: fileNumber,
              folder: folder,
              currentSrc: oldPhotoSrc,
              fallbackUrl: oldPhotoSrc,
              onFound: function (url) {
                photoItem.src = url;
                swapMediaInDom(function () {
                  const imgs = document.querySelectorAll(`#node-${m.id} .collage-gallery .collage-photo-item img`);
                  const exact = Array.prototype.filter.call(imgs, function (img) {
                    return img.getAttribute('src') === oldPhotoSrc;
                  });
                  if (exact.length > 0) return exact;
                  return imgs[photoOrderIdx] ? [imgs[photoOrderIdx]] : [];
                }, url);
              }
            })
          );
        });
      }
    });

    // 6.3. Finale background: ./images/finale/1.<đuôi> (không có thì giữ '' -> nền hồng pastel)
    if (autoCfg.checkFinale && window.JOURNEY_FINALE_CONFIG) {
      const oldFinaleBg = String(window.JOURNEY_FINALE_CONFIG.backgroundImage || '').trim();
      tasks.push(
        applyImageIfExists({
          section: 'finale',
          slot: 'background',
          index: 0,
          fileNumber: 1,
          folder: folders.finale,
          currentSrc: oldFinaleBg,
          fallbackUrl: '',
          onFound: function (url) {
            window.JOURNEY_FINALE_CONFIG.backgroundImage = url;
            swapFinaleBgInDom(url);
          },
          onFallback: function () {
            window.JOURNEY_FINALE_CONFIG.backgroundImage = '';
            const finaleSection = document.getElementById('node-finale');
            if (finaleSection) finaleSection.classList.remove('has-end-bg');
          }
        })
      );
    }

    return Promise.all(tasks).then(function (results) {
      const foundCount = results.filter(function (r) { return r && r.hasCustomImage; }).length;
      const summary = {
        total: results.length,
        found: foundCount,
        fallback: results.length - foundCount,
        assets: results
      };
      try {
        window.dispatchEvent(new CustomEvent('journey:assets-complete', { detail: summary }));
      } catch (_err) {
        // Bỏ qua nếu môi trường không hỗ trợ CustomEvent
      }
      return summary;
    });
  }

  window.JOURNEY_ASSETS_READY = resolveAllAssets();
})();