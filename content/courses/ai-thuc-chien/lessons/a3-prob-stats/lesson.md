<a id="boi-canh"></a>
## 1. Bài này ôn gì

Xác suất và thống kê là phần A hay hỏi nhất, vì gắn trực tiếp với việc **đánh giá mô hình** và **ra quyết định từ dữ liệu**:

- Xác suất có điều kiện từ một bảng số, phễu chuyển đổi.
- **Bayes với tỉ lệ nền thấp**: hệ thống gắn cờ một tài khoản, xác suất tài khoản đó thật sự là bot là bao nhiêu?
- "Ít nhất một lần", chuỗi nhiều bước, tổ hợp.
- Kỳ vọng, phương sai, các phân phối nhị thức, Poisson, chuẩn.
- Trung vị, phân vị p95, ngoại lai.
- Sai số chuẩn, khoảng tin cậy, p-value, cỡ mẫu và các bẫy khi làm **A/B test**.

Mọi con số trong bài đã được tính lại bằng code.

<a id="dieu-kien"></a>
## 2. Xác suất có điều kiện

$$P(A \mid B) = \frac{P(A \cap B)}{P(B)} \tag{1}$$

"Biết rằng B xảy ra" nghĩa là **thu hẹp mẫu số** về các trường hợp có B.

**Ví dụ.** 1.000 người dùng: 400 người dùng app (120 người mua hàng), 600 người dùng web (90 người mua hàng).

| Câu hỏi | Mẫu số | Kết quả |
|---|---|---|
| $P(\text{mua} \mid \text{app})$ | 400 người dùng app | 120/400 = **30%** |
| $P(\text{mua} \mid \text{web})$ | 600 người dùng web | 90/600 = 15% |
| $P(\text{mua})$ | 1.000 người | 210/1000 = 21% |
| $P(\text{app} \mid \text{mua})$ | 210 người mua | 120/210 ≈ **57,1%** |

$P(\text{mua} \mid \text{app}) = 30\%$ và $P(\text{app} \mid \text{mua}) \approx 57\%$ là **hai con số khác nhau**. Đảo chiều điều kiện là lỗi phổ biến nhất của dạng bài này.

**Phễu (funnel):** 10.000 lượt xem, 8% bấm vào, 25% trong số người bấm tải ứng dụng: $10\,000 \times 0{,}08 \times 0{,}25 = 200$ lượt tải, tức 2% lượt xem.

<a id="bayes"></a>
## 3. Bayes và tỉ lệ nền

$$P(A \mid B) = \frac{P(B \mid A)\,P(A)}{P(B \mid A)\,P(A) + P(B \mid \neg A)\,P(\neg A)} \tag{2}$$

**Ví dụ.** 2% tài khoản là bot. Bộ phát hiện bắt được 95% bot, nhưng cũng gắn cờ nhầm 3% tài khoản thật. Một tài khoản bị gắn cờ: xác suất nó thật sự là bot?

Cách dễ nhất là **đếm trên 10.000 tài khoản**:

| | Bị gắn cờ | Không bị gắn cờ | Tổng |
|---|---|---|---|
| Bot (2%) | $200 \times 0{,}95 =$ **190** | 10 | 200 |
| Thật (98%) | $9800 \times 0{,}03 =$ **294** | 9.506 | 9.800 |
| Tổng | 484 | 9.516 | 10.000 |

$$P(\text{bot} \mid \text{gắn cờ}) = \frac{190}{190 + 294} \approx 39{,}3\% \tag{3}$$

Dù bộ phát hiện "đúng 95–97%", **hơn một nửa** số tài khoản bị gắn cờ vẫn là tài khoản thật. Lý do: số tài khoản thật lớn gấp 49 lần số bot, nên 3% của nó vẫn lớn hơn 95% của số bot. Đây chính là precision thấp khi tỉ lệ nền thấp ở bài C1. Hệ quả cho sản phẩm: **đừng tự động khoá** mọi tài khoản bị gắn cờ; hãy cho xác minh thêm hoặc chuyển người xem xét.

<a id="doc-lap"></a>
## 4. Độc lập, "ít nhất một", tổ hợp

Hai biến cố độc lập khi $P(A \cap B) = P(A)\,P(B)$.

**"Ít nhất một lần" thì tính qua biến cố đối:** mỗi lần gọi API thành công với xác suất 0,7, độc lập với nhau. Thử tối đa 3 lần, xác suất có ít nhất một lần thành công:

$$1 - 0{,}3^3 = 0{,}973 \tag{4}$$

