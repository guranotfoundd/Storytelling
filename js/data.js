// =========================================================================
// DỮ LIỆU 9 MỐC HÀNH TRÌNH & CẤU HÌNH WELCOME / BGM / DISPLAY / FINALE
// (js/data.js) - Tự dò ảnh thật 1.<đuôi>, không có thì fallback về SVG
// =========================================================================
(function () {
  const C = window.STORY_CONTENT || {};
  const chMap = C.chapters || {};
  const wText = C.welcome || {};

  // =====================================================================
  // >>> CẤU HÌNH TỰ DÒ ẢNH THẬT (IF CÓ ẢNH -> HIỆN, KHÔNG CÓ -> SVG) <<<
  // =====================================================================
  const AUTO_IMAGE_CONFIG = {
    enabled: true,
    // Nên để đuôi chữ thường (Linux / Lighttpd / GitHub Pages phân biệt HOA-thường).
    // Đưa định dạng bạn hay dùng lên đầu để tải nhanh và giảm bớt request 404 trong F12.
    extensions: ['jpg', 'png', 'webp', 'jpeg', 'gif'],
    checkWelcome: true, // tự tìm ./images/welcome/1.<đuôi>
    checkFinale: true   // tự tìm ./images/finale/1.<đuôi>
  };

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

  // Thư mục ảnh riêng cho từng chương (để dễ quản lý khi tải ZIP về)
  window.JOURNEY_IMAGE_FOLDERS = {
    welcome: './images/welcome',
    m1: './images/chuong-01',
    m2: './images/chuong-02',
    m3: './images/chuong-03',
    m4: './images/chuong-04',
    m5: './images/chuong-05',
    m6: './images/chuong-06',
    m7: './images/chuong-07',
    m8: './images/chuong-08',
    m9: './images/chuong-09',
    finale: './images/finale'
  };

  // Cấu hình chặn màn hình dọc & màn hình bé
  window.JOURNEY_DISPLAY_CONFIG = {
    blockPortrait: true,   // true = chặn màn hình dọc
    minWidth: 960,         // chiều rộng tối thiểu (px)
    minHeight: 540         // chiều cao tối thiểu (px)
  };

  // Ảnh SVG dự phòng nếu ảnh thật bị thiếu/404
  window.JOURNEY_FALLBACK_IMG = svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" width="800" height="560">
      <rect width="800" height="560" rx="28" fill="#fce7f3"/>
      <circle cx="400" cy="230" r="95" fill="#fbcfe8"/>
      <text x="400" y="252" text-anchor="middle" font-size="72">🌸</text>
      <text x="400" y="400" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="700" font-size="26" fill="#831843">${escapeXml((C.media && C.media.fallbackImageText) || 'Chưa tải được ảnh')}</text>
    </svg>
  `);

  function makeCardSvg(colorA, colorB, emoji, text, slotTag) {
    const safeComment = slotTag ? `<!-- ${String(slotTag).replace(/--/g, '-')} -->` : '';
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
        ${safeComment}
      </svg>
    `);
  }

  // Ảnh chính mẫu cho Chặng 02 (tự thay nếu có ./images/chuong-02/1.<đuôi>)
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
        <text x="320" y="372" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="600" font-size="16" fill="#831843" opacity="0.8">./images/chuong-02/1.jpg</text>
      </svg>
    `);
  }

  // Sticker SVG mẫu (tự thay nếu có ./images/chuong-02/2.<đuôi>, 3.<đuôi>, 4.<đuôi>)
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

  // Ảnh nền sakura pastel mẫu (16:9) có cành hoa vắt mượt qua các đường khe dọc của 5 mảnh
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

  // Nhân vật SVG mẫu dùng cho Chặng 01 & Chặng 02 (tự thay nếu có ./images/chuong-01/1.<đuôi>)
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

  // =====================================================================
  // HÀM KIỂM TRA ẢNH THẬT & FALLBACK VỀ SVG
  // =====================================================================
  const pendingAssetChecks = [];
  const resolvedReplacements = [];

  // Kiểm tra 1 URL ảnh có tải được thật hay không (dùng Image() chạy được cả http/https lẫn file://)
  function checkImageExists(url) {
    return new Promise(function (resolve) {
      const tester = new Image();
      let settled = false;
      const done = function (ok) {
        if (settled) return;
        settled = true;
        tester.onload = null;
        tester.onerror = null;
        resolve(ok);
      };
      tester.onload = function () { done(true); };
      tester.onerror = function () { done(false); };
      tester.src = url;
    });
  }

  // Thử lần lượt 1.jpg -> 1.png -> 1.webp -> 1.jpeg -> 1.gif; thấy cái đầu tiên là dừng ngay
  async function findFirstImage(folder, baseName, exts) {
    if (!AUTO_IMAGE_CONFIG.enabled) return null;
    const cleanFolder = String(folder || '').replace(/\/+$/, '');
    const list = Array.isArray(exts) && exts.length ? exts : AUTO_IMAGE_CONFIG.extensions;
    for (let i = 0; i < list.length; i++) {
      const ext = String(list[i]).replace(/^\./, '');
      const candidate = cleanFolder + '/' + baseName + '.' + ext;
      const exists = await checkImageExists(candidate);
      if (exists) {
        return { src: candidate, name: baseName + '.' + ext };
      }
    }
    return null;
  }

  // Đổi SVG mặc định sang ảnh thật trên DOM nếu app.js đã render trước khi dò xong
  function swapMediaInDom(oldSrc, newSrc) {
    if (!oldSrc || !newSrc || oldSrc === newSrc || typeof document === 'undefined') return;

    const imgs = document.querySelectorAll('img');
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      if (img.getAttribute('src') === oldSrc || img.src === oldSrc) {
        img.setAttribute('src', newSrc);
      }
      if (img.dataset && img.dataset.src === oldSrc) {
        img.dataset.src = newSrc;
      }
    }

    const styledEls = document.querySelectorAll('[style*="svg+xml"]');
    for (let i = 0; i < styledEls.length; i++) {
      const el = styledEls[i];
      const rawStyle = el.getAttribute('style');
      if (rawStyle && rawStyle.indexOf(oldSrc) !== -1) {
        el.setAttribute('style', rawStyle.split(oldSrc).join(newSrc));
      }
    }
  }

  function flushResolvedReplacements() {
    for (let i = 0; i < resolvedReplacements.length; i++) {
      const pair = resolvedReplacements[i];
      swapMediaInDom(pair.oldSrc, pair.newSrc);
    }
  }

  // Hàm if chính: có ảnh thật thì hiện ảnh thật, không có thì giữ SVG mặc định
  function bindAutoImage(options) {
    const folder = options.folder;
    const baseName = String(options.index);
    const fallbackSrc = options.fallbackSrc;
    const targets = options.targets || [];
    const onFound = options.onFound;

    for (let i = 0; i < targets.length; i++) {
      targets[i].obj[targets[i].key] = fallbackSrc;
    }

    const task = findFirstImage(folder, baseName, options.exts).then(function (found) {
      if (found) {
        // CÓ ẢNH -> thay vào dữ liệu & DOM
        for (let i = 0; i < targets.length; i++) {
          targets[i].obj[targets[i].key] = found.src;
        }
        if (typeof onFound === 'function') {
          onFound(found);
        }
        if (fallbackSrc) {
          resolvedReplacements.push({ oldSrc: fallbackSrc, newSrc: found.src });
          swapMediaInDom(fallbackSrc, found.src);
        }
        if (typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
          window.dispatchEvent(new CustomEvent('journey:asset-resolved', {
            detail: { folder: folder, name: found.name, src: found.src, fallbackSrc: fallbackSrc }
          }));
        }
        return found.src;
      } else {
        // KHÔNG CÓ ẢNH -> giữ nguyên SVG mặc định
        return fallbackSrc;
      }
    });

    pendingAssetChecks.push(task);
    return task;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', flushResolvedReplacements);
    }
    window.addEventListener('load', flushResolvedReplacements);
  }

  // Cấu hình nhạc nền BGM (để src: '' chạy hộp nhạc Web Audio mặc định)
  window.JOURNEY_BGM_CONFIG = {
    src: '',
    normalVolume: 0.28,
    duckedVolume: 0.035,
    fadeSeconds: 0.1
  };

  // =====================================================================
  // >>> CHỖ CHỈNH MÀN HÌNH WELCOME 5 MẢNH, X/Y, KHE HỞ & NETFLIX INTRO <<<
  // =====================================================================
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
      { src: makeWelcomeSplitSvg(), name: 'welcome.svg', caption: wText.defaultCaption || 'Ảnh mở đầu hành trình' }
    ]
  };

  // Cấu hình màn hình kết (3 giai đoạn: Cảm ơn → Credit → 2 nút + ảnh nền)
  window.JOURNEY_FINALE_CONFIG = {
    introDurationMs: 3000,
    creditsFile: './credits.txt',
    creditsAlign: 'center',
    creditsDurationSec: 40,
    fastForwardRate: 3,
    backgroundImage: '',
    backgroundOverlayOpacity: 0.36
  };

  // =====================================================================
  // DANH SÁCH 9 CHẶNG HÀNH TRÌNH (m1 → m9)
  // - Chặng 01 & 02: nhân vật tự tìm ./images/chuong-01/1.<đuôi>
  // - Chặng 02: sideImage -> 1.<đuôi>, 3 stickers -> 2.<đuôi>, 3.<đuôi>, 4.<đuôi>
  // - Chặng 03 → 09: mảng photos tự tìm 1.<đuôi>, 2.<đuôi>, (3.<đuôi>) trong folder tương ứng
  // =====================================================================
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
        characterImage: CHAR_STAGE_01,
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
        characterImage: CHAR_STAGE_01,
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

        // ẢNH CHÍNH DƯỚI QUOTE -> tự tìm ./images/chuong-02/1.<đuôi>
        sideImage: {
          src: makeDiagFactSvg(),
          caption: t.sideImageCaption || 'Ảnh chính Chặng 02',
          frame: 'white',                     // 'white' (khung trắng bo góc) | 'none'
          width: 'clamp(200px, 23vw, 320px)',
          maxHeight: 'clamp(118px, 24vh, 224px)',
          rotate: 0,
          clickable: true
        },

        // 3 STICKER -> tự tìm ./images/chuong-02/2.<đuôi>, 3.<đuôi>, 4.<đuôi>
        stickers: [
          {
            src: makeStickerSvg('haha'),
            caption: 'Sticker Haha',
            anchor: 'media',
            left: 'calc(100% + 12px)',
            top: '-18px',
            width: 'clamp(62px, 6.8vw, 96px)',
            rotate: 10
          },
          {
            src: makeStickerSvg('angry'),
            caption: 'Sticker Dỗi',
            anchor: 'media',
            left: 'calc(100% + 28px)',
            bottom: '-14px',
            width: 'clamp(66px, 7.2vw, 102px)',
            rotate: -12
          },
          {
            src: makeStickerSvg('peek'),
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
        folder: window.JOURNEY_IMAGE_FOLDERS.m3,
        layout: 'collage',
        animation: 'anim-slide-left',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#ffe4f0', '#f9a8d4', '🌸', 'Khoảnh khắc #1', 'm3-1'), caption: caps[0] || 'Khoảnh khắc #1' },
          { src: makeCardSvg('#fce7f3', '#f472b6', '✨', 'Khoảnh khắc #2', 'm3-2'), caption: caps[1] || 'Khoảnh khắc #2' },
          { src: makeCardSvg('#fff1f2', '#fda4af', '🎀', 'Khoảnh khắc #3', 'm3-3'), caption: caps[2] || 'Khoảnh khắc #3' }
        ]
      };
    })(),
    (function () {
      const t = chText('m4', { label: 'Chặng 04', title: 'Nhịp Điệu & Hậu Trường' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm4',
        stageNumber: '04',
        folder: window.JOURNEY_IMAGE_FOLDERS.m4,
        layout: 'collage',
        animation: 'anim-slide-right',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#fdf2f8', '#f9a8d4', '🎧', 'Hậu trường vui nhộn', 'm4-1'), caption: caps[0] || 'Hậu trường vui nhộn' },
          { src: makeCardSvg('#ffe4e6', '#fb7185', '🌙', 'Đêm chạy deadline', 'm4-2'), caption: caps[1] || 'Đêm chạy deadline' }
        ]
      };
    })(),
    (function () {
      const t = chText('m5', { label: 'Chặng 05', title: 'Cột Mốc Bứt Phá' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm5',
        stageNumber: '05',
        folder: window.JOURNEY_IMAGE_FOLDERS.m5,
        layout: 'collage',
        mediaPosition: 'left',                // <-- ảnh bên trái, tiêu đề bên phải
        animation: 'anim-slide-left',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#fce7f3', '#f472b6', '🎬', 'Khoảnh khắc #1', 'm5-1'), caption: caps[0] || 'Khoảnh khắc #1' },
          { src: makeCardSvg('#ffe4f0', '#ec4899', '✨', 'Khoảnh khắc #2', 'm5-2'), caption: caps[1] || 'Khoảnh khắc #2' },
          { src: makeCardSvg('#f5d0fe', '#e879f9', '💫', 'Khoảnh khắc #3', 'm5-3'), caption: caps[2] || 'Khoảnh khắc #3' }
        ]
      };
    })(),
    (function () {
      const t = chText('m6', { label: 'Chặng 06', title: 'Sắc Màu Đồng Đội' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm6',
        stageNumber: '06',
        folder: window.JOURNEY_IMAGE_FOLDERS.m6,
        layout: 'collage',
        animation: 'anim-flip-rise',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#fce7f3', '#f472b6', '📸', 'Góc kỷ niệm A', 'm6-1'), caption: caps[0] || 'Góc kỷ niệm A' },
          { src: makeCardSvg('#ffe4f0', '#ec4899', '💌', 'Góc kỷ niệm B', 'm6-2'), caption: caps[1] || 'Góc kỷ niệm B' },
          { src: makeCardSvg('#fff1f2', '#fda4af', '🌷', 'Góc kỷ niệm C', 'm6-3'), caption: caps[2] || 'Góc kỷ niệm C' }
        ]
      };
    })(),
    (function () {
      const t = chText('m7', { label: 'Chặng 07', title: 'Vượt Qua Thử Thách' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm7',
        stageNumber: '07',
        folder: window.JOURNEY_IMAGE_FOLDERS.m7,
        layout: 'collage',
        animation: 'anim-collage-fan',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#fdf2f8', '#f9a8d4', '⭐', 'Bức ảnh đáng nhớ', 'm7-1'), caption: caps[0] || 'Bức ảnh đáng nhớ' },
          { src: makeCardSvg('#fce7f3', '#db2777', '🚀', 'Cùng nhau bứt phá', 'm7-2'), caption: caps[1] || 'Cùng nhau bứt phá' }
        ]
      };
    })(),
    (function () {
      const t = chText('m8', { label: 'Chặng 08', title: 'Khoảnh Khắc Tỏa Sáng' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm8',
        stageNumber: '08',
        folder: window.JOURNEY_IMAGE_FOLDERS.m8,
        layout: 'collage',
        mediaPosition: 'left',                // <-- ảnh bên trái, tiêu đề bên phải
        animation: 'anim-flip-rise',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#ffe4e6', '#fb7185', '🌟', 'Khoảnh khắc #1', 'm8-1'), caption: caps[0] || 'Khoảnh khắc #1' },
          { src: makeCardSvg('#fdf2f8', '#f472b6', '🏆', 'Khoảnh khắc #2', 'm8-2'), caption: caps[1] || 'Khoảnh khắc #2' },
          { src: makeCardSvg('#fce7f3', '#ec4899', '🎉', 'Khoảnh khắc #3', 'm8-3'), caption: caps[2] || 'Khoảnh khắc #3' }
        ]
      };
    })(),
    (function () {
      const t = chText('m9', { label: 'Chặng 09', title: 'Sẵn Sàng Cho Chương Mới' });
      const caps = Array.isArray(t.captions) ? t.captions : [];
      return {
        id: 'm9',
        stageNumber: '09',
        folder: window.JOURNEY_IMAGE_FOLDERS.m9,
        layout: 'collage',
        animation: 'anim-zoom-pop',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        photos: [
          { src: makeCardSvg('#ffe4f0', '#f472b6', '🎂', 'Tổng kết chặng 09', 'm9-1'), caption: caps[0] || 'Tổng kết chặng 09' },
          { src: makeCardSvg('#fff1f2', '#ec4899', '💖', 'Sẵn sàng chương mới', 'm9-2'), caption: caps[1] || 'Sẵn sàng chương mới' }
        ]
      };
    })()
  ];

  // =====================================================================
  // KÍCH HOẠT TỰ ĐỘNG DÒ ẢNH THẬT CHO WELCOME, 9 CHẶNG & FINALE
  // =====================================================================
  const F = window.JOURNEY_IMAGE_FOLDERS;
  const byId = {};
  for (let i = 0; i < window.JOURNEY_MILESTONES.length; i++) {
    const item = window.JOURNEY_MILESTONES[i];
    byId[item.id] = item;
  }

  // 1. Welcome: ./images/welcome/1.<đuôi>
  const welcomeImgs = window.JOURNEY_WELCOME_CONFIG.images;
  if (AUTO_IMAGE_CONFIG.checkWelcome && Array.isArray(welcomeImgs) && welcomeImgs[0]) {
    const wImg = welcomeImgs[0];
    bindAutoImage({
      folder: F.welcome,
      index: 1,
      fallbackSrc: wImg.src,
      targets: [{ obj: wImg, key: 'src' }],
      onFound: function (found) {
        wImg.name = found.name;
      }
    });
  }

  // 2. Chặng 01 & 02 nhân vật: ./images/chuong-01/1.<đuôi> (dùng chung)
  const charTargets = [];
  if (byId.m1) charTargets.push({ obj: byId.m1, key: 'characterImage' });
  if (byId.m2) charTargets.push({ obj: byId.m2, key: 'characterImage' });
  if (charTargets.length) {
    bindAutoImage({
      folder: F.m1,
      index: 1,
      fallbackSrc: CHAR_STAGE_01,
      targets: charTargets
    });
  }

  // 3. Chặng 02 ảnh chính (1.<đuôi>) & 3 sticker (2.<đuôi>, 3.<đuôi>, 4.<đuôi>)
  if (byId.m2 && byId.m2.sideImage) {
    bindAutoImage({
      folder: F.m2,
      index: 1,
      fallbackSrc: byId.m2.sideImage.src,
      targets: [{ obj: byId.m2.sideImage, key: 'src' }]
    });
  }
  if (byId.m2 && Array.isArray(byId.m2.stickers)) {
    for (let i = 0; i < byId.m2.stickers.length; i++) {
      const sticker = byId.m2.stickers[i];
      bindAutoImage({
        folder: F.m2,
        index: i + 2, // 2, 3, 4 (đổi thành tên riêng nếu muốn)
        fallbackSrc: sticker.src,
        targets: [{ obj: sticker, key: 'src' }]
      });
    }
  }

  // 4. Chặng 03 → 09: ảnh trong mảng photos theo thứ tự 1, 2, 3
  for (let i = 0; i < window.JOURNEY_MILESTONES.length; i++) {
    const m = window.JOURNEY_MILESTONES[i];
    if (!Array.isArray(m.photos)) continue;
    for (let j = 0; j < m.photos.length; j++) {
      const photo = m.photos[j];
      bindAutoImage({
        folder: m.folder,
        index: j + 1,
        fallbackSrc: photo.src,
        targets: [{ obj: photo, key: 'src' }]
      });
    }
  }

  // 5. Finale ảnh nền: ./images/finale/1.<đuôi> (không có thì giữ '')
  if (AUTO_IMAGE_CONFIG.checkFinale) {
    bindAutoImage({
      folder: F.finale,
      index: 1,
      fallbackSrc: '',
      targets: [{ obj: window.JOURNEY_FINALE_CONFIG, key: 'backgroundImage' }]
    });
  }

  // Cho phép app.js await nếu cần chờ toàn bộ ảnh dò xong
  window.JOURNEY_ASSETS_READY = Promise.all(pendingAssetChecks);
})();
