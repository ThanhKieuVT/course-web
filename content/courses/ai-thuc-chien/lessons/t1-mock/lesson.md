<a id="cau-truc"></a>
## 1. Cấu trúc đề và cách chia thời gian

Đây là **đề thi thử tự soạn** để luyện tập. Cấu trúc dưới đây do khoá học đặt ra dựa trên các chủ đề ôn tập, **không phải cấu trúc chính thức** của kỳ thi. Mọi câu hỏi được soạn mới, mọi con số đã được tính lại bằng code.

| Phần | Nội dung | Số câu | Thời gian gợi ý |
|---|---|---|---|
| Trắc nghiệm A | Toán & định lượng | 10 | 12 phút |
| Trắc nghiệm B | Lập trình & dữ liệu | 10 | 12 phút |
| Trắc nghiệm C | Kiến thức AI & vận hành | 10 | 12 phút |
| Trắc nghiệm D | Logic, đạo đức, pháp luật | 10 | 9 phút |
| Tự luận | 3 tình huống + 1 bài viết code | 4 | 40 phút |
| Kiểm tra lại | | | 5 phút |

**Cách làm bài:**

- Đọc lướt cả đề trước (1 phút). Làm câu chắc chắn trước, **đánh dấu** câu khó để quay lại.
- Câu tính toán: viết phép tính ra giấy nháp, kiểm tra đơn vị và bậc độ lớn (kết quả có hợp lý không?).
- Không dành quá 3 phút cho một câu trắc nghiệm.
- Tự luận: trả lời theo **khung** (mục 3), gạch đầu dòng rõ ràng, có số liệu và đánh đổi. Người chấm tìm ý, không chấm văn hay.

<a id="phan-trac-nghiem"></a>
## 2. Phần trắc nghiệm (40 câu)

Làm ở tab **Quiz** của bài này. Mỗi câu có nhãn phần, ví dụ **[A3]**, **[C8]**. Điểm theo độ khó: dễ 1 điểm, trung bình 2 điểm, khó 3 điểm; tổng **69 điểm**.

Gợi ý luyện như thi thật:

1. Bấm giờ **45 phút** cho 40 câu.
2. Làm hết rồi mới xem giải thích.
3. Câu sai: mở lại bài tương ứng (A1–A3, B1–B2, C0–C4, D1–D2) theo nhãn phần, đọc lại mục liên quan.

### Dùng làm bài kiểm tra có giới hạn thời gian (cho giáo viên)

Phần trắc nghiệm có sẵn ở dạng file để nhập vào trang **Soạn bài kiểm tra**: [de-thi-thu-01.json](../content/courses/ai-thuc-chien/exams/de-thi-thu-01.json) (trong repo: `content/courses/ai-thuc-chien/exams/`) (40 câu, đã có điểm từng câu).

1. Đăng nhập với vai trò **Giáo viên** hoặc **Quản trị**, mở trang *Bài kiểm tra* → **Tạo bài mới**.
2. Đặt tên, thời gian mở và đóng, thời lượng (ví dụ 45 phút), số lần làm.
3. Bấm **📂 Chọn file đề (.json)** và chọn file trên. Phần *Xem trước* hiện "40 câu · tổng 69 điểm".
4. Lưu, kiểm tra lại, rồi bật **Mở cho học viên**.

Lưu ý: khi đã có học viên làm bài thì không sửa câu hỏi được nữa; muốn đổi đề phải tạo bài mới.

<a id="tu-luan"></a>
## 3. Phần tự luận (40 phút)

Khung trả lời dùng được cho hầu hết câu tình huống:

1. **Làm rõ:** mục tiêu là gì, ai dùng, ràng buộc (dữ liệu, chi phí, pháp lý, độ trễ).
2. **Phương án:** đề xuất cụ thể, nêu vì sao chọn và đánh đổi so với phương án khác.
3. **Đo lường:** chỉ số offline, chỉ số kinh doanh, cách kiểm chứng.
4. **Rủi ro và kiểm soát:** an toàn, quyền riêng tư, công bằng, con người duyệt, kế hoạch quay lại.

Tự làm trước, sau đó mới mở đáp án mẫu và rubric để tự chấm.

### Câu 1 (10 điểm). Chatbot quy trình nội bộ

> Một ngân hàng muốn xây chatbot trả lời câu hỏi của 50.000 nhân viên về quy trình tín dụng nội bộ (khoảng 3.000 văn bản, cập nhật hằng tuần; một số văn bản chỉ dành cho cấp quản lý). Hãy đề xuất giải pháp, cách đánh giá và các rủi ro chính.

<details>
<summary>Đáp án mẫu và rubric</summary>

**Ý chính cần có:**

