<a id="boi-canh"></a>
## 1. Bài này ôn gì

Theo chia sẻ của người dự thi các đợt trước, phần tự luận tình huống thường xoay quanh **RAG, agent, LLM và vận hành**. Bài này ôn hai chủ đề đầu:

- **RAG:** các bước của pipeline, vì sao tìm không ra mã lỗi hiếm, khi nào phải index lại, gộp kết quả bằng RRF, rerank.
- **Đánh giá RAG:** tính Recall@k, MRR, nDCG từ một danh sách kết quả; phân biệt lỗi truy xuất và lỗi sinh câu trả lời.
- **Agent:** ai thật sự chạy công cụ, vì sao agent lặp vô hạn, kiểm soát tham số, khi nào cần con người duyệt.

Tab **Project** có 6 hàm (chia đoạn, RRF, 4 chỉ số đánh giá) để luyện, chấm ngay trên web. Mọi con số trong bài đều được tính bằng chính các hàm đó.

<a id="pipeline"></a>
## 2. Pipeline RAG

RAG (Retrieval-Augmented Generation): **tìm** các đoạn tài liệu liên quan, rồi đưa chúng vào prompt để LLM **sinh** câu trả lời dựa trên đó.

| Giai đoạn | Bước | Ghi chú |
|---|---|---|
| **Nạp tài liệu** (chạy trước, định kỳ) | Đọc và làm sạch (PDF, HTML, bảng) | Bảng biểu, header/footer lặp lại là nguồn lỗi phổ biến |
| | Chia đoạn (chunking) | Xem mục 3 |
| | Gắn **metadata**: nguồn, ngày, phiên bản, phòng ban, **quyền truy cập** | Dùng để lọc và trích dẫn |
| | Tạo embedding và đưa vào chỉ mục vector (và chỉ mục từ khoá) | |
| **Trả lời** (mỗi câu hỏi) | Viết lại câu hỏi (nếu cần), lọc theo metadata và quyền | Câu hỏi nối tiếp như "còn gói kia thì sao?" cần viết lại cho đủ ý |
| | Truy xuất: vector, từ khoá (BM25), hoặc **cả hai** | Xem mục 4 |
| | **Rerank** vài chục ứng viên, giữ vài đoạn tốt nhất | Xem mục 5 |
| | LLM sinh câu trả lời **dựa trên các đoạn**, có **trích dẫn** | Cho phép "không tìm thấy" |

<a id="chunking"></a>
## 3. Chia đoạn (chunking)

| Đoạn quá lớn | Đoạn quá nhỏ |
|---|---|
| Embedding bị "pha loãng" bởi nhiều ý, khó khớp với câu hỏi cụ thể | Mất ngữ cảnh: "Mức phạt là 5%" mà không biết phạt cho việc gì |
| Tốn token khi đưa vào prompt | Phải lấy nhiều đoạn mới đủ ý |

Kỹ thuật thường dùng:

- **Chồng lấn (overlap):** hai đoạn liền nhau dùng chung vài câu hoặc vài chục từ, để ý nằm ở ranh giới không bị cắt đôi. Ví dụ chia 10 từ "a … j", mỗi đoạn 4 từ, chồng 1 từ: `a b c d`, `d e f g`, `g h i j`.
- **Chia theo cấu trúc:** theo tiêu đề, điều khoản, mục, thay vì đếm ký tự máy móc.
- **Small-to-big:** tìm trên đoạn nhỏ (khớp chính xác) nhưng đưa vào prompt **đoạn cha** lớn hơn (đủ ngữ cảnh).
- Thêm tiêu đề tài liệu và tiêu đề mục vào đầu mỗi đoạn trước khi embed.

<a id="hybrid"></a>
## 4. Truy xuất lai và RRF

| Cách tìm | Mạnh ở | Yếu ở |
|---|---|---|
| **Vector (dense)** | Đồng nghĩa, diễn đạt khác: "huỷ hợp đồng" khớp "chấm dứt thoả thuận" | **Mã hiếm, số hiệu, tên riêng**: `ERR-4012`, `Điều 7 khoản 3` |
| **Từ khoá (BM25)** | Khớp chính xác các mã, từ hiếm | Không hiểu đồng nghĩa |

Vì vậy hệ thống thực tế thường dùng **cả hai** rồi gộp kết quả. Điểm số của hai cách không cùng thang đo, nên thay vì cộng điểm, ta gộp theo **hạng** bằng **Reciprocal Rank Fusion**:

