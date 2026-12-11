# Project C1 — Tự viết metrics không dùng scikit-learn

**Mục tiêu:** tự cài các metric hay gặp trong đề bằng Python thuần, đúng dạng câu "viết code tính Accuracy, Precision, Recall, F1" mà người dự thi các đợt trước chia sẻ. Bộ test kiểm tra cả các trường hợp hay bị trừ điểm: hai danh sách khác độ dài, chia cho 0, nhãn positive không phải số 1.

**Thời lượng gợi ý:** 60–90 phút · **Yêu cầu:** Python 3.10+, không cần thư viện nào.

```
project/
├── starter/metrics.py   ← BẠN LÀM Ở ĐÂY (7 nhóm TODO)
├── tests/test_metrics.py← 26 test, giá trị lấy từ ví dụ trong bài học
└── solution/metrics.py  ← lời giải tham khảo
```

## Các TODO

| TODO | Hàm | Trong bài học |
|---|---|---|
| 1 | `confusion_counts` — đếm TP, FP, FN, TN; báo lỗi khi khác độ dài hoặc rỗng | mục 5 |
| 2 | `accuracy`, `precision`, `recall`, `f1` | công thức (2), (3), (4), (6) |
| 3 | `fbeta` | công thức (7) |
| 4 | `predict`, `best_threshold` — chọn ngưỡng theo chi phí lỗi | mục 7.2, công thức (9) |
| 5 | `roc_auc` — đếm cặp, bằng điểm tính 0.5 | công thức (10) |
| 6 | `macro_f1`, `weighted_f1` | mục 8 |
| 7 | `mae`, `rmse`, `r2` | công thức (11)–(13) |

Hàm `safe_div(a, b)` đã viết sẵn: mẫu số bằng 0 thì trả 0.0.

## Cách làm

- **Trên web:** bấm **Mở trình chạy code** ngay dưới đây, sửa code rồi bấm **▶ Chạy test**. Code tự lưu trên máy bạn.
- **Trên máy:**
  ```bash
  cd content/courses/ai-thuc-chien/lessons/c1-ml-metrics/project
  python -m unittest discover -s tests -v                          # chấm bài của bạn
  METRICS_IMPL=solution python -m unittest discover -s tests -v    # kiểm tra lời giải mẫu
  ```

## Luyện thêm như thi thật (không có máy)

Trong phòng thi có thể phải viết code ra giấy hoặc trong trình duyệt khóa. Hãy thử viết lại `confusion_counts` và `f1` **trong 10 phút, không nhìn tài liệu**, rồi tự kiểm tra theo các ý sau:

- [ ] Kiểm tra `len(y_true) != len(y_pred)` và báo lỗi rõ ràng.
- [ ] Đếm đủ 4 ô bằng **một** vòng lặp `zip`.
- [ ] Không chia cho 0 khi mô hình không dự đoán positive lần nào.
- [ ] Dùng đúng mẫu số: precision chia cho số **dự đoán** positive, recall chia cho số positive **thật**.
- [ ] Đặt tên biến rõ ràng và có một ví dụ chạy thử in ra kết quả.
