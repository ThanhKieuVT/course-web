<a id="boi-canh"></a>
## 1. Bài này ôn gì

Phần **A (Toán & tư duy định lượng)** không hỏi chứng minh. Đề hỏi **tính nhanh, đúng và có ý nghĩa thực tế**. Bài A1 gom các dạng "toán đời sống" gắn với sản phẩm AI:

- Phần trăm, tăng giảm liên tiếp, điểm phần trăm.
- Trung bình có trọng số, gộp tỉ lệ nhiều nhóm.
- ROI, thời gian hoàn vốn, điểm hoà vốn, giá trị kỳ vọng.
- **Chi phí token** của LLM, agent nhiều bước, prompt caching, router.
- **Độ trễ** khi các bước chạy nối tiếp hay song song.
- **Ước lượng bộ nhớ** của mô hình và cơ sở dữ liệu vector.

Bài **A2** ôn đại số tuyến tính và giải tích, bài **A3** ôn xác suất và thống kê.

> **🧭 Thói quen khi làm bài định lượng:** (1) viết **đơn vị** bên cạnh mọi con số; (2) ước lượng **bậc độ lớn** trước khi tính chi tiết; (3) cuối cùng hỏi lại: con số này có hợp lý không? Mọi con số trong bài đã được tính lại bằng code.

<a id="phan-tram"></a>
## 2. Phần trăm

### 2.1. Tăng giảm liên tiếp thì **nhân**, không cộng

| Tình huống | Tính | Kết quả |
|---|---|---|
| Tăng 20% rồi giảm 20% | $100 \times 1{,}2 \times 0{,}8$ | **96**, không phải 100 |
| Giảm 20%, cần tăng bao nhiêu để về giá cũ? | $1 / 0{,}8 - 1$ | **25%** |
| Tăng 10% hai năm liền | $1{,}1^2 - 1$ | **21%** |
| Giảm giá 30% rồi giảm tiếp 20% | $0{,}7 \times 0{,}8 = 0{,}56$ | tổng giảm **44%**, không phải 50% |

### 2.2. Điểm phần trăm và phần trăm

Tỉ lệ chuyển đổi tăng từ 10% lên 12%:

- Tăng **2 điểm phần trăm** (hiệu: $12\% - 10\%$).
- Tăng **20%** (tương đối: $2 / 10$).

Báo cáo nói "tăng 20%" có thể đang nói về hai điều rất khác nhau. Khi trình bày, hãy ghi rõ "điểm phần trăm" hay "tương đối".

<a id="trung-binh"></a>
## 3. Tỉ lệ và trung bình có trọng số

**Trung bình của các tỉ lệ thường sai.** Kênh chat có 200 khảo sát, hài lòng 90%. Kênh điện thoại có 800 khảo sát, hài lòng 60%.

$$\text{Tỉ lệ chung} = \frac{0{,}9 \times 200 + 0{,}6 \times 800}{1000} = 0{,}66 \tag{1}$$

Lấy $(90\% + 60\%) / 2 = 75\%$ là **sai**, vì hai kênh có số khảo sát khác nhau. Tỉ lệ chung luôn nằm giữa các tỉ lệ thành phần và **gần với nhóm đông hơn**.

**Tốc độ trung bình** cho cùng một quãng đường dùng **trung bình điều hoà**: đi 60 km/h, về 40 km/h thì tốc độ trung bình cả đi lẫn về là $\dfrac{2}{1/60 + 1/40} = 48$ km/h, không phải 50. Cùng ý tưởng với F1 (bài C1): F1 là trung bình điều hoà của precision và recall.

<a id="kinh-te"></a>
## 4. ROI, hoàn vốn, hoà vốn, giá trị kỳ vọng

**Ví dụ.** Một chatbot chăm sóc khách hàng tốn **600 triệu** để xây dựng, **20 triệu/tháng** để vận hành, và giúp tiết kiệm **80 triệu/tháng** chi phí tổng đài.

