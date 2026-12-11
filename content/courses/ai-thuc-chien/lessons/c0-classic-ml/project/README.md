# Project C0 — Tự cài các thuật toán học máy cổ điển

**Mục tiêu:** viết lại bằng Python thuần những phần đề hay bắt tính tay: entropy, Gini, information gain, tìm ngưỡng chia của cây, kNN, Naive Bayes có làm mịn Laplace, một vòng K-means, chuẩn hoá và one-hot học trên tập train. Tự viết được thì tính tay nhanh và chắc hơn.

**Thời lượng gợi ý:** 75 phút · **Yêu cầu:** Python 3.10+, không cần thư viện nào.

```
project/
├── starter/classic.py    ← BẠN LÀM Ở ĐÂY (10 TODO)
├── tests/test_classic.py ← 22 test, giá trị lấy từ ví dụ trong bài học
└── solution/classic.py   ← lời giải tham khảo
```

## Các TODO

| TODO | Hàm | Trong bài học |
|---|---|---|
| 1–3 | `entropy`, `gini`, `information_gain` | mục 6 |
| 4 | `best_threshold`: ngưỡng chia tốt nhất theo Gini | mục 6 |
| 5 | `knn_predict` | mục 4 |
| 6–7 | `nb_fit`, `nb_predict_proba` (Laplace, cộng log) | mục 5 |
| 8 | `kmeans_step` | mục 9 |
| 9–10 | `standardize`, `one_hot` (học trên train) | mục 10 |

## Cách làm

- **Trên web:** bấm **Mở trình chạy code**, sửa code rồi bấm **▶ Chạy test**. Code tự lưu trên máy bạn.
- **Trên máy:**
  ```bash
  cd content/courses/ai-thuc-chien/lessons/c0-classic-ml/project
  python -m unittest discover -s tests -v                          # chấm bài của bạn
  CLASSIC_IMPL=solution python -m unittest discover -s tests -v    # kiểm tra lời giải mẫu
  ```

## Luyện tính tay

Không chạy code, hãy tính: Gini của nhóm 8 mẫu gồm 2 "có" và 6 "không"; entropy của nhóm 4 mẫu chia đều 4 lớp. Rồi chạy hàm của bạn để kiểm tra. (Đáp án: 0,375; 2.)
