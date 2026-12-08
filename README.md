# Trắc nghiệm PTIT

Trang ôn tập tĩnh cho **Tư tưởng Hồ Chí Minh** và **Lịch sử Đảng Cộng sản Việt Nam** với ba ngân hàng đề riêng cho môn Lịch sử Đảng. Mở `index.html` trong trình duyệt để sử dụng; không cần cài đặt hay build.

## Ngân hàng câu hỏi

- Tư tưởng Hồ Chí Minh: 427 câu trắc nghiệm trong `questions.js`.
- Lịch sử Đảng: 241 câu có đáp án tô vàng trong tài liệu `LSD_hard_cang.docx`, gồm 196 câu chọn đáp án và 45 câu điền từ. Câu điền từ cho phép xem đáp án rồi tự đánh giá đã nhớ hay chưa nhớ.
- Lịch sử Đảng: 700 câu trắc nghiệm trong `on-tap-700-cau-lich-su-dang-co-giai-thich-1.html`. Tài liệu có giải thích chi tiết cho 30 câu; các câu còn lại có đáp án nhưng không có phần giải thích riêng.
- Lịch sử Đảng Onthiptit: 190 câu từ bốn file Nhập môn, Chương 1, Chương 2 và Chương 3 (lần lượt 17, 48, 73 và 52 câu). Có 184 câu kèm giải thích; 6 câu chỉ có đáp án.

Cả 241 dòng câu hỏi trong tài liệu đã được đưa vào bài ôn. Nội dung câu hỏi và đáp án được giữ theo tài liệu nguồn, chưa được kiểm chứng độc lập. Hai câu có nhãn lựa chọn cuối thiếu hoặc trùng chữ cái được gán nhãn D theo vị trí.

Để tạo lại `lsd_questions.js` khi có bản tài liệu được bổ sung đáp án:

```powershell
python tools/import_lsd.py "path\to\LSD_hard_cang.docx" lsd_questions.js
python tools/import_lsd_700.py "path\to\on-tap-700-cau-lich-su-dang-co-giai-thich-1.html" lsd_700_questions.js
python tools/import_onthiptit.py "path\to\onthiptit_nhap_mon.html" "path\to\onthiptit_chuong_1.html" "path\to\onthiptit_chuong_2.html" "path\to\onthiptit_chuong_3.html" onthiptit_questions.js
```
