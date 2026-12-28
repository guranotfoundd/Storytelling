// =========================================================================
// ★ FILE CHỈNH TOÀN BỘ NỘI DUNG CHỮ CỦA WEB (content.js) ★
//
// HƯỚNG DẪN NHANH (KHÔNG CẦN BIẾT CODE):
// 1. Chỉ sửa chữ nằm GIỮA cặp dấu nháy đơn  ' ... '
// 2. Đừng xóa dấu nháy đơn ('), dấu phẩy (,) hoặc dấu ngoặc { } [ ] ở cuối dòng
// 3. Nếu không muốn hiện dòng nào (ví dụ quote), cứ để trống ''
// 4. Lưu file (Ctrl + S) rồi tải lại trang web (F5) để thấy chữ mới!
// =========================================================================
window.STORY_CONTENT = {
  // Tiêu đề hiện trên tab trình duyệt
  pageTitle: 'Hành Trình Kỷ Niệm',

  // -----------------------------------------------------------------------
  // 3. MÀN HÌNH KẾT (FINALE: Cảm ơn 3–4s → Credit credits.txt → 2 Nút & Ảnh nền)
  // -----------------------------------------------------------------------
  finale: {
    // Giai đoạn 1: chữ mở đầu hiện khoảng 3–4 giây
    tag: '💖 TO BE CONTINUED',
    title: 'Cảm Ơn Vì Đã Đồng Hành',
    subtitle: 'XD',

    // Nút nhỏ góc trên phải khi chờ hoặc đang chạy credit
    skipToCreditsButton: 'Xem credit ›',
    skipCreditsButton: 'Bỏ qua credit ›',
    creditsHoldHint: 'Giữ chuột / chạm để tua nhanh',

    // Giai đoạn 3: nội dung & 2 nút hiện sau khi credit chạy xong
    endTag: '✨ HẸN GẶP LẠI',
    endTitle: 'Viết Tiếp Chương Mới Nhé!',
    endSubtitle: 'Mọi kỷ niệm hôm nay đều sẽ là hành trang tuyệt vời cho ngày mai.',

    // Tùy chỉnh đúng 2 nút xuất hiện sau đoạn credit:
    // - style: 'primary' (nút hồng nổi) hoặc 'secondary' (nút trắng/kính)
    // - action: 'replay' (quay lại từ đầu) | 'replayCredits' (chạy lại credit) | 'link' (mở href)
    // - Nếu điền href (VD: 'https://...'), nút sẽ tự mở trang đó ở tab mới!
    buttons: [
      {
        label: 'Quay lại từ đầu ↑',
        action: 'replay',
        href: '',
        style: 'primary'
      },
      {
        label: 'Xem lại credit ↺',
        action: 'replayCredits',
        href: '',
        style: 'secondary'
      }
    ]
  },

  // -----------------------------------------------------------------------
  // 4. NỘI DUNG 9 CHƯƠNG (CHẶNG 01 → CHẶNG 09)
  //    Ảnh của từng chương đặt trong thư mục tương ứng:
  //    images/chuong-01/  ...  images/chuong-09/
  // -----------------------------------------------------------------------
  chapters: {
    m1: {
      label: 'Chặng 01',
      title: 'Khởi Đầu Hành Trình',
      description: 'Mọi câu chuyện đều bắt đầu từ một tia lửa nhỏ. Nhân vật đại diện bước ra từ khung cắt chéo pastel đánh dấu ngày cả nhóm chính thức hội tụ.',
      quote: '“Từng bước nhỏ hôm nay sẽ viết nên ký ức lớn ngày mai.”'
    },
    m2: {
      label: 'Chặng 02',
      giantWord: 'DREAM', // Chữ khổng lồ kẹp giữa nền và nhân vật
      title: 'Bản Phác Thảo Giấc Mơ',
      description: 'Những ý tưởng đầu tiên thành hình, chữ lớn kẹp giữa khung nền và nhân vật tạo chiều sâu như trang bìa tạp chí.',
      quote: ''
    },
    m3: {
      label: 'Chặng 03',
      title: 'Những Mảnh Ghép Đầu Tiên',
      description: 'Không khung viền gò bó — thỏa sức xếp chồng nhiều tấm ảnh kỷ niệm của cả team lên nền kem chấm bi hồng pastel.',
      quote: '“Mỗi tấm ảnh là một tiếng cười còn vang mãi.”',
      photoCaptions: [
        'Khoảnh khắc hội ngộ đầu tiên',
        'Cùng nhau lên ý tưởng',
        'Những chiếc sticker đầu tay'
      ]
    },
    m4: {
      label: 'Chặng 04',
      title: 'Nhịp Điệu & Hậu Trường',
      description: 'Những buổi thức khuya chỉnh từng chi tiết nhỏ và chia sẻ các đoạn voice/nhạc kỷ niệm cùng nhau.',
      quote: '“Có nhạc nền đi cùng, đường dài cũng hóa ngắn.”',
      audioLabel: 'Voice hậu trường chặng 04',
      photoCaptions: [
        'Góc thu âm và chọn nhạc nền',
        'Đêm chạy deadline cùng nhau'
      ]
    },
    m5: {
      label: 'Chặng 05',
      title: 'Cột Mốc Bứt Phá',
      description: 'Màn hồng pastel tách mở như khung phim điện ảnh, không gian dịch chuyển mượt mà theo từng chuyển động chuột.',
      quote: ''
    },
    m6: {
      label: 'Chặng 06',
      title: 'Sắc Màu Đồng Đội',
      description: 'Mỗi thành viên góp một mảnh màu riêng để bức tranh chung trở nên rực rỡ và ấm áp hơn bao giờ hết.',
      quote: '“Đi cùng nhau mới là điều tuyệt vời nhất.”',
      photoCaptions: [
        'Góc kỷ niệm A',
        'Góc kỷ niệm B',
        'Góc kỷ niệm C'
      ]
    },
    m7: {
      label: 'Chặng 07',
      title: 'Vượt Qua Thử Thách',
      description: 'Từ những lần sửa đi sửa lại cho tới lúc mọi thứ chạy mượt mà trên mọi thiết bị.',
      quote: '“Không gì làm khó được khi cả team đồng lòng.”',
      photoCaptions: [
        'Bức ảnh đáng nhớ',
        'Cùng nhau bứt phá'
      ]
    },
    m8: {
      label: 'Chặng 08',
      title: 'Khoảnh Khắc Tỏa Sáng',
      description: 'Bức tranh toàn cảnh tràn màn hình lưu giữ dấu ấn rực rỡ nhất trước khi bước vào chặng cuối.',
      quote: ''
    },
    m9: {
      label: 'Chặng 09',
      title: 'Sẵn Sàng Cho Chương Mới',
      description: 'Khép lại hành trình 9 chặng với thật nhiều yêu thương và mở ra cánh cửa cho những dự án tiếp theo.',
      quote: '“Hẹn gặp lại ở những chặng đường rực rỡ hơn nữa!”',
      photoCaptions: [
        'Tổng kết chặng 09',
        'Sẵn sàng chương mới'
      ]
    }
  }
};