- **RAG**, không fine-tune: kiến thức riêng, thay đổi hằng tuần, cần trích dẫn nguồn (bài C2).
- Nạp tài liệu: chia đoạn theo cấu trúc (điều, mục), gắn **metadata** (phiên bản, ngày hiệu lực, phòng ban, **quyền truy cập**); index lại khi văn bản đổi, **xoá bản cũ** (bài C3).
- Truy xuất lai (vector + BM25, vì có nhiều mã quy trình, số hiệu), rerank, trả lời **có trích dẫn**, cho phép nói "không tìm thấy".
- **Lọc quyền ở bước truy xuất**, dựa trên quyền của người hỏi; không dựa vào prompt.
- Đánh giá: golden set do chuyên viên tín dụng soạn; Recall@k cho truy xuất; faithfulness và độ đúng cho câu trả lời; chỉ số sử dụng thật (tỉ lệ câu hỏi được giải quyết, số câu chuyển cho chuyên gia).
- Rủi ro: trả lời theo quy trình cũ, bịa, lộ tài liệu cấp quản lý, nhân viên tin tuyệt đối. Kiểm soát: trích dẫn, ngày hiệu lực hiển thị, cache có khoá gồm phiên bản và quyền, log và kênh báo sai.

| Tiêu chí | Điểm |
|---|---|
| Chọn RAG và giải thích vì sao (so với fine-tune) | 2 |
| Pipeline nạp tài liệu: chia đoạn, metadata, cập nhật và xoá bản cũ | 2 |
| Kiểm soát quyền ở bước truy xuất | 2 |
| Cách đánh giá có cả chỉ số kỹ thuật và chỉ số sử dụng | 2 |
| Rủi ro và biện pháp cụ thể | 2 |

</details>

### Câu 2 (10 điểm). AI lọc hồ sơ tuyển dụng

> Công ty dùng mô hình chấm điểm CV để chọn ứng viên vào vòng phỏng vấn. Sau 3 tháng: 40% ứng viên nam qua vòng, chỉ 20% ứng viên nữ qua vòng. Trưởng phòng nhân sự hỏi bạn nên làm gì.

<details>
<summary>Đáp án mẫu và rubric</summary>

**Ý chính cần có:**

- **Định lượng:** tỉ số $20\% / 40\% = 0{,}5$, thấp hơn nhiều so với ngưỡng thực hành 0,8 (quy tắc 4/5). Đây là dấu hiệu cần điều tra, **chưa phải** kết luận phân biệt đối xử: cần xem trình độ, vị trí ứng tuyển của từng nhóm (coi chừng Simpson, bài D1).
- **Tìm nguyên nhân:** dữ liệu huấn luyện là quyết định tuyển dụng trong quá khứ (có thể đã thiên lệch); đặc trưng đại diện gián tiếp cho giới tính (khoảng trống nghỉ thai sản, tên trường, hoạt động ngoại khoá); so sánh TPR giữa hai nhóm trên những người đủ điều kiện (equal opportunity).
- **Ngắn hạn:** không dùng mô hình để **loại** tự động; người xem lại các hồ sơ bị loại ở ngưỡng gần; tạm dùng mô hình chỉ để sắp xếp, không cắt.
- **Dài hạn:** bỏ hoặc kiểm soát đặc trưng đại diện, đánh giá công bằng định kỳ theo nhóm, ghi lại quyết định, cho ứng viên quyền yêu cầu xem xét lại.
- **Pháp lý:** theo Luật Trí tuệ nhân tạo 2025, hệ thống có thể gây thiệt hại đáng kể tới quyền và lợi ích hợp pháp của cá nhân thuộc nhóm **rủi ro cao**, và nhà cung cấp phải tự phân loại trước khi đưa vào sử dụng (Điều 9, 10). Hệ thống lọc hồ sơ ảnh hưởng trực tiếp tới cơ hội việc làm nên cần cân nhắc kỹ mức rủi ro; dù xếp mức nào cũng nên có con người giám sát quyết định loại hồ sơ. Dữ liệu ứng viên là dữ liệu cá nhân, dùng đúng mục đích tuyển dụng và **xoá dữ liệu của ứng viên không trúng tuyển** theo Luật Bảo vệ dữ liệu cá nhân 2025 (trừ khi họ đồng ý cho lưu).

| Tiêu chí | Điểm |
|---|---|
| Tính tỉ số và diễn giải đúng (dấu hiệu, chưa phải kết luận) | 2 |
| Nêu nguyên nhân khả dĩ (dữ liệu lịch sử, đặc trưng đại diện) và cách kiểm tra | 3 |
| Biện pháp ngắn hạn có con người giám sát | 2 |
| Biện pháp dài hạn và giám sát định kỳ | 1 |
| Nêu đúng nghĩa vụ pháp lý liên quan | 2 |

</details>

### Câu 3 (10 điểm). Ước tính chi phí và tải

