<a id="boi-canh"></a>
## 1. Bài này ôn gì

Bài này ôn nền tảng **deep learning**, phần hay ra câu tính toán và câu "vì sao":

- Mạng nơ-ron, hàm kích hoạt, gradient biến mất, khởi tạo, dropout, BatchNorm và LayerNorm.
- **CNN:** công thức kích thước đầu ra, số tham số, vùng nhìn (receptive field), tích chập 1×1.
- **Các kiến trúc CNN kinh điển:** LeNet, AlexNet, VGG, Inception, **ResNet**, DenseNet, MobileNet, EfficientNet, U-Net.
- Transfer learning, RNN và LSTM.
- **Transformer:** attention, multi-head, mask, encoder và decoder, số tham số; ViT.
- **Bài toán thị giác:** phát hiện vật thể (IoU, NMS, mAP) và phân đoạn ảnh (Dice).

Tab **Project** có 8 hàm (kích thước đầu ra, số tham số, vùng nhìn, attention, IoU, NMS, Dice) để tự cài và chấm ngay trên web.

<a id="mang-no-ron"></a>
## 2. Mạng nơ-ron và gradient

Một lớp fully connected (dense) biến $n_{in}$ đầu vào thành $n_{out}$ đầu ra: $y = f(Wx + b)$, có $n_{in} \times n_{out} + n_{out}$ tham số.

| Hàm kích hoạt | Công thức | Ghi chú |
|---|---|---|
| Sigmoid | $1/(1 + e^{-z})$ | Đầu ra $(0, 1)$; đạo hàm lớn nhất chỉ **0,25**; bão hoà ở hai đầu |
| Tanh | $(e^z - e^{-z})/(e^z + e^{-z})$ | Đầu ra $(-1, 1)$, quanh 0; vẫn bão hoà |
| **ReLU** | $\max(0, z)$ | Đạo hàm bằng 1 khi $z > 0$: gradient không bị co; rủi ro "nơ-ron chết" (luôn ra 0) |
| Leaky ReLU, GELU | | Khắc phục nơ-ron chết; GELU dùng nhiều trong Transformer |
| Softmax | (bài A2) | Dùng ở **lớp ra** cho phân loại nhiều lớp |

Không có hàm kích hoạt phi tuyến thì xếp bao nhiêu lớp cũng chỉ tương đương **một** phép biến đổi tuyến tính.

**Lan truyền ngược** (backpropagation) là quy tắc chuỗi (bài A2) áp dụng từ lớp ra ngược về lớp vào: gradient ở lớp đầu là **tích** của nhiều đạo hàm.

- **Gradient biến mất:** 10 lớp sigmoid, mỗi lớp nhân tối đa 0,25: $0{,}25^{10} \approx 10^{-6}$. Các lớp đầu gần như không học. Cách chữa: ReLU, khởi tạo tốt, chuẩn hoá, **kết nối tắt (ResNet)**, LSTM với chuỗi.
- **Gradient bùng nổ:** tích các số lớn hơn 1, loss thành NaN. Cách chữa: **gradient clipping**, learning rate nhỏ hơn, chuẩn hoá.
- **Khởi tạo:** không khởi tạo mọi trọng số bằng 0 (mọi nơ-ron giống hệt nhau, học như nhau mãi). Dùng **He** cho ReLU, **Xavier/Glorot** cho tanh, sigmoid.

<a id="chuan-hoa"></a>
## 3. Chống quá khớp và ổn định huấn luyện

| Kỹ thuật | Cách làm | Lưu ý |
|---|---|---|
| **Dropout** | Khi huấn luyện, tắt ngẫu nhiên mỗi nơ-ron với xác suất $p$ | Khi suy luận **không** dropout. Bản "inverted" nhân phần còn lại với $1/(1-p)$ lúc huấn luyện; $p = 0{,}5$ thì nhân 2 |
| **BatchNorm** | Chuẩn hoá mỗi kênh theo trung bình, phương sai của **batch**, rồi nhân $\gamma$ cộng $\beta$ | Mỗi kênh có 2 tham số học ($\gamma, \beta$) và 2 thống kê chạy. Lúc suy luận dùng thống kê chạy. Kém khi batch nhỏ |
| **LayerNorm** | Chuẩn hoá theo các đặc trưng của **từng mẫu** | Không phụ thuộc batch, hợp với chuỗi có độ dài thay đổi: **Transformer dùng LayerNorm** |
| Weight decay (L2) | Phạt trọng số lớn | Bài C1 |
| Tăng cường dữ liệu | Lật, cắt, xoay, đổi màu ảnh; thay từ đồng nghĩa | Phép biến đổi không được làm đổi nhãn (lật dọc chữ "6" thành "9") |
| Early stopping | Dừng khi loss validation không giảm nữa | |

