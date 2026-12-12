# Project M06W02 — Unsupervised Lab: tự viết các khối tính toán của SSL

**Mục tiêu:** tự viết bằng Python thuần (không cần thư viện ngoài) các phép tính cốt lõi trong bài: sinh dữ liệu cho pretext task rotation, InfoNCE, một vòng k-means, lấy mẫu đều theo pseudo-label của DeepCluster, ACC cho phân cụm và information maximization của SHOT.

**Thời lượng gợi ý:** 2–3 giờ · **Yêu cầu:** Python 3.10+.

```
project/
├── starter/unsup.py     ← BẠN LÀM Ở ĐÂY (7 chỗ TODO)
├── tests/test_unsup.py  ← 19 test tự chấm, giá trị lấy từ ví dụ trong bài học
└── solution/            ← lời giải tham khảo (giảng viên có thể gỡ trước khi phát đề)
```

| TODO | Hàm | Mục trong bài |
|---|---|---|
| 1 | `rotation_batch` | 3. Pretext task |
| 2 | `info_nce` (tính ổn định số với $\tau$ nhỏ) | 4, công thức (1) |
| 3 | `kmeans_assign` | 5.1, công thức (3) |
| 4 | `kmeans_update` (cụm rỗng: lấy tâm cụm đông nhất + `eps`, như DeepCluster) | 5.1, 5.2 |
| 5 | `uniform_sampling_weights` | 5.2 DeepCluster |
| 6 | `cluster_accuracy` | 6. Đánh giá |
| 7 | `im_loss` | 8, công thức (4) |

Các hàm `rotate90`, `cosine`, `kmeans_objective`, `entropy` đã viết sẵn.

## Chạy test

```bash
cd project
python -m unittest discover -s tests -v                       # kiểm tra bài của bạn
UNSUP_IMPL=solution python -m unittest discover -s tests -v   # kiểm tra lời giải mẫu
```

Hoặc mở tab **Project** trên trang bài học để chạy ngay trong trình duyệt.

## Gợi ý

- `info_nce`: tính các logit $s/\tau$, trừ đi giá trị lớn nhất trước khi lấy `exp` (log-sum-exp) để không tràn số khi $\tau=0.001$.
- `cluster_accuracy`: với $k$ nhỏ có thể thử mọi hoán vị (`itertools.permutations`); với $k$ lớn dùng thuật toán Hungarian (`scipy.optimize.linear_sum_assignment`).
- `im_loss`: kết quả có thể âm; tốt nhất là $-\ln k$ khi mọi dự đoán tự tin và chia đều các lớp.
