# Hành Trình Kỷ Niệm (Storytelling Timeline)

## Cấu trúc thư mục
```text
Storytelling/
├── css/
│   └── style.css      # Toàn bộ giao diện, animation & responsive
├── images/            # Đặt ảnh PNG/JPG/WebP của bạn vào đây
├── js/
│   ├── data.js        # Cấu hình Welcome, BGM và 9 mốc hành trình
│   ├── bgm.js         # Hộp nhạc nền Web Audio + auto-ducking mượt
│   └── app.js         # Điều khiển cuộn, split-panel, parallax & Lightbox
├── sounds/            # Đặt file mp3 nhạc nền / voice ghi âm vào đây
├── videos/            # Đặt file mp4 video kỷ niệm vào đây
├── index.html         # Trang chính (đã lược bỏ nút tải ZIP tạm)
└── README.md
```

## Tùy chỉnh nhanh trong `js/data.js`
1. **Màn hình mở đầu (`JOURNEY_WELCOME_CONFIG`)**:
   - Mặc định (1 ảnh): tự động chia ô dọc bo góc liền mạch kiểu X/Twitter (`splitCount`: tùy thích **1–8 mảnh**, mặc định `3` với tỉ lệ `0.92 : 1.16 : 0.92`), ẩn mũi tên hai bên, nhấn để xem trọn ảnh gốc.
   - Lưu ý `splitWeights`: chỉ áp dụng khi số phần tử khớp đúng `splitCount`; nếu đổi `splitCount` mà chưa sửa `splitWeights`, web tự động chia đều.
   - Chế độ 3 ảnh (`left`, `center`, `right`): truyền đúng 3 ảnh có từ khóa `left`, `center`, `right` trong tên file để tự xếp thứ tự, hé mép hai bên và bật kéo ngang + mũi tên.
   - Chế độ Panorama (`21:9`): truyền 1 ảnh tỉ lệ `width / height >= 2.1` để tự cắt ô dọc nối tiếp (có thể ép `panoramaSplitCount` từ 1–8) và bật kéo ngang có quán tính.
2. **9 chặng hành trình (`JOURNEY_MILESTONES`)**: sửa ảnh, tiêu đề, quote, `audio`, `video`, `characterScale`, `characterOffsetX/Y`.
3. **Chế độ giảm chuyển động**: đang tắt để animation vẫn mượt khi máy tắt Visual Effects. Muốn bật lại, bỏ comment cuối `css/style.css` và đổi `RESPECT_SYSTEM_REDUCED_MOTION = true` trong `js/app.js`.

## Chạy thử
Mở bằng Live Server trong VS Code, `npx serve`, hoặc đưa thẳng lên GitHub Pages / Nginx Armbian.
