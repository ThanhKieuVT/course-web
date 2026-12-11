<a id="boi-canh"></a>
## 1. Bài này ôn gì

Phần **D (Logic, đạo đức & hành vi)** có một mảng là **tư duy logic và phản biện**. Câu hỏi thường ngắn nhưng dễ sai vì đọc vội:

- Cho "Nếu P thì Q" và một dữ kiện, hỏi kết luận nào **chắc chắn** đúng.
- Phủ định một câu có "mọi", "có ít nhất một", "và", "hoặc".
- Cần kiểm tra những bản ghi nào để biết một quy tắc có bị vi phạm không.
- Bài lời khai: "chỉ một người nói thật".
- Nhận ra ngụy biện hoặc lỗi suy luận từ số liệu: tương quan và nhân quả, người sống sót, nghịch lý Simpson.

Bài **D2** sẽ nói về dữ liệu cá nhân, pháp luật và đạo đức AI.

> **🧭 Thói quen quan trọng nhất:** gạch chân các từ **"chắc chắn"**, **"có thể"**, **"chỉ khi"**, **"ít nhất"**, **"không phải mọi"**. Một chữ khác là đáp án khác.

<a id="keo-theo"></a>
## 2. Mệnh đề kéo theo "Nếu P thì Q"

$P \Rightarrow Q$ chỉ **sai** trong đúng một trường hợp: $P$ đúng mà $Q$ sai.

| $P$ | $Q$ | $P \Rightarrow Q$ |
|---|---|---|
| Đúng | Đúng | Đúng |
| Đúng | Sai | **Sai** |
| Sai | Đúng | Đúng |
| Sai | Sai | Đúng |

$P \Rightarrow Q$ tương đương với $\neg P \lor Q$, và tương đương với **phản đảo** $\neg Q \Rightarrow \neg P$.

Ví dụ quy tắc: *"Nếu mô hình được triển khai thì mô hình đã qua bước đánh giá."*

| Biết thêm | Kết luận | Đúng hay sai |
|---|---|---|
| Mô hình X được triển khai | X đã qua đánh giá | **Chắc chắn đúng** (modus ponens) |
| Mô hình Y chưa qua đánh giá | Y không được triển khai | **Chắc chắn đúng** (phản đảo, modus tollens) |
| Mô hình Z đã qua đánh giá | Z được triển khai | **Không suy ra được**: lỗi *khẳng định hậu kiện*. Qua đánh giá rồi vẫn có thể không triển khai |
| Mô hình W không được triển khai | W chưa qua đánh giá | **Không suy ra được**: lỗi *phủ định tiền kiện* |

### Cách nói khác của "Nếu P thì Q"

| Câu | Viết lại |
|---|---|
| "P chỉ khi Q" | $P \Rightarrow Q$ |
| "Q là điều kiện **cần** cho P" | $P \Rightarrow Q$ |
| "P là điều kiện **đủ** cho Q" | $P \Rightarrow Q$ |
| "Không P trừ khi Q" | $P \Rightarrow Q$ |
| "P khi và chỉ khi Q" | $P \Rightarrow Q$ **và** $Q \Rightarrow P$ |

Ví dụ: *"Bạn chỉ được truy cập dữ liệu khách hàng khi đã ký cam kết bảo mật"* nghĩa là **truy cập ⇒ đã ký**. Đã ký thì *chưa chắc* đã được truy cập (ký là điều kiện cần, chưa phải điều kiện đủ).

<a id="phu-dinh"></a>
## 3. Phủ định: lượng từ và De Morgan

| Câu gốc | Phủ định đúng | Phủ định **sai** hay gặp |
|---|---|---|
| Mọi mô hình đều đạt chuẩn | **Có ít nhất một** mô hình không đạt chuẩn | "Mọi mô hình đều không đạt" |
| Có một lỗi nghiêm trọng | **Không có** lỗi nghiêm trọng nào | "Có một lỗi không nghiêm trọng" |
| A **và** B | **không A hoặc không B** | "không A và không B" |
| A **hoặc** B | **không A và không B** | "không A hoặc không B" |
| Nếu P thì Q | **P và không Q** | "Nếu P thì không Q", "Nếu không P thì không Q" |