**Chuỗi nhiều bước** đều phải đúng thì nhân xác suất. Agent 5 bước, mỗi bước đúng 95%: cả chuỗi đúng $0{,}95^5 \approx 77{,}4\%$. 10 bước mỗi bước 90%: chỉ còn $0{,}9^{10} \approx 34{,}9\%$. Đó là lý do agent dài cần **kiểm tra ở từng bước**, chứ không chỉ kiểm tra kết quả cuối.

> **⚠️ Giả định độc lập thường sai trong thực tế.** Nếu lỗi do API sập thì 3 lần thử liên tiếp cùng lỗi, không độc lập. Hãy nói rõ giả định khi trả lời.

**Tổ hợp.** Số cách chọn $k$ phần tử từ $n$ (không thứ tự): $\binom{n}{k} = \dfrac{n!}{k!(n-k)!}$.

Ví dụ: 1.000 câu trả lời của chatbot, 850 câu đúng, 150 câu sai. Chọn ngẫu nhiên 2 câu để kiểm tra. Xác suất có **ít nhất một câu đúng**:

$$1 - \frac{\binom{150}{2}}{\binom{1000}{2}} = 1 - \frac{11\,175}{499\,500} \approx 0{,}978 \tag{5}$$

<a id="ky-vong"></a>
## 5. Kỳ vọng và phương sai

$$E[X] = \sum_x x\,P(X = x), \qquad \operatorname{Var}(X) = E[X^2] - (E[X])^2 \tag{6}$$

**Xúc xắc cân đối:** $E[X] = 3{,}5$; $\operatorname{Var}(X) = 91/6 - 3{,}5^2 = 35/12 \approx 2{,}917$; độ lệch chuẩn $\approx 1{,}708$.

**Bảng phân phối.** Số lỗi mỗi ngày $X$ nhận 0, 1, 2 với xác suất 0,5; 0,3; 0,2: $E[X] = 0{,}3 + 0{,}4 = 0{,}7$, $\operatorname{Var}(X) = 0{,}61$.

| Biến đổi | Kỳ vọng | Phương sai |
|---|---|---|
| $Y = aX + b$ | $aE[X] + b$ | $a^2 \operatorname{Var}(X)$ (hằng số $b$ không ảnh hưởng) |
| Ví dụ $Y = 2X + 3$ | $2(0{,}7) + 3 = 4{,}4$ | $4 \times 0{,}61 = 2{,}44$ |
| $X + Y$ hoặc $X - Y$, **độc lập** | $E[X] \pm E[Y]$ | $\operatorname{Var}(X) + \operatorname{Var}(Y)$, **luôn cộng** |

Bẫy: $\operatorname{Var}(X - Y)$ **không** phải $\operatorname{Var}(X) - \operatorname{Var}(Y)$. Với phương sai 4 và 9 thì $\operatorname{Var}(X - Y) = 13$, độ lệch chuẩn $\sqrt{13} \approx 3{,}61$ (không phải $2 + 3 = 5$).

<a id="phan-phoi"></a>
## 6. Các phân phối hay gặp

| Phân phối | Mô tả | Kỳ vọng | Ví dụ |
|---|---|---|---|
| **Nhị thức** $B(n, p)$ | Số lần thành công trong $n$ lần thử độc lập | $np$ (phương sai $np(1-p)$) | 10 câu hỏi, mỗi câu mô hình sai 20%: $P(\text{sai đúng 2 câu}) = \binom{10}{2} 0{,}2^2\, 0{,}8^8 \approx 0{,}302$ |
| **Poisson** $(\lambda)$ | Số sự kiện **đếm được** trong một khoảng thời gian | $\lambda$ (phương sai cũng là $\lambda$) | Trung bình 3 request/giây: $P(0) = e^{-3} \approx 0{,}050$; $P(2) = \tfrac{3^2}{2!}e^{-3} \approx 0{,}224$ |
| **Mũ** $(\lambda)$ | **Thời gian chờ** giữa hai sự kiện Poisson, liên tục | $1/\lambda$ | 3 request/phút: chờ trung bình 20 giây; $P(\text{chờ} > 1 \text{ phút}) = e^{-3}$ |
| **Chuẩn** $N(\mu, \sigma^2)$ | Hình chuông | $\mu$ | Xem quy tắc 68–95–99,7 dưới đây |

**Quy tắc 68–95–99,7:** khoảng 68% giá trị nằm trong $\mu \pm \sigma$, 95% trong $\mu \pm 2\sigma$, 99,7% trong $\mu \pm 3\sigma$. Độ trễ có trung bình 200 ms, độ lệch chuẩn 20 ms (giả sử chuẩn): khoảng 68% request nằm trong 180–220 ms; $P(> 240 \text{ ms}) \approx 2{,}3\%$; $P(> 260 \text{ ms}) \approx 0{,}13\%$.

