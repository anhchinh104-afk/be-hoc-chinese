# Bé Học 中文

Website học tiếng Trung miễn phí: trò chơi từ vựng cho trẻ em, tiếng Trung giao tiếp cho người lớn mới bắt đầu và luyện viết chữ Hán.
Chỉ dùng HTML, CSS và JavaScript thuần, không cần cài đặt hay build.

## Tính năng

**Cho bé**
- 8 chủ đề từ vựng có hình minh họa, kèm pinyin (bật/tắt bằng nút `拼 pinyin` trên thanh trên cùng)
- Trang Pinyin: 4 thanh điệu, thanh mẫu, vận mẫu, trò "Nghe và chọn thanh điệu"
- Trò chơi: Học từ mới, Nghe và chọn, Nhìn hình đoán chữ, Luyện viết chữ, Bắn bóng bay, Lật thẻ trí nhớ, Thử thách 60 giây
- Ôn lại những từ hay sai, mục tiêu điểm mỗi ngày, chuỗi ngày học, tra từ nhanh (chữ Hán, pinyin hoặc tiếng Việt)

**Luyện viết chữ Hán** (`#/write`)
- Xem máy viết mẫu từng nét, tô theo nét mờ, viết thuộc lòng; máy chấm từng nét và gợi ý khi sai
- Ô chữ điền (米字格), quy tắc bút thuận, các nhóm chữ: số, chữ tượng hình, chữ thường dùng, chữ giao tiếp
- Gõ chữ Hán bất kỳ để luyện; luyện viết theo chủ đề và theo bài giao tiếp
- Dùng thư viện [Hanzi Writer](https://hanziwriter.org) (tải từ CDN, cần mạng). Khi mất mạng sẽ chuyển sang bảng viết tự do có chữ mờ.

**Cho người lớn: Tiếng Trung giao tiếp**
- 8 bài theo tình huống: chào hỏi, giới thiệu, nhà hàng, mua sắm, hỏi đường, taxi, khách sạn, thời gian
- Mẫu câu có pinyin, hội thoại, nhập vai, luyện nói có chấm phát âm, sắp xếp câu, chọn câu đáp, viết chữ

Phát âm dùng giọng đọc tiếng Trung có sẵn của trình duyệt. Chấm phát âm cần Chrome hoặc Edge.
Tiến độ học được lưu trong trình duyệt.

## Chạy trên máy

```
node serve.js
```

Sau đó mở http://localhost:5501

## Thêm nội dung

- Từ vựng cho bé, pinyin, nhóm chữ luyện viết: sửa `data.js`
- Bài giao tiếp: sửa `data-talk.js`
