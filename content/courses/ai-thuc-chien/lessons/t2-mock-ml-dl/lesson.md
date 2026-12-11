<a id="cau-truc"></a>
## 1. Cấu trúc đề

Đề thi thử **tự soạn**, trọng tâm **học máy cổ điển và deep learning** (bài C0, C1b, cùng phần mô hình sinh và chỉ mục vector của C2, C3). Cấu trúc do khoá học đặt ra, **không phải cấu trúc chính thức** của kỳ thi. Mọi con số đã được tính lại bằng code.

| Phần | Nội dung | Số câu | Thời gian gợi ý |
|---|---|---|---|
| Trắc nghiệm M | Học máy cổ điển | 10 | 12 phút |
| Trắc nghiệm D | Deep learning, thị giác | 16 | 18 phút |
| Trắc nghiệm G | Mô hình sinh, truy xuất | 4 | 5 phút |
| Tự luận | 2 tình huống + 1 bài viết code | 3 | 35 phút |
| Kiểm tra lại | | | 5 phút |

Tổng **75 phút**. Mẹo làm bài như đề 01 (bài T1): làm câu chắc trước, viết phép tính ra nháp, kiểm tra bậc độ lớn.

<a id="trac-nghiem"></a>
## 2. Phần trắc nghiệm (30 câu)

Làm ở tab **Quiz**. Nhãn **[M…]**, **[D…]**, **[G…]** cho biết phần. Điểm: dễ 1, trung bình 2, khó 3; tổng **53 điểm**.

Giáo viên muốn dùng làm bài kiểm tra có giới hạn thời gian: nhập file [de-thi-thu-02.json](../content/courses/ai-thuc-chien/exams/de-thi-thu-02.json) (trong repo: `content/courses/ai-thuc-chien/exams/`) bằng nút **📂 Chọn file đề (.json)** ở trang soạn bài kiểm tra, các bước như bài T1. Phần xem trước sẽ hiện "30 câu · tổng 53 điểm".

<a id="tu-luan"></a>
## 3. Phần tự luận (35 phút)

### Câu 1 (10 điểm). Dự đoán khách hàng rời bỏ

> Nhà mạng có 2 triệu thuê bao trả sau, mỗi tháng khoảng 3% rời đi. Bộ phận chăm sóc khách hàng chỉ gọi được **20.000** khách mỗi tháng. Hãy thiết kế giải pháp dự đoán khách rời bỏ: nhãn, đặc trưng, mô hình, chỉ số đánh giá và cách đo giá trị kinh doanh. Giả sử trong 20.000 khách được gọi có 25% thật sự sắp rời đi, cuộc gọi giữ chân được 30% trong số đó, mỗi khách mang lại 200.000 đồng/tháng, giữ được thì tính 12 tháng, mỗi cuộc gọi kèm ưu đãi tốn 30.000 đồng. Ước tính lợi ích ròng mỗi tháng.

<details>
<summary>Đáp án mẫu và rubric</summary>

**Ý chính:**

- **Nhãn và thời gian:** tại ngày cắt $T$, dùng dữ liệu **trước** $T$ để dự đoán khách có rời đi trong 30 ngày **sau** $T$ hay không. Không dùng thông tin sau $T$ (ví dụ "đã gửi yêu cầu huỷ"): rò rỉ (bài C1). Chia train/test **theo thời gian**.
- **Đặc trưng:** thời gian sử dụng, xu hướng dùng data và cuộc gọi (giảm dần), số lần khiếu nại, lỗi mạng ở khu vực, hết hạn hợp đồng, giá gói. Học mọi tham số tiền xử lý trên train (bài C0).
- **Mô hình:** baseline logistic regression, sau đó gradient boosting; dữ liệu bảng nên boosting thường tốt nhất. Mất cân bằng 3%: dùng trọng số lớp hoặc chỉ cần xếp hạng tốt.
- **Chỉ số:** accuracy vô nghĩa (đoán "không rời" đạt 97%). Dùng PR-AUC và quan trọng nhất là **precision@20.000** vì ngân sách chỉ gọi được 20.000 khách. Giải thích lý do cho nhân viên gọi (SHAP, bài C4).
- **Giá trị kinh doanh:**
  - Khách đúng là sắp rời: $20.000 \times 25\% = 5.000$. Giữ được $5.000 \times 30\% = 1.500$.
  - Doanh thu giữ lại: $1.500 \times 200.000 \times 12 = 3{,}6$ tỉ đồng.
  - Chi phí: $20.000 \times 30.000 = 600$ triệu. Lợi ích ròng khoảng **3 tỉ đồng** mỗi tháng (ước tính, giả định 12 tháng giữ chân).
- **Kiểm chứng:** A/B test: nhóm được gọi theo mô hình so với nhóm đối chứng (không gọi hoặc gọi ngẫu nhiên), vì có những khách tự ở lại dù không gọi. Giám sát drift theo tháng (bài C4).

| Tiêu chí | Điểm |
|---|---|
| Định nghĩa nhãn theo thời gian, nêu rủi ro rò rỉ, chia theo thời gian | 2 |
| Đặc trưng và mô hình hợp lý, có baseline | 2 |
| Chỉ số đúng (không dùng accuracy; precision@ngân sách, PR-AUC) | 2 |
| Tính đúng lợi ích ròng | 2 |
| Kiểm chứng bằng nhóm đối chứng / A/B, giám sát | 2 |

