<a id="boi-canh"></a>
## 1. Bối cảnh: optimizer làm gì?

Sau mỗi lần backpropagation tính xong gradient, **optimizer** quyết định tham số $W$ được cập nhật theo **hướng nào** và **dài bao nhiêu**. Giữ nguyên mô hình, dữ liệu và loss, chỉ cần đổi optimizer hoặc learning rate là quá trình huấn luyện đã có thể khác hẳn.

Huấn luyện là bài toán tìm $W$ làm hàm mất mát $f(W)$ nhỏ nhất. Với hàng triệu tham số, ta không "nhìn" được toàn bộ bề mặt loss. Optimizer chỉ biết gradient tại vị trí hiện tại và, tùy thuật toán, thêm thông tin từ các bước trước.

<div class="figrow"><figure class="fig"><img src="img/slide-04.webp" alt="<b>Bức tranh tổng thể" loading="lazy"><figcaption><b>Bức tranh tổng thể.</b> Trái: dữ liệu đi qua các layer thành prediction, so với label ra loss; optimizer dùng loss (qua gradient) để cập nhật các layer. Phải: quan hệ giữa các optimizer trong bài, SGD → SGD+Momentum; SGD → AdaGrad → RMSprop → Adam → AdamW; Momentum góp vào Adam.<span class="src">Slide 4</span></figcaption></figure><figure class="fig"><img src="img/reading-h02.webp" alt="<b>Một bước huấn luyện" loading="lazy"><figcaption><b>Một bước huấn luyện.</b> Optimizer đứng giữa: nhận gradient từ backpropagation và quyết định cập nhật tham số của mô hình ra sao.<span class="src">Bài đọc, Hình 2</span></figcaption></figure></div>

| Trở ngại | Ảnh hưởng đến huấn luyện |
|---|---|
| **Local minimum** | Dừng ở một thung lũng nông dù còn vùng tốt hơn. |
| **Saddle point** | Gradient gần 0 nên bước cập nhật rất nhỏ, quá trình học chững lại. |
| **High curvature** | Độ dốc khác nhau rất nhiều giữa các hướng: learning rate hợp với hướng này lại quá lớn với hướng kia, gây dao động. |

<div class="figrow"><figure class="fig"><img src="img/reading-h01.webp" alt="<b>Hai kiểu bề mặt loss" loading="lazy"><figcaption><b>Hai kiểu bề mặt loss.</b> (a) Gồ ghề, nhiều vùng trũng, vùng phẳng và sườn dốc: giống loss của mạng nơ-ron. (b) Trơn, dạng lòng chảo: trường hợp dễ, đi xuống là tới đáy.<span class="src">Bài đọc, Hình 1</span></figcaption></figure><figure class="fig"><img src="img/slide-06.webp" alt="<b>Ba điểm cần nhận ra trên cùng một bề mặt:</b> local minimum (thung lũng nông), global minimum (thung lũng sâu nhất) và saddle point (yên ngựa: hướng này đi lên, hướng kia đi xuống)" loading="lazy"><figcaption><b>Ba điểm cần nhận ra trên cùng một bề mặt:</b> local minimum (thung lũng nông), global minimum (thung lũng sâu nhất) và saddle point (yên ngựa: hướng này đi lên, hướng kia đi xuống).<span class="src">Slide 6</span></figcaption></figure></div>

Mọi optimizer trong bài nhận **cùng một đầu vào là gradient**. Chúng chỉ khác nhau ở cách biến gradient thành bước cập nhật:

- nhân gradient với một hằng số (GD, SGD),
- nhớ lại các gradient trước (Momentum, Nesterov),
- chia gradient theo độ lớn riêng của từng tham số (AdaGrad, RMSProp, Adam, AdamW).

> **🧭 Mạch bài học:** Mỗi phương pháp ra đời để sửa một điểm yếu của phương pháp trước. GD chậm khi hàm dốc theo hướng này mà thoải theo hướng kia, nên có Newton. Newton quá đắt với mạng nơ-ron. Gradient trên toàn bộ dữ liệu cũng đắt, nên có SGD. Hướng đi của SGD có nhiễu, nên có Momentum. Cần bước riêng cho từng tham số, nên có AdaGrad, RMSProp rồi Adam. Cuối cùng, L2 trong Adam bị sai lệch, nên có AdamW.

### Ký hiệu dùng trong bài

| Ký hiệu | Ý nghĩa |
|---|---|
| $W_t$ | Tham số sau bước cập nhật thứ $t$; $W_0$ là điểm khởi tạo |
| $dW_t$ | Gradient $\nabla f(W_{t-1})$ tính trước bước thứ $t$ |
| $\alpha, \alpha_t$ (slide: $\eta$) | Learning rate (độ dài bước) |
| $V_t$ (slide: $m_t$) | Trung bình trượt của gradient (Momentum, Adam) |
| $S_t$ (slide: $v_t, s_t$) | Trung bình trượt của bình phương gradient (RMSProp, Adam) |
| $R_t$ | Tổng tích lũy bình phương gradient (AdaGrad) |
| $\beta, \beta_1, \beta_2, \gamma, \rho$ | Hệ số "trí nhớ" của trung bình trượt |
| $\epsilon$ | Hằng số rất nhỏ để tránh chia cho 0 |
| $\lambda', \lambda$ | Hệ số L2 regularization ($\lambda'$) và weight decay ($\lambda$) |

> **⚠️ Lưu ý ký hiệu:** Slide và bài đọc dùng tên khác nhau cho cùng một đại lượng. Ví dụ, trong slide $v_t$ của Adam là trung bình bình phương gradient, tức $S_t$ trong bài đọc. Với vector, bình phương, căn và phép chia đều tính **theo từng phần tử**.

<a id="toi-uu-khong-rang-buoc"></a>
## 2. Bài toán tối ưu không ràng buộc

$$\min_{W \in \mathbb{R}^n} f(W)$$

**Một biến.** Lấy $f(w) = (w-3)^2$, ta có $f'(w) = 2(w-3)$:

- Tại $w=5$, $f'(5) = 4 > 0$: tăng $w$ thì $f$ tăng, nên phải **giảm** $w$ (đi sang trái).
- Tại $w=1$, $f'(1) = -4 < 0$: phải **tăng** $w$ (đi sang phải).
- Tại $w=3$, $f'(3)=0$: đây là đáy.

Quy luật chung là đi **ngược dấu đạo hàm**.

<figure class="fig narrow"><img src="img/reading-h03.webp" alt="<b>Đọc dấu đạo hàm để biết hướng đi" loading="lazy"><figcaption><b>Đọc dấu đạo hàm để biết hướng đi.</b> Tại $w=1$, $f'=-4<0$ nên đi sang phải; tại $w=5$, $f'=4>0$ nên đi sang trái; tại $w=3$, $f'=0$: đã ở đáy.<span class="src">Bài đọc, Hình 3</span></figcaption></figure>

