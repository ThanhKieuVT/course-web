# Project B1 — Sáu hàm "viết tay" hay gặp

**Mục tiêu:** luyện dạng câu "Viết hàm…" của phần B: đúng, xử lý trường hợp biên, độ phức tạp hợp lý. Mỗi hàm là một mẫu bài hay gặp ở mục 11 của bài học.

**Thời lượng gợi ý:** 60–90 phút · **Yêu cầu:** Python 3.10+, không cần thư viện nào.

```
project/
├── starter/handcode.py   ← BẠN LÀM Ở ĐÂY (6 TODO)
├── tests/test_handcode.py← 23 test
└── solution/handcode.py  ← lời giải tham khảo
```

## Các TODO

| TODO | Hàm | Mẫu bài | Trong bài học |
|---|---|---|---|
| 1 | `top_k_words` | đếm tần suất, sắp nhiều tiêu chí | mục 4.1, 5 |
| 2 | `dedupe_latest` | bỏ trùng, giữ bản ghi mới nhất | mục 11 |
| 3 | `moving_average` | cửa sổ trượt $O(n)$ | mục 11 |
| 4 | `merge_intervals` | sắp xếp rồi duyệt một lần | mục 11 |
| 5 | `chunked` | generator, không gom hết vào bộ nhớ | mục 6 |
| 6 | `retry` | exponential backoff, chỉ thử lại lỗi tạm thời | mục 10 |

## Cách làm

- **Trên web:** bấm **Mở trình chạy code**, sửa code rồi bấm **▶ Chạy test**. Code tự lưu trên máy bạn.
- **Trên máy:**
  ```bash
  cd content/courses/ai-thuc-chien/lessons/b1-python/project
  python -m unittest discover -s tests -v                           # chấm bài của bạn
  HANDCODE_IMPL=solution python -m unittest discover -s tests -v    # kiểm tra lời giải mẫu
  ```

## Luyện như thi thật

Chọn hai hàm bất kỳ, viết ra giấy **trong 15 phút**, rồi tự chấm:

- [ ] Đã hỏi và xử lý đầu vào rỗng, một phần tử, giá trị không hợp lệ.
- [ ] Có một ví dụ nhỏ tính tay và kết quả mong đợi.
- [ ] Không có vòng lặp lồng không cần thiết (ví dụ `x in list` trong vòng lặp).
- [ ] Không sửa dữ liệu đầu vào của người gọi.
- [ ] Tên biến rõ nghĩa, có docstring ngắn.
