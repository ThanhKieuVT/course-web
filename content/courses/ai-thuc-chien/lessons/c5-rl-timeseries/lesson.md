<a id="boi-canh"></a>
## 1. Bài này ôn gì

> **Lưu ý:** đây là bài **bổ sung ở mức nhận biết**, không đi sâu. Mục tiêu là hiểu khái niệm, nhận ra tình huống nên dùng, làm được vài phép tính đơn giản. Không cần học thuộc thuật toán hay chứng minh. Hãy ưu tiên ôn kỹ các bài C0–C4 trước.

Hai chủ đề:

- **Học tăng cường (RL):** agent, phần thưởng, chiết khấu, khám phá và khai thác, Q-learning ở mức một bước cập nhật, bandit, RLHF.
- **Chuỗi thời gian:** xu hướng và mùa vụ, baseline, làm trơn hàm mũ, ARIMA ở mức ý nghĩa ký hiệu, đặc trưng trễ, đánh giá đúng cách.

<a id="rl"></a>
## 2. Học tăng cường: các khái niệm

**Agent** quan sát **trạng thái**, chọn **hành động**, nhận **phần thưởng** từ **môi trường**, rồi sang trạng thái mới. Mục tiêu là học **chính sách** (chọn hành động nào ở trạng thái nào) để tổng phần thưởng về lâu dài lớn nhất.

| So với | Khác biệt |
|---|---|
| Học có giám sát | Không có "đáp án đúng" cho từng bước, chỉ có phần thưởng, thường đến **muộn** (thắng/thua ở cuối ván) |
| Học không giám sát | Có tín hiệu phần thưởng để tối ưu |

**Chiết khấu:** phần thưởng tương lai được nhân với $\gamma$ (0 đến 1) cho mỗi bước:

$$G = r_1 + \gamma r_2 + \gamma^2 r_3 + \dots$$

- $\gamma = 0{,}9$, ba bước đều thưởng 1: $G = 1 + 0{,}9 + 0{,}81 = 2{,}71$.
- Thưởng 1 mãi mãi: $G = 1/(1 - \gamma) = 10$.
- $\gamma$ nhỏ thì agent "ngắn hạn", $\gamma$ gần 1 thì nhìn xa.

**Khám phá và khai thác:** chỉ chọn hành động đang tốt nhất thì không bao giờ biết hành động khác có tốt hơn không. **$\varepsilon$-greedy:** với xác suất $\varepsilon$ chọn ngẫu nhiên, còn lại chọn hành động tốt nhất. Với $\varepsilon = 0{,}1$ và 4 hành động, xác suất chọn hành động tốt nhất là $0{,}9 + 0{,}1/4 = 0{,}925$ (vì lúc chọn ngẫu nhiên vẫn có thể trúng nó).

<a id="q-learning"></a>
## 3. Q-learning (một bước cập nhật)

$Q(s, a)$ ước lượng tổng phần thưởng nếu ở trạng thái $s$ chọn hành động $a$ rồi hành động tốt về sau. Sau mỗi bước, cập nhật về phía "phần thưởng vừa nhận + giá trị tốt nhất của trạng thái mới":

