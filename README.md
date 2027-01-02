# Storytelling — Hành Trình Kỷ Niệm

## Cấu trúc thư mục
- `index.html`: File chạy chính.
- `content.js`: **Toàn bộ chữ trên web** (sửa trong dấu nháy `'...'`, không cần biết code).
- `credits.txt`: Nội dung chạy credit cuối trang (dễ chỉnh sửa bằng Notepad).
- `css/style.css`: Giao diện, màu sắc pastel, hiệu ứng chuyển cảnh & chặn màn hình dọc/nhỏ.
- `js/data.js`: Cấu hình ảnh, Welcome 5 mảnh, Chặng 02 (`sideImage` + `stickers`), Collage đảo chiều (`mediaPosition: 'left'`), nhạc nền, Finale & Morph Chặng 01 → 02.
- `js/bgm.js`: Điều khiển nhạc nền & auto-ducking mượt.
- `js/app.js`: Logic điều hướng, Welcome, hiệu ứng Netflix, Morph, Credit Roll & Lightbox.
- `images/welcome/`, `images/chuong-01/` → `images/chuong-09/`, `images/finale/`: Nơi bỏ ảnh riêng từng chặng.
- `sounds/`, `videos/`: Nơi bỏ nhạc & video thật.

## Các tùy chỉnh mới trong `js/data.js`
### 1. Chặng 05 & Chặng 08 (Collage 3 ảnh bên trái, tiêu đề bên phải)
- Đặt `layout: 'collage'` và `mediaPosition: 'left'` (hoặc `reverse: true`).
- Dùng cùng hệ lưới 3 ảnh (1 ảnh cao + 2 ảnh xếp chồng) như Chặng 03, đảo ảnh sang trái và tiêu đề sang phải trên mọi màn ngang >= 960px.

### 2. Chặng 02 (Ảnh chính dưới quote + các sticker nghiêng & chibi lấp ló)
- `sideImage`: `{ src, caption, frame: 'white' | 'none', width, maxHeight, rotate, clickable: true }` — đặt ảnh vào `./images/chuong-02/fact.png`.
- `stickers`: Mảng ảnh sticker PNG/WebP nền trong suốt:
  - `anchor: 'media'`: Bám quanh ảnh chính (`left: 'calc(100% + 12px)'`, `top`/`bottom`, `width`, `rotate`).
  - `anchor: 'stage'`: Bám cạnh màn hình/mảng chéo (ví dụ chibi lấp ló góc dưới trái: `left`, `bottom: '-6px'`, tự trồi lên mượt khi cuộn từ Chặng 01 → 02).
  - Thêm `clickable: true` nếu muốn bấm vào sticker để phóng to Lightbox.
- Chặng 01 giữ nguyên căn giữa dọc, không bị đẩy lệch khi Chặng 02 thêm ảnh và sticker.

### 3. Welcome 5 mảnh & khe hở + tọa độ X/Y (`JOURNEY_WELCOME_CONFIG`)
- `splitCount`, `splitGaps`, `splitOffsets`, `splitOffsetMode`, `lockWelcomeScroll`, `enableNetflixIntro`.

### 4. Màn hình kết 3 giai đoạn (`credits.txt` + `JOURNEY_FINALE_CONFIG`)
- Giai đoạn 1: `Cảm Ơn Vì Đã Đồng Hành` (`introDurationMs`).
- Giai đoạn 2: Credit Roll đọc từ `credits.txt` (giữ chuột/chạm để tua nhanh 3×).
- Giai đoạn 3: 2 nút tại `finale.buttons` trong `content.js` + ảnh nền tùy chọn tại `backgroundImage`.
