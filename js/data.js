// =========================================================================
// DỮ LIỆU 9 MỐC HÀNH TRÌNH & CẤU HÌNH WELCOME / BGM (js/data.js)
// Thay ảnh/nhạc/video mẫu bằng file thật trong ./images, ./sounds, ./videos
//
// Các trường mở rộng hỗ trợ cho từng mốc:
// - characterScale / characterOffsetX / characterOffsetY (tinh chỉnh ảnh PNG)
// - audio: './sounds/stage04.mp3' (hỗ trợ cả hero lẫn collage)
// - audioLabel: 'Tên đoạn voice/nhạc'
// - video: './videos/stage04.mp4' (tự hạ nhỏ BGM và dừng khi rời chặng)
// - videoPoster: './images/poster04.jpg'
// - photos: ảnh ({ src, caption }) hoặc video ({ type: 'video', src, poster, caption })
// =========================================================================
(function () {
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

  // Ảnh SVG dự phòng nếu file ảnh thật bị thiếu / 404
  window.JOURNEY_FALLBACK_IMG = svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" width="800" height="560">
      <rect width="800" height="560" rx="28" fill="#fce7f3"/>
      <circle cx="400" cy="230" r="95" fill="#fbcfe8"/>
      <text x="400" y="252" text-anchor="middle" font-size="72">🌸</text>
      <text x="400" y="400" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="700" font-size="26" fill="#831843">Chưa tải được ảnh</text>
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

  function makeSceneSvg(colorA, colorB, hillColor, label) {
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
        <text x="800" y="455" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="32" fill="#831843" opacity="0.24" letter-spacing="8">${escapeXml(label)}</text>
      </svg>
    `);
  }

  // Ảnh nền sakura hoàng hôn 16:9 mẫu (hoa 5 cánh + cành & cánh rơi nối liền mạch qua 2 đường khe dọc)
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
          <radialGradient id="wsSun" cx="50%" cy="38%" r="36%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/>
            <stop offset="32%" stop-color="#fff1f2" stop-opacity="0.78"/>
            <stop offset="70%" stop-color="#f9a8d4" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="#f472b6" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="wsHill1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f472b6" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#be185d" stop-opacity="0.65"/>
          </linearGradient>
          <linearGradient id="wsHill2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#9d174d" stop-opacity="0.52"/>
            <stop offset="100%" stop-color="#500724" stop-opacity="0.9"/>
          </linearGradient>
          <g id="sakuraFlower">
            <ellipse cx="0" cy="-19" rx="11" ry="18" fill="#fff1f6"/>
            <ellipse cx="0" cy="-19" rx="11" ry="18" fill="#fce7f3" transform="rotate(72)"/>
            <ellipse cx="0" cy="-19" rx="11" ry="18" fill="#ffe4ef" transform="rotate(144)"/>
            <ellipse cx="0" cy="-19" rx="11" ry="18" fill="#fbcfe8" transform="rotate(216)"/>
            <ellipse cx="0" cy="-19" rx="11" ry="18" fill="#fff5f9" transform="rotate(288)"/>
            <circle cx="0" cy="0" r="6.5" fill="#f472b6"/>
            <circle cx="0" cy="0" r="2.8" fill="#fef08a"/>
          </g>
        </defs>

        <!-- Bầu trời chuyển sắc & mặt trăng/quầng sáng chính giữa -->
        <rect width="1600" height="900" fill="url(#wsSky)"/>
        <circle cx="800" cy="340" r="460" fill="url(#wsSun)"/>
        <circle cx="800" cy="325" r="134" fill="#ffffff" opacity="0.9"/>
        <circle cx="800" cy="325" r="168" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0.42"/>
        <circle cx="800" cy="325" r="214" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.22"/>

        <!-- Mây mềm vắt ngang qua khe -->
        <g fill="#ffffff" opacity="0.48">
          <ellipse cx="260" cy="500" rx="250" ry="42"/>
          <ellipse cx="520" cy="480" rx="205" ry="34"/>
          <ellipse cx="1095" cy="470" rx="220" ry="38"/>
          <ellipse cx="1370" cy="508" rx="255" ry="44"/>
        </g>

        <!-- Đồi xa và dải đồi gần tạo chiều sâu -->
        <path d="M0 605 Q280 512 560 595 T1140 562 T1600 596 L1600 900 L0 900 Z" fill="url(#wsHill1)"/>
        <path d="M0 688 Q360 608 740 684 T1360 634 T1600 676 L1600 900 L0 900 Z" fill="url(#wsHill2)"/>

        <!-- Cành hoa anh đào duyên dáng vắt qua 2 đường chia (x ≈ 491 & x ≈ 1109) mà không va nhau giữa khung -->
        <g fill="none" stroke="#4c1528" stroke-linecap="round" stroke-linejoin="round">
          <path d="M-24 115 C190 142 365 205 645 212" stroke-width="20"/>
          <path d="M290 164 C395 235 460 282 548 298" stroke-width="10"/>
          <path d="M1624 88 C1390 130 1225 190 955 214" stroke-width="22"/>
          <path d="M1305 156 C1215 110 1135 84 1035 72" stroke-width="9"/>
          <path d="M1624 410 C1380 398 1190 426 985 456" stroke-width="12"/>
          <path d="M1230 416 C1155 478 1095 516 1020 538" stroke-width="7"/>
          <path d="M-16 458 C215 418 395 432 585 458" stroke-width="10"/>
        </g>

        <!-- Cụm hoa anh đào 5 cánh dọc nhánh (nằm vắt ngang đúng mép khe nối liền thị giác) -->
        <g>
          <use href="#sakuraFlower" transform="translate(150 138) scale(1.35) rotate(12)"/>
          <use href="#sakuraFlower" transform="translate(275 162) scale(1.1) rotate(36)"/>
          <use href="#sakuraFlower" transform="translate(382 188) scale(1.42) rotate(-18)"/>
          <use href="#sakuraFlower" transform="translate(490 210) scale(1.55) rotate(22)"/>
          <use href="#sakuraFlower" transform="translate(565 216) scale(1.12) rotate(-8)"/>
          <use href="#sakuraFlower" transform="translate(632 208) scale(0.88) rotate(44)"/>
          <use href="#sakuraFlower" transform="translate(462 282) scale(1.06) rotate(14)"/>
          <use href="#sakuraFlower" transform="translate(534 294) scale(0.82) rotate(-28)"/>
          <use href="#sakuraFlower" transform="translate(310 434) scale(1.08) rotate(20)"/>
          <use href="#sakuraFlower" transform="translate(492 446) scale(1.18) rotate(-16)"/>
          <use href="#sakuraFlower" transform="translate(565 456) scale(0.86) rotate(34)"/>

          <use href="#sakuraFlower" transform="translate(1445 118) scale(1.45) rotate(-15)"/>
          <use href="#sakuraFlower" transform="translate(1312 150) scale(1.25) rotate(26)"/>
          <use href="#sakuraFlower" transform="translate(1195 174) scale(1.38) rotate(-12)"/>
          <use href="#sakuraFlower" transform="translate(1110 194) scale(1.52) rotate(18)"/>
          <use href="#sakuraFlower" transform="translate(1030 206) scale(1.08) rotate(42)"/>
          <use href="#sakuraFlower" transform="translate(968 212) scale(0.86) rotate(-22)"/>
          <use href="#sakuraFlower" transform="translate(1062 76) scale(0.96) rotate(10)"/>
          <use href="#sakuraFlower" transform="translate(1375 402) scale(1.2) rotate(16)"/>
          <use href="#sakuraFlower" transform="translate(1225 416) scale(1.3) rotate(-20)"/>
          <use href="#sakuraFlower" transform="translate(1106 438) scale(1.26) rotate(28)"/>
          <use href="#sakuraFlower" transform="translate(1002 454) scale(0.88) rotate(-14)"/>
        </g>

        <!-- Cánh hoa rơi vắt ngang 2 đường khe dọc -->
        <g fill="#ffe4f0" opacity="0.94">
          <ellipse cx="486" cy="348" rx="18" ry="8.5" transform="rotate(-24 486 348)"/>
          <ellipse cx="508" cy="528" rx="15" ry="7" transform="rotate(28 508 528)"/>
          <ellipse cx="1112" cy="322" rx="19" ry="9" transform="rotate(-18 1112 322)"/>
          <ellipse cx="1096" cy="542" rx="16" ry="7.5" transform="rotate(22 1096 542)"/>
          <ellipse cx="695" cy="382" rx="14" ry="6.5" transform="rotate(34 695 382)"/>
          <ellipse cx="920" cy="306" rx="14" ry="6.5" transform="rotate(-32 920 306)"/>
          <ellipse cx="320" cy="336" rx="13" ry="6" transform="rotate(18 320 336)"/>
          <ellipse cx="1310" cy="298" rx="15" ry="7" transform="rotate(-26 1310 298)"/>
          <ellipse cx="640" cy="552" rx="12" ry="5.5" transform="rotate(-14 640 552)"/>
          <ellipse cx="955" cy="560" rx="13" ry="6" transform="rotate(30 955 560)"/>
        </g>

        <!-- Bokeh lấp lánh -->
        <g fill="#ffffff">
          <circle cx="195" cy="305" r="5" opacity="0.82"/>
          <circle cx="670" cy="118" r="6.5" opacity="0.72"/>
          <circle cx="888" cy="138" r="5" opacity="0.82"/>
          <circle cx="1450" cy="252" r="6" opacity="0.75"/>
          <circle cx="415" cy="540" r="4" opacity="0.65"/>
          <circle cx="1225" cy="546" r="5" opacity="0.7"/>
          <circle cx="240" cy="566" r="14" opacity="0.16"/>
          <circle cx="1385" cy="548" r="16" opacity="0.16"/>
        </g>
      </svg>
    `);
  }

  // Nhân vật SVG mẫu Mốc 01 (thay bằng file PNG/WebP nền trong suốt trong ./images/)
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

  // Nhân vật SVG mẫu Mốc 02 (thay bằng file PNG/WebP nền trong suốt trong ./images/)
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

  // Helper test 3 ảnh liền kề left - center - right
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
          <radialGradient id="sunAura" cx="2400" cy="360" r="560" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
            <stop offset="48%" stop-color="#fbcfe8" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#ec4899" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="4800" height="900" fill="url(#sky3)"/>
        <circle cx="2400" cy="360" r="560" fill="url(#sunAura)"/>
        <circle cx="2400" cy="340" r="130" fill="#ffffff" opacity="0.72"/>
        <circle cx="720" cy="240" r="96" fill="#fef3c7" opacity="0.92"/>
        <circle cx="764" cy="216" r="88" fill="#d8c3fb" opacity="0.86"/>
        <g fill="#ffffff" opacity="0.62">
          <ellipse cx="420" cy="390" rx="190" ry="48"/>
          <ellipse cx="1480" cy="310" rx="220" ry="52"/>
          <ellipse cx="1820" cy="260" rx="180" ry="44"/>
          <ellipse cx="2980" cy="295" rx="230" ry="54"/>
          <ellipse cx="3480" cy="370" rx="210" ry="50"/>
          <ellipse cx="4280" cy="250" rx="200" ry="46"/>
        </g>
        <path d="M0 610 Q500 470 1000 570 T2000 550 T3000 560 T4000 530 T4800 600 L4800 900 L0 900 Z" fill="#ec4899" opacity="0.28"/>
        <path d="M0 700 Q480 610 960 690 T1920 660 T2880 700 T3840 650 T4800 690 L4800 900 L0 900 Z" fill="#be185d" opacity="0.28"/>
        <text x="800" y="470" text-anchor="middle" font-size="96" opacity="0.88">🌙</text>
        <text x="2400" y="425" text-anchor="middle" font-size="110" opacity="0.95">🎂</text>
        <text x="4000" y="470" text-anchor="middle" font-size="96" opacity="0.88">🌸</text>
        <text x="${xOffset + 800}" y="560" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="30" fill="#831843" opacity="0.48" letter-spacing="8">${escapeXml(label)}</text>
      </svg>
    `);
  }

  // Helper test panorama 21:9 (2520x1080 = 2.33)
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

  // Cấu hình BGM: để src: '' để chạy hộp nhạc Web Audio mượt mà (không gây lỗi 404).
  // Khi có file nhạc riêng, bỏ vào ./sounds/bgm.mp3 rồi sửa src: './sounds/bgm.mp3'.
  window.JOURNEY_BGM_CONFIG = {
    src: '',
    normalVolume: 0.28,
    duckedVolume: 0.035,
    fadeSeconds: 0.1
  };

  // Cấu hình màn hình mở đầu (Welcome Full-Background) — hiện sẵn ngay KHÔNG cần uncomment!
  // Tự động nhận diện:
  //  1. Đủ 3 ảnh có tên file "left", "center", "right" => kéo ngang hé mép + hiện mũi tên
  //  2. Ảnh đơn có tỉ lệ >= 2.1 (~21:9) => cắt ô dọc liên hoàn + kéo quán tính + mũi tên
  //  3. Mặc định 1 ảnh thường => chia ô dọc bo góc liền mạch (ẩn mũi tên), bấm để xem trọn ảnh!
  window.JOURNEY_WELCOME_CONFIG = {
    tag: '✨ SPECIAL JOURNEY TIMELINE',
    title: 'Hành Trình Của Chúng Ta',
    subtitle: 'Chín chặng đường, chín mảnh ghép ký ức pastel. Cuộn xuống để mở từng trang hành trình nhé!',

    // =====================================================================
    // >>> CHỖ CHỈNH CHIA NỀN MỞ ĐẦU (chỉ chỉnh trong code, không lộ UI) <<<
    // - splitPanels: true (bật chia ô dọc) | false (1 ảnh phẳng full màn hình)
    // - splitCount: nhập số nguyên từ 1 đến 8 (tối đa 8 mảnh). VD: đổi 3 -> 5
    // - splitWeights: tỉ lệ độ rộng từng mảnh. Nếu số phần tử khác splitCount
    //   thì web tự chia đều (VD muốn 5 mảnh lệch thì nhập đủ 5 số).
    // - panoramaSplitCount: bỏ comment để ép số mảnh (1–8) cho ảnh 21:9.
    // - splitGap / splitRadius / splitPadY: khe hở, bo góc, lề trên dưới (px).
    // - splitGapColor: '#1f0915' (tối nổi tranh) hoặc '#fff6fa' (hồng kem pastel).
    // =====================================================================
    splitPanels: true,
    splitCount: 5,                  // <-- ĐỔI SỐ MẢNH TẠI ĐÂY (1 đến 8)
    splitWeights: [0.92, 1.16, 0.92], // <-- Tỉ lệ rộng từng mảnh (khớp với splitCount; lệch sẽ tự chia đều)
    // panoramaSplitCount: 6,       // <-- Bỏ comment để ép số mảnh cho ảnh 21:9 (1 đến 8)
    splitGap: 8,                    // <-- Khe hở giữa các mảnh (px)
    splitRadius: 18,                // <-- Bo góc mỗi mảnh (px)
    splitPadY: 10,                  // <-- Lề trên/dưới để lộ bo góc (px)
    splitGapColor: '#1f0915',       // <-- Màu nền khe hở

    // MẶC ĐỊNH: chạy ngay không cần chỉnh sửa
    images: [
      { src: makeWelcomeSplitSvg(), name: 'welcome.svg', caption: 'ᗜˬᗜ' }
    ]

    // === MẪU TEST 2: 3 bức left - center - right ===
    // (Khi mở test mẫu này, comment block `images` phía trên)
    // images: [
    //   { src: makeTriptychPanelSvg(2, 'PANEL RIGHT'), name: 'welcome_right.svg', caption: 'Mảnh bên phải' },
    //   { src: makeTriptychPanelSvg(0, 'PANEL LEFT'), name: 'welcome_left.svg', caption: 'Mảnh bên trái' },
    //   { src: makeTriptychPanelSvg(1, 'PANEL CENTER'), name: 'welcome_center.svg', caption: 'Mảnh trung tâm' }
    // ]

    // === MẪU TEST 3: ảnh toàn cảnh 21:9 ===
    // (Khi mở test mẫu này, comment block `images` phía trên)
    // images: [
    //   { src: makePanoramaSvg('PANORAMA 21:9'), name: 'welcome_21x9.svg', caption: 'Ảnh toàn cảnh 21:9' }
    // ]
  };

  window.JOURNEY_MILESTONES = [
    {
      id: 'm1',
      stageNumber: '01',
      label: 'Chặng 01',
      layout: 'diagonal-split',
      title: 'Khởi Đầu Hành Trình',
      description: 'Mọi câu chuyện đều bắt đầu từ một tia lửa nhỏ. Nhân vật đại diện bước ra từ khung cắt chéo pastel đánh dấu ngày cả nhóm chính thức hội tụ.',
      quote: '“Từng bước nhỏ hôm nay sẽ viết nên ký ức lớn ngày mai.”',
      characterImage: CHAR_STAGE_01,
      characterScale: 1,
      characterOffsetX: '0px',
      characterOffsetY: '0px'
    },
    {
      id: 'm2',
      stageNumber: '02',
      label: 'Chặng 02',
      layout: 'hero-magazine',
      giantWord: 'DREAM',
      title: 'Bản Phác Thảo Giấc Mơ',
      description: 'Những ý tưởng đầu tiên thành hình, chữ lớn kẹp giữa khung nền và nhân vật tạo chiều sâu như trang bìa tạp chí.',
      backgroundImage: makeSceneSvg('#ffd6e7', '#f472b6', '#db2777', 'STAGE 02 • MAGICAL SCENE'),
      characterImage: CHAR_STAGE_02,
      characterScale: 1
    },
    {
      id: 'm3',
      stageNumber: '03',
      label: 'Chặng 03',
      layout: 'collage',
      animation: 'anim-slide-left',
      title: 'Những Mảnh Ghép Đầu Tiên',
      description: 'Không khung viền gò bó — thỏa sức xếp chồng nhiều tấm ảnh kỷ niệm của cả team lên nền kem chấm bi hồng pastel.',
      quote: '“Mỗi tấm ảnh là một tiếng cười còn vang mãi.”',
      photos: [
        { src: makeCardSvg('#ffe4f0', '#f9a8d4', '🌸', 'Khoảnh khắc #1'), caption: 'Khoảnh khắc hội ngộ đầu tiên' },
        { src: makeCardSvg('#fce7f3', '#f472b6', '✨', 'Khoảnh khắc #2'), caption: 'Cùng nhau lên ý tưởng' },
        { src: makeCardSvg('#fff1f2', '#fda4af', '🎀', 'Khoảnh khắc #3'), caption: 'Những chiếc sticker đầu tay' }
      ]
    },
    {
      id: 'm4',
      stageNumber: '04',
      label: 'Chặng 04',
      layout: 'collage',
      animation: 'anim-slide-right',
      title: 'Nhịp Điệu & Hậu Trường',
      description: 'Những buổi thức khuya chỉnh từng chi tiết nhỏ và chia sẻ các đoạn voice/nhạc kỷ niệm cùng nhau.',
      quote: '“Có nhạc nền đi cùng, đường dài cũng hóa ngắn.”',
      photos: [
        { src: makeCardSvg('#fdf2f8', '#f9a8d4', '🎧', 'Hậu trường vui nhộn'), caption: 'Góc thu âm và chọn nhạc nền' },
        { src: makeCardSvg('#ffe4e6', '#fb7185', '🌙', 'Đêm chạy deadline'), caption: 'Đêm chạy deadline cùng nhau' }
      ]
    },
    {
      id: 'm5',
      stageNumber: '05',
      label: 'Chặng 05',
      layout: 'hero-cinema',
      title: 'Cột Mốc Bứt Phá',
      description: 'Màn hồng pastel tách mở như khung phim điện ảnh, không gian dịch chuyển mượt mà theo từng chuyển động chuột.',
      backgroundImage: makeSceneSvg('#fbcfe8', '#be185d', '#831843', 'STAGE 05 • CINEMA MEMORIES')
    },
    {
      id: 'm6',
      stageNumber: '06',
      label: 'Chặng 06',
      layout: 'collage',
      animation: 'anim-flip-rise',
      title: 'Sắc Màu Đồng Đội',
      description: 'Mỗi thành viên góp một mảnh màu riêng để bức tranh chung trở nên rực rỡ và ấm áp hơn bao giờ hết.',
      quote: '“Đi cùng nhau mới là điều tuyệt vời nhất.”',
      photos: [
        { src: makeCardSvg('#fce7f3', '#f472b6', '📸', 'Góc kỷ niệm A'), caption: 'Góc kỷ niệm A' },
        { src: makeCardSvg('#ffe4f0', '#ec4899', '💌', 'Góc kỷ niệm B'), caption: 'Góc kỷ niệm B' },
        { src: makeCardSvg('#fff1f2', '#fda4af', '🌷', 'Góc kỷ niệm C'), caption: 'Góc kỷ niệm C' }
      ]
    },
    {
      id: 'm7',
      stageNumber: '07',
      label: 'Chặng 07',
      layout: 'collage',
      animation: 'anim-collage-fan',
      title: 'Vượt Qua Thử Thách',
      description: 'Từ những lần sửa đi sửa lại cho tới lúc mọi thứ chạy mượt mà trên mọi thiết bị.',
      quote: '“Không gì làm khó được khi cả team đồng lòng.”',
      photos: [
        { src: makeCardSvg('#fdf2f8', '#f9a8d4', '⭐', 'Bức ảnh đáng nhớ'), caption: 'Bức ảnh đáng nhớ' },
        { src: makeCardSvg('#fce7f3', '#db2777', '🚀', 'Cùng nhau bứt phá'), caption: 'Cùng nhau bứt phá' }
      ]
    },
    {
      id: 'm8',
      stageNumber: '08',
      label: 'Chặng 08',
      layout: 'hero',
      title: 'Khoảnh Khắc Tỏa Sáng',
      description: 'Bức tranh toàn cảnh tràn màn hình lưu giữ dấu ấn rực rỡ nhất trước khi bước vào chặng cuối.',
      backgroundImage: makeSceneSvg('#ffe4e6', '#ec4899', '#9d174d', 'STAGE 08 • FULLSCREEN ARTWORK')
    },
    {
      id: 'm9',
      stageNumber: '09',
      label: 'Chặng 09',
      layout: 'collage',
      animation: 'anim-zoom-pop',
      title: 'Sẵn Sàng Cho Chương Mới',
      description: 'Khép lại hành trình 9 chặng với thật nhiều yêu thương và mở ra cánh cửa cho những dự án tiếp theo.',
      quote: '“Hẹn gặp lại ở những chặng đường rực rỡ hơn nữa!”',
      photos: [
        { src: makeCardSvg('#ffe4f0', '#f472b6', '🎂', 'Tổng kết chặng 09'), caption: 'Tổng kết chặng 09' },
        { src: makeCardSvg('#fff1f2', '#ec4899', '💖', 'Sẵn sàng chương mới'), caption: 'Sẵn sàng chương mới' }
      ]
    }
  ];
})();