$$Q(s,a) \leftarrow Q(s,a) + \alpha\big[r + \gamma \max_{a'} Q(s', a') - Q(s,a)\big]$$

Ví dụ: $Q(s,a) = 2$, nhận $r = 1$, $\max Q(s', \cdot) = 5$, $\gamma = 0{,}9$, $\alpha = 0{,}1$: $Q \leftarrow 2 + 0{,}1 \times (1 + 4{,}5 - 2) = 2{,}35$.

Khi trạng thái quá nhiều (ảnh màn hình game), dùng mạng nơ-ron xấp xỉ $Q$ (**DQN**). Các họ khác: **policy gradient** học trực tiếp chính sách; **PPO** là thuật toán phổ biến, cũng được dùng trong RLHF.

<a id="ung-dung-rl"></a>
## 4. Khi nào dùng RL, khi nào không

| Tình huống | Gợi ý |
|---|---|
| Chọn 1 trong vài phương án (banner, giá khuyến mãi), mỗi lần thấy kết quả ngay, không có "trạng thái" kéo dài | **Multi-armed bandit**: giống A/B test nhưng tự dồn lưu lượng sang phương án tốt trong lúc chạy, bớt "mất" doanh thu cho phương án kém |
| Chuỗi quyết định ảnh hưởng nhau (robot, điều khiển, game, tối ưu tồn kho nhiều kỳ) | RL, thường cần **mô phỏng** để thử hàng triệu lần |
| Có sẵn nhãn đúng cho từng mẫu | Học có giám sát, đừng dùng RL |
| Căn chỉnh LLM theo sở thích người dùng | RLHF (mô hình thưởng + PPO) hoặc DPO (bài C2) |

Rủi ro điển hình: **reward hacking**: agent tối ưu đúng con số nhưng sai ý định. Ví dụ thưởng theo "thời gian xem" khiến hệ gợi ý đẩy nội dung giật gân. Hành động trong thế giới thật có thể tốn kém hoặc nguy hiểm khi khám phá, nên cần mô phỏng, giới hạn an toàn và con người giám sát.

<a id="chuoi-thoi-gian"></a>
## 5. Chuỗi thời gian: thành phần và baseline

Một chuỗi (doanh số theo ngày) thường gồm:

- **Xu hướng:** tăng hoặc giảm dài hạn.
- **Mùa vụ:** lặp theo chu kỳ cố định (cuối tuần, Tết, tháng lương).
- **Nhiễu:** phần còn lại.

Trước khi dùng mô hình phức tạp, luôn so với **baseline**:

| Baseline | Dự báo | Hợp khi |
|---|---|---|
| **Naive** | Bằng giá trị gần nhất | Chuỗi như bước ngẫu nhiên (giá cổ phiếu) |
| **Seasonal naive** | Bằng giá trị cùng kỳ trước (thứ Hai tuần trước) | Có mùa vụ rõ |
| **Trung bình trượt** | Trung bình $k$ kỳ gần nhất: 120, 130, 110 cho dự báo 120 | Chuỗi khá ổn định |

**Làm trơn hàm mũ:** mức mới $= \alpha \times$ quan sát mới $+ (1 - \alpha) \times$ mức cũ. Với $\alpha = 0{,}5$, mức 100, quan sát 120: mức mới 110. $\alpha$ lớn thì phản ứng nhanh với thay đổi nhưng nhạy nhiễu. Bản mở rộng **Holt-Winters** thêm xu hướng và mùa vụ.

<a id="arima"></a>
## 6. ARIMA và cách dùng ML cho chuỗi thời gian

**Tính dừng** (stationary): trung bình, phương sai không đổi theo thời gian. Nhiều mô hình cổ điển cần chuỗi dừng; chuỗi có xu hướng thì lấy **sai phân** (giá trị hôm nay trừ hôm qua).

**ARIMA(p, d, q)** chỉ cần nhớ ý nghĩa ký hiệu:

- **p (AR):** dùng $p$ giá trị **quá khứ** của chuỗi.
- **d (I):** số lần lấy **sai phân** để chuỗi dừng.
- **q (MA):** dùng $q$ **sai số dự báo** quá khứ.

SARIMA thêm phần mùa vụ. Các thư viện như Prophet tách xu hướng, mùa vụ, ngày lễ, dễ dùng cho bài toán kinh doanh.

**Dùng mô hình ML (boosting)** cho chuỗi thời gian: biến bài toán thành dạng bảng bằng **đặc trưng trễ** (doanh số 1 ngày, 7 ngày trước), **trung bình trượt của quá khứ**, ngày trong tuần, ngày lễ, khuyến mãi. Bẫy: đặc trưng phải **chỉ nhìn về quá khứ** so với thời điểm dự báo (bài C1). Dự báo 7 ngày tới thì không được dùng doanh số "hôm qua" cho ngày thứ 7, vì lúc dự báo chưa có.

<a id="danh-gia-ts"></a>
## 7. Đánh giá dự báo

- **Chia theo thời gian, không ngẫu nhiên:** train đến tháng 6, kiểm tra tháng 7; rồi lặp lại cho các tháng sau (**backtesting**, rolling origin).
- **Chỉ số:** MAE, RMSE (bài C1) và **MAPE** = trung bình $\lvert \text{thực} - \text{dự báo} \rvert / \lvert \text{thực} \rvert$. Ví dụ thực 100 và 200, dự báo 110 và 180: MAPE $= (10\% + 10\%)/2 = 10\%$.
- **Bẫy của MAPE:** giá trị thực bằng 0 hoặc rất nhỏ (sản phẩm bán ít) thì MAPE bùng nổ hoặc không xác định; dùng MAE, WAPE hoặc so với baseline.
- Báo **khoảng dự báo** (ví dụ 80%), không chỉ một con số: quyết định nhập hàng cần biết mức không chắc chắn.
- Sự kiện bất thường (dịch bệnh, khuyến mãi lớn) làm quan hệ cũ không còn đúng: đây là concept drift (bài C4).

<a id="tong-ket"></a>
## 8. Tổng kết

| Câu hỏi | Trả lời nhanh |
|---|---|
| RL khác học có giám sát? | Chỉ có phần thưởng, thường đến muộn; agent tự thử |
| Tổng chiết khấu? | $\sum \gamma^t r_t$; thưởng 1 mãi mãi thì $1/(1-\gamma)$ |
| $\varepsilon$-greedy? | Xác suất $\varepsilon$ chọn ngẫu nhiên để khám phá |
| Cập nhật Q? | $Q + \alpha(r + \gamma \max Q' - Q)$ |
| Bandit? | A/B test tự dồn lưu lượng sang phương án tốt |
| Reward hacking? | Tối ưu đúng con số, sai ý định |
| Baseline dự báo? | Naive, seasonal naive, trung bình trượt |
| ARIMA(p, d, q)? | Số giá trị quá khứ, số lần sai phân, số sai số quá khứ |
| ML cho chuỗi thời gian? | Đặc trưng trễ, chỉ nhìn quá khứ, chia theo thời gian |
| MAPE? | Lỗi phần trăm; hỏng khi giá trị thực gần 0 |
