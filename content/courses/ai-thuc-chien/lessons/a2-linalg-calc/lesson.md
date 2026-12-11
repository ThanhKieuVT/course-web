<a id="boi-canh"></a>
## 1. Bài này ôn gì

Phần A có một mảng **toán nền của AI**: vector, ma trận, đạo hàm. Đề không hỏi chứng minh mà hỏi:

- Tính tích vô hướng, độ dài, cosine giữa hai embedding.
- Shape của kết quả nhân ma trận, số tham số của một lớp, số phép tính.
- Định thức, khi nào ma trận không khả nghịch, giải hệ 2 ẩn.
- Trị riêng, PCA giữ bao nhiêu phương sai, nén hạng thấp tiết kiệm bao nhiêu.
- Đạo hàm, một bước gradient descent, vì sao loss tăng vọt.
- Softmax, temperature, cross-entropy.

Mọi con số trong bài đã được tính lại bằng NumPy.

<a id="vector"></a>
## 2. Vector, tích vô hướng, cosine

Với $\mathbf{u} = (1, 2, 2)$ và $\mathbf{v} = (2, 0, 1)$:

$$\mathbf{u} \cdot \mathbf{v} = \sum_i u_i v_i = 1 \cdot 2 + 2 \cdot 0 + 2 \cdot 1 = 4 \tag{1}$$

$$\lVert \mathbf{u} \rVert = \sqrt{1 + 4 + 4} = 3, \qquad \lVert \mathbf{v} \rVert = \sqrt{4 + 0 + 1} = \sqrt{5} \approx 2{,}236 \tag{2}$$

$$\cos(\mathbf{u}, \mathbf{v}) = \frac{\mathbf{u} \cdot \mathbf{v}}{\lVert \mathbf{u} \rVert \, \lVert \mathbf{v} \rVert} = \frac{4}{3\sqrt{5}} \approx 0{,}596 \tag{3}$$

- Cosine nằm trong $[-1, 1]$: bằng 1 khi **cùng hướng**, 0 khi **vuông góc**, −1 khi **ngược hướng**. Cosine chỉ đo **hướng**, không quan tâm độ dài.
- Nếu các vector **đã chuẩn hoá** về độ dài 1 thì cosine **bằng đúng** tích vô hướng. Vì vậy nhiều hệ thống tìm kiếm vector chuẩn hoá embedding trước, rồi dùng tích vô hướng cho nhanh.
- Khoảng cách Euclid giữa hai vector đơn vị liên hệ với cosine: $\lVert \mathbf{u} - \mathbf{v} \rVert^2 = 2 - 2\cos$. Nên với vector đã chuẩn hoá, xếp hạng theo cosine hay theo khoảng cách cho **cùng thứ tự**.

**Điểm gợi ý.** Mỗi sản phẩm có vector đặc trưng (hàng của ma trận $E$), người dùng có vector sở thích $\mathbf{q}$. Điểm phù hợp là $E\mathbf{q}$:

$$E = \begin{pmatrix} 0{,}9 & 0{,}1 & 0 \\ 0{,}2 & 0{,}8 & 0{,}1 \\ 0{,}5 & 0{,}5 & 0{,}5 \end{pmatrix}, \quad \mathbf{q} = \begin{pmatrix} 1 \\ 0{,}5 \\ 0 \end{pmatrix} \;\Rightarrow\; E\mathbf{q} = \begin{pmatrix} 0{,}95 \\ 0{,}6 \\ 0{,}75 \end{pmatrix}$$

Sản phẩm 1 được gợi ý trước, rồi đến sản phẩm 3, sau cùng là sản phẩm 2.

<a id="ma-tran"></a>
## 3. Ma trận: shape, số phép tính, số tham số

Nhân $A \in \mathbb{R}^{M \times K}$ với $B \in \mathbb{R}^{K \times N}$:

- Chỉ nhân được khi **số cột của A bằng số hàng của B** ($K$).
- Kết quả có shape $M \times N$. Phần tử $(i, j)$ là tích vô hướng **hàng $i$ của A** với **cột $j$ của B**.
- Cần $M \times K \times N$ phép nhân (và gần bằng số phép cộng; nhiều tài liệu tính FLOPs $\approx 2MKN$).
- **Không giao hoán:** với $A = \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}$, $B = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}$ thì $AB = \begin{pmatrix} 2 & 1 \\ 4 & 3 \end{pmatrix}$ (đổi cột) còn $BA = \begin{pmatrix} 3 & 4 \\ 1 & 2 \end{pmatrix}$ (đổi hàng).

**Lớp fully connected** (`nn.Linear(768, 3072)` trong PyTorch):