Hai luật De Morgan:

$$\neg(A \land B) \equiv \neg A \lor \neg B \qquad \neg(A \lor B) \equiv \neg A \land \neg B \tag{1}$$

Trong code: `not (a and b)` tương đương `(not a) or (not b)`. Điều kiện "**không** phải (khách VIP **hoặc** đơn trên 1 triệu)" nghĩa là khách thường **và** đơn từ 1 triệu trở xuống.

<a id="wason"></a>
## 4. Kiểm tra quy tắc: bài 4 thẻ

Quy tắc của công ty: ***"Nếu giao dịch trên 50 triệu thì phải có quản lý duyệt."*** Bốn hồ sơ, mỗi hồ sơ chỉ lộ một mặt:

| Hồ sơ 1 | Hồ sơ 2 | Hồ sơ 3 | Hồ sơ 4 |
|---|---|---|---|
| **70 triệu** | 20 triệu | Có duyệt | **Không có duyệt** |

Phải lật **hồ sơ 1 và hồ sơ 4**.

- Hồ sơ 1 (P đúng): cần xem có duyệt không. Không có thì vi phạm.
- Hồ sơ 4 (Q sai): cần xem số tiền. Trên 50 triệu thì vi phạm.
- Hồ sơ 2 (P sai): quy tắc không nói gì về giao dịch nhỏ, nên không thể vi phạm.
- Hồ sơ 3 (Q đúng): có duyệt rồi thì số tiền bao nhiêu cũng không vi phạm. Lật hồ sơ này là lỗi phổ biến nhất (khẳng định hậu kiện).

> **🔑 Quy tắc chung:** để kiểm tra $P \Rightarrow Q$, chỉ cần tìm những trường hợp **có thể là "P đúng, Q sai"**: tức các thẻ lộ **P** và các thẻ lộ **không Q**.

Ứng dụng trong kiểm thử phần mềm: muốn kiểm tra "mọi request có token hết hạn đều bị từ chối", hãy lấy các request token hết hạn xem có bị từ chối không, **và** các request được chấp nhận xem token có còn hạn không.

<a id="suy-luan"></a>
## 5. Bài lời khai và đếm trường hợp

**Phương pháp:** thử **từng giả thiết** (ví dụ "người làm là X"), xét đúng/sai từng câu nói, rồi đếm xem giả thiết nào khớp điều kiện đề bài. Đừng cố suy luận một mạch trong đầu.

**Ví dụ 1.** Một trong ba bạn đã đẩy code lỗi lên production. An nói: "Bình làm." Bình nói: "Không phải tôi." Chi nói: "Không phải tôi." Biết **đúng một người nói thật**. Ai đẩy code lỗi?

| Giả sử người làm là | An ("Bình làm") | Bình ("Không phải tôi") | Chi ("Không phải tôi") | Số câu đúng |
|---|---|---|---|---|
| An | Sai | Đúng | Đúng | 2 |
| Bình | Đúng | Sai | Đúng | 2 |
| **Chi** | Sai | Đúng | Sai | **1** ✓ |

Đáp án: **Chi**.

**Ví dụ 2.** Bốn người A, B, C, D, đúng **một người nói dối**. A: "B làm." B: "D làm." C: "Không phải tôi." D: "B nói dối." Thử lần lượt: nếu B làm thì chỉ B nói dối (A đúng, C đúng, D đúng vì B quả thật nói dối). Các giả thiết khác cho 2 hoặc 3 người nói dối. Đáp án: **B**.

### Đếm bằng bao hàm – loại trừ

