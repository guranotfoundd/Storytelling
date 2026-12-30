    // =========================================================================
    // DỮ LIỆU 9 MỐC HÀNH TRÌNH & CẤU HÌNH WELCOME / BGM / DISPLAY / FINALE
    // (js/data.js)
    // =========================================================================
    (function () {
      const C = window.STORY_CONTENT || {};
      const chMap = C.chapters || {};
      const wText = C.welcome || {};

      function chText(id, fallback) {
        return Object.assign({ label: '', title: '', description: '', quote: '', captions: [] }, fallback || {}, chMap[id] || {});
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
        const labelEl = label
          ? `<text x="800" y="455" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="32" fill="#831843" opacity="0.22" letter-spacing="8">${escapeXml(label)}</text>`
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

      // Nhân vật SVG mẫu dùng cho Chặng 01 & Chặng 02 (thay bằng PNG trong ./images/chuong-01/)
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
            <circle cx="2400" cy="340" r="140" fill="#ffffff" opacity="0.72"/>
            <path d="M0 610 Q500 470 1000 570 T2000 550 T3000 560 T4000 530 T4800 600 L4800 900 L0 900 Z" fill="#ec4899" opacity="0.28"/>
            <path d="M0 700 Q480 610 960 690 T1920 660 T2880 700 T3840 650 T4800 690 L4800 900 L0 900 Z" fill="#be185d" opacity="0.28"/>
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
        // Bật/tắt chia ô dọc (tối đa 8 mảnh)
        splitPanels: true,
        splitCount: 5,                     // Số mảnh (1 đến 8)
        splitWeights: [1, 1, 1, 1, 1],     // Tỉ lệ độ rộng từng mảnh (khác splitCount sẽ tự chia đều)

        // Độ dày từng khe hở giữa các mảnh (px): [khe 1-2, khe 2-3, khe 3-4, khe 4-5]
        splitGap: 8,                       // Giá trị mặc định nếu không khai báo splitGaps
        splitGaps: [8, 14, 14, 8],

        // Dịch chuyển tọa độ X, Y riêng cho từng mảnh (px) — từ mảnh 1 đến mảnh 5
        // x âm = sang trái, x dương = sang phải | y âm = lên trên, y dương = xuống dưới
        splitOffsets: [
          { x: 0, y: -12 },                // Mảnh 1
          { x: 0, y: 14 },                 // Mảnh 2
          { x: 0, y: -4 },                 // Mảnh 3 (giữa)
          { x: 0, y: 12 },                 // Mảnh 4
          { x: 0, y: -10 }                 // Mảnh 5
        ],
        // 'strip': cả khung và ảnh dịch theo X/Y | 'window': chỉ khung dịch, nét ảnh vẫn khớp thẳng
        splitOffsetMode: 'strip',

        splitRadius: 18,                   // Bo góc từng mảnh (px)
        splitPadY: 18,                     // Khoảng hở trên/dưới để lộ bo góc (px)
        splitGapColor: '#1f0915',          // Màu nền khe hở ('#1f0915' hoặc '#fff6fa')

        // Khóa cứng màn hình Welcome (một chiều: bấm Bắt đầu xong không thể cuộn ngược lại)
        lockWelcomeScroll: true,
        lockWelcomeOneWay: true,

        // Bật hiệu ứng chuyển cảnh Netflix trên nền 5 mảnh (không tiếng, không chữ)
        enableNetflixIntro: true,

        // Ảnh nền mặc định (thay bằng './images/welcome/bg.jpg' khi có ảnh thật)
        images: [
          { src: makeWelcomeSplitSvg(), name: 'welcome.svg', caption: wText.defaultCaption || 'Ảnh mở đầu hành trình' }
        ]

        // MẪU TEST 3 ẢNH LEFT - CENTER - RIGHT:
        // images: [
        //   { src: makeTriptychPanelSvg(0, 'PANEL LEFT'), name: 'welcome_left.svg', caption: 'Mảnh bên trái' },
        //   { src: makeTriptychPanelSvg(1, 'PANEL CENTER'), name: 'welcome_center.svg', caption: 'Mảnh trung tâm' },
        //   { src: makeTriptychPanelSvg(2, 'PANEL RIGHT'), name: 'welcome_right.svg', caption: 'Mảnh bên phải' }
        // ]

        // MẪU TEST PANORAMA 21:9:
        // images: [
        //   { src: makePanoramaSvg('PANORAMA 21:9'), name: 'welcome_21x9.svg', caption: 'Ảnh toàn cảnh 21:9' }
        // ]
      };

      // Cấu hình màn hình kết (3 giai đoạn: Cảm ơn → Credit → 2 nút + ảnh nền)
      window.JOURNEY_FINALE_CONFIG = {
        introDurationMs: 3600,             // Thời gian hiện "Cảm Ơn Vì Đã Đồng Hành" (3000–4000ms)
        creditsFile: './credits.txt',      // Đường dẫn file credit riêng (mặc định nằm cùng cấp index.html)
        creditsAlign: 'center',            // Layout mặc định: 'center' | 'left' | 'right'
        creditsDurationSec: 22,            // Thời gian chạy hết credit (giây)
        fastForwardRate: 3,                // Tốc độ tua nhanh khi giữ chuột/chạm
        backgroundImage: '',               // Ảnh nền cuối trang, vd: './images/finale/bg.webp' (để trống = nền pastel)
        backgroundOverlayOpacity: 0.36     // Độ tối lớp phủ trên ảnh nền để nổi chữ & nút (0 → 0.8)
      };

      // =====================================================================
      // DANH SÁCH 9 CHẶNG HÀNH TRÌNH (m1 → m9)
      // Hai chặng diagonal-split đứng liền nhau (m1 & m2) sẽ tự gộp thành 1 sân khấu Morph
      // =====================================================================
      window.JOURNEY_MILESTONES = [
        (function () {
          const t = chText('m1', { label: 'Chặng 01', title: 'Khởi Đầu Hành Trình' });
          return {
            id: 'm1',
            stageNumber: '01',
            folder: window.JOURNEY_IMAGE_FOLDERS.m1,
            layout: 'diagonal-split',
            // morphWithNext: true (mặc định) — gộp sân khấu biến hình liên tục với m2
            morphWithNext: true,
            label: t.label,
            title: t.title,
            description: t.description,
            quote: t.quote,
            // Ảnh thật: chép vào './images/chuong-01/nhan-vat.png' (nền trong suốt)
            characterImage: CHAR_STAGE_01,
            characterScale: 1,
            characterOffsetX: '0px',
            characterOffsetY: '0%',
            // Tọa độ đường cắt chéo khớp tia cắt mở màn Netflix (58% → 44%)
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
            // Giữ nguyên nhân vật từ Chặng 01, phóng to & đổi vị trí + màu sắc
            characterImage: CHAR_STAGE_01,
            characterScale: 1.28,
            characterOffsetX: '16px',
            characterOffsetY: '11%',
            // Đường cắt xoay từ '/' (58→44) sang '\' (48→60), trượt bóng mờ & dịch khối chữ
            diagTopX: 48,
            diagBotX: 60,
            diagBackScale: 1.22,
            diagBackOffsetX: '-12%',
            diagBackOffsetY: '4%',
            diagBackOpacity: 0.26,
            diagBackHue: -26,
            diagStoryOffsetX: '12px',
            diagStoryOffsetY: '-14px',
            diagBg: 'radial-gradient(circle at 76% 40%, rgba(255, 255, 255, 0.9) 0%, rgba(245, 208, 254, 0.72) 45%, #fbcfe8 100%)',
            diagWedgeBg: 'linear-gradient(145deg, #4c1d95 0%, #9d174d 48%, #e879f9 100%)'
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
            folder: window.JOURNEY_IMAGE_FOLDERS.m4,
            layout: 'collage',
            animation: 'anim-slide-right',
            label: t.label,
            title: t.title,
            description: t.description,
            quote: t.quote,
            // Mở comment để thêm âm thanh / video thật:
            // audio: './sounds/stage04.mp3',
            // audioLabel: t.audioLabel || 'Voice hậu trường',
            // video: './videos/stage04.mp4',
            photos: [
              { src: makeCardSvg('#fdf2f8', '#f9a8d4', '🎧', 'Hậu trường vui nhộn'), caption: caps[0] || 'Hậu trường vui nhộn' },
              { src: makeCardSvg('#ffe4e6', '#fb7185', '🌙', 'Đêm chạy deadline'), caption: caps[1] || 'Đêm chạy deadline' }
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
            // Để label SVG rỗng ('') để không có chữ watermark trùng sau tiêu đề
            backgroundImage: makeSceneSvg('#fbcfe8', '#be185d', '#831843', '')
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
            folder: window.JOURNEY_IMAGE_FOLDERS.m7,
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
          return {
            id: 'm8',
            stageNumber: '08',
            folder: window.JOURNEY_IMAGE_FOLDERS.m8,
            layout: 'hero',
            label: t.label,
            title: t.title,
            description: t.description,
            quote: t.quote,
            backgroundImage: makeSceneSvg('#ffe4e6', '#ec4899', '#9d174d', 'STAGE 08 • FULLSCREEN ARTWORK')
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
              { src: makeCardSvg('#ffe4f0', '#f472b6', '🎂', 'Tổng kết chặng 09'), caption: caps[0] || 'Tổng kết chặng 09' },
              { src: makeCardSvg('#fff1f2', '#ec4899', '💖', 'Sẵn sàng chương mới'), caption: caps[1] || 'Sẵn sàng chương mới' }
            ]
          };
        })()
      ];
    })();
