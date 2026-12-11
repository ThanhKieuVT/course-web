# Project C1b — Các phép tính deep learning

**Mục tiêu:** tự viết những phép tính đề hay bắt làm tay: kích thước đầu ra và số tham số của tích chập, so sánh tích chập thường với depthwise separable (MobileNet) và khối bottleneck (ResNet), vùng nhìn, scaled dot-product attention, IoU, NMS và Dice.

**Thời lượng gợi ý:** 60 phút · **Yêu cầu:** Python 3.10+, không cần thư viện nào.

```
project/
├── starter/dlcalc.py    ← BẠN LÀM Ở ĐÂY (8 TODO)
├── tests/test_dlcalc.py ← 16 test, giá trị lấy từ ví dụ trong bài học
└── solution/dlcalc.py   ← lời giải tham khảo
```

## Các TODO

| TODO | Hàm | Trong bài học |
|---|---|---|
| 1 | `conv_output_size` | mục 4 |
| 2–3 | `conv_params`, `depthwise_separable_params` | mục 4, 5, 6 (bottleneck) |
| 4 | `receptive_field` | mục 4 |
| 5 | `attention` (dùng `softmax` có sẵn) | mục 9 |
| 6–8 | `iou`, `nms`, `dice` | mục 11 |

## Cách làm

- **Trên web:** bấm **Mở trình chạy code**, sửa code rồi bấm **▶ Chạy test**. Code tự lưu trên máy bạn.
- **Trên máy:**
  ```bash
  cd content/courses/ai-thuc-chien/lessons/c1b-deep-learning/project
  python -m unittest discover -s tests -v                         # chấm bài của bạn
  DLCALC_IMPL=solution python -m unittest discover -s tests -v    # kiểm tra lời giải mẫu
  ```

## Luyện tính tay

Không chạy code, hãy tính: ảnh 64×64 qua tích chập 5×5, stride 2, padding 2; số tham số của tích chập 3×3 từ 32 lên 64 kênh có bias; IoU của hộp (0, 0)–(2, 2) và (1, 1)–(3, 3). Rồi chạy hàm của bạn để kiểm tra. (Đáp án: 32; 18.496; 1/7.)