$$\text{RRF}(d) = \sum_{\text{danh sách } L} \frac{1}{k + \text{hạng}_L(d)}, \qquad k \text{ thường} = 60 \tag{1}$$

**Ví dụ** ($k = 60$). Vector trả về `D3, D1, D7, D2`; BM25 trả về `D1, D9, D3, D4`.

| Tài liệu | Từ vector | Từ BM25 | RRF |
|---|---|---|---|
| D1 | hạng 2: $1/62$ | hạng 1: $1/61$ | **0,03252** |
| D3 | hạng 1: $1/61$ | hạng 3: $1/63$ | 0,03227 |
| D9 | — | hạng 2: $1/62$ | 0,01613 |
| D7 | hạng 3: $1/63$ | — | 0,01587 |
| D2, D4 | hạng 4 ở một danh sách | | 0,01562 |

D1 đứng đầu vì **cả hai** cách đều xếp nó cao. Tài liệu chỉ xuất hiện ở một danh sách bị xếp sau.

<a id="ann"></a>
### Chỉ mục vector: tìm gần đúng (ANN)

So câu hỏi với **mọi** vector (tìm chính xác) tốn $N \times d$ phép nhân mỗi câu hỏi: 10 triệu đoạn, 768 chiều là khoảng 7,7 tỉ phép nhân. Vì vậy cơ sở dữ liệu vector dùng **tìm láng giềng gần đúng** (ANN), chấp nhận bỏ sót một ít để nhanh hơn rất nhiều:

| Chỉ mục | Ý tưởng | Tham số đánh đổi |
|---|---|---|
| **HNSW** | Đồ thị nhiều tầng; đi từ tầng thưa xuống tầng dày theo các cạnh gần nhất | `M` (số cạnh mỗi nút), `ef` (số ứng viên khi tìm): lớn thì recall cao hơn nhưng chậm và tốn RAM hơn |
| **IVF** | Phân cụm trước (K-means, bài C0); khi tìm chỉ xét vài cụm gần nhất | `nprobe` (số cụm xét): lớn thì recall cao hơn, chậm hơn |
| **PQ** (lượng tử hoá tích) | Nén mỗi vector thành vài byte mã | Tiết kiệm bộ nhớ nhiều lần, giảm độ chính xác; hay kết hợp IVF-PQ |

Lưu ý khi vận hành:

- Đo **recall của chỉ mục ANN** so với tìm chính xác trên một mẫu câu hỏi, chọn tham số theo mục tiêu độ trễ (bài A1 có ước lượng bộ nhớ).
- **Lọc metadata** (theo quyền, ngày) cùng ANN: lọc **sau** khi tìm có thể còn quá ít kết quả; nên dùng chỉ mục hỗ trợ lọc trong lúc tìm, hoặc tăng số ứng viên.
- Xoá hoặc cập nhật nhiều trong HNSW có thể làm chất lượng đồ thị giảm dần, cần xây lại chỉ mục định kỳ.

<a id="rerank"></a>
## 5. Rerank

| | Bi-encoder (embedding) | Cross-encoder (reranker) |
|---|---|---|
| Cách làm | Embed câu hỏi và tài liệu **riêng rẽ**, so cosine | Đưa **cặp** (câu hỏi, tài liệu) vào mô hình, chấm điểm liên quan |
| Tốc độ | Rất nhanh, tài liệu embed sẵn từ trước | Chậm: phải chạy mô hình cho từng cặp |
| Độ chính xác | Khá | Cao hơn |
| Dùng để | Lọc nhanh vài chục ứng viên từ hàng triệu đoạn | Xếp lại vài chục ứng viên đó, giữ 3–5 đoạn tốt nhất |

Rerank vừa tăng độ chính xác vừa giảm số đoạn đưa vào prompt, nên bớt "lost in the middle" và bớt chi phí.

<a id="van-hanh-rag"></a>
## 6. Metadata, quyền truy cập, index lại

- **Lọc theo quyền ngay ở bước truy xuất.** Nếu nhân viên phòng A hỏi và hệ thống lấy được đoạn tài liệu lương của phòng B, thì dù prompt dặn "đừng tiết lộ", dữ liệu đã nằm trong ngữ cảnh. Quyền phải được kiểm tra bằng code trước khi đoạn văn tới mô hình.
- **Lọc theo thời gian, phiên bản:** câu hỏi về chính sách hiện hành không nên lấy văn bản đã hết hiệu lực.
- **Đổi mô hình embedding thì phải embed lại toàn bộ kho.** Vector của hai mô hình khác nhau nằm ở hai không gian khác nhau; so câu hỏi embed bằng mô hình mới với tài liệu embed bằng mô hình cũ cho kết quả vô nghĩa.
- **Tài liệu bị xoá hoặc sửa** phải được xoá hoặc cập nhật trong chỉ mục, nếu không chatbot vẫn trích dẫn nội dung cũ.

