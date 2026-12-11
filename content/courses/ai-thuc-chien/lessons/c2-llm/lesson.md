<a id="boi-canh"></a>
## 1. Bài này ôn gì

Phần C hỏi nhiều về **mô hình ngôn ngữ lớn (LLM)** dưới góc nhìn **người xây sản phẩm**, không phải người nghiên cứu kiến trúc:

- Bài toán này nên dùng quy tắc, ML truyền thống, LLM, RAG hay fine-tune?
- Đầu ra JSON hay bị lỗi, kết quả không ổn định: chỉnh tham số nào?
- Mô hình có chạy được trên GPU này không? Ngữ cảnh dài gấp đôi thì sao?
- Cache thế nào cho rẻ mà không trả lời sai?
- Vì sao mô hình "bịa", và giảm bằng cách nào?

Bài **C1b** giải thích kiến trúc Transformer; bài **C3** đi sâu vào RAG và agent; bài **C4** nói về triển khai, vận hành và đánh giá.

<a id="chon-cong-cu"></a>
## 2. Chọn đúng công cụ

Câu tự luận hay mở đầu bằng "Bạn sẽ giải bài toán này thế nào?". Đừng nhảy ngay vào LLM. Đi từ giải pháp **đơn giản, rẻ, dễ kiểm soát** nhất:

| Tình huống | Lựa chọn hợp lý | Vì sao |
|---|---|---|
| Định dạng cố định: kiểm tra mã số thuế, trích số điện thoại | **Quy tắc / regex** | Chính xác, nhanh, giải thích được, gần như miễn phí |
| Dữ liệu dạng bảng có nhãn: dự đoán khách rời bỏ, chấm điểm tín dụng | **ML truyền thống** (gradient boosting…) | Hiệu quả trên dữ liệu bảng, rẻ, dễ giải thích hơn |
| Văn bản tự do, nhiều kiểu diễn đạt: phân loại phản hồi, tóm tắt | **LLM + prompt tốt** | Hiểu ngôn ngữ tự nhiên mà không cần nhiều dữ liệu gán nhãn |
| Cần trả lời theo **kiến thức riêng, hay thay đổi** (chính sách, tài liệu nội bộ) | **RAG** | Cập nhật tài liệu là xong, không cần train lại; trích được nguồn |
| Cần **phong cách, định dạng, hành vi** ổn định mà prompt không đạt; hoặc cần mô hình nhỏ rẻ thay mô hình lớn | **Fine-tune** (thường là LoRA) | Dạy cách làm, không phải để nạp kiến thức hay đổi |
| Quyết định có hậu quả lớn: duyệt vay, chẩn đoán | Mô hình + **con người duyệt** | Trách nhiệm giải trình (xem bài D2) |

> **🔑 Câu nhớ:** RAG để **biết thêm**, fine-tune để **làm khác đi**. Kiến thức hay đổi mà đem fine-tune thì mỗi lần đổi lại phải train lại, và mô hình vẫn có thể nhớ sai.

<a id="token"></a>
## 3. Token và cửa sổ ngữ cảnh

- LLM đọc và sinh theo **token** (mảnh từ), không theo chữ hay từ. Cùng một nội dung, tiếng Việt thường tốn **nhiều token hơn** tiếng Anh với nhiều tokenizer, nên chi phí và độ dài ngữ cảnh cũng tăng theo.
- **Cửa sổ ngữ cảnh** là tổng số token mô hình xử lý được một lần, **gồm cả đầu vào lẫn đầu ra**. Đầu vào quá dài thì còn ít chỗ cho câu trả lời.
- **Chi phí tính attention** tăng theo **bình phương** độ dài ngữ cảnh ($O(n^2)$): ngữ cảnh dài gấp 4 thì phần tính attention tăng khoảng 16 lần. Bộ nhớ KV cache thì tăng **tuyến tính** (xem bài A1).
- **Lost in the middle:** thông tin nằm giữa một ngữ cảnh rất dài thường bị mô hình dùng kém hơn thông tin ở đầu hoặc cuối. Nhồi thật nhiều tài liệu vào prompt **không** đảm bảo câu trả lời tốt hơn; chọn lọc tài liệu liên quan (rerank) thường hiệu quả hơn.

<a id="tham-so"></a>
## 4. Tham số sinh và đầu ra có cấu trúc

