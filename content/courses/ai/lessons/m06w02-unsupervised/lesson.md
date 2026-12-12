<a id="boi-canh"></a>
## 1. Bối cảnh: học từ dữ liệu không nhãn

Ảnh, văn bản, tín hiệu y khoa có rất nhiều, nhưng **nhãn** thì đắt: cần chuyên gia, cần thời gian, và đôi khi không gán được. Supervised learning chỉ dùng được phần nhỏ có nhãn. Bài này tìm cách tận dụng phần lớn còn lại.

| Thuật ngữ | Học từ đâu | Ví dụ |
|---|---|---|
| **Unsupervised learning** | Cấu trúc của dữ liệu, không có nhãn | k-means, phân cụm sâu |
| **Self-supervised learning (SSL)** | Nhãn **tự sinh** từ chính dữ liệu | Đoán góc xoay, tô màu, contrastive |
| **Semi-supervised learning** | Ít nhãn + nhiều dữ liệu không nhãn | Pseudo-label cho phần không nhãn |
| **Domain adaptation** | Nguồn có nhãn, đích không nhãn | Ảnh MRI máy A → máy B |

Mục tiêu chung là học một **biểu diễn (representation)** tốt: một encoder $f_\theta$ biến đầu vào $x$ thành vector đặc trưng $z = f_\theta(x)$ sao cho các tác vụ sau đó (phân loại, phân cụm, truy vấn) dễ làm, chỉ cần ít nhãn.

> **🧭 Mạch bài học:** Phân loại các họ phương pháp (mục 2) → tự đặt bài toán giả để học (pretext task, mục 3) → phân biệt từng mẫu bằng contrastive loss (mục 4) → phân cụm sâu: DeepCluster, SwAV (mục 5) → cách đánh giá một biểu diễn (mục 6) → nhiều góc nhìn với CMC (mục 7) → thích nghi miền khi không còn dữ liệu nguồn: SHOT (mục 8) → ứng dụng và hiện tượng sụp đổ (mục 9–10).

<a id="phan-loai"></a>
## 2. Bức tranh tổng thể

Bài theo cách phân loại trong khảo sát của Chen, Mancini, Zhu & Akata (TPAMI 2022), gồm ba nhánh:

| Nhánh | Ý tưởng | Đại diện |
|---|---|---|
| **Pretext task** | Tự tạo bài toán có "đáp án" từ dữ liệu | Pixel-level: tô màu, inpainting. Instance-level: xoay ảnh, jigsaw, vị trí tương đối |
| **Discriminative** | Phân biệt mẫu này với mẫu khác, hoặc nhóm này với nhóm khác | Instance discrimination (CMC, SimCLR, MoCo); Deep clustering (DeepCluster, SwAV) |
| **Generative** | Học phân phối dữ liệu để sinh mẫu mới | GAN, VAE |

Điểm chung của hai nhánh đầu: **thiết kế một hàm loss không cần nhãn người gán**, nhưng muốn giảm được loss đó thì mạng buộc phải hiểu nội dung ảnh.

<a id="pretext"></a>
## 3. Pretext task: tự đặt câu hỏi cho mình

Ta biến đổi ảnh $x$ theo một cách đã biết, rồi bắt mạng đoán lại. Vì ta tự biến đổi nên ta có sẵn đáp án.

| Pretext task | Đầu vào | Mạng phải đoán | Loss |
|---|---|---|---|
| Colorization | Ảnh xám | Màu từng pixel | Reconstruction $d(\hat x, x)$ |
| Inpainting | Ảnh bị che một vùng | Nội dung vùng bị che | Reconstruction |
| Relative position | Hai mảnh ảnh | Mảnh 2 nằm ở hướng nào so với mảnh 1 (8 hướng) | Cross-entropy |
| Jigsaw | Các mảnh bị xáo trộn | Hoán vị đã dùng | Cross-entropy |
| **Rotation** | Ảnh xoay $0^\circ, 90^\circ, 180^\circ, 270^\circ$ | Góc đã xoay (4 lớp) | Cross-entropy |