| Đại lượng | Công thức | Ví dụ |
|---|---|---|
| Số tham số | $D_{in} \times D_{out} + D_{out}$ (trọng số + bias) | $768 \times 3072 + 3072 = 2\,362\,368$ |
| Số phép nhân cho một batch $B$ | $B \times D_{in} \times D_{out}$ | $B = 32$: $75\,497\,472$ |
| Shape đầu ra | $(B, D_{out})$ | $(32, 3072)$ |

**Ma trận chuyển trạng thái (Markov).** Người dùng đang "hoạt động" có 90% khả năng vẫn hoạt động tuần sau, 10% chuyển sang "ngủ đông"; người "ngủ đông" có 50% quay lại. Với $P = \begin{pmatrix} 0{,}9 & 0{,}1 \\ 0{,}5 & 0{,}5 \end{pmatrix}$ (hàng là trạng thái hiện tại) và bắt đầu từ $\mathbf{x}_0 = (1, 0)$:

- Sau 1 tuần: $\mathbf{x}_0 P = (0{,}9;\ 0{,}1)$.
- Sau 2 tuần: $\mathbf{x}_0 P^2 = (0{,}86;\ 0{,}14)$.
- Lâu dài, phân phối dừng là $\boldsymbol{\pi} = (5/6;\ 1/6) \approx (0{,}833;\ 0{,}167)$, nghiệm của $\boldsymbol{\pi} P = \boldsymbol{\pi}$ với tổng bằng 1.

<a id="dinh-thuc"></a>
## 4. Định thức, khả nghịch, hệ phương trình

Với ma trận $2 \times 2$: $\det \begin{pmatrix} a & b \\ c & d \end{pmatrix} = ad - bc$. Ví dụ $\det A = 1 \cdot 4 - 2 \cdot 3 = -2$.

| Tính chất | Ví dụ |
|---|---|
| $\det(AB) = \det A \cdot \det B$ | $\det(A^2) = (-2)^2 = 4$ |
| $\det(kA) = k^{n} \det A$ với $A$ cấp $n$ | $\det(3A) = 3^2 \cdot (-2) = -18$. **Bẫy:** không phải $3 \cdot (-2)$ |
| $\det(A^T) = \det A$, $\det(A^{-1}) = 1/\det A$ | |
| $A$ khả nghịch $\iff \det A \neq 0$ | |

**"Với $k$ bằng bao nhiêu thì ma trận không khả nghịch?"** Đặt định thức bằng 0. Ví dụ $\begin{pmatrix} 2 & k \\ 4 & 6 \end{pmatrix}$: $12 - 4k = 0 \Rightarrow k = 3$. Khi đó hàng 2 gấp đôi hàng 1: các hàng **phụ thuộc tuyến tính**.

**Hệ 2 ẩn.** Combo 1 gồm 1 cà phê và 2 bánh giá 50 nghìn; combo 2 gồm 3 cà phê và 1 bánh giá 60 nghìn. Giải $x + 2y = 50$, $3x + y = 60$ được **cà phê 14 nghìn, bánh 18 nghìn**. Hệ có nghiệm duy nhất khi và chỉ khi ma trận hệ số có định thức khác 0 (ở đây $1 \cdot 1 - 2 \cdot 3 = -5$).

**Độc lập tuyến tính.** Các vector $\mathbf{v}_1, \dots, \mathbf{v}_k$ độc lập tuyến tính nếu $c_1\mathbf{v}_1 + \dots + c_k\mathbf{v}_k = \mathbf{0}$ chỉ có nghiệm $c_1 = \dots = c_k = 0$. Trong hồi quy, các đặc trưng gần như phụ thuộc tuyến tính (**đa cộng tuyến**, ví dụ "diện tích m²" và "diện tích feet²") làm hệ số không ổn định: có thể đổi dấu khi thêm vài mẫu dữ liệu.

<a id="tri-rieng"></a>
## 5. Trị riêng, PCA và hạng thấp

$\mathbf{v} \neq \mathbf{0}$ là **vector riêng** của $A$ với **trị riêng** $\lambda$ nếu $A\mathbf{v} = \lambda \mathbf{v}$: $A$ chỉ kéo giãn hoặc co $\mathbf{v}$, không đổi hướng. Tìm $\lambda$ bằng phương trình $\det(A - \lambda I) = 0$.

Hai kết quả giúp kiểm tra nhanh:

$$\operatorname{tr}(A) = \sum_i \lambda_i, \qquad \det A = \prod_i \lambda_i \tag{4}$$

