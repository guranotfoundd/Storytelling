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
        defaultCaption: 'Ảnh mở đầu hành trình',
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
          description: 'Xưu xửa xừa xưa có một chú mèo nhỏ sống cùng vị giáo sư già, một hôm ông ấy quyết định nướng bánh để ăn mừng "bột cỏ"-phát minh mới nhưng không may vị giáo sư ấy lại bỏ nhầm chính phát minh của mình vào trong bột làm bánh và "BÙM" chiếc bánh cupcake bắt đầu cử động. Sống chung với giáo sư một thời gian cupcake nhỏ dàn cảm thấy căm ghét loài người vì họ ăn đồng loại, bạn bè của nó một cách ngấu nghiến vậy nên nó đã đánh cắp công thức bột cỏ và bỏ trốn khỏi nhà giáo sư để xây dựng một đội quân bánh kẹo xâm chiếm thế giới.... Để giải cứu thế giới, giáo sư đã chế lại bột cỏ với một chút tinh chỉnh, ông rắc nó lên mình chú mèo nhỏ, lập tức chú mèo biến thành người và được giao nhiệm vụ thay ông giải cứu thế giới. Tuy vẫn còn lo lắng cho ông nhưng chú mèo vẫn quyết tâm thực hiện nhiệm vụ của giáo sư giao cho mình',
          quote: '“Và từ đó hành trình của Nina bắt đầu.”'
        },
        m2: {
          label: 'Chặng 02',
          title: 'Bản Phác Thảo Giấc Mơ',
          description: 'Giữ lại dáng hình quen thuộc nhưng phóng gần hơn và đổi sắc tím lavender dịu mắt — nơi những ý tưởng đầu tiên bắt đầu lớn lên từng ngày.',
          quote: '“Nhìn gần hơn một chút, ta thấy cả bầu trời ước mơ.”'
        },
        m3: {
          label: 'Chặng 03',
          title: 'Những Mảnh Ghép Đầu Tiên',
          description: 'Không khung viền gò bó — thỏa sức xếp nhiều tấm ảnh kỷ niệm của cả team lên nền kem chấm bi hồng pastel.',
          quote: '“Mỗi tấm ảnh là một tiếng cười còn vang mãi.”',
          captions: [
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
          captions: [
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
          captions: [
            'Góc kỷ niệm A',
            'Góc kỷ niệm B',
            'Góc kỷ niệm C'
          ]
        },
        m7: {
          label: 'Chặng 07',
          title: 'Vượt Qua Thử Thách',
          description: 'Từ những lần sửa đi sửa lại cho tới lúc mọi thứ chạy mượt mà trên màn hình rộng.',
          quote: '“Không gì làm khó được khi cả team đồng lòng.”',
          captions: [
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