| Chỉ số | Công thức | Tính |
|---|---|---|
| Lợi ích ròng mỗi tháng | tiết kiệm − vận hành | $80 - 20 = 60$ triệu |
| **Thời gian hoàn vốn** | chi phí ban đầu / lợi ích ròng mỗi tháng | $600 / 60 = 10$ tháng |
| Lãi ròng sau 24 tháng | $60 \times 24 - 600$ | 840 triệu |
| **ROI** 24 tháng | lãi ròng / chi phí đầu tư | $840 / 600 = 140\%$ |

Bẫy hay gặp: quên trừ **chi phí vận hành hằng tháng**, chỉ lấy $600 / 80 = 7{,}5$ tháng.

**Điểm hoà vốn.** Sản phẩm bán 50.000đ, chi phí biến đổi (API, hạ tầng) 30.000đ mỗi sản phẩm, chi phí cố định 100 triệu/tháng. Mỗi sản phẩm đóng góp $50 - 30 = 20$ nghìn đồng, nên cần bán

$$\frac{100\,000\,000}{20\,000} = 5\,000 \text{ sản phẩm/tháng} \tag{2}$$

**Giá trị kỳ vọng của một quyết định.** Dự án có 40% khả năng thành công, lãi 5 tỷ; 60% thất bại, lỗ 2 tỷ: $E = 0{,}4 \times 5 - 0{,}6 \times 2 = 0{,}8$ tỷ. Giá trị kỳ vọng dương, nhưng 60% khả năng lỗ: công ty có **chịu được** khoản lỗ 2 tỷ không là một câu hỏi riêng, không thay thế được bằng kỳ vọng.

<a id="chi-phi-token"></a>
## 5. Chi phí token của LLM

Nhà cung cấp tính tiền **theo số token**, thường niêm yết theo **USD cho 1 triệu token**, và **token đầu ra đắt hơn token đầu vào** (thường gấp vài lần).

$$\text{Chi phí 1 request} = \frac{n_{in} \times p_{in} + n_{out} \times p_{out}}{10^6} \tag{3}$$

**Ví dụ.** Giá $p_{in}$ = 3 USD, $p_{out}$ = 15 USD cho 1 triệu token. Mỗi request có 1.500 token vào, 300 token ra, mỗi ngày 10.000 request.

- Mỗi request: $(1500 \times 3 + 300 \times 15) / 10^6 = 0{,}009$ USD.
- Mỗi ngày: 90 USD. Mỗi tháng (30 ngày): **2.700 USD**.

Lưu ý: 300 token ra chỉ bằng 1/5 số token vào nhưng chiếm **một nửa** chi phí, vì giá đầu ra gấp 5.

### 5.1. Prompt caching

Nếu 1.200 trong 1.500 token đầu vào là **phần cố định** (system prompt, tài liệu hướng dẫn) giống nhau ở mọi request, nhiều nhà cung cấp cho phép cache phần đó và tính giá rẻ hơn nhiều khi đọc lại. Giả sử token đọc từ cache có giá bằng 10% (0,3 USD cho 1 triệu token):

$$\frac{1200 \times 0{,}3 + 300 \times 3 + 300 \times 15}{10^6} = 0{,}00576 \text{ USD/request}$$

Chi phí tháng giảm từ 2.700 xuống **1.728 USD** (giảm 36%). Muốn cache trúng, phần cố định phải nằm ở **đầu** prompt và giống hệt nhau từng ký tự; chèn thời gian hiện tại lên đầu prompt là làm hỏng cache.

### 5.2. Agent nhiều bước: ngữ cảnh lớn dần

Mỗi bước của agent gửi lại **toàn bộ lịch sử** (câu hỏi, các lần gọi công cụ, kết quả). Ngữ cảnh ban đầu 2.000 token, mỗi bước thêm 500 token, 5 bước:

$$2000 + 2500 + 3000 + 3500 + 4000 = 15\,000 \text{ token đầu vào} \tag{4}$$