Nhị thức với $n$ lớn, $p$ nhỏ, $np$ vừa phải xấp xỉ **Poisson** $(\lambda = np)$. Với $np$ và $n(1-p)$ đều đủ lớn (thường $\ge 5$) thì xấp xỉ **chuẩn**.

> **⚠️ Độ trễ thực tế thường lệch phải** (đuôi dài về phía chậm), không phải phân phối chuẩn. Vì vậy người ta theo dõi phân vị (p95, p99) thay vì chỉ trung bình và độ lệch chuẩn.

<a id="mo-ta"></a>
## 7. Trung vị, phân vị, ngoại lai

Độ trễ (ms) của 10 request: 120, 130, 135, 140, 150, 160, 170, 180, 200, **5000**.

| Thống kê | Giá trị | Nhận xét |
|---|---|---|
| Trung bình | 638,5 | Bị **một** request chậm kéo lên rất cao |
| Trung vị | 155 | Không bị ảnh hưởng bởi ngoại lai |
| p90 (theo hạng gần nhất) | 200 | 90% request nhanh hơn hoặc bằng |
| p95 (theo hạng gần nhất) | 5000 | Với 10 mẫu, p95 rơi đúng vào request chậm nhất |

- **SLO** (mục tiêu chất lượng dịch vụ) thường viết theo phân vị, ví dụ "p95 dưới 800 ms", vì người dùng cảm nhận các request chậm, không cảm nhận trung bình.
- Với ít mẫu, p95, p99 rất nhiễu, và các phần mềm có thể dùng cách nội suy khác nhau. Cần **đủ mẫu** trước khi kết luận về phân vị cao.

<a id="sai-so"></a>
## 8. Sai số chuẩn và khoảng tin cậy

Trung bình mẫu dao động quanh giá trị thật với **sai số chuẩn**

$$SE = \frac{\sigma}{\sqrt{n}} \tag{7}$$

Tăng cỡ mẫu **gấp 4** chỉ làm sai số chuẩn **giảm một nửa**. Muốn sai số giảm 10 lần thì cần gấp 100 lần dữ liệu.

**Khoảng tin cậy 95% cho một tỉ lệ:** $\hat p \pm 1{,}96\sqrt{\hat p(1-\hat p)/n}$. Khảo sát 400 người, 60% thích tính năng mới: $SE = \sqrt{0{,}6 \times 0{,}4 / 400} \approx 0{,}0245$, khoảng tin cậy khoảng **55,2% đến 64,8%**.

Ý nghĩa đúng: nếu lặp lại việc lấy mẫu nhiều lần, khoảng 95% số khoảng được tạo ra theo cách này sẽ chứa tỉ lệ thật. **Không** nói "tỉ lệ thật có 95% xác suất nằm trong khoảng này" theo cách hiểu thống kê tần suất.

**Áp dụng cho đánh giá mô hình:** mô hình A đúng 82% trên 100 câu thử, mô hình B đúng 80%. Sai số chuẩn khoảng 4 điểm phần trăm, nên chênh 2 điểm hoàn toàn có thể do ngẫu nhiên. Cần tập đánh giá lớn hơn trước khi kết luận A tốt hơn.

<a id="kiem-dinh"></a>
## 9. Kiểm định giả thuyết và p-value

- **Giả thuyết không** $H_0$: không có khác biệt (ví dụ giao diện mới không làm đổi tỉ lệ chuyển đổi).
- **p-value:** nếu $H_0$ đúng, xác suất thấy kết quả **ít nhất cực đoan như dữ liệu** là bao nhiêu.

| Phát biểu | Đúng hay sai |
|---|---|
| "p = 0,03 nghĩa là nếu không có khác biệt thật, chỉ khoảng 3% khả năng thấy chênh lệch lớn như vậy hoặc hơn" | **Đúng** |
| "p = 0,03 nghĩa là có 3% khả năng $H_0$ đúng" | Sai |
| "p = 0,03 nghĩa là có 97% khả năng giao diện mới tốt hơn" | Sai |
| "p < 0,05 nghĩa là khác biệt lớn, quan trọng" | Sai: với mẫu đủ lớn, khác biệt rất nhỏ cũng có p nhỏ. Xem **độ lớn** hiệu ứng |
| "p > 0,05 chứng minh không có khác biệt" | Sai: có thể do mẫu quá nhỏ |