<a id="danh-gia"></a>
## 7. Đánh giá RAG

Tách hai câu hỏi: **(1) có tìm đúng tài liệu không?** và **(2) có trả lời đúng dựa trên tài liệu đó không?** Một câu trả lời sai có thể do một trong hai, và cách sửa khác hẳn nhau.

### 7.1. Chỉ số truy xuất

Một câu hỏi có 3 tài liệu liên quan {D1, D2, D8}. Hệ thống trả về `D4, D2, D9, D1, D5`.

| Chỉ số | Định nghĩa | Ví dụ |
|---|---|---|
| **Recall@k** | Tỉ lệ tài liệu liên quan có trong top-k | @3: chỉ có D2 → $1/3$; @5: D2, D1 → $2/3$ |
| **Precision@k** | Tỉ lệ top-k là liên quan (mẫu số là $k$) | @3: $1/3$; @5: $2/5 = 0{,}4$ |
| **Reciprocal rank** | $1 /$ hạng của tài liệu liên quan **đầu tiên** | D2 ở hạng 2 → $0{,}5$ |
| **MRR** | Trung bình reciprocal rank trên nhiều câu hỏi | Ba câu hỏi có RR là 0,5; 1; 0 → MRR = 0,5 |

Với RAG, **Recall@k** thường quan trọng nhất: tài liệu cần thiết không có trong top-k thì LLM không thể trả lời đúng.

### 7.2. nDCG: khi mức liên quan có nhiều bậc

$$\text{DCG@}k = \sum_{i=1}^{k} \frac{g_i}{\log_2(i + 1)}, \qquad \text{nDCG@}k = \frac{\text{DCG@}k}{\text{IDCG@}k} \tag{2}$$

với $g_i$ là mức liên quan của kết quả ở hạng $i$, IDCG là DCG của thứ tự lý tưởng.

**Ví dụ.** Mức liên quan: D1 = 3, D2 = 2, D3 = 1, còn lại 0. Hệ thống trả về `D3, D1, D9`.

- DCG@3 $= \dfrac{1}{\log_2 2} + \dfrac{3}{\log_2 3} + \dfrac{0}{\log_2 4} \approx 1 + 1{,}893 + 0 = 2{,}893$.
- Thứ tự lý tưởng D1, D2, D3: IDCG@3 $= 3 + \dfrac{2}{\log_2 3} + \dfrac{1}{2} \approx 4{,}762$.
- nDCG@3 $\approx 2{,}893 / 4{,}762 \approx$ **0,607**. Thứ tự lý tưởng cho nDCG = 1.

nDCG thưởng cho việc đặt tài liệu **rất** liên quan ở **trên cùng**.

### 7.3. Đánh giá câu trả lời

| Chỉ số | Câu hỏi nó trả lời |
|---|---|
| **Faithfulness** (bám nguồn) | Mọi nhận định trong câu trả lời có được các đoạn đã truy xuất hỗ trợ không? |
| **Answer relevance** | Câu trả lời có đúng trọng tâm câu hỏi không? |
| **Context recall / precision** | Ngữ cảnh lấy về có đủ thông tin cần thiết không, có lẫn nhiều đoạn thừa không? |

**Chẩn đoán nhanh:**

- Recall thấp → sửa **truy xuất**: chunking, hybrid, embedding tốt hơn, viết lại câu hỏi.
- Recall cao mà câu trả lời sai hoặc bịa → sửa **khâu sinh**: prompt, yêu cầu trích dẫn, rerank để bớt nhiễu, mô hình tốt hơn.

<a id="agent"></a>
## 8. Agent và gọi công cụ

**Agent** là LLM chạy trong một vòng lặp: đọc tình hình, **chọn công cụ và tham số**, nhận kết quả, rồi quyết định bước tiếp theo, cho đến khi xong. Mẫu **ReAct** viết rõ ba phần: *suy nghĩ* (Thought), *hành động* (Action), *quan sát* (Observation).