Lỗi hay gặp: quên chuyển mô hình sang chế độ suy luận (`model.eval()` trong PyTorch), nên dropout vẫn bật và BatchNorm vẫn dùng thống kê của batch: kết quả dự đoán thay đổi giữa các lần chạy.

<a id="cnn"></a>
## 4. CNN: tích chập

Một lớp tích chập trượt $C_{out}$ bộ lọc kích thước $K \times K \times C_{in}$ trên ảnh. Hai ý tưởng chính: **kết nối cục bộ** (mỗi đầu ra chỉ nhìn một vùng nhỏ) và **chia sẻ trọng số** (cùng bộ lọc dùng cho mọi vị trí), nên ít tham số hơn lớp dense rất nhiều.

**Kích thước đầu ra** với đầu vào $W$, kernel $K$, padding $P$, stride $S$:

$$W_{out} = \left\lfloor \frac{W - K + 2P}{S} \right\rfloor + 1$$

| Đầu vào | $K$ | $S$ | $P$ | Đầu ra |
|---|---|---|---|---|
| 32 | 3 | 1 | 0 | 30 |
| 56 | 3 | 1 | 1 | 56 ("same") |
| 224 | 7 | 2 | 3 | 112 |
| 227 | 11 | 4 | 0 | 55 |

Max pooling 2×2 stride 2 giảm một nửa: 112 thành 56. Pooling **không có tham số**.

**Số tham số** của lớp tích chập: $K \times K \times C_{in} \times C_{out} + C_{out}$ (bias). Ví dụ 3×3, 64 kênh vào, 128 kênh ra: $9 \times 64 \times 128 + 128 = 73.856$. Số tham số **không phụ thuộc** kích thước ảnh.

**Số phép nhân-cộng (MAC)**: $H_{out} \times W_{out} \times K^2 \times C_{in} \times C_{out}$. Ví dụ đầu ra 56×56, 3×3, 64 vào 64 ra: khoảng 115,6 triệu MAC. Chi phí tính toán **có** phụ thuộc kích thước ảnh.

**Vùng nhìn** (receptive field): vùng ảnh gốc ảnh hưởng tới một đầu ra. Hai lớp 3×3 stride 1 nhìn được 5×5; ba lớp nhìn 7×7. Công thức: $r = 1 + \sum_i (K_i - 1)\prod_{j < i} S_j$.

**Tích chập 1×1:** không nhìn vùng lân cận, chỉ trộn các kênh. Dùng để **giảm hoặc tăng số kênh** rẻ: 1×1 từ 256 xuống 64 kênh chỉ tốn $256 \times 64 + 64 = 16.448$ tham số.

<a id="kien-truc"></a>
## 5. Các kiến trúc CNN kinh điển

| Kiến trúc (năm) | Ý tưởng chính để nhớ |
|---|---|
| **LeNet** (1998) | CNN đầu tiên được dùng rộng rãi: tích chập, pooling, dense; nhận dạng chữ số viết tay |
| **AlexNet** (2012) | Thắng ImageNet cách biệt lớn: **ReLU**, **dropout**, tăng cường dữ liệu, huấn luyện trên GPU |
| **VGG** (2014) | Chỉ dùng kernel **3×3** xếp chồng. Hai lớp 3×3 có vùng nhìn bằng một lớp 5×5 nhưng ít tham số hơn ($18C^2$ so với $25C^2$) và có thêm một lần phi tuyến |
| **GoogLeNet / Inception** (2014) | Nhiều nhánh song song (1×1, 3×3, 5×5, pooling) rồi ghép lại; dùng **1×1** để giảm kênh trước tích chập lớn |
| **ResNet** (2015) | **Kết nối tắt**: $y = F(x) + x$. Huấn luyện được mạng 152 lớp (mục 6) |
| **DenseNet** (2017) | Mỗi lớp nhận đầu ra của **mọi** lớp trước (ghép kênh, không cộng); dùng lại đặc trưng, ít tham số |
| **MobileNet** (2017) | **Tích chập tách rời theo chiều sâu** (depthwise separable): rẻ hơn khoảng 8–9 lần với kernel 3×3; chạy trên điện thoại |
| **EfficientNet** (2019) | Phóng to **đồng thời** độ sâu, độ rộng và độ phân giải theo một hệ số chung |
| **U-Net** (2015) | Mã hoá (thu nhỏ) rồi giải mã (phóng to), có kết nối tắt nối các tầng cùng kích thước; chuẩn cho **phân đoạn ảnh**, nhất là ảnh y tế |