- **Pixel-level** (tô màu, inpainting): đầu ra là ảnh, loss đo khoảng cách $d(\hat x, x)$ giữa ảnh dự đoán và ảnh gốc, ví dụ L2.
- **Instance-level** (xoay, jigsaw, vị trí): đầu ra là một lớp trong tập phép biến đổi, loss là **cross-entropy**.

> **💡 Ví dụ rotation:** Từ một ảnh không nhãn, ta sinh 4 mẫu có nhãn 0, 1, 2, 3. Để biết một con mèo đang "lộn ngược", mạng phải nhận ra tai ở đâu, chân ở đâu: tức là phải học được hình dạng vật thể. Một batch 64 ảnh cho 256 mẫu huấn luyện.

**Hạn chế:** đặc trưng học được hợp với bài toán giả hơn là bài toán thật. Ví dụ ảnh chụp từ trên xuống (vệ tinh) không có hướng "đúng", nên đoán góc xoay gần như vô nghĩa.

<a id="instance-discrimination"></a>
## 4. Instance discrimination và InfoNCE

Ý tưởng: **mỗi ảnh là một lớp riêng**. Hai phiên bản biến đổi (augmentation: cắt, đổi màu, lật…) của cùng một ảnh tạo thành **cặp dương** và phải có biểu diễn gần nhau. Các ảnh khác là **mẫu âm** và phải ở xa.

Gọi $s^+$ là độ tương đồng (thường là cosine) giữa hai view của cùng ảnh, $s^-_j$ là độ tương đồng với mẫu âm thứ $j$, và $\tau$ là **temperature**. Loss **InfoNCE**:

$$\mathcal{L} = -\log \frac{e^{s^+/\tau}}{e^{s^+/\tau} + \sum_{j} e^{s^-_j/\tau}} \tag{1}$$

Đây chính là cross-entropy của một bài phân loại "trong $N$ ứng viên, đâu là cặp dương?", với $N$ = 1 dương + các âm.

> **💡 Ví dụ tính tay:** $s^+=0.8$, ba mẫu âm $0.5,\ 0.1,\ -0.3$.
>
> | $\tau$ | Xác suất gán cho cặp dương | $\mathcal{L}$ |
> |---|---|---|
> | 1 | 0.389 | 0.944 |
> | 0.5 | 0.525 | 0.645 |
> | 0.1 | 0.952 | 0.049 |
>
> Với $\tau=1$: $e^{0.8}=2.226$, mẫu số $=2.226+1.649+1.105+0.741=5.720$, xác suất $=0.389$, $\mathcal{L}=-\ln 0.389=0.944$.

**Vai trò của $\tau$:** chia cho $\tau$ nhỏ làm khoảng cách giữa các điểm số bị phóng to, nên phân phối softmax nhọn hơn. Khi đó loss tập trung vào các **mẫu âm khó** (có $s^-$ gần $s^+$). $\tau$ quá nhỏ thì huấn luyện kém ổn định; $\tau$ quá lớn thì mọi mẫu âm bị đối xử như nhau.

**Liên hệ với mutual information:** với $N$ ứng viên, InfoNCE cho cận dưới

$$I(v_1; v_2) \ \ge\ \log N - \mathcal{L} \tag{2}$$

Cận này không thể vượt $\log N$, vì vậy **càng nhiều mẫu âm thì cận càng có thể chặt hơn**. Đó là lý do các phương pháp như CMC dùng **memory bank** lưu sẵn 16,384 mẫu âm thay vì chỉ dùng các ảnh trong batch. Với $N = 16{,}385$, $\log N \approx 9.70$ nat.

**Kiểm tra nhanh:** nếu mạng chưa học gì, mọi điểm số bằng nhau, thì $\mathcal{L}=\log N$. Ở ví dụ trên, $N=4$ nên mức "đoán mò" là $\log 4 = 1.386$.

<a id="deep-clustering"></a>
## 5. Deep clustering

Thay vì phân biệt **từng ảnh**, ta phân biệt **từng nhóm ảnh**. Vòng lặp chung: phân cụm đặc trưng → dùng chỉ số cụm làm **pseudo-label** → huấn luyện mạng dự đoán pseudo-label → đặc trưng tốt hơn → phân cụm lại.

