// =========================================================================
// CẤU HÌNH KỸ THUẬT, CHIA 5 MẢNH WELCOME & ĐƯỜNG DẪN ẢNH TỪNG CHƯƠNG (js/data.js)
// - Toàn bộ chữ hiển thị nằm ở file ../content.js (người không biết code chỉ cần sửa file đó)
// - Khi có ảnh thật, bỏ vào đúng thư mục từng chương:
//     ./images/welcome/       -> ảnh nền mở đầu
//     ./images/chuong-01/     -> ảnh nhân vật PNG Chương 01
//     ./images/chuong-02/     -> ảnh nền + nhân vật PNG Chương 02
//     ./images/chuong-03/ ... ./images/chuong-09/
//     ./sounds/               -> nhạc nền bgm.mp3 & voice từng chương
//     ./videos/               -> video kỷ niệm (nếu có)
// =========================================================================
(function () {
  const C = window.STORY_CONTENT || {};
  const CH = C.chapters || {};
  const WC = C.welcome || {};
  const fallbackText = (C.media && C.media.fallbackImgText) || 'Chưa tải được ảnh';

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

  // Ảnh dự phòng nếu file ảnh trong ./images/chuong-XX/ bị thiếu hoặc sai tên
  window.JOURNEY_FALLBACK_IMG = svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" width="800" height="560">
      <rect width="800" height="560" rx="28" fill="#fce7f3"/>
      <circle cx="400" cy="230" r="95" fill="#fbcfe8"/>
      <text x="400" y="252" text-anchor="middle" font-size="72">🌸</text>
      <text x="400" y="400" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="700" font-size="26" fill="#831843">${escapeXml(fallbackText)}</text>
    </svg>
  `);

  // Helper tạo thẻ ảnh gradient gọn nhẹ cho các chặng Collage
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

  function makeSceneSvg(colorA, colorB, hillColor, label, opts) {
    const o = opts || {};
    const labelY = o.labelY != null ? o.labelY : 455;
    const labelOpacity = o.labelOpacity != null ? o.labelOpacity : 0.24;
    const labelEl = label
      ? `<text x="800" y="${escapeXml(labelY)}" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="32" fill="#831843" opacity="${escapeXml(labelOpacity)}" letter-spacing="8">${escapeXml(label)}</text>`
      : '';
    return svgToUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${escapeXml(colorA)}"/>
            <stop offset="100%" stop-color="${escapeXml(colorB)}"/>
          </linearGradient>
          <radialGradient id="glow" cx="50%" cy="42%" r="55%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.78"/>
            <stop offset="100%" stop-color="${escapeXml(hillColor)}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#sky)"/>
        <circle cx="800" cy="380" r="420" fill="url(#glow)"/>
        <path d="M0 680 Q400 560 820 660 T1600 610 L1600 900 L0 900 Z" fill="${escapeXml(hillColor)}" opacity="0.28"/>
        <path d="M0 740 Q520 650 1040 750 T1600 700 L1600 900 L0 900 Z" fill="#831843" opacity="0.24"/>
        <g fill="#ffffff" opacity="0.58">
          <circle cx="260" cy="210" r="6"/><circle cx="440" cy="140" r="9"/><circle cx="1180" cy="190" r="7"/>
          <circle cx="1340" cy="310" r="10"/><circle cx="310" cy="430" r="5"/><circle cx="1060" cy="390" r="6"/>
        </g>
        ${labelEl}
      </svg>
    `);
  }

  // Ảnh nền sakura pastel mẫu (16:9) có cành hoa & cánh rơi vắt liền qua 4 đường khe của 5 mảnh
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
          <radialGradient id="wsSun" cx="50%" cy="40%" r="36%">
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
        <circle cx="800" cy="360" r="460" fill="url(#wsSun)"/>
        <circle cx="800" cy="340" r="142" fill="#ffffff" opacity="0.86"/>
        <circle cx="800" cy="340" r="176" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.4"/>

        <g fill="#ffffff" opacity="0.52">
          <ellipse cx="260" cy="495" rx="220" ry="44"/>
          <ellipse cx="520" cy="472" rx="195" ry="38"/>
          <ellipse cx="1095" cy="462" rx="210" ry="42"/>
          <ellipse cx="1370" cy="505" rx="235" ry="46"/>
        </g>

        <path d="M0 610 Q280 515 560 595 T1140 565 T1600 600 L1600 900 L0 900 Z" fill="url(#wsHill1)"/>
        <path d="M0 690 Q360 610 740 685 T1360 635 T1600 680 L1600 900 L0 900 Z" fill="url(#wsHill2)"/>

        <!-- Cành hoa anh đào vắt chéo qua cả 4 đường khe dọc (x ≈ 320, 640, 960, 1280) -->
        <g fill="none" stroke="#4a1525" stroke-linecap="round" stroke-linejoin="round">
          <path d="M-20 115 Q200 160 400 210 T655 245" stroke-width="20"/>
          <path d="M270 172 Q365 260 520 308" stroke-width="10"/>
          <path d="M1630 88 Q1380 155 1170 210 T945 265" stroke-width="22"/>
          <path d="M1620 420 Q1340 390 1090 445 T880 485" stroke-width="14"/>
          <path d="M1275 178 Q1210 112 1085 78" stroke-width="10"/>
          <path d="M1205 422 Q1135 505 1045 548" stroke-width="8"/>
          <path d="M-10 470 Q260 415 570 465" stroke-width="10"/>
        </g>

        <g>
          <g transform="translate(150 145) scale(1)"><circle cx="0" cy="-16" r="18" fill="#fff1f5"/><circle cx="15" cy="-5" r="18" fill="#ffe4ef"/><circle cx="10" cy="14" r="18" fill="#fbcfe8"/><circle cx="-10" cy="14" r="18" fill="#fff1f5"/><circle cx="-15" cy="-5" r="18" fill="#ffe4ef"/><circle cx="0" cy="0" r="6" fill="#ec4899"/></g>
          <g transform="translate(320 184) scale(1.15)"><circle cx="0" cy="-16" r="18" fill="#ffffff"/><circle cx="15" cy="-5" r="18" fill="#ffe4ef"/><circle cx="10" cy="14" r="18" fill="#f9a8d4"/><circle cx="-10" cy="14" r="18" fill="#fff1f5"/><circle cx="-15" cy="-5" r="18" fill="#fce7f3"/><circle cx="0" cy="0" r="6" fill="#db2777"/></g>
          <g transform="translate(495 225) scale(1.05)"><circle cx="0" cy="-16" r="18" fill="#fff1f5"/><circle cx="15" cy="-5" r="18" fill="#fbcfe8"/><circle cx="10" cy="14" r="18" fill="#ffe4ef"/><circle cx="-10" cy="14" r="18" fill="#f9a8d4"/><circle cx="-15" cy="-5" r="18" fill="#fff1f5"/><circle cx="0" cy="0" r="6" fill="#ec4899"/></g>
          <g transform="translate(640 245) scale(1.1)"><circle cx="0" cy="-16" r="18" fill="#ffffff"/><circle cx="15" cy="-5" r="18" fill="#ffe4ef"/><circle cx="10" cy="14" r="18" fill="#fbcfe8"/><circle cx="-10" cy="14" r="18" fill="#fff1f5"/><circle cx="-15" cy="-5" r="18" fill="#f9a8d4"/><circle cx="0" cy="0" r="6" fill="#db2777"/></g>
          <g transform="translate(335 432) scale(0.92)"><circle cx="0" cy="-16" r="18" fill="#fff1f5"/><circle cx="15" cy="-5" r="18" fill="#ffe4ef"/><circle cx="10" cy="14" r="18" fill="#fbcfe8"/><circle cx="-10" cy="14" r="18" fill="#fff1f5"/><circle cx="-15" cy="-5" r="18" fill="#ffe4ef"/><circle cx="0" cy="0" r="6" fill="#ec4899"/></g>
          <g transform="translate(960 258) scale(1.08)"><circle cx="0" cy="-16" r="18" fill="#fff1f5"/><circle cx="15" cy="-5" r="18" fill="#f9a8d4"/><circle cx="10" cy="14" r="18" fill="#ffe4ef"/><circle cx="-10" cy="14" r="18" fill="#fbcfe8"/><circle cx="-15" cy="-5" r="18" fill="#ffffff"/><circle cx="0" cy="0" r="6" fill="#db2777"/></g>
          <g transform="translate(1135 215) scale(1.16)"><circle cx="0" cy="-16" r="18" fill="#ffffff"/><circle cx="15" cy="-5" r="18" fill="#ffe4ef"/><circle cx="10" cy="14" r="18" fill="#f9a8d4"/><circle cx="-10" cy="14" r="18" fill="#fce7f3"/><circle cx="-15" cy="-5" r="18" fill="#fff1f5"/><circle cx="0" cy="0" r="6" fill="#db2777"/></g>
          <g transform="translate(1285 168) scale(1.2)"><circle cx="0" cy="-16" r="18" fill="#fff1f5"/><circle cx="15" cy="-5" r="18" fill="#fbcfe8"/><circle cx="10" cy="14" r="18" fill="#ffe4ef"/><circle cx="-10" cy="14" r="18" fill="#f9a8d4"/><circle cx="-15" cy="-5" r="18" fill="#fff1f5"/><circle cx="0" cy="0" r="6" fill="#ec4899"/></g>
          <g transform="translate(1435 128) scale(0.95)"><circle cx="0" cy="-16" r="18" fill="#ffffff"/><circle cx="15" cy="-5" r="18" fill="#ffe4ef"/><circle cx="10" cy="14" r="18" fill="#fbcfe8"/><circle cx="-10" cy="14" r="18" fill="#fff1f5"/><circle cx="-15" cy="-5" r="18" fill="#ffe4ef"/><circle cx="0" cy="0" r="6" fill="#ec4899"/></g>
          <g transform="translate(1135 436) scale(1.04)"><circle cx="0" cy="-16" r="18" fill="#fff1f5"/><circle cx="15" cy="-5" r="18" fill="#ffe4ef"/><circle cx="10" cy="14" r="18" fill="#fbcfe8"/><circle cx="-10" cy="14" r="18" fill="#f9a8d4"/><circle cx="-15" cy="-5" r="18" fill="#fff1f5"/><circle cx="0" cy="0" r="6" fill="#ec4899"/></g>
          <g transform="translate(1290 406) scale(1.1)"><circle cx="0" cy="-16" r="18" fill="#ffffff"/><circle cx="15" cy="-5" r="18" fill="#fbcfe8"/><circle cx="10" cy="14" r="18" fill="#ffe4ef"/><circle cx="-10" cy="14" r="18" fill="#fff1f5"/><circle cx="-15" cy="-5" r="18" fill="#f9a8d4"/><circle cx="0" cy="0" r="6" fill="#db2777"/></g>
        </g>

        <g fill="#ffe4f0" opacity="0.92">
          <ellipse cx="322" cy="348" rx="18" ry="9" transform="rotate(-24 322 348)"/>
          <ellipse cx="640" cy="526" rx="16" ry="7" transform="rotate(28 640 526)"/>
          <ellipse cx="962" cy="342" rx="18" ry="8" transform="rotate(-18 962 342)"/>
          <ellipse cx="1278" cy="534" rx="17" ry="8" transform="rotate(22 1278 534)"/>
          <ellipse cx="785" cy="495" rx="15" ry="7" transform="rotate(34 785 495)"/>
          <ellipse cx="475" cy="368" rx="13" ry="6" transform="rotate(18 475 368)"/>
        </g>

        <g fill="#ffffff">
          <circle cx="190" cy="310" r="5" opacity="0.8"/>
          <circle cx="680" cy="125" r="7" opacity="0.72"/>
          <circle cx="885" cy="145" r="5" opacity="0.82"/>
          <circle cx="1450" cy="260" r="6" opacity="0.75"/>
          <circle cx="415" cy="545" r="4" opacity="0.65"/>
          <circle cx="1225" cy="550" r="5" opacity="0.7"/>
        </g>
      </svg>
    `);
  }

  // Nhân vật SVG mẫu Chương 01 (thay bằng './images/chuong-01/nhan-vat.png' nền trong suốt)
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

  // Nhân vật SVG mẫu Chương 02 (thay bằng './images/chuong-02/nhan-vat.png' nền trong suốt)
  const CHAR_STAGE_02 = svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 720" width="520" height="720">
      <defs>
        <linearGradient id="jacket2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fdf2f8"/>
          <stop offset="100%" stop-color="#f472b6"/>
        </linearGradient>
      </defs>
      <path d="M190 330 Q90 380 70 520 Q130 500 205 370 Z" fill="#ec4899" opacity="0.88"/>
      <path d="M330 330 Q430 390 455 540 Q390 510 315 370 Z" fill="#db2777" opacity="0.88"/>
      <path d="M160 335 L360 335 L405 715 L115 715 Z" fill="url(#jacket2)" stroke="#ffffff" stroke-width="5"/>
      <path d="M225 335 L260 470 L295 335 Z" fill="#ffffff"/>
      <path d="M162 200 C162 105, 358 105, 358 200" fill="none" stroke="#be185d" stroke-width="14" stroke-linecap="round"/>
      <rect x="144" y="182" width="28" height="58" rx="14" fill="#ec4899" stroke="#ffffff" stroke-width="3"/>
      <rect x="348" y="182" width="28" height="58" rx="14" fill="#ec4899" stroke="#ffffff" stroke-width="3"/>
      <rect x="240" y="280" width="40" height="62" rx="15" fill="#ffe8dc"/>
      <path d="M182 192 C182 120, 338 120, 338 192 C338 265, 305 302, 260 302 C215 302, 182 265, 182 192 Z" fill="#fff3ec"/>
      <ellipse cx="226" cy="216" rx="13" ry="17" fill="#831843"/>
      <ellipse cx="294" cy="216" rx="13" ry="17" fill="#831843"/>
      <circle cx="222" cy="210" r="4.5" fill="#fff"/>
      <circle cx="290" cy="210" r="4.5" fill="#fff"/>
      <path d="M246 254 Q260 270 274 254" fill="none" stroke="#be185d" stroke-width="4" stroke-linecap="round"/>
      <path d="M170 195 C175 102, 345 102, 350 195 C320 158, 285 158, 260 192 C235 158, 200 158, 170 195 Z" fill="#fbcfe8"/>
    </svg>
  `);

  function makeTriptychPanelSvg(panelIdx, label) {
    const xOffset = panelIdx * 1600;
    return svgToUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="${xOffset} 0 1600 900" width="1600" height="900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="sky3" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="4800" y2="900">
            <stop offset="0%" stop-color="#c4b5fd"/>
            <stop offset="32%" stop-color="#fbcfe8"/>
            <stop offset="52%" stop-color="#ffe4f0"/>
            <stop offset="76%" stop-color="#f9a8d4"/>
            <stop offset="100%" stop-color="#fda4af"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="4800" height="900" fill="url(#sky3)"/>
        <path d="M0 610 Q500 470 1000 570 T2000 550 T3000 560 T4000 530 T4800 600 L4800 900 L0 900 Z" fill="#ec4899" opacity="0.28"/>
        <text x="800" y="470" text-anchor="middle" font-size="96">🌙</text>
        <text x="2400" y="425" text-anchor="middle" font-size="110">🎂</text>
        <text x="4000" y="470" text-anchor="middle" font-size="96">🌸</text>
        <text x="${xOffset + 800}" y="560" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="30" fill="#831843" opacity="0.48" letter-spacing="8">${escapeXml(label)}</text>
      </svg>
    `);
  }

  function makePanoramaSvg(label) {
    return svgToUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2520 1080" width="2520" height="1080">
        <defs>
          <linearGradient id="pSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#c4b5fd"/>
            <stop offset="48%" stop-color="#fbcfe8"/>
            <stop offset="100%" stop-color="#fda4af"/>
          </linearGradient>
        </defs>
        <rect width="2520" height="1080" fill="url(#pSky)"/>
        <circle cx="1260" cy="400" r="240" fill="#ffffff" opacity="0.62"/>
        <path d="M0 720 Q420 560 840 690 T1680 650 T2520 710 L2520 1080 L0 1080 Z" fill="#ec4899" opacity="0.28"/>
        <path d="M0 840 Q600 720 1260 830 T2520 780 L2520 1080 L0 1080 Z" fill="#831843" opacity="0.28"/>
        <text x="420" y="520" text-anchor="middle" font-size="96">🌙</text>
        <text x="1260" y="450" text-anchor="middle" font-size="120">🎂</text>
        <text x="2100" y="520" text-anchor="middle" font-size="96">🌸</text>
        <text x="1260" y="610" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="38" fill="#831843" opacity="0.45" letter-spacing="10">${escapeXml(label)}</text>
      </svg>
    `);
  }

  // Thư mục ảnh tách riêng cho từng chương trong ./images/
  window.JOURNEY_IMAGE_FOLDERS = {
    welcome: './images/welcome/',
    m1: './images/chuong-01/',
    m2: './images/chuong-02/',
    m3: './images/chuong-03/',
    m4: './images/chuong-04/',
    m5: './images/chuong-05/',
    m6: './images/chuong-06/',
    m7: './images/chuong-07/',
    m8: './images/chuong-08/',
    m9: './images/chuong-09/',
    finale: './images/finale/'
  };

  // =========================================================================
  // ★ CẤU HÌNH MÀN HÌNH KẾT (Cảm ơn 3–4s → Credit .txt → 2 Nút & Ảnh nền) ★
  // =========================================================================
  window.JOURNEY_FINALE_CONFIG = {
    introDurationMs: 3600,          // Thời gian hiện chữ "Cảm ơn vì đã đồng hành" (ms): 3600 = 3.6 giây
    creditsFile: './credits.txt',   // Đường dẫn file credit dạng .txt đặt cạnh index.html
    creditsAlign: 'center',         // Căn lề mặc định cho credit: 'center' | 'left' | 'right'
    creditsSpeedPxPerSec: 64,       // Tốc độ cuộn credit (px/giây) — số càng lớn chạy càng nhanh
    creditsMinDurationMs: 11000,    // Thời lượng credit tối thiểu (ms)
    creditsMaxDurationMs: 65000,    // Thời lượng credit tối đa (ms)

    // Ảnh nền cho Giai đoạn 3 (nếu để trống '' hoặc chưa có ảnh, web tự dùng nền hồng pastel!)
    // Khi có ảnh thật, bỏ vào './images/finale/bg.webp' rồi đổi dòng dưới thành './images/finale/bg.webp'
    backgroundImage: '',
    backgroundOverlayOpacity: 0.46, // Độ tối lớp phủ trên ảnh nền (0 → 0.9) để chữ & 2 nút dễ đọc
    backgroundBlur: '0px'           // Làm mờ nhẹ ảnh nền nếu muốn (VD: '2px')
  };

  // Cấu hình chặn màn hình dọc & màn hình quá nhỏ để đảm bảo bố cục ngang đẹp mắt
  window.JOURNEY_DISPLAY_CONFIG = {
    blockPortrait: true,     // true = chặn màn hình dọc (chiều cao > chiều rộng)
    blockSmallScreen: true,  // true = chặn cửa sổ/màn hình nhỏ hơn kích thước tối thiểu bên dưới
    minWidth: 960,           // Chiều rộng tối thiểu (px)
    minHeight: 540           // Chiều cao tối thiểu (px)
  };

  // Cấu hình BGM: để src: '' để phát hộp nhạc Web Audio pastel mặc định.
  // Khi có file nhạc riêng, bỏ vào ./sounds/bgm.mp3 rồi sửa src: './sounds/bgm.mp3'
  window.JOURNEY_BGM_CONFIG = {
    src: '',
    normalVolume: 0.28,
    duckedVolume: 0.035,
    fadeSeconds: 0.1
  };

  // =========================================================================
  // ★ CẤU HÌNH MÀN HÌNH MỞ ĐẦU (WELCOME — 5 MẢNH + INTRO KIỂU NETFLIX) ★
  // =========================================================================
  window.JOURNEY_WELCOME_CONFIG = {
    // 1. Bật/tắt chia mảnh dọc (true = chia mảnh | false = 1 ảnh phẳng)
    splitPanels: true,

    // 2. Số mảnh dọc (1 đến 8, mặc định giữ nguyên 5 mảnh)
    splitCount: 5,

    // 3. Tỉ lệ ĐỘ RỘNG từng mảnh (khớp với splitCount = 5 số; lệch sẽ tự chia đều)
    //    Ví dụ [0.9, 1, 1.25, 1, 0.9] sẽ làm mảnh giữa to nhất
    splitWeights: [1, 1, 1, 1, 1],

    // 4. ★ ĐỘ DÀY TỪNG KHE GIỮA CÁC MẢNH (px) ★
    //    Với 5 mảnh sẽ có 4 khe giữa chúng (theo thứ tự từ trái sang phải):
    //    [ khe 1-2 , khe 2-3 , khe 3-4 , khe 4-5 ]
    splitGaps: [8, 14, 14, 8],
    splitGap: 8,               // Khe mặc định dự phòng nếu bạn đổi splitCount

    // 5. ★ CHỈNH VỊ TRÍ X VÀ Y CỦA TỪNG MẢNH (px) ★
    //    - x > 0: đẩy sang PHẢI | x < 0: đẩy sang TRÁI
    //    - y > 0: đẩy XUỐNG DƯỚI | y < 0: đẩy LÊN TRÊN
    //    (Trên điện thoại <= 860px web tự thu gọn 50% độ lệch để không tràn màn)
    splitOffsets: [
      { x: 0, y: 14 },   // Mảnh 1 (ngoài cùng bên trái)
      { x: 0, y: -12 },  // Mảnh 2
      { x: 0, y: 0 },    // Mảnh 3 (chính giữa)
      { x: 0, y: -12 },  // Mảnh 4
      { x: 0, y: 14 }    // Mảnh 5 (ngoài cùng bên phải)
    ],

    // Kiểu dịch chuyển khi chỉnh X/Y ở trên:
    // - 'strip'  : cả mảnh ảnh cùng trượt theo X/Y (như xếp dải ảnh so le)
    // - 'window' : chỉ khung bo góc dịch chuyển, đường nét ảnh vẫn khớp nguyên vị trí
    splitOffsetMode: 'strip',

    // 6. Bo góc, lề trên/dưới/trái/phải và màu nền khe hở
    splitRadius: 18,           // Bo góc mỗi mảnh (px)
    splitPadX: 10,             // Lề trái & phải ngoài cùng (px)
    splitPadY: 22,             // Lề trên & dưới để lộ bo góc khi dịch Y (px)
    splitGapColor: '#1f0915',  // Màu nền khe hở ('#1f0915' tối nổi tranh | '#fff6fa' hồng kem)

    // 7. ★ KHÓA CỨNG WELCOME & CẤU HÌNH HIỆU ỨNG INTRO KIỂU NETFLIX ★
    lockWelcomeScroll: true,       // true = khóa cứng Welcome, bắt buộc bấm nút mới cuộn xuống được
    lockWelcomeOneWay: true,       // true = sau khi bấm Bắt đầu sẽ ẩn hẳn Welcome, không thể cuộn ngược lên (chỉ mở lại khi bấm Quay lại từ đầu)
    enableNetflixIntro: true,      // true = chạy effect mở màn Netflix trên 5 mảnh ảnh nền (không tiếng, không chữ) | false = cuộn thẳng xuống Chặng 01
    netflixAccentColor: '#e50914', // Màu đỏ chính (có thể đổi '#ec4899' cho hồng rực)

    // 8. ẢNH NỀN MỞ ĐẦU (khi có ảnh thật, bỏ vào ./images/welcome/)
    //    - 1 ảnh thường: chia 5 mảnh tĩnh theo cấu hình ở trên (nhấn để xem trọn ảnh)
    //    - 3 ảnh chứa tên "left", "center", "right": tự bật kéo ngang + mũi tên hai bên
    //    - 1 ảnh tỉ lệ 21:9 (rộng/cao >= 2.1): tự bật chế độ panorama kéo ngang
    images: [
      {
        src: makeWelcomeSplitSvg(), // Đổi thành './images/welcome/banner.webp'
        name: 'welcome.svg',
        caption: WC.imageCaption || 'Ảnh mở đầu hành trình'
      }
    ]

    // Mẫu test 3 ảnh left - center - right:
    // images: [
    //   { src: makeTriptychPanelSvg(0, 'PANEL LEFT'), name: 'welcome_left.svg', caption: (WC.triptychCaptions && WC.triptychCaptions[0]) || 'Mảnh trái' },
    //   { src: makeTriptychPanelSvg(1, 'PANEL CENTER'), name: 'welcome_center.svg', caption: (WC.triptychCaptions && WC.triptychCaptions[1]) || 'Mảnh giữa' },
    //   { src: makeTriptychPanelSvg(2, 'PANEL RIGHT'), name: 'welcome_right.svg', caption: (WC.triptychCaptions && WC.triptychCaptions[2]) || 'Mảnh phải' }
    // ]

    // Mẫu test ảnh toàn cảnh 21:9:
    // images: [
    //   { src: makePanoramaSvg('PANORAMA 21:9'), name: 'welcome_21x9.svg', caption: WC.panoramaCaption || 'Ảnh toàn cảnh 21:9' }
    // ]
  };

  // Helper nối chữ từ content.js vào từng chương
  function chText(id, fallback) {
    return Object.assign({ label: '', title: '', description: '', quote: '', giantWord: '', audioLabel: '', photoCaptions: [] }, fallback, CH[id] || {});
  }

  // Danh sách 9 chương — tách riêng folder ảnh: ./images/chuong-01/ ... ./images/chuong-09/
  window.JOURNEY_MILESTONES = [
    (function () {
      const t = chText('m1', { label: 'Chặng 01', title: 'Khởi Đầu Hành Trình' });
      return {
        id: 'm1',
        stageNumber: '01',
        folder: window.JOURNEY_IMAGE_FOLDERS.m1,
        layout: 'diagonal-split',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        // Ảnh thật: './images/chuong-01/nhan-vat.png' (PNG nền trong suốt)
        characterImage: CHAR_STAGE_01,
        characterScale: 1,
        characterOffsetX: '0px',
        characterOffsetY: '0px'
      };
    })(),
    (function () {
      const t = chText('m2', { label: 'Chặng 02', title: 'Bản Phác Thảo Giấc Mơ', giantWord: 'DREAM' });
      return {
        id: 'm2',
        stageNumber: '02',
        folder: window.JOURNEY_IMAGE_FOLDERS.m2,
        layout: 'hero-magazine',
        label: t.label,
        giantWord: t.giantWord,
        title: t.title,
        description: t.description,
        quote: t.quote,
        // Ảnh thật: './images/chuong-02/nen.webp' và './images/chuong-02/nhan-vat.png'
        backgroundImage: makeSceneSvg('#ffd6e7', '#f472b6', '#db2777', 'STAGE 02 • MAGICAL SCENE'),
        characterImage: CHAR_STAGE_02,
        characterScale: 1
      };
    })(),
    (function () {
      const t = chText('m3', { label: 'Chặng 03', title: 'Những Mảnh Ghép Đầu Tiên' });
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
        // Ảnh thật: bỏ vào './images/chuong-03/anh-1.webp', 'anh-2.webp', 'anh-3.webp'
        photos: [
          { src: makeCardSvg('#ffe4f0', '#f9a8d4', '🌸', 'chuong-03 / #1'), caption: t.photoCaptions[0] || '' },
          { src: makeCardSvg('#fce7f3', '#f472b6', '✨', 'chuong-03 / #2'), caption: t.photoCaptions[1] || '' },
          { src: makeCardSvg('#fff1f2', '#fda4af', '🎀', 'chuong-03 / #3'), caption: t.photoCaptions[2] || '' }
        ]
      };
    })(),
    (function () {
      const t = chText('m4', { label: 'Chặng 04', title: 'Nhịp Điệu & Hậu Trường' });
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
        audioLabel: t.audioLabel,
        // Có thể thêm voice / video thật:
        // audio: './sounds/stage04.mp3',
        // video: './videos/stage04.mp4',
        // Ảnh thật: './images/chuong-04/anh-1.webp', 'anh-2.webp'
        photos: [
          { src: makeCardSvg('#fdf2f8', '#f9a8d4', '🎧', 'chuong-04 / #1'), caption: t.photoCaptions[0] || '' },
          { src: makeCardSvg('#ffe4e6', '#fb7185', '🌙', 'chuong-04 / #2'), caption: t.photoCaptions[1] || '' }
        ]
      };
    })(),
    (function () {
      const t = chText('m5', { label: 'Chặng 05', title: 'Cột Mốc Bứt Phá' });
      return {
        id: 'm5',
        stageNumber: '05',
        folder: window.JOURNEY_IMAGE_FOLDERS.m5,
        layout: 'hero-cinema',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        // Ảnh thật: './images/chuong-05/nen.webp'
        // Để trống label nền để không đè chữ phía sau tiêu đề chính giữa màn hình
        backgroundImage: makeSceneSvg('#fbcfe8', '#be185d', '#831843', '')
      };
    })(),
    (function () {
      const t = chText('m6', { label: 'Chặng 06', title: 'Sắc Màu Đồng Đội' });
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
        // Ảnh thật: './images/chuong-06/anh-1.webp', 'anh-2.webp', 'anh-3.webp'
        photos: [
          { src: makeCardSvg('#fce7f3', '#f472b6', '📸', 'chuong-06 / #1'), caption: t.photoCaptions[0] || '' },
          { src: makeCardSvg('#ffe4f0', '#ec4899', '💌', 'chuong-06 / #2'), caption: t.photoCaptions[1] || '' },
          { src: makeCardSvg('#fff1f2', '#fda4af', '🌷', 'chuong-06 / #3'), caption: t.photoCaptions[2] || '' }
        ]
      };
    })(),
    (function () {
      const t = chText('m7', { label: 'Chặng 07', title: 'Vượt Qua Thử Thách' });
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
        // Ảnh thật: './images/chuong-07/anh-1.webp', 'anh-2.webp'
        photos: [
          { src: makeCardSvg('#fdf2f8', '#f9a8d4', '⭐', 'chuong-07 / #1'), caption: t.photoCaptions[0] || '' },
          { src: makeCardSvg('#fce7f3', '#db2777', '🚀', 'chuong-07 / #2'), caption: t.photoCaptions[1] || '' }
        ]
      };
    })(),
    (function () {
      const t = chText('m8', { label: 'Chặng 08', title: 'Khoảnh Khắc Tỏa Sáng' });
      return {
        id: 'm8',
        stageNumber: '08',
        folder: window.JOURNEY_IMAGE_FOLDERS.m8,
        layout: 'hero',
        label: t.label,
        title: t.title,
        description: t.description,
        quote: t.quote,
        // Ảnh thật: './images/chuong-08/nen.webp'
        backgroundImage: makeSceneSvg('#ffe4e6', '#ec4899', '#9d174d', 'STAGE 08 • FULLSCREEN ARTWORK')
      };
    })(),
    (function () {
      const t = chText('m9', { label: 'Chặng 09', title: 'Sẵn Sàng Cho Chương Mới' });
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
        // Ảnh thật: './images/chuong-09/anh-1.webp', 'anh-2.webp'
        photos: [
          { src: makeCardSvg('#ffe4f0', '#f472b6', '🎂', 'chuong-09 / #1'), caption: t.photoCaptions[0] || '' },
          { src: makeCardSvg('#fff1f2', '#ec4899', '💖', 'chuong-09 / #2'), caption: t.photoCaptions[1] || '' }
        ]
      };
    })()
  ];
})();