**Nhiều biến.** Ghép các đạo hàm riêng lại thành gradient:

$$\nabla f(W) = \left[\frac{\partial f}{\partial w_1}, \dots, \frac{\partial f}{\partial w_n}\right]^\top$$

Với $f(w_1,w_2) = w_1^2 + 3w_2^2$, gradient là $\nabla f = (2w_1, 6w_2)$. Tại $(1,1)$, gradient bằng $(2, 6)$: hàm dốc theo $w_2$ gấp 3 lần theo $w_1$.

Tại cực tiểu nằm trong miền xác định (và hàm khả vi tại đó), $\nabla f(W^\star) = 0$.

- Nếu $f$ **lồi**, mọi điểm có gradient bằng 0 đều là cực tiểu toàn cục.
- Với loss của mạng nơ-ron (không lồi), gradient bằng 0 có thể là cực tiểu cục bộ hoặc **điểm yên ngựa**: theo hướng này hàm tăng, theo hướng khác hàm giảm.

Vì thường không giải trực tiếp được $\nabla f = 0$, ta **lặp**: bắt đầu từ $W_0$, tính $W_1, W_2, \dots$ cho tới khi loss đủ nhỏ, loss không giảm nữa, hoặc hết số bước tối đa.

<a id="phuong-phap-descent"></a>
### 2.1. Phương pháp descent

Mỗi bước có dạng

$$W_t = W_{t-1} + \alpha_t\,\Delta W_t, \qquad \alpha_t > 0$$

với $\Delta W_t$ là **hướng cập nhật** và $\alpha_t$ là **độ dài bước** (learning rate). Khi $\alpha$ nhỏ, ta có xấp xỉ $f(W + \alpha\Delta W) \approx f(W) + \alpha\,\nabla f(W)^\top \Delta W$. Vì vậy:

$$\Delta W \text{ là hướng đi xuống} \iff \nabla f(W)^\top \Delta W < 0$$

Nói cách khác, hướng đi phải tạo với $-\nabla f$ một góc nhỏ hơn $90^\circ$.

> **💡 Ví dụ:** Lấy $f = w_1^2 + 3w_2^2$ tại $(1,1)$, gradient là $(2,6)$.
> - Hướng $(-1, 0)$: tích vô hướng bằng $-2 < 0$, nên **đi xuống**.
> - Hướng $(1,-0.1)$: tích vô hướng bằng $2 - 0.6 = 1.4 > 0$, nên một bước nhỏ sẽ làm $f$ **tăng**.

<figure class="fig"><img src="img/reading-h04.webp" alt="<b>Vùng các hướng đi xuống" loading="lazy"><figcaption><b>Vùng các hướng đi xuống.</b> Tại $(1,1)$, gradient là $(2,6)$. Mọi hướng nằm trong nửa hình tròn màu xanh (góc với $-\nabla f$ nhỏ hơn $90^\circ$) đều đi xuống: $(-1,0)$ nằm trong, $(1,-0.1)$ nằm ngoài.<span class="src">Bài đọc, Hình 4</span></figcaption></figure>

<a id="line-search"></a>
### 2.2. Chọn độ dài bước bằng line search

Khi đã cố định $W$ và $\Delta W$, $f(W+\alpha\Delta W)$ chỉ còn phụ thuộc vào $\alpha$.

- **Exact line search:** tìm $\alpha$ làm giá trị này nhỏ nhất.
- **Backtracking line search:**
  1. Thử $\alpha = 1$.
  2. Chấp nhận nếu mức giảm thực tế đạt ít nhất tỉ lệ $a$ của mức giảm dự đoán từ gradient.
  3. Nếu chưa đạt, gán $\alpha \leftarrow \beta\alpha$ rồi thử lại (với $\beta \in (0,1)$).

> **💡 Ví dụ:** $f=(w-3)^2$ tại $w=5$, $\Delta w = -4$, $a=0.3$, $\beta = 0.5$. Mức giảm dự đoán là $16\alpha$, nên ngưỡng chấp nhận là $4 - 0.3\cdot16\alpha$.
> - $\alpha = 1$: đến $w=1$, $f=4$, lớn hơn ngưỡng $-0.8$, nên **bị loại**.
> - $\alpha=0.5$: đến $w=3$, $f=0$, nhỏ hơn ngưỡng $1.6$, nên **được chấp nhận**.

<figure class="fig"><img src="img/reading-h05.webp" alt="<b>Backtracking line search" loading="lazy"><figcaption><b>Backtracking line search.</b> (a) Bước $\alpha=1$ nhảy qua đáy tới $w=1$ ($f=4$, bị loại); bước $\alpha=0.5$ tới đúng đáy. (b) Một bước được nhận khi đường cong $f$ nằm dưới đường ngưỡng $4-0.3\cdot16\alpha$.<span class="src">Bài đọc, Hình 5</span></figcaption></figure>

Trong deep learning, mỗi lần thử một $\alpha$ là một lần chạy mô hình trên dữ liệu, rất tốn kém. Vì vậy người ta thường chọn learning rate từ trước hoặc dùng **lịch learning rate** (Mục 3.3).

<a id="gradient-descent"></a>
## 3. Gradient Descent

Chọn $\Delta W = -\nabla f(W)$ và một learning rate cố định:

$$W_t = W_{t-1} - \alpha\, dW_t, \qquad dW_t = \nabla f(W_{t-1})$$

Hướng này luôn đi xuống, vì $\nabla f^\top(-\nabla f) = -\|\nabla f\|^2 < 0$. Trong mọi hướng có cùng độ dài, đây là hướng làm $f$ giảm nhanh nhất, nên GD còn gọi là **steepest descent**.

Vòng lặp (theo slide) gồm 3 bước: **khởi tạo $x$ → tính đạo hàm tại $x$ → dịch $x$ ngược hướng đạo hàm**, rồi quay lại bước hai.

<figure class="fig"><img src="img/slide-14.webp" alt="<b>Gradient descent bằng hình" loading="lazy"><figcaption><b>Gradient descent bằng hình.</b> Tại điểm khởi tạo, $\frac{dJ}{d\theta}>0$ nên dịch $\theta$ sang trái. Lặp lại, mỗi lần đều đi ngược dấu đạo hàm, các chấm đỏ trượt dần xuống thung lũng. Khi $\frac{dJ}{d\theta}<0$ thì dịch sang phải.<span class="src">Slide 14</span></figcaption></figure>

> **💡 Ví dụ (bài đọc):** $f(w) = (w-3)^2$, $\alpha = 0.25$, $w_0 = 5$.
> - $f'(5)=4$, nên $w_1 = 5 - 0.25\cdot 4 = 4$.
> - $w_2 = 3.5$, $w_3 = 3.25$.
>
> Khoảng cách tới đáy giảm một nửa sau mỗi bước, và bước đi tự ngắn lại khi đến gần đáy.