Gấp **7,5 lần** một lần gọi 2.000 token. Tổng token đầu vào tăng theo **bình phương** số bước (cấp số cộng), nên giới hạn số bước và tóm tắt bớt lịch sử là cách tiết kiệm quan trọng.

### 5.3. Router: không gửi mọi câu cho mô hình lớn

80% câu hỏi đơn giản gửi cho mô hình nhỏ giá 0,002 USD/câu, 20% câu khó gửi cho mô hình lớn giá 0,03 USD/câu:

$$0{,}8 \times 0{,}002 + 0{,}2 \times 0{,}03 = 0{,}0076 \text{ USD/câu}$$

So với 0,03 USD khi gửi hết cho mô hình lớn, tiết kiệm khoảng **75%**. Nếu bộ phân loại tốn thêm 0,0005 USD mỗi câu thì chi phí là 0,0081 USD, vẫn rẻ hơn nhiều. Cái giá phải theo dõi là **chất lượng** ở những câu khó bị phân loại nhầm sang mô hình nhỏ.

<a id="do-tre"></a>
## 6. Độ trễ

- Các bước **nối tiếp**: **cộng** thời gian.
- Các bước **song song**: lấy bước **chậm nhất**.

Ba lần gọi công cụ độc lập mất 800, 1.200 và 500 ms: chạy song song mất **1.200 ms**, chạy nối tiếp mất 2.500 ms.

**Độ trễ của LLM** gồm hai phần:

- **TTFT** (time to first token): thời gian chờ tới token đầu tiên.
- Thời gian sinh các token còn lại: $n_{out} / \text{tốc độ sinh}$ (token/giây).

**Ví dụ một pipeline RAG** chạy nối tiếp: embed câu hỏi 50 ms, tìm kiếm 100 ms, rerank 150 ms, TTFT 400 ms, sinh 300 token với tốc độ 50 token/giây (6.000 ms). Tổng $50 + 100 + 150 + 400 + 6000 = 6\,700$ ms. Phần sinh token chiếm gần 90%. Muốn **người dùng thấy nhanh**, hãy **stream** câu trả lời: họ bắt đầu đọc sau khoảng 700 ms. Muốn **xong nhanh**, hãy rút ngắn câu trả lời hoặc dùng mô hình sinh nhanh hơn.

**Độ trễ và thông lượng khác nhau.** Gộp nhiều request thành một batch giúp GPU xử lý **nhiều request mỗi giây hơn** (thông lượng tăng), nhưng từng request có thể phải **chờ lâu hơn** (độ trễ tăng).

<a id="bo-nho"></a>
## 7. Ước lượng bộ nhớ

### 7.1. Trọng số mô hình

$$\text{Bộ nhớ trọng số} \approx \text{số tham số} \times \text{số byte mỗi tham số} \tag{5}$$

| Kiểu số | Byte/tham số | Mô hình 7B | Mô hình 70B |
|---|---|---|---|
| FP32 | 4 | 28 GB | 280 GB |
| FP16 / BF16 | 2 | **14 GB** | 140 GB |
| INT8 | 1 | 7 GB | 70 GB |
| INT4 | 0,5 | **3,5 GB** | **35 GB** |

Đây mới là **trọng số**. Khi chạy còn cần bộ nhớ cho **KV cache** và phần đệm khác, nên đừng chọn GPU vừa khít con số trên.

### 7.2. KV cache

Với mỗi token trong ngữ cảnh, mỗi lớp lưu một vector **key** và một vector **value**:

$$\text{KV cache} = 2 \times L \times h_{kv} \times d_{head} \times \text{byte} \times \text{số token} \times \text{batch} \tag{6}$$

Ví dụ $L = 32$ lớp, $h_{kv} = 8$ đầu KV, $d_{head} = 128$, FP16 (2 byte), ngữ cảnh 8.192 token, batch 1: $2 \times 32 \times 8 \times 128 \times 2 \times 8192 \approx 1{,}07 \times 10^9$ byte, khoảng **1 GB**. KV cache **tăng tuyến tính** theo độ dài ngữ cảnh và batch: ngữ cảnh dài gấp 4 thì KV cache gấp 4.