| Kiểu | Phân cụm khi nào | Ví dụ |
|---|---|---|
| **Offline** | Sau mỗi epoch, chạy trên **toàn bộ** dữ liệu | DeepCluster (2018) |
| **Online** | Ngay trong từng batch | SwAV (2020) |

<a id="kmeans"></a>
### 5.1 Nhắc lại k-means

Cho $n$ điểm và $k$ tâm $\mu_1,\dots,\mu_k$, k-means cực tiểu

$$J = \sum_{i=1}^{n} \lVert x_i - \mu_{c(i)} \rVert^2 \tag{3}$$

bằng cách lặp hai bước: **gán** mỗi điểm vào tâm gần nhất, rồi **cập nhật** mỗi tâm bằng trung bình các điểm của nó. Mỗi bước không làm $J$ tăng, nên thuật toán hội tụ, nhưng chỉ tới một **cực tiểu địa phương** phụ thuộc cách khởi tạo.

> **💡 Ví dụ:** 6 điểm $(0,0),(1,0),(0,1),(5,5),(6,5),(5,6)$, tâm khởi tạo $(0,0)$ và $(1,0)$.
> - Gán: $(1,0)$ và cả ba điểm xa đều gần $(1,0)$ hơn; $J = 0+0+1+41+50+52 = 144$.
> - Cập nhật: $\mu_1 = (0, 0.5)$, $\mu_2 = (4.25, 4)$.
> - Gán lại: ba điểm đầu về cụm 1, ba điểm sau về cụm 2; $J = 11.9375$. Một vòng nữa sẽ cho đúng hai nhóm tự nhiên.

<a id="deepcluster"></a>
### 5.2 DeepCluster

**Quan sát xuất phát:** theo bài báo DeepCluster, một AlexNet **khởi tạo ngẫu nhiên**, chỉ huấn luyện thêm một MLP ở trên, đã đạt khoảng 12% trên ImageNet, so với 0.1% nếu đoán mò (1000 lớp). Kiến trúc CNN tự nó đã mang một "thiên kiến" có ích, đủ để phân cụm ra những nhóm có ý nghĩa bước đầu.

**Mỗi epoch:**
1. Đưa toàn bộ ảnh qua CNN (đầu vào qua bộ lọc **Sobel** để bỏ màu, buộc mạng dựa vào cạnh và hình dạng).
2. Giảm chiều đặc trưng bằng **PCA còn 256 chiều**, whitening, rồi chuẩn hóa L2.
3. Chạy **k-means với $k=10{,}000$** trên 1.3 triệu ảnh (trung bình 130 ảnh/cụm).
4. Gán chỉ số cụm làm pseudo-label, khởi tạo lại **lớp phân loại mới** (vì chỉ số cụm giữa hai epoch không tương ứng nhau).
5. Huấn luyện bằng cross-entropy, lấy mẫu **đều theo pseudo-label**.

**Hai cái bẫy và cách tránh:**

| Bẫy | Hiện tượng | Cách sửa |
|---|---|---|
| **Cụm rỗng** | Một tâm không còn điểm nào; mạng dồn mọi ảnh về ít cụm | Lấy một cụm khác đang có điểm, tách tâm của nó thành hai tâm gần nhau |
| **Tham số hóa tầm thường** | Một cụm khổng lồ chứa gần hết ảnh, mạng chỉ cần luôn đoán cụm đó | Lấy mẫu với xác suất tỉ lệ nghịch kích thước cụm, mỗi pseudo-label đóng góp như nhau |

**Hạn chế:** phải đi qua toàn bộ dữ liệu sau mỗi epoch để phân cụm, rất tốn kém với dữ liệu lớn.

<a id="swav"></a>
### 5.3 SwAV

SwAV (Swapping Assignments between Views) phân cụm **online** trong từng batch:

- Giữ $K$ vector **prototype** học được, đóng vai trò tâm cụm.
- Với mỗi view, tính **code** $q$: phân phối mềm của ảnh trên các prototype. Code được tính bằng thuật toán **Sinkhorn-Knopp** với ràng buộc **chia đều**: trong một batch, mỗi prototype nhận số mẫu xấp xỉ bằng nhau. Ràng buộc này chặn sụp đổ về một cụm.
- **Swapped prediction:** dùng đặc trưng của view 1 để dự đoán code của view 2, và ngược lại.
- **Multi-crop:** thêm nhiều crop độ phân giải thấp, rẻ mà tăng số cặp so sánh.

Theo bài báo, SwAV đạt 75.3% top-1 linear evaluation trên ImageNet với ResNet-50 mà **không cần so sánh trực tiếp với từng mẫu âm**: các ảnh được so qua prototype.

<a id="danh-gia"></a>
## 6. Đánh giá một biểu diễn tự học

Không có nhãn khi huấn luyện không có nghĩa là không có nhãn khi đánh giá. Ta **đóng băng** encoder rồi đo:

| Giao thức | Cách làm | Đo điều gì |
|---|---|---|
| **Linear probe** | Huấn luyện một lớp tuyến tính trên đặc trưng đã đóng băng | Thông tin có tách được tuyến tính không |
| **k-NN** | Phân loại bằng láng giềng gần nhất trong không gian đặc trưng | Không cần huấn luyện thêm, nhạy với hình học của không gian |
| **Ít nhãn** | Fine-tune với 1% hoặc 10% nhãn | Hiệu quả về nhãn |
| **Transfer** | Fine-tune sang tác vụ khác (detection, segmentation) | Khả năng tổng quát |

Với phân cụm, chỉ số cụm không trùng tên lớp, nên cần chỉ số **không phụ thuộc cách đặt tên cụm**:

- **ACC:** tìm ánh xạ cụm → lớp tốt nhất (thuật toán **Hungarian**), rồi tính accuracy.
- **NMI** (normalized mutual information): thông tin chung giữa phân cụm và nhãn, chuẩn hóa về $[0,1]$.
- **ARI** (adjusted Rand index): mức đồng ý về từng cặp điểm, đã trừ phần ngẫu nhiên; bằng 0 khi ngẫu nhiên, 1 khi hoàn hảo.

> **💡 Ví dụ ACC:** nhãn thật $[0,0,1,1,2,2]$, cụm dự đoán $[2,2,0,0,1,1]$. Accuracy thô bằng 0, nhưng ánh xạ $2\to0,\ 0\to1,\ 1\to2$ khớp hoàn toàn, nên ACC $=1$.

<a id="cmc"></a>
## 7. Contrastive Multiview Coding (CMC)

Tian, Krishnan & Isola (ECCV 2020) xem mỗi ảnh có nhiều **góc nhìn (view)**: kênh sáng (L), kênh màu (ab), độ sâu, phân đoạn ngữ nghĩa… Giả thuyết: thông tin **chung giữa các view** là thông tin quan trọng (vật thể là gì), còn nhiễu riêng từng view thì không.

- Mỗi view có **encoder riêng**.
- Cặp dương: hai view của **cùng** ảnh. Cặp âm: view của ảnh khác, lấy từ **memory bank**.
- Loss: InfoNCE (1) giữa từng cặp view; tối đa cận dưới (2) của mutual information.

Với $M$ view có hai cách ghép cặp:

| Cách | Số hàm mục tiêu | Ý nghĩa |
|---|---|---|
| **Core view** | $M-1$ | Một view trung tâm ghép với từng view còn lại |
| **Full graph** | $\binom{M}{2}$ | Mọi cặp view; với 4 view là 6 hàm mục tiêu |

**Các kết luận chính của bài báo:** contrastive tốt hơn predictive (đoán trực tiếp view này từ view kia, ví dụ tô màu); càng thêm view thì biểu diễn càng tốt.

<a id="sfda"></a>
## 8. Source-free domain adaptation: SHOT

**Bối cảnh:** mô hình huấn luyện ở **miền nguồn** (có nhãn) cần chạy ở **miền đích** (không nhãn, khác phân phối). 