Trong 100 người dùng, 60 người dùng app, 45 người dùng web, 25 người dùng cả hai.

$$\lvert A \cup W \rvert = \lvert A \rvert + \lvert W \rvert - \lvert A \cap W \rvert = 60 + 45 - 25 = 80 \tag{2}$$

Vậy 80 người dùng ít nhất một kênh, 20 người không dùng kênh nào. Lỗi hay gặp: cộng $60 + 45 = 105$ rồi kết luận "mọi người đều dùng".

<a id="nguy-bien"></a>
## 6. Ngụy biện trong tranh luận

| Ngụy biện | Dấu hiệu | Ví dụ trong nhóm làm AI |
|---|---|---|
| **Công kích cá nhân** (ad hominem) | Bác ý kiến bằng cách nói về người nói | "Bạn ấy mới ra trường, đề xuất đổi mô hình chắc không đáng nghe." |
| **Người rơm** (straw man) | Bóp méo ý của người khác rồi bác bản bóp méo | "Bạn muốn thêm kiểm thử, tức là muốn dự án chậm vô thời hạn." |
| **Lưỡng phân giả** (false dilemma) | Chỉ đưa ra hai lựa chọn trong khi còn nhiều | "Hoặc dùng mô hình lớn nhất, hoặc chấp nhận sản phẩm kém." |
| **Dốc trượt** (slippery slope) | Một bước nhỏ chắc chắn dẫn tới thảm hoạ, không có bằng chứng | "Cho chatbot trả lời về chính sách đổi trả thì rồi nó sẽ tự quyết hoàn tiền cho mọi người." |
| **Dựa vào số đông / uy tín** | "Ai cũng làm", "người nổi tiếng nói vậy" | "Công ty lớn nào cũng dùng RAG, nên bài toán của mình cũng phải dùng RAG." |
| **Sau đó nên do đó** (post hoc) | B xảy ra sau A nên A gây ra B | "Tuần này đổi màu nút, doanh thu tăng, vậy màu mới làm tăng doanh thu." |
| **Khái quát vội** | Kết luận chung từ vài trường hợp | "Thử 5 câu thấy mô hình trả lời đúng, vậy độ chính xác gần 100%." |
| **Lập luận vòng tròn** | Kết luận nằm sẵn trong tiền đề | "Mô hình này đáng tin vì kết quả của nó đáng tin cậy." |

<a id="thong-ke-sai"></a>
## 7. Suy luận sai từ số liệu

### 7.1. Tương quan không phải nhân quả

Hai đại lượng cùng tăng có thể do:

1. **Biến gây nhiễu** (confounder) tác động lên cả hai. Ví dụ: người dùng tính năng gợi ý mua nhiều hơn, nhưng có thể vì người hay mua sắm thì cũng hay bấm vào gợi ý.
2. **Quan hệ ngược chiều:** B gây ra A chứ không phải A gây ra B.
3. **Ngẫu nhiên:** thử đủ nhiều cặp biến thì thế nào cũng có cặp tương quan cao.

Cách kiểm chứng quan hệ nhân quả: **thí nghiệm ngẫu nhiên (A/B test)**. Chia người dùng ngẫu nhiên nên hai nhóm giống nhau về mọi thứ khác, chỉ khác ở điều mình thay đổi (xem bài A3).

### 7.2. Thiên lệch người sống sót và thiên lệch chọn mẫu

- **Người sống sót:** chỉ nhìn các startup AI thành công rồi kết luận "bỏ học để khởi nghiệp là con đường thành công", bỏ qua số đông đã thất bại và không ai kể.
- **Chọn mẫu:** khảo sát mức hài lòng chỉ qua những người *tự nguyện* điền form phản hồi; người rất hài lòng hoặc rất bực thường điền nhiều hơn.
- Trong ML: dữ liệu huấn luyện mô hình duyệt tín dụng chỉ có **những người từng được duyệt** (mới biết họ trả nợ hay không), nên mô hình không học được gì về những người từng bị từ chối.

