# Storytelling — Hành Trình Kỷ Niệm

## Cấu trúc thư mục
- `index.html`: File chạy chính.
- `content.js`: **Toàn bộ chữ trên web** (sửa trong dấu nháy `'...'`, không cần biết code).
- `credits.txt`: Nội dung chạy credit cuối trang (dễ chỉnh sửa bằng Notepad).
- `css/style.css`: Giao diện, màu sắc pastel, hiệu ứng chuyển cảnh & chặn màn hình dọc/nhỏ.
- `js/data.js`: Cấu hình ảnh, Welcome 5 mảnh, độ dày khe, X/Y, nhạc nền, Finale & Morph Chặng 01 → 02.
- `js/bgm.js`: Điều khiển nhạc nền & auto-ducking mượt.
- `js/app.js`: Logic điều hướng, Welcome, hiệu ứng Netflix, Morph, Credit Roll & Lightbox.
- `images/welcome/`, `images/chuong-01/` → `images/chuong-09/`, `images/finale/`: Nơi bỏ ảnh riêng từng chặng.
- `sounds/`, `videos/`: Nơi bỏ nhạc & video thật.

## Các tùy chỉnh nổi bật trong `js/data.js`
### 1. Welcome 5 mảnh & khe hở + tọa độ X/Y (`JOURNEY_WELCOME_CONFIG`)
- `splitCount`: Số mảnh dọc (1 đến 8, mặc định `5`).
- `splitGaps`: Mảng độ dày từng khe hở (px), ví dụ `[8, 14, 14, 8]`.
- `splitOffsets`: Dịch chuyển `{ x, y }` riêng cho từng mảnh (px).
- `splitOffsetMode`: `'strip'` (dịch cả khung và ảnh) hoặc `'window'` (chỉ dịch khung, giữ nét ảnh thẳng).
- `lockWelcomeScroll: true`, `lockWelcomeOneWay: true`: Khóa cuộn một chiều ở màn Welcome.
- `enableNetflixIntro: true`: Chuyển cảnh kiểu Netflix không tiếng, không chữ từ 5 mảnh vào Chặng 01.

### 2. Chặn màn hình dọc & nhỏ (`JOURNEY_DISPLAY_CONFIG`)
- `blockPortrait: true`, `minWidth: 960`, `minHeight: 540`.

### 3. Hiệu ứng Morph Chặng 01 → Chặng 02 (`JOURNEY_MILESTONES`)
- Hai chặng `diagonal-split` đứng liền nhau (`m1` và `m2`) tự động gộp vào cùng một sân khấu sticky morph: cuộn giữ nguyên bố cục, chỉ biến hình **vị trí** + **màu sắc** mượt mà.
- Tùy chỉnh ở `m1`/`m2`: `diagTopX`, `diagBotX`, `characterScale`, `characterOffsetX`, `characterOffsetY`, `diagBackOffsetX`, `diagBackOffsetY`, `diagBackHue`, `diagStoryOffsetX`, `diagStoryOffsetY`, `diagBg`, `diagWedgeBg`.
- Đặt `morphWithNext: false` ở `m1` nếu muốn tách riêng 2 màn cuộn độc lập.

### 4. Màn hình kết 3 giai đoạn (`credits.txt` + `JOURNEY_FINALE_CONFIG`)
- Giai đoạn 1: `Cảm Ơn Vì Đã Đồng Hành` (`introDurationMs`: 3000–4000ms).
- Giai đoạn 2: Credit Roll đọc từ `credits.txt` (mặc định `[ALIGN: center]`, giữ chuột/chạm để tua nhanh 3×).
- Giai đoạn 3: 2 nút cấu hình tại `finale.buttons` trong `content.js` + ảnh nền tùy chọn tại `backgroundImage` trong `JOURNEY_FINALE_CONFIG` (ví dụ `'./images/finale/bg.webp'`).