> Chatbot ở Câu 1: 20% trong 50.000 nhân viên dùng mỗi ngày làm việc, mỗi người hỏi 5 câu. Mỗi câu hỏi tốn 2.000 token đầu vào (gồm ngữ cảnh RAG) và 400 token đầu ra. Giá 0,5 USD / 1 triệu token đầu vào, 1,5 USD / 1 triệu token đầu ra. Mỗi tháng có 22 ngày làm việc. 30% số câu hỏi trong ngày rơi vào 1 giờ cao điểm, mỗi câu trả lời mất trung bình 3 giây.
>
> a) Chi phí LLM mỗi tháng? b) Trong giờ cao điểm, trung bình có bao nhiêu câu hỏi đang được xử lý cùng lúc? c) Hai cách giảm chi phí và đánh đổi của mỗi cách.

<details>
<summary>Đáp án mẫu và rubric</summary>

a) Số câu hỏi mỗi ngày: $50.000 \times 0{,}2 \times 5 = 50.000$. Chi phí mỗi câu: $2000 \times 0{,}5 \cdot 10^{-6} + 400 \times 1{,}5 \cdot 10^{-6} = 0{,}0016$ USD. Mỗi ngày 80 USD, mỗi tháng $80 \times 22 =$ **1.760 USD**.

b) Giờ cao điểm: $0{,}3 \times 50.000 / 3600 \approx 4{,}17$ câu/giây. Định luật Little: $L = 4{,}17 \times 3 \approx$ **12,5** câu hỏi đồng thời. Cần thêm dư cho dao động trong giờ.

c) Ví dụ:

- **Giảm ngữ cảnh** (rerank chặt hơn, ít đoạn hơn): đầu vào chiếm $0{,}001 / 0{,}0016 = 62{,}5\%$ chi phí mỗi câu; đánh đổi là có thể thiếu thông tin.
- **Prompt caching** cho phần chỉ dẫn cố định ở đầu prompt; đánh đổi: phải giữ phần đầu giống hệt.
- **Định tuyến** câu dễ sang mô hình nhỏ hơn; đánh đổi: cần đo chất lượng theo loại câu.
- **Semantic cache** cho câu hỏi chung; đánh đổi: rủi ro trúng sai, phải gắn phiên bản tài liệu và quyền vào khoá.

| Tiêu chí | Điểm |
|---|---|
| a) Đúng số câu hỏi/ngày và chi phí mỗi câu | 2 |
| a) Đúng chi phí tháng | 1 |
| b) Đúng lưu lượng cao điểm và áp dụng Little | 3 |
| c) Hai cách hợp lý, mỗi cách có đánh đổi | 4 |

</details>

### Câu 4 (10 điểm). Viết code không dùng thư viện

> Viết hàm `precision_recall_f1(y_true, y_pred)` nhận hai list nhãn 0/1 cùng độ dài, trả về tuple `(precision, recall, f1)`. Không dùng thư viện. Khi mẫu số bằng 0 thì trả về 0.0. Ví dụ: `y_true = [1, 0, 1, 1, 0, 0]`, `y_pred = [1, 1, 0, 1, 0, 0]` cho kết quả khoảng `(0.667, 0.667, 0.667)`.

<details>
<summary>Đáp án mẫu và rubric</summary>

```python
def precision_recall_f1(y_true, y_pred):
    if len(y_true) != len(y_pred):
        raise ValueError("y_true và y_pred phải cùng độ dài")
    tp = fp = fn = 0
    for t, p in zip(y_true, y_pred):
        if p == 1 and t == 1:
            tp += 1
        elif p == 1 and t == 0:
            fp += 1
        elif p == 0 and t == 1:
            fn += 1
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return precision, recall, f1
```

Kiểm tra: ví dụ trong đề có TP = 2, FP = 1, FN = 1, nên cả ba chỉ số bằng $2/3$. Với `y_true = [0, 0]`, `y_pred = [0, 0]`: mọi mẫu số bằng 0, trả về `(0.0, 0.0, 0.0)`.

| Tiêu chí | Điểm |
|---|---|
| Đếm đúng TP, FP, FN trong một vòng lặp | 4 |
| Công thức precision, recall, F1 đúng | 3 |
| Xử lý chia cho 0 | 2 |
| Kiểm tra độ dài đầu vào hoặc nêu test case | 1 |

</details>

<a id="sau-khi-lam"></a>
## 4. Sau khi làm xong

| Kết quả phần | Nên làm |
|---|---|
| A dưới 60% | Ôn lại A1 (phần trăm, chi phí), A2 (vector, gradient), A3 (Bayes, sai số chuẩn) |
| B dưới 60% | Ôn B1 (tham chiếu, giá trị mặc định), B2 (pandas, SQL NULL và JOIN); làm lại Project của B1, B2 |
| C dưới 60% | Ôn C1 (chỉ số, rò rỉ), C3 (RAG, agent), C4 (triển khai, vận hành); làm thêm đề 02 (bài T2) về ML và deep learning |
| D dưới 60% | Ôn D1 (kéo theo, 4 thẻ), D2 (luật dữ liệu cá nhân, luật AI, công bằng) |
| Tự luận dưới 25/40 | Luyện viết theo khung 4 bước, luôn có số liệu và đánh đổi |