| | UDA (Unsupervised DA) | SFDA (Source-free DA) |
|---|---|---|
| Dữ liệu nguồn khi thích nghi | Có | **Không** (chỉ còn mô hình) |
| Lý do | Hai miền dùng chung | Quyền riêng tư, dung lượng, bản quyền |
| Ví dụ | DANN | SHOT |

**SHOT** (Liang, Hu & Feng, ICML 2020) tách mô hình nguồn thành extractor $g_s$ và classifier $h_s$:

1. **Đóng băng classifier:** $h_t = h_s$. Classifier giữ "kiến thức về lớp" của miền nguồn.
2. Khởi tạo $g_t$ từ $g_s$ và chỉ huấn luyện $g_t$, sao cho đặc trưng miền đích khớp với classifier cũ.
3. **Information maximization (IM):** với $p_i$ là phân phối dự đoán của mẫu $i$ và $\bar p$ là trung bình các $p_i$,

$$\mathcal{L}_{IM} = \underbrace{\frac{1}{n}\sum_i H(p_i)}_{\text{từng mẫu: tự tin}} \ -\ \underbrace{H(\bar p)}_{\text{toàn tập: đa dạng}} \tag{4}$$

   Số hạng đầu nhỏ khi mỗi dự đoán chắc chắn. Số hạng thứ hai (có dấu trừ) phạt khi mọi mẫu dồn về một lớp.

4. **Pseudo-label:** tính tâm mỗi lớp bằng trung bình đặc trưng có trọng số theo xác suất dự đoán, gán nhãn theo **khoảng cách cosine** tới tâm gần nhất, rồi tính lại tâm một lần. Loss cuối: $\mathcal{L}_{IM} + \beta\,\mathcal{L}_{CE}$.

> **💡 Ví dụ IM với 2 lớp, 2 mẫu** (log tự nhiên):
>
> | Dự đoán | Trung bình $H(p_i)$ | $H(\bar p)$ | $\mathcal{L}_{IM}$ |
> |---|---|---|---|
> | $(1,0)$, $(0,1)$: tự tin, đa dạng | 0 | $\ln 2 = 0.693$ | $-0.693$ (tốt nhất) |
> | $(1,0)$, $(1,0)$: sụp về một lớp | 0 | 0 | 0 |
> | $(0.5,0.5)$, $(0.5,0.5)$: không chắc | 0.693 | 0.693 | 0 |
> | $(0.9,0.1)$, $(0.2,0.8)$ | 0.413 | 0.688 | $-0.275$ |

**Ví dụ y khoa** (Bateson et al., MedIA 2022): phân đoạn tuyến tiền liệt trên MRI, nguồn là máy Siemens 3T (Radboud), đích là máy Philips 1.5T (BMC). Họ dùng entropy kết hợp **tiên nghiệm về tỉ lệ diện tích** của cơ quan để tránh sụp đổ.

> **⚠️ Thất bại thầm lặng:** không có nhãn miền đích thì không có tín hiệu báo lỗi. Loss có thể giảm đẹp trong khi mô hình tự tin dự đoán sai. Trong y khoa luôn cần một tập kiểm tra có nhãn ở miền đích trước khi dùng thật.

<a id="ung-dung"></a>
## 9. Ứng dụng

| Ứng dụng | Cách dùng dữ liệu không nhãn |
|---|---|
| **UDA với DANN** (Ganin & Lempitsky 2015) | Thêm bộ phân biệt miền; lớp **gradient reversal** đảo dấu gradient để extractor học đặc trưng không phân biệt được miền |
| **Semi-supervised** | Pseudo-label hoặc ép nhất quán dự đoán trên phần không nhãn |
| **Pretraining** | Tiền huấn luyện SSL trên dữ liệu lớn, fine-tune với ít nhãn |
| **CLIP** | Contrastive giữa ảnh và chú thích văn bản; phân loại **zero-shot** bằng cách so ảnh với câu "A photo of a {class}" |