Ví dụ $\begin{pmatrix} 4 & 1 \\ 2 & 3 \end{pmatrix}$: vết bằng 7, định thức bằng 10, nên hai trị riêng là nghiệm của $\lambda^2 - 7\lambda + 10 = 0$: **5 và 2**. Ma trận đối xứng $\begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}$ có trị riêng 3 (vector riêng hướng $(1, 1)$) và 1 (hướng $(1, -1)$).

**PCA** tìm các hướng có phương sai lớn nhất của dữ liệu: đó là các vector riêng của ma trận hiệp phương sai, và **trị riêng là lượng phương sai** theo hướng đó. Với các trị riêng 5; 3; 1,5; 0,5 (tổng 10):

| Số thành phần giữ lại | Phương sai tích luỹ |
|---|---|
| 1 | 5/10 = 50% |
| 2 | 8/10 = **80%** |
| 3 | 9,5/10 = 95% |

"Giữ ít nhất 90% phương sai" thì cần **3** thành phần.

**Nén hạng thấp (SVD).** Ma trận $1000 \times 800$ có 800.000 số. Xấp xỉ hạng $r = 20$ bằng $U_r \Sigma_r V_r^T$ chỉ cần lưu $r(m + n + 1) = 20 \times 1801 = 36\,020$ số, khoảng 4,5%. Đây cũng là ý tưởng của **LoRA**: cập nhật $\Delta W = BA$ với $B \in \mathbb{R}^{d \times r}$, $A \in \mathbb{R}^{r \times k}$ chỉ có $r(d + k)$ tham số. Với $d = k = 4096$, $r = 8$: $65\,536$ tham số, bằng khoảng **0,39%** của $4096^2 = 16\,777\,216$.

<a id="dao-ham"></a>
## 6. Đạo hàm, quy tắc chuỗi, gradient

- $f(x) = x^3 - 2x \Rightarrow f'(x) = 3x^2 - 2$, nên $f'(2) = 10$.
- **Gradient** là vector các đạo hàm riêng, chỉ hướng tăng nhanh nhất. $f(x, y) = x^2 y + 3y$ có $\nabla f = (2xy,\ x^2 + 3)$; tại $(1, 2)$ bằng $(4, 4)$.
- **Quy tắc chuỗi** (nền của backpropagation): nếu $L$ phụ thuộc $y$, $y$ phụ thuộc $z$, $z$ phụ thuộc $w$ thì

$$\frac{\partial L}{\partial w} = \frac{\partial L}{\partial y} \cdot \frac{\partial y}{\partial z} \cdot \frac{\partial z}{\partial w} \tag{5}$$

**Sigmoid** $\sigma(z) = \dfrac{1}{1 + e^{-z}}$ có $\sigma'(z) = \sigma(z)\,(1 - \sigma(z))$, lớn nhất bằng **0,25** tại $z = 0$. Qua 5 lớp sigmoid, gradient bị nhân với tối đa $0{,}25^5 \approx 0{,}001$: đó là **vanishing gradient**. Vì vậy mạng sâu dùng ReLU, kết nối tắt (residual) và chuẩn hoá.

<a id="gradient-descent"></a>
## 7. Gradient descent

$$w_{t+1} = w_t - \eta \, \nabla L(w_t) \tag{6}$$

**Ví dụ.** $L(w) = (w - 3)^2$, $L'(w) = 2(w - 3)$, $w_0 = 0$, $\eta = 0{,}1$:

| Bước | Gradient | $w$ |
|---|---|---|
| 1 | $2(0 - 3) = -6$ | $0 + 0{,}6 = 0{,}6$ |
| 2 | $2(0{,}6 - 3) = -4{,}8$ | $1{,}08$ |
| 3 | $2(1{,}08 - 3) = -3{,}84$ | $1{,}464$ |

$w$ tiến dần về 3, mỗi bước khoảng cách tới 3 nhân với $1 - 2\eta = 0{,}8$.

**Learning rate quá lớn.** Với $L(w) = \tfrac{\lambda}{2} w^2$, mỗi bước $w$ nhân với $(1 - \eta\lambda)$. Hội tụ khi $|1 - \eta\lambda| < 1$, tức $\eta < 2/\lambda$. Với $\lambda = 4$: $\eta = 0{,}4$ cho hệ số $-0{,}6$ (dao động nhưng hội tụ); $\eta = 0{,}6$ cho hệ số $-1{,}4$ (**phân kỳ**, loss tăng vọt rồi thành `NaN`).