> **💡 Ví dụ (slide):** $f(x) = x^2$, $x_0 = 70$, $\eta = 0.1$. Mỗi bước $x \leftarrow x - 0.1\cdot 2x = 0.8x$, nên $x$ đi qua $70 \to 56 \to 44.8 \to 35.84 \to 28.672$. Sau 1000 bước, $x_{1000} \approx 10^{-38}$.

<figure class="fig"><img src="img/slide-17.webp" alt="<b>Bảng tính tay của ví dụ trên" loading="lazy"><figcaption><b>Bảng tính tay của ví dụ trên.</b> Mỗi ô là một bước: tính $f'(x)$, rồi $x_{t}=x_{t-1}-\eta f'(x_{t-1})$. Bước đi ngắn dần vì đạo hàm nhỏ dần khi tới gần đáy.<span class="src">Slide 17</span></figcaption></figure>

<div class="figrow"><figure class="fig"><img src="img/reading-h06.webp" alt="<b>Bề mặt loss dùng cho các demo của bài đọc" loading="lazy"><figcaption><b>Bề mặt loss dùng cho các demo của bài đọc.</b> Nhiều thung lũng nông và một thung lũng sâu.<span class="src">Bài đọc, Hình 6</span></figcaption></figure><figure class="fig"><img src="img/reading-h07.webp" alt="<b>GD trên bề mặt đó</b> (trái: 3D, phải: đường mức nhìn từ trên)" loading="lazy"><figcaption><b>GD trên bề mặt đó</b> (trái: 3D, phải: đường mức nhìn từ trên). Thuật toán đi theo sườn dốc gần nhất và <b>dừng ở một cực tiểu cục bộ</b>.<span class="src">Bài đọc, Hình 7</span></figcaption></figure></div>

<a id="learning-rate"></a>
### 3.1. Learning rate và độ cong

Thử với hàm $f(x) = c\,x^2$ và $\eta = 0.1$. Ta có $x \leftarrow (1 - 2c\eta)\,x$:

| Hàm | Hệ số nhân mỗi bước | Hiện tượng |
|---|---|---|
| $x^2$ | $0.8$ | Hội tụ đều |
| $9x^2$ | $1 - 1.8 = -0.8$ | Đổi dấu liên tục, **dao động** nhưng vẫn hội tụ |
| $20x^2$ | $1 - 4 = -3$ | **Phân kỳ**: $2 \to -6 \to 18 \to -54 \to 162$ |

<div class="figrow"><figure class="fig"><img src="img/slide-30.webp" alt="<b>Dao động trên f=9x^2, \eta=0" loading="lazy"><figcaption><b>Dao động trên $f=9x^2$, $\eta=0.1$.</b> $x$ nhảy qua lại hai bên đáy nhưng vẫn hội tụ. Đồ thị phải: gradient (xanh) đổi dấu liên tục và tắt dần.<span class="src">Slide 30</span></figcaption></figure><figure class="fig"><img src="img/slide-37.webp" alt="<b>Cùng điểm xuất phát x_0=3, bốn learning rate" loading="lazy"><figcaption><b>Cùng điểm xuất phát $x_0=3$, bốn learning rate.</b> $\eta=0.01$ văng xa ($x_1=-84$), $\eta=0.001$ tới $-5.757$, $\eta=0.0005$ tới $-1.3785$ gần đáy, còn $\eta=0.0001$ chỉ nhích tới $2.1243$.<span class="src">Slide 37</span></figcaption></figure></div>

Learning rate phù hợp phụ thuộc vào **độ cong** của hàm. Trên hàm hợp $g(f(x))$ trong slide, $g'(3) = 8757$:

- $\eta = 0.01$ nhảy văng ra $x_1 = -84$,
- $\eta = 0.0005$ đưa ngay $x_1 \approx -1.38$, gần đáy.

**Hàm hai biến.** Xét hàm dùng xuyên suốt bài:

$$f(w_1,w_2) = 0.1\,w_1^2 + 2\,w_2^2, \qquad \nabla f = (0.2\,w_1,\; 4\,w_2) \tag{5}$$

Mỗi tọa độ cập nhật độc lập: $w_1 \leftarrow (1-0.2\alpha)w_1$ và $w_2 \leftarrow (1-4\alpha)w_2$. Một tọa độ hội tụ khi và chỉ khi $|\text{hệ số}| < 1$:

- $w_2$ cần $0 < \alpha < 0.5$,
- $w_1$ cần $0 < \alpha < 10$,
- để **cả hai** cùng hội tụ, phải có $0<\alpha<0.5$.

> **💡 Ví dụ với $\alpha = 0.4$, xuất phát từ $W_0 = (-5,-2)$:**
> - Hệ số của $w_1$ là $0.92$, của $w_2$ là $-0.6$.
> - $w_2$: $-2 \to 1.2 \to -0.72$, đổi dấu mỗi bước (zigzag) và giảm 40% mỗi lần.
> - $w_1$ chỉ giảm 8% mỗi bước: $-5 \to -4.6 \to -4.232$.
>
> Sau 30 bước, $w_2 \approx 10^{-7}$ nhưng $w_1 \approx -0.41$. Nếu tăng $\alpha$ lên $0.52$, hệ số của $w_2$ thành $-1.08$, và $w_2$ **phân kỳ**.

<figure class="fig"><img src="img/reading-h08.webp" alt="<b>Ba learning rate trên hàm (5)</b>, xuất phát từ (-5,-2) (hình thoi)" loading="lazy"><figcaption><b>Ba learning rate trên hàm (5)</b>, xuất phát từ $(-5,-2)$ (hình thoi). $\alpha=0.1$: an toàn nhưng chậm. $\alpha=0.4$: zigzag theo trục dốc $w_2$. $\alpha=0.52$: phân kỳ theo $w_2$. Trục ngang thoải ($w_1$) luôn đi chậm.<span class="src">Bài đọc, Hình 8</span></figcaption></figure>

**Condition number** $\kappa$ là tỉ số giữa độ cong lớn nhất và nhỏ nhất. Với hàm (5), $\kappa = 4/0.2 = 20$.

- $\kappa = 1$: các đường mức là đường tròn, và $-\nabla f$ chỉ thẳng về tâm.
- $\kappa$ lớn: các đường mức là elip dẹt. Learning rate đủ nhỏ để không phân kỳ theo hướng cong nhiều lại khiến hướng còn lại đi rất chậm.

Ngay cả khi dùng exact line search, sai số vẫn chỉ giảm theo cận

$$f(W_t) - f(W^\star) \le c^t\,\big(f(W_0)-f(W^\star)\big), \qquad c = 1 - \frac{m}{M}$$

Với $m=0.2$ và $M=4$, ta có $c=0.95$. Khi $M/m$ càng lớn, $c$ càng gần 1 và cận này giảm càng chậm.