| Tham số | Tác dụng | Khi nào chỉnh |
|---|---|---|
| **temperature** | Thấp: ổn định, ít bất ngờ. Cao: đa dạng, sáng tạo (xem softmax ở bài A2) | Trích xuất, phân loại, sinh JSON: để **thấp**. Viết ý tưởng, quảng cáo: cao hơn |
| **top-p** | Chỉ lấy mẫu trong nhóm token có tổng xác suất $p$ | Thường chỉnh temperature **hoặc** top-p, không chỉnh mạnh cả hai |
| **max_tokens** | Giới hạn độ dài đầu ra | Đặt quá nhỏ thì câu trả lời **bị cắt cụt**: JSON thiếu dấu đóng ngoặc và không parse được |
| **stop** | Chuỗi khiến mô hình dừng sinh | Cắt đúng chỗ khi có định dạng riêng |

**Đầu ra JSON hay lỗi?** Kiểm tra lần lượt:

1. Đầu ra có bị **cắt** vì `max_tokens` không (đọc lý do dừng, ví dụ `stop_reason` hoặc `finish_reason`)?
2. Dùng tính năng **structured output / JSON schema** của nhà cung cấp nếu có.
3. Temperature thấp, đưa **một ví dụ đúng định dạng** trong prompt.
4. **Luôn kiểm tra** đầu ra bằng code (parse + schema, ví dụ Pydantic). Sai thì gửi lại kèm thông báo lỗi, giới hạn số lần thử.

Temperature bằng 0 giúp ổn định hơn nhưng **không đảm bảo** kết quả giống hệt nhau giữa các lần gọi; đừng xây hệ thống dựa trên giả định đó.

<a id="prompt"></a>
## 5. Viết prompt

- **Nói rõ nhiệm vụ, đối tượng, tiêu chí thành công**, như giao việc cho một đồng nghiệp mới chưa biết gì về bối cảnh.
- **Đưa ví dụ** (few-shot) cho các trường hợp khó hoặc định dạng đặc biệt. Ví dụ nên đa dạng, nếu không mô hình sẽ bắt chước quá sát.
- **Tách rõ chỉ dẫn và dữ liệu**, ví dụ bọc tài liệu trong thẻ `<document>…</document>`, và nói rõ nội dung trong đó là dữ liệu cần xử lý, không phải lệnh.
- **Cho phép nói "không biết"**: "Nếu tài liệu không có thông tin, hãy trả lời rằng không tìm thấy." Điều này giảm bịa đặt.
- Với bài cần suy luận nhiều bước (tính toán, so sánh), cho mô hình **suy nghĩ từng bước** trước khi trả lời, hoặc dùng mô hình có chế độ suy luận.

<a id="vong-doi"></a>
## 6. Vòng đời của một LLM và vì sao nó "bịa"

1. **Pretraining:** học đoán token tiếp theo trên lượng văn bản khổng lồ (tự giám sát). Mô hình học ngôn ngữ và kiến thức chung.
2. **Supervised fine-tuning (SFT):** học từ các cặp hướng dẫn và câu trả lời mẫu, để biết làm theo yêu cầu.
3. **Căn chỉnh theo sở thích con người:** ví dụ RLHF (huấn luyện mô hình thưởng rồi tối ưu bằng học tăng cường) hoặc DPO (tối ưu trực tiếp trên các cặp câu trả lời được chọn và bị loại, không cần mô hình thưởng riêng).

**Ảo giác (hallucination)** là khi mô hình sinh nội dung nghe hợp lý nhưng sai. Nguyên nhân gốc: mô hình được huấn luyện để sinh văn bản **có vẻ hợp lý**, không phải để kiểm chứng sự thật; kiến thức của nó dừng ở thời điểm huấn luyện; và nó thường được khuyến khích trả lời thay vì nói "không biết".

| Cách giảm | Hiệu quả |
|---|---|
| RAG: đưa tài liệu nguồn vào ngữ cảnh, yêu cầu **chỉ dựa trên tài liệu** và **trích dẫn** | Cao nhất cho câu hỏi về kiến thức cụ thể |
| Cho phép trả lời "không tìm thấy thông tin" | Giảm việc bịa khi thiếu dữ liệu |
| Kiểm tra sau khi sinh: từng nhận định có được tài liệu hỗ trợ không | Bắt được phần bịa trước khi tới người dùng |
| Temperature thấp | Giảm ngẫu nhiên, **không** loại bỏ được ảo giác |
| Mô hình lớn hơn | Thường bớt sai nhưng **không** hết |