CLIP là instance discrimination trên hai **phương thức** (ảnh và văn bản): trong một batch $N$ cặp, mỗi ảnh phải nhận ra đúng chú thích của nó trong $N$ chú thích.

<a id="collapse"></a>
## 10. Sụp đổ biểu diễn và cách chặn

Nếu chỉ yêu cầu "hai view phải giống nhau", lời giải dễ nhất là **ánh xạ mọi ảnh về cùng một vector**: loss bằng 0 nhưng biểu diễn vô dụng. Mỗi phương pháp có một cơ chế chặn riêng:

| Phương pháp | Cơ chế chống sụp đổ |
|---|---|
| DeepCluster | Xử lý cụm rỗng + lấy mẫu đều theo pseudo-label |
| CMC, SimCLR, MoCo | **Mẫu âm**: phải đẩy ảnh khác ra xa |
| SwAV | Ràng buộc **chia đều** prototype (Sinkhorn-Knopp) |
| BYOL | Nhánh **predictor** + mạng đích cập nhật bằng **EMA**, không cần mẫu âm |
| SHOT | Số hạng **đa dạng** $-H(\bar p)$ trong IM |

**Cách phát hiện:** theo dõi độ lệch chuẩn của đặc trưng theo từng chiều, hoặc phân phối kích thước cụm. Độ lệch chuẩn về gần 0 hay một cụm chiếm gần hết dữ liệu là dấu hiệu sụp đổ.

<a id="xa-hon"></a>
## 11. Đọc thêm

| Phương pháp | Ý chính |
|---|---|
| SimCLR | Contrastive với mẫu âm trong batch lớn, augmentation mạnh, projection head |
| MoCo | Hàng đợi mẫu âm + encoder momentum |
| BYOL | Không cần mẫu âm: predictor + EMA |
| SCAN | Pretext để tìm láng giềng, rồi phân cụm dựa trên láng giềng |
| DINO, DINOv2, DINOv3 | Self-distillation giữa student và teacher (EMA) trên ViT |
| MAE | Che 75% patch ảnh và tái tạo lại; ảnh 224×224 với patch 16×16 chỉ còn 49/196 patch đi vào encoder |
| I-JEPA | Dự đoán biểu diễn (không phải pixel) của vùng bị che |
| TENT, NRC, AaD | Thích nghi lúc test và SFDA dựa trên láng giềng |

Slide bài có ba demo: DeepCluster, CMC (Colab) và DINOv2 + k-means.

<a id="tong-ket"></a>
## 12. Tổng kết

| Họ | Tín hiệu học | Loss | Chống sụp đổ |
|---|---|---|---|
| Pretext task | Phép biến đổi đã biết | Reconstruction / cross-entropy | Không cần (đáp án cố định) |
| Instance discrimination | Cặp dương là hai view của cùng ảnh | InfoNCE | Mẫu âm |
| Deep clustering | Pseudo-label từ phân cụm | Cross-entropy | Cụm rỗng, lấy mẫu đều, chia đều |
| SFDA (SHOT) | Mô hình nguồn + dữ liệu đích không nhãn | IM + pseudo-label CE | Số hạng đa dạng |

**Ghi nhớ:**
- Loss không nhãn phải được thiết kế sao cho **muốn giảm loss thì phải hiểu nội dung**.
- Lời giải tầm thường luôn rình rập; hãy biết phương pháp của mình chặn nó bằng cách nào.
- Đánh giá bằng linear probe, k-NN, ít nhãn và transfer; với phân cụm dùng ACC (Hungarian), NMI, ARI.

**Tài liệu tham khảo:** Chen, Mancini, Zhu & Akata, TPAMI 2022 (khảo sát); Caron et al., *DeepCluster*, ECCV 2018; Caron et al., *SwAV*, NeurIPS 2020; Tian, Krishnan & Isola, *CMC*, ECCV 2020; Liang, Hu & Feng, *SHOT*, ICML 2020; Li et al., khảo sát SFDA, TPAMI 2024; Bateson et al., MedIA 2022; Ganin & Lempitsky, *DANN*, ICML 2015; Radford et al., *CLIP*, ICML 2021.