<div class="playground" data-preset="ellipse"></div>

<a id="lr-decay"></a>
### 3.2. Learning rate decay (từ slide)

Thay vì giữ cố định, ta có thể **giảm dần** learning rate theo lịch định sẵn:

- **Step decay:** cứ sau mỗi chu kỳ $p$ iteration thì chia cho $k$: nếu $i \bmod p = 0$ thì $\eta \leftarrow \eta / k$. Ví dụ $\eta = 0.2 \to 0.1 \to 0.05$ với $p=20$, $k=2$.
- **Exponential decay:** $\eta = \eta_0 \times \lambda^{s/k}$, tức `initial_lr * decay_rate ^ (step / decay_steps)`. Với $\eta_0 = 0.2$ và $\lambda = 0.9$: khi $k = 5$, learning rate giảm từ từ; khi $k=1$, nó gần về 0 sau khoảng 40 bước.

<div class="figrow"><figure class="fig"><img src="img/slide-44.webp" alt="<b>Step decay:</b> \eta=0" loading="lazy"><figcaption><b>Step decay:</b> $\eta=0.2$, cứ 20 iteration chia đôi: $0.2\to0.1\to0.05$.<span class="src">Slide 44</span></figcaption></figure><figure class="fig"><img src="img/slide-46.webp" alt="<b>Exponential decay</b> \eta=\eta_0\lambda^{s/k} với \eta_0=0" loading="lazy"><figcaption><b>Exponential decay</b> $\eta=\eta_0\lambda^{s/k}$ với $\eta_0=0.2$, $\lambda=0.9$: $k=5$ giảm từ từ (trái), $k=1$ giảm rất nhanh (phải).<span class="src">Slide 46</span></figcaption></figure></div>

Trong PyTorch, các lịch này nằm trong `torch.optim.lr_scheduler`.

> **🤔 Câu hỏi thảo luận (slide):** Learning rate decay và AdaGrad đều làm bước đi nhỏ dần. Chúng khác nhau ở đâu?
>
> Decay giảm theo **thời gian**, giống nhau cho mọi tham số và không nhìn vào gradient. AdaGrad giảm theo **lịch sử gradient của từng tham số**.

<a id="newton"></a>
## 4. Phương pháp Newton

Với một biến, Newton dựng một parabol có cùng giá trị, độ dốc và độ cong với $f$ tại $w$, rồi nhảy tới đáy của parabol đó:

$$w_{\text{mới}} = w - \frac{f'(w)}{f''(w)}$$

Như vậy đạo hàm được **chia cho độ cong** thay vì nhân với một learning rate chọn tay:

- chỗ cong nhiều thì bước tự ngắn lại,
- chỗ thoải thì bước tự dài ra.

Với $f=(w-3)^2$ tại $w=5$: $5 - 4/2 = 3$, đến đáy sau đúng một bước, vì $f$ vốn đã là một parabol.

Với nhiều biến, độ cong được mô tả bằng ma trận **Hessian** $\nabla^2 f(W)$:

$$\Delta W_{nt} = -\nabla^2 f(W)^{-1}\,\nabla f(W), \qquad W_t = W_{t-1} + \alpha_t\,\Delta W_{nt}$$

- $\alpha_t = 1$ gọi là *pure Newton*; $\alpha_t \le 1$ chọn bằng backtracking gọi là *damped Newton*.
- Khi Hessian xác định dương, bước Newton luôn là hướng đi xuống.

> **💡 Ví dụ trên hàm (5):** Hessian là $\text{diag}(0.2, 4)$. Tại $(-5,-2)$, gradient là $(-1,-8)$, nên
> $$\Delta W = -(-1/0.2,\ -8/4) = (5, 2) \;\Rightarrow\; W_1 = (0,0)$$
> Bước Newton tới **nghiệm ngay sau 1 bước**. Với $\alpha_t = 0.5$: $(-5,-2)\to(-2.5,-1)\to(-1.25,-0.5)$, cả hai tọa độ giảm cùng tốc độ và $f$ giảm 4 lần mỗi bước.

<figure class="fig"><img src="img/reading-h09.webp" alt="<b>GD và Newton trên hàm (5)" loading="lazy"><figcaption><b>GD và Newton trên hàm (5).</b> Trái: GD ($\alpha=0.4$) đi zigzag; Newton đi thẳng về nghiệm, với $\alpha_t=1$ chỉ cần một bước. Phải: $f(W_t)$ theo thang log, Newton giảm nhanh hơn hẳn.<span class="src">Bài đọc, Hình 9</span></figcaption></figure>

**Ưu điểm:**
1. Không phụ thuộc cách chọn đơn vị đo của tham số, nên condition number không làm nó chậm như GD.
2. **Hội tụ bậc hai** khi đã gần nghiệm: sai số đi từ $10^{-2}$ xuống $10^{-4}$ rồi $10^{-8}$.

**Cái giá phải trả:**
- Hessian có $n^2$ phần tử, và giải hệ phương trình tốn cỡ $n^3$ phép tính. Với $n=10^6$, Hessian có $10^{12}$ phần tử, khoảng **4 TB** nếu mỗi phần tử 4 byte.
- Tại saddle point, Hessian có độ cong âm, nên bước Newton có thể **đi lên**.
- Gradient trong deep learning có nhiễu, và ước lượng Hessian từ dữ liệu nhiễu còn khó hơn.

<a id="sgd"></a>
## 5. Stochastic Gradient Descent và mini-batch

Loss là trung bình trên $N$ mẫu, nên gradient đúng cũng là trung bình của $N$ gradient:

$$J(W) = \frac{1}{N}\sum_{i=1}^N L(x^{(i)}, y^{(i)}, W), \qquad \nabla J(W) = \frac{1}{N}\sum_{i=1}^N \nabla L(x^{(i)}, y^{(i)}, W)$$

Full-batch GD phải forward và backward trên cả $N$ mẫu (FashionMNIST có $N = 60{,}000$) mà chỉ được **một** lần cập nhật. SGD ước lượng gradient trên một mini-batch $\mathcal B$ gồm $m$ mẫu:

$$g = \frac{1}{m}\sum_{i\in\mathcal B}\nabla L(x^{(i)}, y^{(i)}, W), \qquad W_t = W_{t-1} - \alpha\, g$$

- Nếu mỗi mẫu có cùng khả năng được chọn, $g$ **đúng về trung bình**: kỳ vọng của $g$ bằng $\nabla J(W)$.
- Phương sai của $g$ giảm tỉ lệ với $1/m$. Batch lớn cho ước lượng ổn định hơn, nhưng mỗi bước tốn hơn.
- **Iteration** là một lần cập nhật. **Epoch** là một lượt qua toàn bộ dữ liệu, gồm $\lceil N/m\rceil$ iteration. Ví dụ: $\lceil 60000/512\rceil = 118$ iteration, trong đó batch cuối chỉ có 96 mẫu.
- Slide so sánh ba trường hợp: **1-sample** (loss rung mạnh), **m-sample** (rung nhẹ), **N-sample** (mượt).
- Nhiễu không biến mất tại điểm tối ưu, nên SGD thường cần **giảm learning rate** ở cuối quá trình huấn luyện. Bù lại, nhiễu có thể giúp thoát khỏi thung lũng nông hoặc vùng yên ngựa.

<div class="figrow"><figure class="fig"><img src="img/slide-25.webp" alt="<b>Loss theo iteration</b> khi ước lượng gradient bằng 1 mẫu (rung mạnh, xem ô phóng to), m mẫu (rung nhẹ) và cả N mẫu (mượt)" loading="lazy"><figcaption><b>Loss theo iteration</b> khi ước lượng gradient bằng 1 mẫu (rung mạnh, xem ô phóng to), $m$ mẫu (rung nhẹ) và cả $N$ mẫu (mượt).<span class="src">Slide 25</span></figcaption></figure><figure class="fig"><img src="img/reading-h10.webp" alt="<b>150 lần cập nhật</b> cho hồi quy \hat y = wx+b trên 200 mẫu tổng hợp" loading="lazy"><figcaption><b>150 lần cập nhật</b> cho hồi quy $\hat y = wx+b$ trên 200 mẫu tổng hợp. Full-batch ($m=200$) đi mượt; mini-batch $m=16$ hơi rung; $m=1$ rung mạnh quanh nghiệm (ngôi sao).<span class="src">Bài đọc, Hình 10</span></figcaption></figure></div>

<a id="ewa"></a>
## 6. Momentum và Nesterov

### 6.1. Trung bình trượt: SMA và EMA (slide)

- **SMA** (simple moving average): trung bình của $k$ giá trị gần nhất. Phải lưu cả cửa sổ $k$ giá trị.
- **EMA** (exponentially weighted average): $V_t = \rho V_{t-1} + (1-\rho)s_t$. Chỉ cần lưu **một** biến.

Khai triển EMA với $V_0 = 0$:

$$V_3 = \rho^2(1-\rho)s_1 + \rho(1-\rho)s_2 + (1-\rho)s_3$$

| $\rho$ | $V_3$ |
|---|---|
| 0.5 | $0.125s_1 + 0.25s_2 + 0.5s_3$ |
| 0.9 | $0.081s_1 + 0.09s_2 + 0.1s_3$ |

Giá trị càng cũ thì trọng số càng nhỏ, bị nhân thêm $\rho$ sau mỗi bước lùi về quá khứ. EMA "nhớ" khoảng $1/(1-\rho)$ bước gần nhất: $\rho = 0.9$ ứng với khoảng 10 bước, $\rho=0.99$ với khoảng 100 bước.

<div class="figrow"><figure class="fig"><img src="img/slide-57.webp" alt="<b>EMA trên một dãy số" loading="lazy"><figcaption><b>EMA trên một dãy số.</b> Hàng "data" là dữ liệu, hàng "EWA" là trung bình trượt với $\rho=0.5$ (khởi tạo bằng giá trị đầu): dãy mượt hơn. Bên phải: trọng số của $s_1,s_2,s_3$ trong $V_3$ với $\rho=0.5,\ 0.9,\ 0.98$.<span class="src">Slide 57</span></figcaption></figure><figure class="fig"><img src="img/reading-h11.webp" alt="<b>Trí nhớ của EMA" loading="lazy"><figcaption><b>Trí nhớ của EMA.</b> Trọng số của một gradient giảm theo cấp số nhân khi nó cũ đi: $\beta=0.9$ nhớ khoảng 10 bước, $\beta=0.99$ nhớ khoảng 100 bước.<span class="src">Bài đọc, Hình 11</span></figcaption></figure></div>

> **💡 Ví dụ:** $\beta=0.5$, $V_0 = 0$.
> - Dãy gradient $4,-4,4,-4$ cho $V = 2, -1, 1.5, -1.25$: gradient dao động mạnh, nhưng $V$ chỉ dao động nhẹ quanh 0.
> - Dãy $1,1,1,1$ cho $V = 0.5, 0.75, 0.875, 0.9375$, tiến dần về 1.

<a id="momentum"></a>
### 6.2. Momentum

Thay gradient trong GD bằng trung bình trượt của gradient:

$$V_t = \underbrace{\beta V_{t-1}}_{\text{quán tính}} + \underbrace{(1-\beta)\,dW_t}_{\text{lực đẩy mới}}, \qquad W_t = W_{t-1} - \alpha V_t$$

Theo trục dốc, gradient đổi dấu liên tục nên bị bù trừ. Theo trục thoải, gradient cùng dấu nên được cộng dồn. Kết quả là ít zigzag hơn và đi nhanh hơn dọc thung lũng.

Ở vùng phẳng hoặc saddle point, $V_t$ vẫn còn đà từ các bước trước. Ví dụ $V_{t-1}=10$, $\beta=0.9$, $dW_t = 0$ vẫn cho $V_t = 9$. Hình ảnh trực quan là **viên bi lăn**, có thể vượt qua gờ nhỏ. Cái giá là quán tính có thể làm tham số đi **quá đà** (overshoot) qua điểm cực tiểu.

<div class="figrow"><figure class="fig"><img src="img/reading-h12.webp" alt="<b>Viên bi có đà" loading="lazy"><figcaption><b>Viên bi có đà.</b> Ở cực tiểu cục bộ gradient bằng 0, nhưng quán tính từ các bước trước vẫn đẩy viên bi qua gờ để tới vùng thấp hơn.<span class="src">Bài đọc, Hình 12</span></figcaption></figure><figure class="fig"><img src="img/slide-68.webp" alt="<b>Momentum làm giảm zigzag" loading="lazy"><figcaption><b>Momentum làm giảm zigzag.</b> Trên đường mức elip, SGD không có momentum (trái) đi răng cưa; có momentum (phải) đi thẳng hơn về tâm. Bên dưới là hai cách viết công thức.<span class="src">Slide 68</span></figcaption></figure></div>

**Hai cách viết của cùng một thuật toán.** Dạng **heavy ball**, cũng là dạng slide và PyTorch dùng:

$$v_t = \mu v_{t-1} - \eta\,dW_t, \quad W_t = W_{t-1} + v_t \qquad\text{hay}\qquad v_t = m\,v_{t-1} + \nabla L,\quad \theta_t = \theta_{t-1} - \eta v_t$$

Đặt $v_t = -\alpha V_t$ thì hai dạng trùng nhau với $\mu = \beta$ và $\eta = \alpha(1-\beta)$. Ví dụ $\alpha=0.6, \beta=0.5$ tương đương $\mu = 0.5, \eta=0.3$.

> **⚠️ Lưu ý:** Cùng một con số learning rate có ý nghĩa khác nhau ở hai dạng. `torch.optim.SGD(momentum=...)` dùng dạng **không có** hệ số $(1-\beta)$.

> **💡 Ví dụ (slide):** $f=x^2$, $x_0 = 90$, $m=0.9$, $\eta = 0.1$, $v_0 = 0$.
> - $v_1 = 180$, $x_1 = 72$.
> - $v_2 = 0.9\cdot180 + 144 = 306$, $x_2 \approx 41.4$.
> - $x_3 \approx 5.6$, rồi $x_4 \approx -27.8$: đã **vượt qua đáy** vì quán tính.

<div class="figrow"><figure class="fig"><img src="img/slide-69.webp" alt="<b>Bảng tính tay của ví dụ trên" loading="lazy"><figcaption><b>Bảng tính tay của ví dụ trên.</b> Lưu ý: slide ghi $v_2=306.59$, giá trị đúng là $0.9\cdot180+144=306$ (các số $x_2=41.4$, $v_3=358.2$ phía sau vẫn đúng).<span class="src">Slide 69</span></figcaption></figure><figure class="fig"><img src="img/reading-h13.webp" alt="<b>Momentum trên bề mặt demo" loading="lazy"><figcaption><b>Momentum trên bề mặt demo.</b> Nhờ quán tính, quỹ đạo đi xa hơn GD ở Hình 7, nhưng trong demo này vẫn chưa tới thung lũng sâu nhất.<span class="src">Bài đọc, Hình 13</span></figcaption></figure></div>

<a id="nesterov"></a>
### 6.3. Nesterov Momentum

Tính gradient tại **điểm nhìn trước**, nơi quán tính sắp đưa tham số tới:

$$v_t = \mu v_{t-1} - \eta\,\nabla f\big(W_{t-1} + \mu v_{t-1}\big), \qquad W_t = W_{t-1} + v_t$$

> **💡 Ví dụ trên hàm (5)** (trục $w_2$, $\mu=0.5$, $\eta=0.3$, $w_2$ xuất phát từ $-2$):
> - Bước 1 của hai thuật toán giống nhau: $w_2 = 0.4$, $v_1 = 2.4$.
> - Bước 2, Momentum tính gradient tại $0.4$ (được $1.6$), nên $w_2 = 1.12$, **vọt qua** đáy.
> - Bước 2, Nesterov tính tại $0.4 + 0.5\cdot2.4 = 1.6$ (được $6.4$), nên $w_2 = -0.32$, **hãm** sớm hơn.

<figure class="fig"><img src="img/reading-h14.webp" alt="<b>GD, Momentum và Nesterov trên hàm (5)</b> trong 15 bước đầu" loading="lazy"><figcaption><b>GD, Momentum và Nesterov trên hàm (5)</b> trong 15 bước đầu. Trái: quỹ đạo. Phải: giá trị $w_2$ theo bước, Momentum vọt qua đáy nhiều hơn, Nesterov hãm sớm nên dao động ít hơn.<span class="src">Bài đọc, Hình 14</span></figcaption></figure>

<div class="playground" data-preset="momentum"></div>

<a id="adaptive"></a>
## 7. Cập nhật thích nghi: AdaGrad, RMSProp, Adam

Trên hàm (5), khi hai tọa độ cách gốc như nhau, gradient theo $w_2$ lớn gấp 20 lần theo $w_1$, nhưng cả hai phải **dùng chung** một learning rate. Newton giải quyết triệt để vấn đề này nhưng quá đắt.

Có một cách rẻ hơn: **chia gradient cho độ lớn điển hình của chính nó**, tính từ lịch sử gradient. Cách này chỉ cần $n$ giá trị, thay vì $n^2$ phần tử của Hessian.

<a id="adagrad"></a>
### 7.1. AdaGrad

$$R_t = R_{t-1} + dW_t^2, \qquad W_t = W_{t-1} - \frac{\alpha}{\sqrt{R_t} + \epsilon}\,dW_t$$

- **Bình phương** để đo độ lớn mà không quan tâm dấu; **căn** để đưa về cùng đơn vị với gradient.
- $\alpha/(\sqrt{R_t}+\epsilon)$ là **learning rate hiệu dụng** của từng tham số: gradient lớn cho bước nhỏ, gradient nhỏ cho bước lớn. Điều này có lợi cho các tham số hiếm khi được cập nhật, như embedding của từ hiếm.

> **💡 AdaGrad trên hàm (5) với $\alpha = 0.3$:**
> - $dW_1 = (-1,-8)$, $R_1 = (1, 64)$, nên $W_1 = (-5,-2) - 0.3\cdot(-1/1,\,-8/8) = (-4.7, -1.7)$.
> - Ở bước đầu, AdaGrad **chỉ giữ dấu** của gradient: mọi tọa độ dịch đúng $\alpha$.
> - $R_2 = (1.8836,\,110.24)$, $W_2 \approx (-4.4945, -1.5057)$: không còn zigzag.

**Hạn chế:** $R_t$ chỉ có thể tăng. Nếu gradient có độ lớn cỡ $g$ không đổi thì $R_t\approx t g^2$, và bước đi chỉ còn khoảng $\alpha/\sqrt t$. Trên hàm (5), sau 30 bước learning rate hiệu dụng theo $w_1$ chỉ còn khoảng $0.079$, và $w_1$ mới tới $-2.50$. Trên bề mặt không lồi, learning rate có thể đã quá nhỏ trước khi tới được vùng tốt.

<div class="figrow"><figure class="fig"><img src="img/reading-h15.webp" alt="<b>AdaGrad và RMSProp trên hàm (5), \alpha=0" loading="lazy"><figcaption><b>AdaGrad và RMSProp trên hàm (5), $\alpha=0.3$.</b> Trái: learning rate hiệu dụng theo $w_1$; AdaGrad giảm mãi, RMSProp giảm rồi tăng trở lại. Phải: quỹ đạo 30 bước, AdaGrad dừng giữa đường.<span class="src">Bài đọc, Hình 15</span></figcaption></figure><figure class="fig"><img src="img/slide-54.webp" alt="<b>Hạn chế của AdaGrad (slide)" loading="lazy"><figcaption><b>Hạn chế của AdaGrad (slide).</b> $s_t$ là tổng nên chỉ tăng; tới vùng gần phẳng (tô xám, $x\in[-1,1]$) thì learning rate đã quá nhỏ để đi tiếp.<span class="src">Slide 54</span></figcaption></figure></div>

<a id="rmsprop"></a>
### 7.2. RMSProp

Thay tổng tích lũy bằng **trung bình trượt**, tức chỉ nhớ quá khứ gần:

$$S_t = \gamma S_{t-1} + (1-\gamma)\,dW_t^2, \qquad W_t = W_{t-1} - \frac{\alpha}{\sqrt{S_t + \epsilon}}\,dW_t$$

với $\gamma$ thường khoảng $0.9$. RMS (root mean square) chính là $\sqrt{S_t}$. Khi gradient nhỏ đi, $S_t$ nhỏ đi và learning rate hiệu dụng **tăng trở lại**. Nhờ đó, sau 30 bước trên hàm (5), RMSProp đưa $w_1$ về khoảng $-3\times10^{-3}$.

> **💡 Ví dụ (slide):** $f=x^2$, $x_0 = 9$, $\eta=0.1$, $\rho=0.9$, $s_0=0$.
> - $f'(9) = 18$, $s_1 = 0.1\cdot 324 = 32.4$.
> - $x_1 = 9 - \dfrac{0.1}{\sqrt{32.4}}\cdot 18 \approx 8.6838$.
> - Tiếp theo: $s_2 \approx 59.3$, $x_2\approx 8.458$; $s_3 \approx 82.0$, $x_3 \approx 8.27$.

<div class="figrow"><figure class="fig"><img src="img/slide-59.webp" alt="<b>Từ AdaGrad sang RMSProp:</b> chỉ đổi tổng s_t=s_{t-1}+g_t^2 thành trung bình trượt s_t=\rho s_{t-1}+(1-\rho)g_t^2 ('Expectation'), ở đây \rho=0" loading="lazy"><figcaption><b>Từ AdaGrad sang RMSProp:</b> chỉ đổi tổng $s_t=s_{t-1}+g_t^2$ thành trung bình trượt $s_t=\rho s_{t-1}+(1-\rho)g_t^2$ ("Expectation"), ở đây $\rho=0.9$, $\eta=0.1$.<span class="src">Slide 59</span></figcaption></figure><figure class="fig"><img src="img/reading-h16.webp" alt="<b>Thung lũng hẹp" loading="lazy"><figcaption><b>Thung lũng hẹp.</b> SGD (đỏ) dao động mạnh theo trục dốc; RMSProp (xanh) chia cho độ lớn gradient nên đi ổn định về đáy.<span class="src">Bài đọc, Hình 16</span></figcaption></figure></div>

**Hạn chế chung còn lại (slide):** RMSProp chưa có quán tính. Ở vùng gradient bằng 0, bước đi vẫn bằng 0, giống GD. Vì vậy ta ghép thêm Momentum.

<figure class="fig"><img src="img/reading-h17.webp" alt="<b>RMSProp trên bề mặt demo" loading="lazy"><figcaption><b>RMSProp trên bề mặt demo.</b> Bước đi tự điều chỉnh theo từng trục, nhưng chưa có quán tính.<span class="src">Bài đọc, Hình 17</span></figcaption></figure>

<a id="adam"></a>
### 7.3. Adam = Momentum + RMSProp + bias correction

$$V_t = \beta_1 V_{t-1} + (1-\beta_1)\,dW_t \qquad S_t = \beta_2 S_{t-1} + (1-\beta_2)\,dW_t^2$$

$$\hat V_t = \frac{V_t}{1-\beta_1^t}, \quad \hat S_t = \frac{S_t}{1-\beta_2^t}, \qquad W_t = W_{t-1} - \alpha\,\frac{\hat V_t}{\sqrt{\hat S_t} + \epsilon}$$

- $V_t$ là **moment bậc 1** (giữ hướng đi), $S_t$ là **moment bậc 2** (thang đo riêng của từng tham số). Lưu ý $S_t$ là trung bình của $dW^2$, **không phải** phương sai hay Hessian.
- Giá trị mặc định: $\alpha = 10^{-3}$, $\beta_1 = 0.9$ (nhớ khoảng 10 bước), $\beta_2 = 0.999$ (nhớ khoảng 1000 bước), $\epsilon=10^{-8}$.
- Slide giới thiệu thêm "Simpler version of Adam", tức Adam **không có** bias correction: $\theta_t = \theta_{t-1} - \frac{\eta}{\sqrt{v_t+\epsilon}}\,m_t$.

<figure class="fig"><img src="img/slide-74.webp" alt="<b>Ghép RMSProp với Momentum" loading="lazy"><figcaption><b>Ghép RMSProp với Momentum.</b> Bên trái: ba cách viết tương đương của Momentum. Bên phải: thay $g_t$ của RMSProp bằng trung bình trượt $m_t$ là ra "Simpler version of Adam" (chưa có bias correction).<span class="src">Slide 74</span></figcaption></figure>

<a id="bias-correction"></a>
**Vì sao cần bias correction?** Vì $V_0 = S_0 = 0$, các trung bình trượt bị kéo về 0 ở những bước đầu.

- Nếu gradient không đổi bằng $g$, ta có $V_t = (1-\beta_1^t)g$ và $S_t=(1-\beta_2^t)g^2$.
- Với $\beta_2 = 0.999$, $S_1 = 0.001\,g^2$, nhỏ hơn giá trị thật **1000 lần**.
- Chia cho $1-\beta^t$ khử đúng hệ số này. Với $\beta=0.9$, nếu không hiệu chỉnh thì $V_t$ cần **22 bước** mới đạt 90% giá trị thật.

<figure class="fig narrow"><img src="img/reading-h18.webp" alt="<b>Bias correction với \beta=0" loading="lazy"><figcaption><b>Bias correction với $\beta=0.9$</b>, gradient luôn bằng 1. $V_t$ (đỏ) khởi tạo từ 0 nên tăng chậm; $\hat V_t=V_t/(1-\beta^t)$ (xanh) đúng bằng 1 ngay từ bước đầu.<span class="src">Bài đọc, Hình 18</span></figcaption></figure>

**Hệ quả của phép chia:**
- Bước đi gần như **không phụ thuộc thang đo** của gradient: nhân gradient của một tham số với 10 thì cả $\hat V$ lẫn $\sqrt{\hat S}$ đều tăng 10 lần.
- Ở bước đầu, $|\hat V_1/\sqrt{\hat S_1}| = 1$, nên mỗi tham số dịch đúng $\alpha$. Ví dụ $\alpha = 0.2$ từ $(-5,-2)$ cho $W_1 = (-4.8, -1.8)$.

**Liên hệ với Newton:** viết lại $W_t = W_{t-1} - \alpha D_t \hat V_t$ với $D_t$ là ma trận đường chéo. Adam giống Newton ở chỗ nhân gradient với một ma trận, nhưng $D_t$ **không phải** nghịch đảo Hessian, mà chỉ là một thang đo rẻ ước lượng từ lịch sử gradient.

<figure class="fig"><img src="img/reading-h19.webp" alt="<b>Adam trên bề mặt demo" loading="lazy"><figcaption><b>Adam trên bề mặt demo.</b> Trong demo này Adam là optimizer duy nhất tới được thung lũng sâu nhất.<span class="src">Bài đọc, Hình 19</span></figcaption></figure>

> **⚠️ Lưu ý:** Trong demo của bài đọc, Adam là optimizer duy nhất đến được cực tiểu toàn cục. Kết quả này **chỉ đúng cho bề mặt và điểm xuất phát của demo đó**, không có nghĩa Adam luôn tìm được cực tiểu toàn cục.

<div class="playground" data-preset="adaptive"></div>

<a id="l2-weight-decay"></a>
## 8. L2 regularization, weight decay và AdamW

### 8.1. Hai cách giữ trọng số nhỏ

- **L2 regularization** thêm số hạng phạt vào loss:
  $$f^{\text{reg}}(W) = f(W) + \frac{\lambda'}{2}\|W\|_2^2, \qquad \nabla f^{\text{reg}} = \nabla f + \lambda' W$$
- **Weight decay** co tham số trực tiếp ở mỗi bước: $W_t = (1-\lambda)W_{t-1} - \alpha\,dW_t$. Ví dụ với $\lambda=0.01$, mọi trọng số co 1% mỗi bước.

Với **GD thuần** (không momentum), hai cách là một: $W_t = (1-\alpha\lambda')W_{t-1} - \alpha\,dW_t$, tức weight decay với $\lambda = \alpha\lambda'$. Vì sự tương đương này, nhiều thư viện gọi chung cả hai là "weight decay", dù chúng chỉ trùng nhau trong trường hợp này.

### 8.2. Đưa L2 vào Adam thì sao?

Số hạng phạt được cộng vào gradient, $\tilde g_t = dW_t + \lambda' W_{t-1}$, **trước** khi tính $V_t$ và $S_t$. Vì vậy nó cũng bị chia cho $\sqrt{\hat S_t}$:

- Lượng co của tham số $j$ xấp xỉ $\alpha\lambda' W_j/\sqrt{\hat S_{t,j}}$.
- Tham số có gradient lớn thì bị co **ít** đi. Ví dụ hai tham số có cùng giá trị nhưng gradient điển hình là $0.01$ và $1$: tham số thứ nhất bị co mạnh gấp khoảng 100 lần.

> **💡 Trường hợp cực đoan trên hàm (5), $\lambda' = 0.1$:** $\tilde g = (0.3w_1,\ 4.1w_2)$, tức gradient cũ nhân với một hằng số dương theo từng trục. Adam gần như bất biến với phép nhân này, nên quỹ đạo của **Adam + L2 trùng với Adam**:
> - Sau 2 bước, cả hai cho $W_2\approx(-4.6003, -1.6008)$.
> - Sau 30 bước, cả hai ở khoảng $(-0.114, 0.068)$.
>
> Số hạng phạt đã bị triệt tiêu hoàn toàn.

<a id="adamw"></a>
### 8.3. AdamW: tách weight decay ra khỏi phần thích nghi

$$W_t = W_{t-1} - \alpha\left(\frac{\hat V_t}{\sqrt{\hat S_t}+\epsilon} + \lambda W_{t-1}\right)$$

$V_t$ và $S_t$ chỉ tính từ gradient của loss. Phần $\alpha\lambda W_{t-1}$ không đi qua phép chia, nên mọi tham số co **cùng tỉ lệ** $(1-\alpha\lambda)$ mỗi bước.

> **💡 Ví dụ:** $\alpha = 0.2$, $\lambda=0.1$, xuất phát từ $(-5,-2)$:
> $$W_1 = (-5,-2) - 0.2\,(-1,-1) - 0.02\,(-5,-2) = (-4.7,\ -1.76)$$
> Phần thích nghi dịch mỗi tọa độ $0.2$ như Adam; phần weight decay co thêm 2% giá trị hiện tại.

<figure class="fig"><img src="img/reading-h20.webp" alt="<b>Adam + L2 và AdamW" loading="lazy"><figcaption><b>Adam + L2 và AdamW.</b> Trái: trên hàm (5), Adam + L2 trùng quỹ đạo Adam, còn AdamW khác. Phải: một tham số chỉ chịu gradient nhiễu. Với Adam + L2, tham số có gradient nhỏ (0.01) bị co rất nhanh, gradient lớn hầu như không co; AdamW co như nhau với cả ba độ lớn gradient.<span class="src">Bài đọc, Hình 20</span></figcaption></figure>

**Trong PyTorch:**
- `torch.optim.Adam(weight_decay>0)` là **L2**, theo công thức (22), trừ khi bật `decoupled_weight_decay=True`.
- `torch.optim.AdamW` theo công thức (23), với $\lambda$ mặc định $10^{-2}$.

Theo Loshchilov & Hutter, tách weight decay giúp chọn $\lambda$ gần như độc lập với learning rate, và cải thiện khả năng tổng quát hóa trên các bài toán phân loại ảnh **trong thí nghiệm của họ**. Đây không phải bảo đảm cho mọi mô hình.

<a id="tong-ket"></a>
## 9. Tổng kết

Tám phương pháp cùng trả lời hai câu hỏi: **đi hướng nào** và **bước dài bao nhiêu**.

| Phương pháp | Trạng thái lưu thêm | Ý tưởng chính | Hạn chế chính |
|---|---|---|---|
| Gradient Descent | Không | Ngược gradient, một bước chung | Chậm khi $\kappa$ lớn |
| Newton | Hessian $n\times n$ | Chia gradient cho độ cong | Quá đắt; Hessian có thể không xác định dương |
| SGD (mini-batch) | Không | Gradient ước lượng trên $m$ mẫu | Nhiễu, cần giảm learning rate |
| Momentum, Nesterov | $V_t$ | Trung bình trượt của gradient | Có thể overshoot; thêm siêu tham số $\beta$ |
| AdaGrad | $R_t$ | Chia cho tổng bình phương gradient | Learning rate giảm về 0 |
| RMSProp | $S_t$ | Chia cho trung bình trượt bình phương gradient | Chưa làm mượt hướng đi |
| Adam | $V_t, S_t$ | Momentum + RMSProp + bias correction | L2 bị phép chia làm sai lệch |
| AdamW | $V_t, S_t$ | Adam với weight decay tách riêng | Thêm siêu tham số $\lambda$ cần chọn |

<figure class="fig"><img src="img/slide-76.webp" alt="<b>Tóm tắt của slide</b> theo ba phần: SGD, learning rate thích nghi, Momentum và Adam (bản đơn giản, không có bias correction)" loading="lazy"><figcaption><b>Tóm tắt của slide</b> theo ba phần: SGD, learning rate thích nghi, Momentum và Adam (bản đơn giản, không có bias correction).<span class="src">Slide 76</span></figcaption></figure>

**Tài liệu tham khảo:** Boyd & Vandenberghe, *Convex Optimization* (2004); Duchi et al., *AdaGrad*, JMLR 2011; Kingma & Ba, *Adam*, ICLR 2015; Loshchilov & Hutter, *Decoupled Weight Decay Regularization*, ICLR 2019; tài liệu PyTorch về `torch.optim.Adam` và `torch.optim.AdamW`.
