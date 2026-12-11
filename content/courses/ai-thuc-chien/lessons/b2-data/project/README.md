# Project B2 — Làm sạch đơn hàng với pandas và viết SQL

**Mục tiêu:** luyện các thao tác dữ liệu hay bị hỏi trong phần B: làm sạch số liệu dạng chuỗi, giữ bản ghi mới nhất, tổng hợp theo tháng, tỉ trọng trong nhóm, top-N mỗi nhóm, cộng thêm hai câu SQL có `LEFT JOIN` và hàm cửa sổ.

**Thời lượng gợi ý:** 60–90 phút · **Yêu cầu:** Python 3.10+, pandas (2.x hoặc 3.x). SQLite có sẵn trong Python.

```
project/
├── starter/data.py    ← BẠN LÀM Ở ĐÂY (4 hàm + 2 câu SQL)
├── tests/test_data.py ← 14 test
└── solution/data.py   ← lời giải tham khảo
```

## Các TODO

| TODO | Việc cần làm | Trong bài học |
|---|---|---|
| 1 | `clean_orders`: strip tên, chuyển `" 1,200 "` thành số, bỏ dòng thiếu tiền, giữ bản ghi mới nhất mỗi đơn | mục 5, 7 |
| 2 | `monthly_revenue`: tổng tiền theo tháng | mục 4, 7 |
| 3 | `add_share`: tỉ trọng mỗi đơn trong tổng của khách, **giữ số dòng** | mục 4 (`transform`) |
| 4 | `top_n_per_customer`: n đơn lớn nhất mỗi khách, xử lý hoà | mục 4 |
| 5 | `SQL_ORDERS_PER_CUSTOMER`: đếm đơn, kể cả khách 0 đơn | mục 10 |
| 6 | `SQL_TOP_ORDER`: đơn lớn nhất mỗi khách | mục 11 |

Hai câu SQL được chạy trên **hai bộ dữ liệu**: bộ trong bài học và một bộ khác, nên không "học thuộc" đáp án được.

## Cách làm

- **Trên web:** bấm **Mở trình chạy code**, sửa code rồi bấm **▶ Chạy test**. Lần đầu cần tải pandas nên hơi lâu.
- **Trên máy:**
  ```bash
  cd content/courses/ai-thuc-chien/lessons/b2-data/project
  python -m unittest discover -s tests -v                       # chấm bài của bạn
  DATA_IMPL=solution python -m unittest discover -s tests -v    # kiểm tra lời giải mẫu
  ```

## Tự kiểm tra trước khi nộp

- [ ] Sau mỗi bước, số dòng có đúng như mình nghĩ không?
- [ ] `fillna`/`dropna` có làm sai trung bình hay mẫu số không?
- [ ] Có `sort_values` trước `drop_duplicates(keep="last")` không?
- [ ] Câu SQL dùng `COUNT(cột)` hay `COUNT(*)` sau `LEFT JOIN`?