**Depthwise separable** tính thế nào: tích chập thường 3×3, 128 vào 128 ra tốn $9 \times 128 \times 128 = 147.456$ tham số (bỏ bias). Tách thành **depthwise** (mỗi kênh một bộ lọc 3×3 riêng: $9 \times 128$) và **pointwise** (1×1 trộn kênh: $128 \times 128$), tổng $17.536$: ít hơn khoảng **8,4 lần**.

<a id="resnet"></a>
## 6. ResNet và kết nối tắt

**Vấn đề:** khi xếp thêm lớp cho mạng thường (không có kết nối tắt), đến một độ sâu nào đó thì lỗi **trên chính tập huấn luyện** lại tăng (mạng 56 lớp tệ hơn mạng 20 lớp). Đây **không phải quá khớp** (quá khớp thì lỗi huấn luyện thấp), mà là **tối ưu khó**: gọi là hiện tượng **suy thoái** (degradation).

Lý luận: mạng sâu hơn ít nhất phải tốt bằng mạng nông, vì các lớp thêm vào chỉ cần học **hàm đồng nhất** $y = x$. Nhưng học đúng hàm đồng nhất qua nhiều lớp phi tuyến lại khó.

**Ý tưởng ResNet:** cho các lớp học **phần dư** $F(x)$ thay vì cả hàm, rồi cộng lại với đầu vào:

$$y = F(x) + x$$

- Muốn đồng nhất thì chỉ cần $F(x) = 0$ (đẩy trọng số về gần 0), dễ hơn nhiều.
- **Gradient đi tắt:** $\frac{\partial y}{\partial x} = \frac{\partial F}{\partial x} + 1$. Số "+1" cho gradient một đường đi thẳng về các lớp đầu mà không bị nhân co lại qua từng lớp, nên giảm gradient biến mất.
- Khi $F(x)$ và $x$ khác số kênh hoặc kích thước (ví dụ sau lớp stride 2), đường tắt dùng **tích chập 1×1** (projection shortcut) để khớp chiều.

**Khối bottleneck** (ResNet-50, 101, 152): thay vì hai lớp 3×3 trên 256 kênh, dùng 1×1 giảm còn 64 kênh, 3×3 trên 64 kênh, rồi 1×1 tăng lại 256.

| Khối (256 kênh vào và ra) | Số tham số (bỏ bias) |
|---|---|
| Hai lớp 3×3, 256 → 256 | $2 \times 9 \times 256^2 = 1.179.648$ |
| Bottleneck 1×1 (256→64), 3×3 (64→64), 1×1 (64→256) | $16.384 + 36.864 + 16.384 = 69.632$ |

ResNet-18 và 34 dùng khối cơ bản (hai lớp 3×3); từ ResNet-50 trở lên dùng bottleneck. Thứ tự trong khối thường là tích chập → BatchNorm → ReLU.

**Ảnh hưởng về sau:** kết nối tắt có mặt gần như khắp nơi. U-Net có kết nối tắt giữa bộ mã hoá và giải mã; DenseNet ghép thay vì cộng; **mỗi khối Transformer** có hai kết nối tắt (quanh attention và quanh FFN) kèm LayerNorm (mục 9).

<a id="transfer"></a>
## 7. Transfer learning

Dùng mô hình đã huấn luyện sẵn trên dữ liệu lớn (ImageNet, hoặc mô hình nền tảng), rồi điều chỉnh cho bài toán của mình:

| Dữ liệu của bạn | Cách làm |
|---|---|
| Ít, giống dữ liệu gốc | Đóng băng phần thân, chỉ huấn luyện lớp phân loại cuối |
| Ít, khác dữ liệu gốc (ảnh y tế) | Đóng băng các lớp đầu (cạnh, kết cấu là chung), fine-tune các lớp sau |
| Nhiều | Fine-tune toàn bộ với learning rate **nhỏ** |

Lớp đầu học đặc trưng chung (cạnh, màu), lớp sau học đặc trưng riêng của bài toán. Learning rate lớn khi fine-tune sẽ phá mất những gì mô hình đã học. Với LLM, cách tương ứng là LoRA (bài C2).

