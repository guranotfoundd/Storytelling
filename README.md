# Hành Trình Kỷ Niệm — Pink Pastel Storytelling

## Cấu trúc thư mục
```text
Storytelling/
├── index.html          # Khung trang web chính
├── content.js          # ★ SỬA TOÀN BỘ CHỮ CỦA WEB Ở ĐÂY (không cần biết code)
├── README.md           # Hướng dẫn sử dụng
├── css/
│   └── style.css       # Giao diện & animation
├── js/
│   ├── data.js         # Cấu hình 5 mảnh Welcome (X/Y, khe), Netflix intro & link ảnh
│   ├── bgm.js          # Bộ điều khiển nhạc nền & auto-ducking
│   └── app.js          # Logic Welcome, Intro Netflix, Scroll, Lightbox
├── images/
│   ├── welcome/        # Ảnh nền màn mở đầu
│   ├── chuong-01/      # Ảnh nhân vật PNG nền trong suốt Chương 01
│   ├── chuong-02/      # Ảnh nền + nhân vật PNG Chương 02
│   ├── chuong-03/      # Ảnh kỷ niệm Chương 03
│   ├── chuong-04/      # Ảnh kỷ niệm Chương 04
│   ├── chuong-05/      # Ảnh nền điện ảnh Chương 05
│   ├── chuong-06/      # Ảnh kỷ niệm Chương 06
│   ├── chuong-07/      # Ảnh kỷ niệm Chương 07
│   ├── chuong-08/      # Ảnh toàn cảnh Chương 08
│   └── chuong-09/      # Ảnh kỷ niệm Chương 09
├── sounds/             # File nhạc nền bgm.mp3 & voice hậu trường
└── videos/             # Video kỷ niệm (nếu có)
```

## 1. Sửa toàn bộ nội dung chữ (dành cho người không biết code)
- Mở file **`content.js`** bằng Notepad / VS Code.
- Chỉ sửa chữ nằm **giữa cặp dấu nháy đơn** `' ... '`.
- Lưu file (`Ctrl + S`) rồi tải lại trình duyệt (`F5`).

## 2. Chỉnh vị trí X/Y & độ dày khe 5 mảnh màn Welcome (`js/data.js`)
Tìm `JOURNEY_WELCOME_CONFIG`:
- `splitCount: 5` (tối đa 8 mảnh).
- `splitWeights: [1, 1, 1, 1, 1]` — tỉ lệ độ rộng từng mảnh.
- `splitGaps: [8, 14, 14, 8]` — độ dày **từng khe** giữa 5 mảnh (px): `[khe 1-2, khe 2-3, khe 3-4, khe 4-5]`.
- `splitOffsets: [{ x: 0, y: 14 }, ...]` — tọa độ dịch `x` (trái/phải), `y` (lên/xuống) cho từng mảnh.
## 3. Khóa cứng Welcome & Hiệu ứng Intro đồng bộ 5 mảnh → Chặng 01
- Trước khi bấm nút, màn Welcome bị **khóa cuộn dọc** (`lockWelcomeScroll: true`).
- Sau khi bấm **Bắt đầu hành trình ↓**, màn Welcome bị **ẩn hẳn khỏi luồng cuộn** (`lockWelcomeOneWay: true`), khiến Chặng 01 trở thành đỉnh trang (`scrollTop = 0`) — không thể cuộn ngược lên bằng chuột, cảm ứng hay phím mũi tên (chỉ mở lại khi bấm **Quay lại từ đầu ↑** ở màn Finale).
- Hiệu ứng mở màn dùng chính 5 mảnh ảnh nền thật (không tiếng, không chữ): tự căn thẳng hàng, zoom sâu kèm vệt sáng lướt & tia sáng ở 4 khe dọc, sau đó 5 mảnh tự tách mở lên/xuống từ giữa ra 2 bên đồng thời bàn giao đường cắt chéo ánh sáng thẳng vào Chặng 01.
- Có nút **Bỏ qua ✕** (hoặc phím `Esc`) để vào ngay Chặng 01.
- Bật/tắt tại `enableNetflixIntro` trong `js/data.js`.

## 4. Thay ảnh thật cho từng chương
1. Chép ảnh vào đúng thư mục `images/welcome/`, `images/chuong-01/` → `images/chuong-09/`.
2. Mở `js/data.js` và đổi `makeCardSvg(...)` / `makeSceneSvg(...)` / `CHAR_STAGE_01` thành đường dẫn tương ứng, ví dụ `'./images/chuong-03/anh-1.webp'`.

## 5. Chặn màn hình dọc & cửa sổ quá nhỏ
- Mặc định bật sẵn tại `JOURNEY_DISPLAY_CONFIG` trong `js/data.js` (`blockPortrait: true`, `blockSmallScreen: true`, `minWidth: 960`, `minHeight: 540`).
- Chữ thông báo chỉnh tại mục `screenBlocker` trong `content.js`.
