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
  // 1. MÀN HÌNH MỞ ĐẦU (WELCOME) & INTRO KIỂU NETFLIX
  // -----------------------------------------------------------------------
  welcome: {
    tag: '✨ SPECIAL JOURNEY TIMELINE',
    title: 'Hành Trình Của Chúng Ta',
    subtitle: 'Chín chặng đường, chín mảnh ghép ký ức pastel. Nhấn nút bên dưới để mở đầu hành trình nhé!',
    startButton: 'Bắt đầu hành trình ↓',

    // Nút bỏ qua hiệu ứng chuyển cảnh mở màn kiểu Netflix (chỉ chạy nền ảnh, không tiếng & không chữ)
    netflixSkipButton: 'Bỏ qua ✕',

    // Chú thích khi nhấn vào ảnh nền Welcome để xem trọn khung hình
    imageCaption: 'XD',
    triptychCaptions: [
      'Mảnh bên trái',
      'Mảnh trung tâm',
      'Mảnh bên phải'
    ],
    panoramaCaption: 'Ảnh toàn cảnh 21:9',
    viewportAria: 'Xem trọn ảnh nền mở đầu',
    prevAria: 'Xem ảnh bên trái',
    nextAria: 'Xem ảnh bên phải'
  },

  // -----------------------------------------------------------------------
  // 2. THANH TIMELINE, NÚT NHẠC NỀN, LIGHTBOX & THÔNG BÁO
  // -----------------------------------------------------------------------
  timeline: {
    ariaLabel: 'Thanh tiến trình hành trình',
    navAria: 'Các chặng hành trình'
  },

  bgm: {
    onLabel: 'BGM: Bật',
    offLabel: 'BGM: Tắt',
    buttonTitle: 'Nhạc nền xuyên suốt hành trình',
    ariaLabel: 'Bật hoặc tắt nhạc nền',
    unsupportedToast: 'Trình duyệt không hỗ trợ phát âm thanh nền.',
    fallbackToast: 'Không mở được file nhạc riêng — chuyển sang hộp nhạc pastel ♪'
  },

  lightbox: {
    closeAria: 'Đóng ảnh',
    prevAria: 'Ảnh trước',
    nextAria: 'Ảnh tiếp theo',
    openPhotoPrefix: 'Phóng to ảnh:',
    defaultAlt: 'Xem phóng to'
  },

  media: {
    fallbackImgText: 'Chưa tải được ảnh'
  },

  // -----------------------------------------------------------------------
  // 2B. THÔNG BÁO KHI DÙNG MÀN HÌNH DỌC HOẶC CỬA SỔ QUÁ NHỎ
  // -----------------------------------------------------------------------
  screenBlocker: {
    tagPortrait: '📱 XOAY NGANG MÀN HÌNH',
    tagSmall: '💻 MỞ RỘNG CỬA SỔ',
    titlePortrait: 'Hãy xoay ngang hoặc mở trên máy tính nhé',
    titleSmall: 'Cửa sổ hiện tại hơi nhỏ',
    descPortrait: 'Hành trình này được thiết kế cho màn hình ngang rộng để hiển thị trọn vẹn hiệu ứng và bố cục từng chặng.',
    descSmall: 'Bạn hãy phóng to cửa sổ trình duyệt hoặc mở trên máy tính/laptop để có trải nghiệm đẹp nhất nhé!',
    currentSizePrefix: 'Hiện tại:',
    minSizePrefix: 'Tối thiểu:'
  },

  // -----------------------------------------------------------------------
  // 3. MÀN HÌNH KẾT (FINALE)
  // -----------------------------------------------------------------------
  finale: {
    tag: '💖 TO BE CONTINUED',
    title: 'Cảm Ơn Vì Đã Đồng Hành',
    subtitle: 'XD',
    replayButton: 'Quay lại từ đầu ↑'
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