> **🔑 Ai chạy công cụ?** Mô hình **chỉ đề xuất** lời gọi hàm (tên hàm và tham số dạng JSON). **Code của ứng dụng** mới thật sự chạy hàm, rồi gửi kết quả lại cho mô hình. Vì vậy mọi kiểm soát (quyền, kiểm tra tham số, giới hạn) đặt ở phía code.

**Những điều phải có khi xây agent:**

| Vấn đề | Biện pháp |
|---|---|
| Agent lặp mãi: gọi cùng một công cụ, cùng tham số, không tiến triển | **Giới hạn số bước**, giới hạn thời gian và ngân sách token; phát hiện lời gọi lặp lại; dừng và báo lỗi rõ ràng |
| Mô hình điền tham số sai (ngày không hợp lệ, số tiền âm, mã khách không tồn tại) | **Kiểm tra tham số bằng schema** trước khi chạy; trả lỗi rõ ràng để mô hình sửa |
| Công cụ bị gọi lại khi retry làm việc bị thực hiện hai lần | Công cụ có tác dụng phụ phải **idempotent** (bài B1) |
| Công cụ trả về nội dung độc (trang web có lệnh ẩn) | Coi kết quả công cụ là **dữ liệu**, không phải lệnh (bài D2, prompt injection) |
| Không biết agent đã làm gì | **Ghi log** từng bước: suy nghĩ, lời gọi, tham số, kết quả, thời gian, chi phí |

Chuỗi càng nhiều bước càng dễ sai: 10 bước mỗi bước đúng 90% thì cả chuỗi chỉ đúng khoảng 35% (bài A3). Hãy thiết kế để **ít bước nhất có thể** và kiểm tra kết quả trung gian.

<a id="hitl"></a>
## 9. Con người duyệt và quyền tối thiểu

**Quyền tối thiểu:** mỗi công cụ chỉ có đúng quyền cần thiết. Agent tra cứu đơn hàng chỉ cần quyền **đọc** đơn của **chính khách đang chat**, không cần tài khoản quản trị dùng chung cho mọi bảng.

**Con người duyệt (human-in-the-loop)** cho các hành động:

- **Không đảo ngược được:** hoàn tiền, xoá dữ liệu, gửi email cho khách hàng, chuyển tiền.
- **Giá trị lớn hoặc rủi ro cao:** vượt một ngưỡng tiền, ảnh hưởng nhiều người.
- **Mô hình không chắc chắn:** độ tin cậy thấp, trường hợp chưa gặp.

Thiết kế hay dùng: agent **soạn sẵn** hành động (ví dụ "hoàn 350.000đ cho đơn #123, lý do: giao thiếu hàng"), con người bấm duyệt hoặc sửa. Ghi lại ai đã duyệt để có trách nhiệm giải trình.

**Nhiều agent** (một agent tìm kiếm, một agent viết, một agent kiểm tra) có thể giúp với bài toán lớn, nhưng tốn token hơn nhiều và khó gỡ lỗi hơn. Hãy bắt đầu bằng **một** agent với công cụ tốt; chỉ tách khi có lý do rõ ràng (ví dụ cần ngữ cảnh riêng hoặc chạy song song).

<a id="tong-ket"></a>
## 10. Tổng kết

| Chủ đề | Nhớ |
|---|---|
| Chunking | Quá lớn thì loãng, quá nhỏ thì mất ngữ cảnh; overlap; small-to-big |
| Mã hiếm, số hiệu | Cần BM25; vector yếu với chuỗi hiếm |
| RRF | $\sum 1/(k + \text{hạng})$, $k = 60$; gộp theo hạng, không theo điểm |
| Rerank | Cross-encoder xếp lại vài chục ứng viên |
| Đổi embedding model | Embed lại toàn bộ kho |
| Quyền | Lọc ở bước truy xuất, không trông vào prompt |
| Recall@k, MRR, nDCG | Có tìm thấy không; tìm thấy sớm không; tài liệu tốt nhất có ở trên cùng không |
| Sai do đâu | Recall thấp → truy xuất; recall cao mà sai → khâu sinh |
| Agent | Mô hình đề xuất, code chạy; giới hạn bước; kiểm tra tham số; log |
| Con người duyệt | Hành động không đảo ngược được, giá trị lớn, không chắc chắn |
| Tìm vector nhanh? | ANN: HNSW (`M`, `ef`), IVF (`nprobe`), PQ để nén; đo recall so với tìm chính xác |