| | $H_0$ đúng | $H_0$ sai |
|---|---|---|
| Bác bỏ $H_0$ | **Sai lầm loại I** (dương tính giả), xác suất $\alpha$ | Đúng; xác suất này là **power** |
| Không bác bỏ | Đúng | **Sai lầm loại II** (âm tính giả), xác suất $\beta$ |

**Power 80%** nghĩa là: nếu hiệu ứng thật đúng bằng mức đã giả định, thí nghiệm có 80% khả năng phát hiện ra nó.

**Ví dụ.** Nhóm A: 1.000/10.000 chuyển đổi (10%); nhóm B: 1.100/10.000 (11%). Kiểm định z cho hai tỉ lệ cho $z \approx 2{,}31$, $p \approx 0{,}021$: có ý nghĩa ở mức 5%. Mức tăng 1 điểm phần trăm có **đáng** để triển khai không là câu hỏi kinh doanh riêng.

<a id="ab-test"></a>
## 10. A/B test trong thực tế

**Cỡ mẫu.** Với tỉ lệ nền $p$ và mức chênh nhỏ nhất muốn phát hiện (**MDE**) $\delta$, cỡ mẫu mỗi nhóm xấp xỉ

$$n \approx \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2\, \bar p (1 - \bar p)}{\delta^2} \tag{8}$$

Với $\alpha = 0{,}05$ hai phía ($z = 1{,}96$), power 80% ($z = 0{,}84$), tỉ lệ nền 10% và muốn phát hiện mức tăng lên 12%: khoảng **3.840 người mỗi nhóm**. Điều quan trọng cần nhớ: $n$ tỉ lệ với $1/\delta^2$, nên **MDE giảm một nửa thì cỡ mẫu tăng gấp 4**.

**Ba bẫy kinh điển:**

| Bẫy | Chuyện gì xảy ra | Cách tránh |
|---|---|---|
| **Đa kiểm định** | Theo dõi 20 chỉ số độc lập ở mức 5%: xác suất có ít nhất một chỉ số "có ý nghĩa" do ngẫu nhiên là $1 - 0{,}95^{20} \approx 64\%$ | Chọn **một chỉ số chính** trước khi chạy; hiệu chỉnh (Bonferroni: $0{,}05 / 20 = 0{,}0025$) |
| **Nhìn trộm (peeking)** | Xem p-value mỗi ngày và dừng ngay khi $p < 0{,}05$ làm tỉ lệ dương tính giả tăng vọt | Cố định cỡ mẫu hoặc thời gian trước; hoặc dùng phương pháp kiểm định tuần tự |
| **Lệch tỉ lệ chia (SRM)** | Thiết kế chia 50/50 cho 20.000 người nhưng thực tế 10.300/9.700: $\chi^2 = 18$, $p \approx 0{,}00002$ | Đây là dấu hiệu **lỗi kỹ thuật** (chia nhóm, ghi log). Tìm nguyên nhân trước, không tin kết quả |

Những lưu ý khác: chạy **đủ chu kỳ tuần** (hành vi cuối tuần khác ngày thường); cẩn thận **hiệu ứng mới lạ** (người dùng bấm nhiều vì tò mò trong vài ngày đầu); đơn vị chia ngẫu nhiên (người dùng) phải khớp đơn vị phân tích.

<a id="tong-ket"></a>
## 11. Tổng kết

| Dạng | Nhớ |
|---|---|
| Có điều kiện | Mẫu số là nhóm "biết rằng"; $P(A \mid B) \ne P(B \mid A)$ |
| Bayes | Đếm trên 10.000 mẫu; tỉ lệ nền thấp thì precision thấp |
| Ít nhất một | $1 - P(\text{không lần nào})$ |
| Chuỗi bước | Nhân xác suất: $p^n$ giảm rất nhanh |
| $aX + b$ | Kỳ vọng $aE + b$, phương sai $a^2 \operatorname{Var}$ |
| Tổng/hiệu độc lập | Phương sai luôn cộng |
| Poisson / mũ | Đếm sự kiện / thời gian chờ; $E = \lambda$ / $1/\lambda$ |
| Phân vị | Dùng p95, p99 cho độ trễ; trung bình nhạy ngoại lai |
| Sai số chuẩn | $\sigma / \sqrt{n}$: gấp 4 dữ liệu, sai số giảm một nửa |
| p-value | Xác suất thấy dữ liệu cực đoan **nếu** $H_0$ đúng |
| Cỡ mẫu | $n \propto 1/\text{MDE}^2$ |
| A/B | Một chỉ số chính, không nhìn trộm, kiểm tra SRM |