<a id="fine-tune"></a>
## 7. Fine-tune hiệu quả: LoRA và QLoRA

Fine-tune toàn bộ mô hình hàng tỷ tham số tốn rất nhiều bộ nhớ: ngoài trọng số còn gradient và trạng thái của optimizer (Adam giữ thêm hai giá trị cho mỗi tham số).

- **LoRA:** đóng băng trọng số gốc $W_0$, chỉ học phần cập nhật hạng thấp $\Delta W = BA$ với $B \in \mathbb{R}^{d \times r}$, $A \in \mathbb{R}^{r \times k}$, $r$ nhỏ (8, 16, 64). Số tham số cần học là $r(d + k)$ thay vì $dk$ (bài A2: $d = k = 4096$, $r = 8$ chỉ còn khoảng 0,39%). File LoRA nhỏ, có thể lưu nhiều bộ cho nhiều tác vụ trên cùng một mô hình gốc.
- **QLoRA:** lượng tử hoá mô hình gốc xuống 4-bit để tiết kiệm bộ nhớ, rồi học LoRA ở độ chính xác cao hơn. Cho phép fine-tune mô hình khá lớn trên một GPU.

**Trước khi fine-tune, hãy hỏi:** đã thử prompt tốt và RAG chưa? Có ít nhất vài trăm đến vài nghìn ví dụ **chất lượng** chưa? Có bộ đánh giá để biết mô hình sau fine-tune tốt hơn thật không?

<a id="hieu-nang"></a>
## 8. Chạy mô hình: lượng tử hoá và hiệu năng

| Kỹ thuật | Ý tưởng | Đánh đổi |
|---|---|---|
| **Lượng tử hoá** (FP16 → INT8 → INT4) | Lưu trọng số bằng ít bit hơn: bộ nhớ giảm 2–4 lần | Chất lượng giảm nhẹ, cần đo lại trên tác vụ của mình |
| **Batching** (gộp nhiều request) | Tận dụng GPU tốt hơn | Thông lượng tăng, độ trễ từng request có thể tăng |
| **Distillation** (chưng cất) | Dạy mô hình nhỏ bắt chước mô hình lớn trên tác vụ cụ thể | Mô hình nhỏ rẻ, nhanh, nhưng chỉ giỏi trong phạm vi được dạy |
| **Giới hạn ngữ cảnh và đầu ra** | Bớt token thì bớt thời gian và tiền | Phải giữ đủ thông tin cần thiết |
| **Streaming** | Trả token ngay khi sinh | Không giảm tổng thời gian, nhưng người dùng thấy nhanh hơn |

Ước lượng nhanh bộ nhớ trọng số: **tham số × số byte** (FP16 = 2, INT8 = 1, INT4 = 0,5), cộng thêm KV cache. Xem bài A1.

<a id="cache"></a>
## 9. Cache cho ứng dụng LLM

| Loại | Cách làm | Rủi ro |
|---|---|---|
| **Exact cache** | Khoá là chuỗi câu hỏi (đã chuẩn hoá) | Ít trúng vì người dùng diễn đạt khác nhau |
| **Semantic cache** | Embed câu hỏi; nếu giống câu đã có trên một ngưỡng thì dùng lại câu trả lời | **Trúng sai:** "Làm sao để huỷ đơn?" và "Làm sao để **không bị** huỷ đơn?" có embedding rất gần nhau nhưng ý ngược hẳn |
| **Prompt caching** (phía nhà cung cấp) | Phần đầu prompt giống nhau được tính giá rẻ khi đọc lại | Phần cố định phải giống hệt và nằm ở đầu (bài A1) |

Nguyên tắc an toàn khi cache câu trả lời:

- Khoá cache phải gồm **mọi thứ làm đổi câu trả lời**: phiên bản tài liệu, phiên bản prompt, ngôn ngữ, và **quyền** của người hỏi. Không để người dùng A nhận câu trả lời có dữ liệu riêng của người dùng B.
- Khi chính sách hay tài liệu thay đổi, phải **xoá cache liên quan**, nếu không chatbot tiếp tục trả lời theo chính sách cũ.
- Đặt ngưỡng semantic cache khá chặt; chỉ cache các câu hỏi chung, không cache câu hỏi về dữ liệu cá nhân.

<a id="danh-gia-sinh"></a>
## 10. Đo mô hình sinh và mô hình sinh ảnh

### Perplexity