### 7.3. Nghịch lý Simpson

Hai phiên bản chatbot được đo tỉ lệ trả lời đúng:

| Loại câu hỏi | Chatbot A | Chatbot B |
|---|---|---|
| Câu dễ | 95/100 = **95%** | 285/320 = 89,1% |
| Câu khó | 120/300 = **40%** | 30/80 = 37,5% |
| **Gộp lại** | 215/400 = 53,75% | 315/400 = **78,75%** |

A tốt hơn ở **cả hai** loại câu, nhưng gộp lại thì B có vẻ tốt hơn hẳn. Lý do: A được giao chủ yếu câu khó (300/400), B chủ yếu câu dễ (320/400). Loại câu hỏi là biến gây nhiễu.

> **🔑 Bài học:** khi các nhóm có cơ cấu khác nhau, hãy so sánh **trong từng nhóm** (phân tầng), hoặc bảo đảm cơ cấu như nhau bằng cách chia ngẫu nhiên.

### 7.4. Vài hiện tượng khác

- **Hồi quy về giá trị trung bình:** nhóm có kết quả tệ nhất tuần này thường khá hơn vào tuần sau dù không làm gì, vì một phần kết quả tệ là do may rủi. Cẩn thận khi kết luận "đã can thiệp nên cải thiện".
- **Định luật Goodhart:** khi một chỉ số trở thành mục tiêu, nó không còn là chỉ số tốt. Ví dụ thưởng cho tổng đài viên theo số cuộc gọi xử lý mỗi giờ thì họ cúp máy sớm.
- **Bỏ qua tỉ lệ nền:** xem bài C1 (mục 6) và A3.

<a id="phan-bien"></a>
## 8. Đọc một lập luận như người phản biện

Tách một lập luận thành ba phần:

1. **Kết luận:** người viết muốn mình tin điều gì?
2. **Bằng chứng:** dữ kiện, số liệu nào được đưa ra?
3. **Giả định ngầm:** điều gì phải đúng thì bằng chứng mới dẫn tới kết luận, nhưng không được nói ra?

Ví dụ: *"Sau khi thêm chatbot, số cuộc gọi tới tổng đài giảm 30%. Vậy chatbot đã giải quyết được 30% nhu cầu của khách."*

- Giả định ngầm: khách không gọi nữa là vì đã được giải quyết, chứ không phải vì bỏ cuộc; và không có yếu tố nào khác (mùa vụ, đổi số tổng đài) làm giảm cuộc gọi.
- Bằng chứng **làm yếu** lập luận: tỉ lệ khách hàng rời bỏ tăng cùng thời gian; tháng đó vốn là mùa thấp điểm.
- Bằng chứng **củng cố**: khảo sát cuối mỗi cuộc chat cho thấy phần lớn khách xác nhận đã được giải quyết; nhóm khách không được dùng chatbot (chia ngẫu nhiên) không giảm cuộc gọi.

<a id="tong-ket"></a>
## 9. Tổng kết

| Dạng câu | Cách làm |
|---|---|
| Nếu P thì Q | Chỉ suy ra được: P ⇒ Q và không Q ⇒ không P |
| "Chỉ khi", "điều kiện cần" | Viết lại thành dạng P ⇒ Q trước khi suy luận |
| Phủ định "mọi" | "Có ít nhất một… không" |
| De Morgan | Phủ định đổi **và** thành **hoặc** và ngược lại |
| 4 thẻ | Lật thẻ lộ P và thẻ lộ không Q |
| Lời khai | Thử từng giả thiết, lập bảng, đếm câu đúng |
| Đếm | $\lvert A \cup B \rvert = \lvert A \rvert + \lvert B \rvert - \lvert A \cap B \rvert$ |
| Số liệu | Tìm biến gây nhiễu, cách chọn mẫu, cơ cấu nhóm |
