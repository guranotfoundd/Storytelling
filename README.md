# Journey Timeline (Hành Trình Kỷ Niệm)

Trang web hành trình 9 chặng toàn màn hình (`100dvh` scroll-snap), tông màu hồng pastel, thanh tiến trình ngang cố định trên đỉnh và nhạc nền BGM tự giảm âm (Audio Ducking).

## Cấu trúc thư mục

```text
journey_timeline_pkg/
├── index.html          # Khung giao diện chính (Intro, 9 chặng, Finale, Top Timeline)
├── css/
│   └── style.css       # Toàn bộ giao diện hồng pastel & hiệu ứng chuyển cảnh
├── js/
│   ├── data.js         # Dữ liệu 9 mốc hành trình (chỉnh sửa nội dung tại đây)
│   ├── bgm.js          # Điều khiển nhạc nền BGM & tự động hạ âm khi phát media
│   └── app.js          # Logic render 9 mốc, IntersectionObserver & Lightbox
├── images/             # Thư mục đặt ảnh nền, ảnh collage và nhân vật PNG tách nền
├── sounds/             # Thư mục đặt file ghi âm từng chặng (nếu có)
└── videos/             # Thư mục đặt video từng chặng (nếu có)
```

## Hướng dẫn thay nội dung thật

1. **Nhạc nền xuyên suốt (`bgm.mp3`):** Đặt file `bgm.mp3` ngay cạnh `index.html` (nếu chưa có file, trang sẽ tự dùng giai điệu hộp nhạc dự phòng).
2. **Chỉnh nội dung 9 chặng:** Mở `js/data.js` và thay đường dẫn ảnh/chữ trong mảng `window.JOURNEY_MILESTONES`:
   - **Chặng 01 (`diagonal-split`):** Thay `characterImage` bằng ảnh PNG nhân vật tách nền để nổi 3 lớp qua đường cắt chéo.
   - **Chặng 02 (`hero-magazine`):** Thay `backgroundImage` (ảnh nền), `giantWord` (chữ lớn kẹp giữa), và `characterImage` (ảnh PNG nhân vật tách nền).
   - **Chặng 05 (`hero-cinema`):** Thay `backgroundImage` cho khung phim mở màn + parallax.
   - **Chặng 08 (`hero`):** Thay `backgroundImage` cho ảnh nền toàn màn hình.
   - **Chặng 03, 04, 06, 07, 09 (`collage`):** Thêm/bớt ảnh vào mảng `photos` (không có viền border, tự xếp nghiêng tự nhiên).