| Hiện tượng khi train | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| Loss tăng vọt, `NaN` | Learning rate quá lớn, gradient bùng nổ | Giảm learning rate, gradient clipping, warm-up |
| Loss giảm rất chậm | Learning rate quá nhỏ | Tăng learning rate, dùng Adam |
| Loss đi zig-zag | Hàm loss dốc theo một hướng, thoải theo hướng khác | Momentum, Adam, chuẩn hoá đặc trưng |

**Momentum** cộng dồn gradient các bước trước ($v_t = \beta v_{t-1} + (1-\beta) g_t$) nên đi nhanh theo hướng nhất quán và giảm dao động. **Adam** kết hợp momentum với việc chia gradient cho độ lớn trung bình của nó, nên mỗi tham số có bước đi tự điều chỉnh.

<a id="softmax"></a>
## 8. Softmax, temperature, cross-entropy

$$\operatorname{softmax}(\mathbf{z})_i = \frac{e^{z_i / T}}{\sum_j e^{z_j / T}} \tag{7}$$

Với logits $(2, 1, 0)$:

| Temperature $T$ | Xác suất |
|---|---|
| 0,5 | (0,867; 0,117; 0,016): **nhọn hơn**, gần như chọn chắc lớp đầu |
| 1 | (0,665; 0,245; 0,090) |
| 2 | (0,507; 0,307; 0,186): **phẳng hơn**, đa dạng hơn |

$T \to 0$ gần như luôn chọn token có xác suất cao nhất; $T$ lớn làm phân phối gần đều. **Thứ tự** các xác suất không đổi theo $T$.

**Mẹo đề hay dùng:** nếu logits là $(\ln 6, \ln 3, \ln 1)$ thì $e^{z_i}$ là $(6, 3, 1)$, nên softmax là $(0{,}6;\ 0{,}3;\ 0{,}1)$ mà không cần máy tính. Cộng cùng một hằng số vào mọi logit không làm đổi kết quả softmax.

**Cross-entropy** cho một mẫu có nhãn đúng là lớp $c$: $L = -\ln p_c$.

| $p_c$ | $-\ln p_c$ |
|---|---|
| 0,9 | 0,105 |
| 0,7 | 0,357 |
| 0,6 | 0,511 |
| 0,1 | **2,303** |

Mô hình **tự tin mà sai** (xác suất lớp đúng thấp) bị phạt rất nặng. Binary cross-entropy: $L = -[y \ln p + (1 - y) \ln(1 - p)]$.

<a id="hoi-quy"></a>
## 9. Hồi quy tuyến tính bằng ma trận

Bình phương tối thiểu có nghiệm theo **phương trình chuẩn**:

$$\hat{\boldsymbol{\beta}} = (X^T X)^{-1} X^T \mathbf{y} \tag{8}$$

Ví dụ ba điểm $(1, 2), (2, 4), (3, 5)$, có hệ số chặn: $\hat\beta_0 = 2/3 \approx 0{,}667$, $\hat\beta_1 = 1{,}5$.

Khi các cột của $X$ gần phụ thuộc tuyến tính (đa cộng tuyến), $X^T X$ gần suy biến, việc nghịch đảo rất nhạy với sai số làm tròn (nhất là với `float32`). Thực tế nên giải bằng `np.linalg.lstsq` hoặc thêm regularization L2 (ridge: $(X^T X + \alpha I)^{-1} X^T \mathbf{y}$), thay vì tự nghịch đảo ma trận.

<a id="tong-ket"></a>
## 10. Tổng kết

| Chủ đề | Nhớ |
|---|---|
| Cosine | $\mathbf{u}\cdot\mathbf{v} / (\lVert\mathbf{u}\rVert\lVert\mathbf{v}\rVert)$; vector đơn vị thì bằng tích vô hướng |
| Nhân ma trận | $(M \times K)(K \times N) = M \times N$, tốn $MKN$ phép nhân; không giao hoán |
| Lớp Linear | $D_{in} D_{out} + D_{out}$ tham số |
| Định thức | $\det(kA) = k^n \det A$; bằng 0 thì không khả nghịch |
| Trị riêng | Tổng = vết, tích = định thức; PCA: trị riêng = phương sai |
| Hạng thấp, LoRA | $r(m + n)$ thay cho $mn$ |
| Sigmoid | Đạo hàm tối đa 0,25 → vanishing gradient |
| Gradient descent | $w \leftarrow w - \eta \nabla L$; bậc hai thì cần $\eta < 2/\lambda$ |
| Softmax | $T$ nhỏ thì nhọn, $T$ lớn thì phẳng; logits dạng $\ln$ thì tính nhẩm được |
| Cross-entropy | $-\ln p_{\text{đúng}}$; tự tin mà sai bị phạt nặng |
