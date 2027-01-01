    // =========================================================================
    // TOÀN BỘ NỘI DUNG CHỮ CỦA WEBSITE (content.js)
    // Người không biết code chỉ cần sửa chữ bên trong dấu nháy '...'
    // =========================================================================
    window.STORY_CONTENT = {
      // 1. Màn hình mở đầu (Welcome)
      welcome: {
        tag: '✨ SPECIAL JOURNEY TIMELINE',
        title: 'Hành Trình Của Chúng Ta',
        subtitle: 'Chín chặng đường, chín mảnh ghép ký ức pastel. Nhấn bắt đầu để mở từng trang hành trình nhé!',
        startButton: 'Bắt đầu hành trình ↓',
        navPrevAria: 'Xem mảnh ảnh trước',
        navNextAria: 'Xem mảnh ảnh tiếp theo',
        viewportAria: 'Nhấn để xem phóng to ảnh nền mở đầu',
        defaultCaption: 'XD',
        fallbackCaption: 'Không tải được ảnh mở đầu',
        triptychCaptions: {
          left: 'Mảnh bên trái',
          center: 'Mảnh trung tâm',
          right: 'Mảnh bên phải'
        },
        panoramaCaption: 'Ảnh toàn cảnh 21:9'
      },

      // 2. Các nhãn giao diện chung
      bgm: {
        off: 'BGM: Tắt',
        on: 'BGM: Bật',
        toggleAria: 'Bật hoặc tắt nhạc nền',
        unsupportedToast: 'Trình duyệt không hỗ trợ phát âm thanh nền.',
        fallbackToast: 'Không mở được file nhạc riêng — chuyển sang hộp nhạc pastel ♪'
      },
      timeline: {
        aria: 'Tiến trình hành trình',
        navAria: 'Các chặng hành trình',
        badgeSeparator: ' / '
      },
      lightbox: {
        dialogAria: 'Xem ảnh phóng to',
        closeAria: 'Đóng xem ảnh',
        prevAria: 'Ảnh trước',
        nextAria: 'Ảnh tiếp theo',
        zoomAriaPrefix: 'Phóng to ảnh: '
      },
      screenBlocker: {
        title: 'Xoay ngang hoặc mở rộng màn hình',
        description: 'Trang hành trình được thiết kế tối ưu cho màn hình ngang rộng rãi để các hiệu ứng chuyển cảnh hiển thị đẹp và mượt nhất.',
        hint: 'Hãy xoay ngang thiết bị hoặc kéo rộng cửa sổ trình duyệt nhé!',
        currentLabel: 'Hiện tại',
        minLabel: 'Tối thiểu'
      },
      media: {
        fallbackImageText: 'Chưa tải được ảnh'
      },

      // 3. Nội dung chữ cho 9 chặng hành trình (m1 → m9)
      chapters: {
      m1: {
          label: 'Chặng 01',
          title: 'Hành Trình  ̶X̶â̶m̶ ̶C̶h̶i̶ế̶m̶  Giải Cứu Thế Giới',
          description: 'Lỡ trộn nhầm mẫu unstable của "bột cỏ" vào mẻ bánh, vị giáo sư vô tình tạo ra chiếc cupcake biết đi, trộm công thức để lập đội quân xâm chiếm thế giới. Không còn cách nào khác, ông tinh chỉnh lại loại bột, biến chú mèo nhỏ thành người thay mình cứu nhân loại.',
          quote: '“Và từ đó hành trình của "cô mèo nhỏ" Nina bắt đầu.”'
        },
        m2: {
          label: 'Chặng 02',
          title: 'Thông Tin Cá Nhân',
          description: 'Một Fact mà chỉ có nhưng mực đời đầu mới biết',
          quote: '“Nina là con mực hehehehe”'
        },
        m3: {
          label: 'Chặng 03',
          title: 'Kỉ Niệm Năm Đầu Tiên Hội Mực Gắn Bó Với Nina',
          description: 'rất nhiều niềm vui không thể nói hết',
          quote: '“Mỗi tấm ảnh là một tiếng cười còn vang mãi.”',
          captions: [
            'Khoảnh khắc hội ngộ đầu tiên',
            'Cùng nhau lên ý tưởng',
            'Những chiếc sticker đầu tay'
          ]
        },
        m4: {
          label: 'Chặng 04',
          title: "Let's Her Cook",
          description: 'Những content thú vị và cũng không kém phần sussy',
          quote: '“content rất hay, mực con rất thích, triệu like =))))))”',
          audioLabel: 'Voice hậu trường chặng 04',
          captions: [
            'Góc thu âm và chọn nhạc nền',
            'Đêm chạy deadline cùng nhau'
          ]
        },
        m5: {
          label: 'Chặng 05',
          title: 'Debut Model 2.0 siêu PÙNG LỖ',
          description: 'Absolute Cinema.',
          quote: ''
        },
        m6: {
          label: 'Chặng 06',
          title: 'Sắc Màu Đàn Mực Con',
          description: 'Mỗi bé mực là một mảnh màu riêng để bức tranh chung trở nên rực rỡ và ấm áp hơn bao giờ hết.',
          quote: '“Cọ láp càng nhiều mực con càng khoái =))))).”',
          captions: [
            'Góc kỷ niệm A',
            'Góc kỷ niệm B',
            'Góc kỷ niệm C'
          ]
        },
       m7: {
          label: 'Chặng 07',
          title: 'Nghĩ Ngơi Để Bức Tốc',
          description: 'mực con chờ Nina đi mua sữa để thăm giáo sư ở nhà.',
          quote: '“Khò....Khò....Khò......”',
          captions: [
            'Bức ảnh đáng nhớ',
            'Cùng nhau bứt phá'
          ]
        },
        m8: {
          label: 'Chặng 08',
          title: 'Kỉ Niệm 10000 sub Và Lần Đầu Đi Hobby',
          description: 'Cột mốc to bự đầu tiên mà Nina và hội mực đạt được.',
          quote: ''
        },
        m9: {
          label: 'Chặng 09',
          title: 'Sẵn Sàng Cho Chương Mới',
          description: 'Khép lại hành trình 9 chặng với thật nhiều yêu thương và mở ra cánh cửa cho những dự án tiếp theo.',
          quote: '“Hẹn gặp lại ở những chặng đường rực rỡ hơn nữa!”',
          captions: [
            'Tổng kết chặng 09',
            'Sẵn sàng chương mới'
          ]
        }
      },

      // 4. Màn hình kết (3 giai đoạn: Cảm ơn → Credit → 2 nút + ảnh nền)
      finale: {
        introTag: '💖 Hành Trình Vẫn Chưa Hết Đâu Nha 💖',
        introTitle: 'Cảm Ơn Chị Nina Vì Đã Đồng Hành Cùng Tụi Em Suốt 3 Năm Qua',
        introSubtitle: '💌💌💌',
        skipCreditsBtn: 'Bỏ qua ›',
        fastForwardHint: 'Giữ chuột / chạm để tua nhanh 3×',
        creditsUnavailableNote: 'Chưa tìm thấy nội dung file credits.txt.',
        endTag: '🌸 HẾT CHẶNG ĐƯỜNG',
        endTitle: 'Hẹn Gặp Lại Ở Chương Mới',
        endSubtitle: 'Cảm ơn bạn đã đi cùng chúng mình đến tận những dòng cuối cùng.',
        // Tùy chỉnh đúng 2 nút xuất hiện sau khi chạy xong credit:
        // - action: 'replay' (quay về màn mở đầu) | 'replayCredits' (xem lại credit)
        // - hoặc điền href: 'https://...' để mở đường dẫn ngoài
        buttons: [
          { label: 'Quay lại từ đầu ↑', style: 'primary', action: 'replay' },
          { label: 'Xem lại credit ♪', style: 'secondary', action: 'replayCredits' }
        ]
      }
    };