### 7.3. Cơ sở dữ liệu vector

Mỗi vector có $d$ chiều kiểu float32 chiếm $4d$ byte.

| Số vector | Số chiều | float32 | Nén INT8 (÷4) |
|---|---|---|---|
| 10 triệu | 1.536 | $10^7 \times 1536 \times 4 \approx$ **61,4 GB** | 15,4 GB |
| 2 triệu | 768 | 6,1 GB | 1,5 GB |

Chỉ mục ANN (ví dụ HNSW) cần thêm bộ nhớ cho đồ thị liên kết, cộng thêm metadata và văn bản gốc.

<a id="toi-uu"></a>
## 8. Tối ưu đơn giản

**Đỉnh parabol.** Lợi nhuận theo giá bán $x$ (nghìn đồng) là $P(x) = -2x^2 + 120x - 1000$. Hàm bậc hai $ax^2 + bx + c$ với $a < 0$ đạt cực đại tại

$$x^* = -\frac{b}{2a} = -\frac{120}{2 \times (-2)} = 30 \tag{7}$$

Lợi nhuận lớn nhất là $P(30) = -1800 + 3600 - 1000 = 800$.

**Chọn phương án theo ngân sách.** Khi số phương án ít, hãy **liệt kê hết các tổ hợp** vừa ngân sách rồi chọn tổ hợp có giá trị lớn nhất. Đừng chọn tham lam theo "giá trị lớn nhất trước", vì có thể bỏ lỡ tổ hợp tốt hơn. Ví dụ ngân sách 10 người-tháng, ba dự án (chi phí, giá trị): A (6, 9), B (5, 7), C (5, 6). Chọn tham lam A trước thì không đủ ngân sách cho thêm dự án nào, được 9. Chọn B + C tốn 10, được **13**.

<a id="fermi"></a>
## 9. Ước lượng Fermi

Khi đề hỏi "khoảng bao nhiêu", hãy tách thành các thừa số mình ước lượng được, rồi nhân lại.

**Ví dụ:** chatbot của một ngân hàng có 5 triệu khách hàng phải xử lý khoảng bao nhiêu câu hỏi mỗi ngày?

- Giả định 10% khách dùng chatbot mỗi tháng, mỗi lần hỏi 3 câu.
- Mỗi tháng: $5 \times 10^6 \times 0{,}1 \times 3 = 1{,}5$ triệu câu. Mỗi ngày: khoảng **50.000** câu.
- Giờ cao điểm có thể gấp vài lần trung bình, nên hệ thống cần được thiết kế cho mức đó.

Người chấm đánh giá **giả định có hợp lý và được nói rõ không**, chứ không đòi một con số đúng tuyệt đối.

<a id="tong-ket"></a>
## 10. Tổng kết

| Dạng | Công thức hoặc mẹo |
|---|---|
| Tăng giảm liên tiếp | Nhân các hệ số: $(1 + a)(1 + b)$ |
| Về lại giá cũ sau khi giảm $r$ | Tăng $\dfrac{r}{1 - r}$ |
| Gộp tỉ lệ | Trung bình có trọng số theo số mẫu |
| Hoàn vốn | Đầu tư / (lợi ích − vận hành) mỗi kỳ |
| Hoà vốn | Chi phí cố định / (giá − chi phí biến đổi) |
| Chi phí token | $(n_{in} p_{in} + n_{out} p_{out}) / 10^6$; token ra đắt hơn |
| Agent | Ngữ cảnh lớn dần: tổng cấp số cộng |
| Độ trễ | Nối tiếp cộng, song song lấy max; TTFT + $n_{out}$/tốc độ |
| Trọng số mô hình | Tham số × byte (FP16 = 2, INT8 = 1, INT4 = 0,5) |
| Vector DB | Số vector × số chiều × 4 byte |
| Parabol | Đỉnh tại $-b / 2a$ |
