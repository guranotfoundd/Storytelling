# Hành Trình Kỷ Niệm — Storytelling Journey (9 Mốc)

Trang kể chuyện tương tác tone hồng pastel dạng cuộn toàn màn hình (full-screen scroll-snap), tích hợp thanh timeline ngang cố định, nhạc nền tự hạ âm lượng (auto-ducking) và Lightbox hỗ trợ vuốt / phím tắt.

## Cấu trúc thư mục

```
Storytelling/
├── css/
│   └── style.css       # Toàn bộ giao diện pastel, responsive mobile & hiệu ứng chuyển cảnh
├── images/             # Chứa ảnh thật (banner welcome, PNG nhân vật Mốc 01–02, ảnh collage)
│   └── .gitkeep
├── js/
│   ├── data.js         # Cấu hình Welcome, BGM và dữ liệu 9 mốc hành trình
│   ├── bgm.js          # Bộ phát nhạc nền (MP3 riêng hoặc hộp nhạc Web Audio) + auto-ducking
│   └── app.js          # Render 9 mốc, Welcome pan logic, timeline, parallax & Lightbox
├── sounds/             # Chứa file nhạc nền / voice kỷ niệm (.mp3, .ogg)
│   └── .gitkeep
├── videos/             # Chứa file video kỷ niệm (.mp4, .webm)
│   └── .gitkeep
├── index.html          # Khung HTML chính
└── README.md
```

## Thay media thật trong `js/data.js`

### 1. Màn hình mở đầu (`JOURNEY_WELCOME_CONFIG.images`)

* **Mặc định (1 ảnh tĩnh full web):** Truyền 1 ảnh thường (16:9 / 4:3 / dọc). Hệ thống ẩn mũi tên hai bên; nhấn vào nền ảnh để xem trọn khung trong Lightbox.
* **Chế độ 3 mảnh (`left - center - right`):** Truyền đúng 3 ảnh có tên file chứa từ khóa `left`, `center` (hoặc `centre`/`mid`/`middle`), `right` (không phân biệt thứ tự truyền vào hay hoa/thường). Web tự xếp thành dải liên hoàn, mở sẵn ở `center` và bật kéo ngang + mũi tên hai bên.
* **Chế độ Panorama (`21:9`):** Truyền 1 ảnh có tỉ lệ `width / height >= 2.1`. Web tự căn giữa, hiện thanh tiến trình mỏng + mũi tên hai bên và cho kéo mượt có quán tính.

### 2. Nhạc nền (`JOURNEY_BGM_CONFIG`)

* Để `src: ''` để chạy sẵn giai điệu hộp nhạc Web Audio (không gây lỗi 404).
* Khi có file nhạc thật, đặt file vào `./sounds/bgm.mp3` và đổi `src: './sounds/bgm.mp3'`.

### 3. 9 mốc hành trình (`JOURNEY_MILESTONES`)

* **Mốc 01 (`diagonal-split`) & Mốc 02 (`hero-magazine`):** Dùng ảnh PNG/WebP nền trong suốt cho nhân vật; có thể tinh chỉnh bằng `characterScale`, `characterOffsetX`, `characterOffsetY`.
* **Mốc 03, 04, 06, 07, 09 (`collage`):** Hỗ trợ 0, 1, 2, 3 hoặc 4+ phần tử; có thể gắn thêm `audio`, `audioLabel`, `video`, `videoPoster`, hoặc nhúng phần tử `{ type: 'video', src: './videos/...', poster: '...', caption: '...' }` thẳng trong mảng `photos`.
* **Mốc 05 (`hero-cinema`):** Hiệu ứng tách rèm pastel và parallax mượt theo chuột (tự trôi nhẹ trên màn cảm ứng).
* **Mốc 08 (`hero`):** Ảnh tràn toàn màn hình, hỗ trợ thêm `quote` và `audio`.

## Chạy thử & Deploy

* Mở qua HTTP server tĩnh (VS Code Live Server, GitHub Pages hoặc Nginx/Armbian).
* Tránh mở trực tiếp bằng `file://` nếu dùng file MP3 riêng kèm GainNode fade trên Chromium (code đã tự fallback sang chỉnh `.volume` thủ công để không bị câm tiếng).