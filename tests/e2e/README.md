# Kiểm thử giao diện (Supabase giả)

`run.mjs` mở Chrome headless và chạy cả luồng:

1. Khách bị chặn khỏi bảng điểm.
2. Đăng ký, làm quiz, kiểm tra điểm được lưu vào tài khoản.
3. Xoá dữ liệu trên máy, tải lại, kiểm tra tiến độ được lấy lại từ tài khoản.
4. Admin gán vai trò Giáo viên, và không tự thu hồi được admin cuối cùng.
5. Người được gán chuyển vai trò qua lại: vào được bảng điểm, rồi bị chặn khi quay về Học viên.
6. Bấm Đăng nhập khi JS chưa tải xong: mật khẩu không lọt lên thanh địa chỉ.
7. Giáo viên tạo bài kiểm tra.
8. Học viên làm bài: đáp án không có trong trang, câu trả lời tự lưu, mở lại làm tiếp, nộp, xem điểm.
9. Giáo viên xem kết quả; đề bị khoá khi đã có người làm.

`manage.mjs` kiểm tra Trang quản trị với dữ liệu mẫu:

- học viên không vào được; Giáo viên vào được nhưng không thấy phần phân quyền;
- 4 ô số, biểu đồ theo ngày, đổi 7/30 ngày;
- mục Cần chú ý (bỏ học 7 ngày, chưa học bài nào, bài kiểm tra chưa ai nộp) và câu quiz khó nhất;
- nút Gán vai trò mở trang Phân quyền đã lọc sẵn người đó.

`codelab.mjs` kiểm tra trình chạy code với Pyodide thật, nên **cần mạng**:

- code starter đạt 1/19 test, lời giải đạt 19/19;
- code tự lưu sau khi tải lại trang;
- ô thử nhanh đoạn code chạy được;
- vòng lặp vô tận bị dừng sau 30 giây;
- lỗi Python hiện traceback dễ đọc;
- Python không đọc được localStorage của trang.

`server.py` phục vụ repo nhưng thay `site/js/config.js` bằng cấu hình trỏ tới `mock-supabase.js`:

- là Supabase giả, lưu trong localStorage;
- mô phỏng luật đọc/ghi của `supabase/schema.sql`.

Nó không gọi mạng và không đụng tới config thật.

> Bản giả chỉ kiểm tra giao diện. Luật phân quyền thật được kiểm tra riêng trên Postgres bằng `supabase/tests/run_local.sh`.

```bash
npm i --no-save puppeteer-core      # một lần
node tests/e2e/run.mjs              # cần Google Chrome; đường dẫn khác thì đặt biến CHROME=...
node tests/e2e/manage.mjs           # Trang quản trị
node tests/e2e/codelab.mjs          # cần mạng (tải Pyodide từ CDN)
```

Hai tài khoản có sẵn trong bản giả, đều có mật khẩu `matkhau123`:

- `admin@test.vn`: Học viên + Quản trị;
- `hv1@test.vn`: Học viên.