Perplexity đo mô hình ngôn ngữ "bất ngờ" bao nhiêu trước một đoạn văn: $\text{PPL} = \exp\left(-\frac{1}{N}\sum_i \ln p(x_i \mid x_{<i})\right)$. Càng thấp càng tốt.

- Mô hình gán xác suất 0,5; 0,25; 0,125 cho 3 token thật: PPL $= \exp\big((\ln 2 + \ln 4 + \ln 8)/3\big) = 4$. Hiểu nôm na: mô hình phân vân như chọn ngẫu nhiên giữa 4 khả năng.
- Mô hình đoán đều trên $V$ token thì PPL $= V$.
- Chỉ so sánh được giữa các mô hình **cùng tokenizer** và cùng tập dữ liệu. PPL thấp không có nghĩa là trả lời đúng hay hữu ích.

### BLEU và ROUGE

Hai chỉ số so **chồng lấp từ** giữa văn bản sinh ra và văn bản tham chiếu:

| | BLEU | ROUGE |
|---|---|---|
| Thiên về | **Precision** của n-gram (từ sinh ra có trong tham chiếu không), phạt câu quá ngắn | **Recall** (nội dung tham chiếu có được nhắc lại không); ROUGE-L dùng chuỗi con chung dài nhất |
| Hay dùng cho | Dịch máy | Tóm tắt |

Ví dụ ROUGE-1: tham chiếu "con mèo ngồi trên thảm" (5 từ), sinh ra "con mèo nằm trên thảm": trùng 4 từ, recall $= 4/5 = 0{,}8$.

Hạn chế: "giá giảm" và "giá hạ" bị coi là khác nhau, còn câu sai sự thật nhưng nhiều từ trùng vẫn được điểm cao. Với LLM hiện nay thường kết hợp golden set, LLM làm giám khảo có kiểm định và đánh giá của người (bài C4).

### Mô hình sinh ảnh

| Họ mô hình | Cách sinh | Điểm cần nhớ |
|---|---|---|
| **GAN** | Bộ sinh và bộ phân biệt đấu nhau | Ảnh sắc nét; huấn luyện không ổn định, dễ **sụp mode** (chỉ sinh vài kiểu ảnh) |
| **VAE** | Mã hoá ảnh thành phân phối trong không gian ẩn rồi giải mã | Ổn định; ảnh hay bị mờ |
| **Diffusion** | Học **khử nhiễu**: quá trình thuận thêm nhiễu dần vào ảnh; mô hình học đảo ngược từng bước, sinh ảnh từ nhiễu thuần | Chất lượng và đa dạng cao; sinh **chậm** vì nhiều bước (giảm bằng bộ lấy mẫu ít bước, chạy trong không gian ẩn như Stable Diffusion) |

Sinh ảnh theo câu mô tả: văn bản được mã hoá (ví dụ bằng bộ mã hoá kiểu CLIP, bài C1b) và đưa vào mạng khử nhiễu qua cross-attention; **classifier-free guidance** tăng mức bám theo câu mô tả, đổi lại ảnh kém đa dạng hơn.

<a id="tong-ket"></a>
## 11. Tổng kết

| Câu hỏi | Trả lời nhanh |
|---|---|
| Kiến thức riêng, hay đổi? | RAG |
| Muốn đổi phong cách, định dạng, hoặc dùng mô hình nhỏ hơn? | Fine-tune (LoRA) |
| Định dạng cố định, cần chính xác tuyệt đối? | Quy tắc, regex |
| JSON lỗi parse? | Kiểm tra `max_tokens`, structured output, temperature thấp, validate + thử lại |
| Ngữ cảnh dài gấp $k$? | Attention $\approx k^2$, KV cache $\approx k$ |
| Giảm bịa? | Dựa trên tài liệu, trích dẫn, cho phép "không biết", kiểm tra sau khi sinh |
| GPU không đủ bộ nhớ? | Lượng tử hoá, mô hình nhỏ hơn, giảm ngữ cảnh/batch |
| Semantic cache? | Rủi ro trúng sai; khoá gồm phiên bản và quyền; xoá khi dữ liệu đổi |
| Perplexity, BLEU, ROUGE? | $\exp$(trung bình $-\ln p$); precision n-gram cho dịch; recall cho tóm tắt; không đo tính đúng |
| Diffusion? | Học khử nhiễu từng bước; chất lượng cao, sinh chậm; GAN dễ sụp mode, VAE mờ |