<a id="rnn"></a>
## 8. RNN và LSTM

**RNN** đọc chuỗi từng bước, giữ trạng thái ẩn: $h_t = f(W_h h_{t-1} + W_x x_t + b)$. Cùng bộ trọng số dùng cho mọi bước.

- Huấn luyện bằng lan truyền ngược qua thời gian: gradient nhân qua nhiều bước, nên **biến mất hoặc bùng nổ** với chuỗi dài; RNN khó nhớ xa.
- **LSTM** thêm **trạng thái ô** (cell state) và ba cổng: quên (forget), vào (input), ra (output). Trạng thái ô được cập nhật chủ yếu bằng phép **cộng**, tương tự ý tưởng kết nối tắt, nên gradient đi xa hơn. **GRU** gọn hơn với hai cổng.
- Hạn chế lớn: phải tính **tuần tự** từng bước, khó song song trên GPU. Transformer giải quyết điểm này.

<a id="transformer"></a>
## 9. Transformer

### Attention

Mỗi token tạo ra ba vector: **query** (đang tìm gì), **key** (mình có gì), **value** (nội dung). Đầu ra là trung bình có trọng số của các value:

$$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V$$

Ví dụ: một query $q = (1, 0)$, hai key $k_1 = (1, 0)$, $k_2 = (0, 1)$, value $v_1 = (1, 2)$, $v_2 = (3, 4)$, $d_k = 2$.

1. Điểm: $q \cdot k_1 / \sqrt 2 \approx 0{,}707$; $q \cdot k_2 / \sqrt 2 = 0$.
2. Softmax: trọng số $\approx 0{,}670$ và $0{,}330$.
3. Đầu ra: $0{,}670 \times (1, 2) + 0{,}330 \times (3, 4) \approx (1{,}66;\ 2{,}66)$.

**Vì sao chia $\sqrt{d_k}$:** nếu các thành phần của $q, k$ độc lập, trung bình 0, phương sai 1, thì $q \cdot k$ có phương sai $d_k$. Không chia thì với $d_k$ lớn, điểm số rất lớn, softmax gần như one-hot, gradient rất nhỏ.

### Các thành phần khác

- **Multi-head:** chia thành nhiều đầu attention nhỏ chạy song song, mỗi đầu học một kiểu quan hệ (cú pháp, đồng tham chiếu...), rồi ghép lại.
- **Mã hoá vị trí** (positional encoding): attention không biết thứ tự, "chó cắn người" và "người cắn chó" cho cùng tập token; phải cộng thông tin vị trí (sin/cos, học được, hoặc RoPE).
- **Mask nhân quả** (causal mask): trong mô hình sinh văn bản, token chỉ được nhìn các token **trước** nó.
- **Khối Transformer:** attention → cộng tắt + LayerNorm → mạng FFN hai lớp (thường rộng gấp 4) → cộng tắt + LayerNorm.

| Dạng | Ví dụ | Dùng cho |
|---|---|---|
| Chỉ encoder (nhìn hai chiều) | BERT | Phân loại, trích xuất, embedding |
| Chỉ decoder (mask nhân quả) | GPT, phần lớn LLM hiện nay | Sinh văn bản |
| Encoder–decoder | T5, mô hình dịch máy gốc | Dịch, tóm tắt |

### Số tham số và chi phí

Với chiều mô hình $d$:

- Attention: 4 ma trận $d \times d$ ($W_Q, W_K, W_V, W_O$): $4d^2$.
- FFN rộng $4d$: $d \times 4d + 4d \times d = 8d^2$.
- Mỗi khối khoảng $12d^2$ (bỏ bias, LayerNorm). Với $d = 512$: khoảng 3,1 triệu tham số mỗi khối.
- Bảng embedding: kích thước từ vựng × $d$. Từ vựng 50.000, $d = 768$: 38,4 triệu tham số.

Chi phí attention tăng theo **bình phương** độ dài chuỗi $n$ (ma trận $n \times n$); xem thêm bài C2 về ngữ cảnh dài và KV cache.

<a id="vit"></a>
## 10. Vision Transformer (ViT)

ViT cắt ảnh thành các ô (patch), coi mỗi ô như một token. Ảnh 224×224, ô 16×16: $(224/16)^2 = 196$ ô, thêm 1 token [CLS] là 197 token. Mỗi ô có $16 \times 16 \times 3 = 768$ giá trị, được chiếu tuyến tính thành vector $d$ chiều.

