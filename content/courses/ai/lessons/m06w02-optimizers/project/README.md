# Project M06W02 — Optimizer Lab: tự viết optimizer từ đầu

**Mục tiêu:** tự viết GD, Momentum, Nesterov, AdaGrad, RMSProp, Adam và AdamW bằng NumPy (không dùng `torch.optim`). Kiểm chứng từng thuật toán bằng chính các ví dụ tính tay trong bài học, rồi dùng chúng để huấn luyện một mạng nơ-ron nhỏ.

**Thời lượng gợi ý:** 4–6 giờ · **Yêu cầu:** Python 3.10+, `numpy`; `matplotlib` không bắt buộc (chỉ dùng để vẽ hình).

```
project/
├── starter/optimizers.py   ← BẠN LÀM Ở ĐÂY (7 chỗ TODO)
├── tests/test_optimizers.py← test tự chấm, giá trị lấy từ ví dụ trong bài học
├── experiments.py          ← thí nghiệm Phần 2–4
└── solution/               ← lời giải tham khảo (giảng viên có thể gỡ trước khi phát đề)
```

## Phần 1 — Cài đặt optimizer (40 điểm)

Hoàn thành `starter/optimizers.py`. Mọi optimizer dùng chung giao diện `w_new = opt.step(w, grad_fn)`.

| TODO | Thuật toán | Công thức trong bài học |
|---|---|---|
| 1 | `GD` | (5) |
| 2 | `Momentum` (dạng trung bình trượt) | (14) |
| 3 | `HeavyBall` (dạng PyTorch, `lr` $=\alpha(1-\beta)$) | ghi chú PyTorch ngay dưới (14) |
| 4 | `Nesterov` (dạng PyTorch, `lr` $=\alpha(1-\beta)$) | (15) |
| 5 | `AdaGrad` | (16) |
| 6 | `RMSProp` | (17) |
| 7 | `Adam`, gồm các tùy chọn `l2`, `weight_decay`, `bias_correction` | (18), (19), (22), (23) |

Trong code, tham số `mu` (HeavyBall, Nesterov) và `gamma` (RMSProp) chính là $\beta$ trong bài; đặt tên như vậy để khớp thói quen của PyTorch.

Kiểm tra bài làm:

```bash
cd content/courses/ai/lessons/m06w02-optimizers/project
python -m unittest discover -s tests -v
```

Bộ test có 19 test, mỗi test bám vào một con số trong bài. Ví dụ:

- GD trên $(w-3)^2$ cho $w_3 = 3.25$.
- Bước đầu của AdaGrad là $(-4.7, -1.7)$.
- Momentum và Nesterov sau 2 bước có $w_2 = 1.12$ và $-0.32$.
- Bước đầu của Adam dịch đúng $\alpha$.
- Adam + L2 trùng với Adam trên hàm (6).
- Bước đầu của AdamW là $(-4.7, -1.76)$.

> **⚠️ Lưu ý:** Không được sửa file test để test chạy qua.

## Phần 2 — Quan sát quỹ đạo (20 điểm)

Chạy `python experiments.py`, rồi mở `outputs/part2_f5.png` và `outputs/part2_saddle.png`. Trả lời ngắn trong `REPORT.md`:

1. Vì sao GD với $\alpha = 0.4$ zigzag theo $w_2$ nhưng tiến rất chậm theo $w_1$? Hãy liên hệ với condition number $\kappa = 20$.
2. Sau 30 bước, AdaGrad dừng ở khoảng $w_1 \approx -2.5$, còn RMSProp gần như về 0. Giải thích bằng learning rate hiệu dụng.
3. Đổi điểm xuất phát của thí nghiệm saddle thành **đúng** $(0, 1)$. GD còn thoát khỏi điểm yên ngựa không? Vì sao? Sau đó thử thêm nhiễu nhỏ vào gradient, giống SGD.

## Phần 3 — Huấn luyện MLP bằng optimizer của bạn (25 điểm)

`experiments.py` huấn luyện một MLP 2→16→1 trên tập **two-moons tổng hợp** (400 điểm, seed cố định). Mỗi bước dùng mini-batch 32 mẫu, và gradient được viết tay bằng backprop. Mọi optimizer dùng chung khởi tạo và thứ tự batch.

1. Ghi lại `final_loss` và `val_accuracy` của từng optimizer từ `outputs/results.csv`.
2. Thử ít nhất **3 learning rate** cho mỗi optimizer. Báo cáo **tất cả** các lần chạy, kể cả lần phân kỳ, chứ không chỉ lần tốt nhất.
3. Kết luận nào rút ra được, và kết luận nào **không** rút ra được từ một tập dữ liệu 2D tổng hợp?

## Phần 4 — Adam + L2 hay AdamW? (15 điểm)

Thí nghiệm tái hiện Hình 12 (bên phải) trong bài học:

- Tham số khởi tạo bằng 1 và chỉ nhận gradient là nhiễu trung bình 0, với độ lớn 0.01, 1 hoặc 10.
- Thiết lập: 500 lần chạy, 3000 bước, $\alpha = 0.01$, $\lambda' = \lambda = 0.1$.

Câu hỏi:

1. Với Adam + L2, vì sao tham số có gradient độ lớn 10 gần như không bị co?
2. Với AdamW, trung bình $w_t$ có bám theo $(1-\alpha\lambda)^t = 0.999^t$ không?
3. Trong PyTorch, `torch.optim.Adam(weight_decay=...)` tương ứng với trường hợp nào?

## Thang chấm

| Hạng mục | Điểm | Tiêu chí |
|---|---|---|
| Phần 1 | 40 | Mỗi nhóm test đạt thì được điểm tương ứng; code rõ ràng, không dùng `torch.optim` |
| Phần 2 | 20 | Giải thích đúng cơ chế (độ cong, learning rate hiệu dụng, gradient bằng 0 tại điểm yên ngựa) |
| Phần 3 | 25 | Bảng kết quả đầy đủ, bao gồm cả lần chạy thất bại; nhận xét có giới hạn rõ ràng |
| Phần 4 | 15 | Giải thích bằng công thức (22) và (23) |

## Mở rộng (không bắt buộc)

- Thêm **learning rate scheduler** (step decay, exponential decay) như Mục 3.2 của bài học, rồi so sánh với AdaGrad.
- Chạy lại Phần 3 bằng PyTorch với `torch.optim.Adam` và `torch.optim.AdamW`, rồi so với bản tự viết.
- Cài **backtracking line search** (Mục II.3) cho GD.