</details>

### Câu 2 (10 điểm). Phát hiện lỗi sản phẩm trên dây chuyền

> Nhà máy muốn camera phát hiện sản phẩm lỗi (vết nứt, trầy xước) trên dây chuyền chạy 1 sản phẩm/giây. Hiện có 2.000 ảnh sản phẩm tốt và 60 ảnh sản phẩm lỗi. Mô hình phải chạy trên máy tính nhỏ đặt cạnh dây chuyền. Hãy đề xuất cách tiếp cận, cách đánh giá và triển khai. Nếu mô hình báo nhầm 1% sản phẩm tốt là lỗi, mỗi giờ có bao nhiêu báo động giả?

<details>
<summary>Đáp án mẫu và rubric</summary>

**Ý chính:**

- **Chọn bài toán:** cần biết vị trí lỗi để công nhân kiểm tra thì dùng phát hiện vật thể hoặc phân đoạn; chỉ cần loại sản phẩm thì phân loại là đủ.
- **Ít ảnh lỗi:**
  - **Transfer learning** từ mô hình huấn luyện sẵn (ResNet, EfficientNet; MobileNet nếu cần nhẹ), tăng cường dữ liệu phù hợp (xoay, lật, đổi sáng; không làm mất dấu lỗi).
  - Hoặc **phát hiện bất thường**: học chỉ từ ảnh tốt, ảnh nào khác biệt nhiều thì báo.
  - Thu thập thêm ảnh lỗi khi vận hành.
- **Đánh giá:**
  - **Recall trên ảnh lỗi** (không bỏ sót) và **tỉ lệ báo động giả**; chọn ngưỡng theo chi phí lỗi (bài C1).
  - Với 60 ảnh lỗi, cần kiểm định chéo và khoảng tin cậy; chia dữ liệu theo **lô sản xuất** để tránh ảnh gần giống nhau nằm ở cả train và test.
  - Nếu phân đoạn thì dùng IoU/Dice.
- **Báo động giả:** mỗi giờ 3.600 sản phẩm, gần như tất cả là tốt: $3.600 \times 1\% =$ **36 báo động giả mỗi giờ**, đủ để công nhân bỏ qua cảnh báo. Cần tỉ lệ báo nhầm thấp hơn nhiều, hoặc đưa ca nghi ngờ cho người xem lại.
- **Triển khai:**
  - Ngân sách độ trễ dưới 1 giây mỗi sản phẩm; lượng tử hoá, mô hình nhẹ.
  - Chạy shadow trước (bài C4).
  - Giám sát drift do ánh sáng, camera, sản phẩm mới; người kiểm tra mẫu định kỳ.

| Tiêu chí | Điểm |
|---|---|
| Chọn đúng dạng bài toán và lý do | 1 |
| Xử lý ít dữ liệu lỗi (transfer learning, tăng cường, bất thường) | 3 |
| Chỉ số và cách chia dữ liệu tránh rò rỉ | 2 |
| Tính đúng 36 báo động giả/giờ và nêu hệ quả | 2 |
| Triển khai thiết bị biên và giám sát | 2 |

</details>

### Câu 3 (10 điểm). Viết IoU và NMS

> Viết hai hàm Python thuần: `iou(a, b)` cho hai hộp `(x1, y1, x2, y2)` và `nms(boxes, scores, threshold)` trả về chỉ số các hộp được giữ (theo điểm giảm dần). Ví dụ: hộp `(0, 0, 10, 10)` và `(5, 0, 15, 10)` có IoU bằng 1/3.

<details>
<summary>Đáp án mẫu và rubric</summary>

```python
def iou(a, b):
    ix = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    union = area_a + area_b - inter
    return inter / union if union > 0 else 0.0


def nms(boxes, scores, threshold):
    order = sorted(range(len(boxes)), key=lambda i: -scores[i])
    keep = []
    for i in order:
        if all(iou(boxes[i], boxes[j]) <= threshold for j in keep):
            keep.append(i)
    return keep
```

Kiểm tra: hai hộp không giao nhau cho IoU 0 nhờ `max(0, ...)`; hai hộp trùng khít cho 1. Độ phức tạp của NMS là $O(n^2)$ trong trường hợp xấu.

| Tiêu chí | Điểm |
|---|---|
| Tính phần giao đúng, có `max(0, ...)` cho trường hợp không giao | 3 |
| Hợp = tổng diện tích − giao; xử lý chia cho 0 | 2 |
| NMS sắp theo điểm, so với các hộp **đã giữ** | 4 |
| Nêu test case hoặc độ phức tạp | 1 |

Bài C1b có project để luyện các hàm này với test tự chấm.

</details>

<a id="sau-khi-lam"></a>
## 4. Sau khi làm xong

| Kết quả phần | Nên làm |
|---|---|
| M dưới 60% | Ôn C0; làm project C0 (entropy, Gini, kNN, Naive Bayes, K-means) |
| D dưới 60% | Ôn C1b, nhất là mục 4 (công thức tích chập), 6 (ResNet), 9 (attention), 11 (IoU, Dice); làm project C1b |
| G dưới 60% | Ôn mục 10 của C2 và phần chỉ mục vector của C3 |
| Tự luận dưới 18/30 | Luyện khung 4 bước của bài T1; luôn có nhãn theo thời gian, chỉ số đúng, con số kinh doanh |