So với CNN: ViT ít **giả định sẵn** về ảnh (không có tính cục bộ, chia sẻ trọng số theo vị trí), nên cần **nhiều dữ liệu hơn** hoặc huấn luyện trước trên tập lớn; khi đủ dữ liệu thì rất mạnh. Mô hình như **CLIP** học ảnh và văn bản chung một không gian embedding bằng học đối chiếu (contrastive), cho phép tìm ảnh bằng câu chữ.

<a id="thi-giac"></a>
## 11. Bài toán thị giác: phát hiện và phân đoạn

| Bài toán | Đầu ra |
|---|---|
| Phân loại ảnh | Một nhãn cho cả ảnh |
| **Phát hiện vật thể** | Hộp bao (bounding box) + nhãn + điểm tin cậy cho từng vật thể |
| **Phân đoạn ngữ nghĩa** | Nhãn cho từng điểm ảnh (không tách hai người cạnh nhau) |
| **Phân đoạn thực thể** | Như trên, nhưng tách từng vật thể riêng |

**IoU** (Intersection over Union) đo độ trùng của hai hộp: diện tích giao chia diện tích hợp. Hộp $(0,0)$–$(4,4)$ và $(2,2)$–$(6,6)$: giao $2 \times 2 = 4$, hợp $16 + 16 - 4 = 28$, IoU $= 1/7 \approx 0{,}143$. Một dự đoán thường được tính là đúng khi IoU với hộp thật $\ge 0{,}5$.

**NMS** (Non-Maximum Suppression): mô hình thường đưa ra nhiều hộp chồng lên cùng một vật. Sắp xếp theo điểm tin cậy, giữ hộp cao nhất, bỏ các hộp còn lại có IoU với nó vượt ngưỡng, lặp lại.

**mAP:** trung bình (qua các lớp) của average precision, tức diện tích dưới đường precision–recall (bài C1); "mAP@0,5" dùng ngưỡng IoU 0,5, "mAP@[0,5:0,95]" lấy trung bình trên nhiều ngưỡng.

**Một giai đoạn và hai giai đoạn:** YOLO, SSD dự đoán hộp trực tiếp, nhanh, hợp thời gian thực; Faster R-CNN đề xuất vùng rồi phân loại, thường chính xác hơn nhưng chậm hơn.

**Dice** cho phân đoạn: $2\lvert A \cap B \rvert / (\lvert A \rvert + \lvert B \rvert)$. Liên hệ với IoU: $\text{Dice} = 2\,\text{IoU}/(1 + \text{IoU})$. IoU $= 1/7$ thì Dice $= 0{,}25$. Dice hay dùng trong ảnh y tế vì vùng cần tìm (khối u) thường rất nhỏ so với nền, accuracy theo điểm ảnh sẽ vô nghĩa.

<a id="tong-ket"></a>
## 12. Tổng kết

| Câu hỏi | Trả lời nhanh |
|---|---|
| Vì sao cần hàm kích hoạt phi tuyến? | Không có thì nhiều lớp vẫn là một phép tuyến tính |
| Gradient biến mất? | Sigmoid (đạo hàm ≤ 0,25) qua nhiều lớp; chữa bằng ReLU, khởi tạo He, chuẩn hoá, kết nối tắt |
| BatchNorm và LayerNorm? | Theo batch (CNN) và theo mẫu (Transformer) |
| Kích thước đầu ra tích chập? | $\lfloor (W - K + 2P)/S \rfloor + 1$ |
| Số tham số tích chập? | $K^2 C_{in} C_{out} + C_{out}$, không phụ thuộc kích thước ảnh |
| VGG? | Xếp chồng 3×3: cùng vùng nhìn, ít tham số hơn |
| 1×1? | Trộn và giảm số kênh |
| ResNet? | $y = F(x) + x$; chữa suy thoái (không phải quá khớp); gradient có đường "+1"; bottleneck 1×1–3×3–1×1 |
| MobileNet? | Depthwise + pointwise, rẻ hơn khoảng 8–9 lần |
| Attention? | softmax$(QK^\top/\sqrt{d_k})V$; chia $\sqrt{d_k}$ vì phương sai tích vô hướng bằng $d_k$ |
| Số tham số một khối Transformer? | Khoảng $12d^2$ |
| ViT 224, ô 16? | 196 ô + [CLS] = 197 token |
| IoU, Dice? | Giao/hợp; $2\lvert A \cap B \rvert/(\lvert A \rvert + \lvert B \rvert)$ |
