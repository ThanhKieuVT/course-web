<a id="boi-canh"></a>
## 1. Bối cảnh: học từ dữ liệu không nhãn

Ảnh, văn bản, tín hiệu y khoa có rất nhiều, nhưng **nhãn** thì đắt: cần chuyên gia, cần thời gian, và đôi khi không gán được. Supervised learning chỉ dùng được phần nhỏ có nhãn, và nhãn của chuyên gia còn giới hạn những gì mô hình được thấy. Ngược lại, dữ liệu không nhãn **rẻ, nhiều và đa dạng**. Bài này tìm cách tận dụng phần lớn đó.

Mục tiêu của unsupervised learning là tìm ra **cấu trúc ẩn** trong dữ liệu (các nhóm, quan hệ, biểu diễn) mà không cần nhãn.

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

<figure class="fig medium"><img src="img/taxonomy.webp" alt="Ba nhánh học không nhãn" loading="lazy"><figcaption><b>Hình 1.</b> <b>Ba nhánh học từ dữ liệu không nhãn.</b> Bài này đi sâu vào nhánh 2 (DeepCluster, SwAV, CMC); nhánh 1 và 3 được giới thiệu ngắn.</figcaption></figure>

Điểm chung của hai nhánh đầu: **thiết kế một hàm loss không cần nhãn người gán**, nhưng muốn giảm được loss đó thì mạng buộc phải hiểu nội dung ảnh.

<a id="generative"></a>
### Nhánh 3 trong một đoạn: GAN

Nhánh generative học **phân phối của dữ liệu** bằng cách sinh ra mẫu mới giống dữ liệu thật. Với GAN, hai mạng đấu nhau:

- **Generator** $G$ biến nhiễu ngẫu nhiên $z$ thành ảnh giả $G(z)$.
- **Discriminator** $D$ nhận một ảnh và đoán xác suất ảnh đó là thật.

$$\min_G \max_D \ \mathbb{E}_{x}\big[\log D(x)\big] + \mathbb{E}_{z}\big[\log\big(1 - D(G(z))\big)\big]$$

$D$ cố phân biệt thật và giả; $G$ cố đánh lừa $D$. Để làm tốt, $D$ phải học được đặc trưng của ảnh thật, và các đặc trưng đó có thể dùng lại cho tác vụ khác. Phần còn lại của bài tập trung vào hai nhánh đầu.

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

<figure class="fig"><img src="img/infonce-tau.webp" alt="Phân phối softmax theo temperature" loading="lazy"><figcaption><b>Hình 2.</b> <b>Cùng bốn điểm số, ba giá trị $\tau$.</b> $\tau$ càng nhỏ, softmax càng dồn về cặp dương và loss càng nhỏ. Ở $\tau=0.1$, phần xác suất còn lại cho mẫu âm gần như chỉ nằm ở mẫu âm khó nhất (0.5).</figcaption></figure>

**Vai trò của $\tau$:** chia cho $\tau$ nhỏ làm khoảng cách giữa các điểm số bị phóng to, nên phân phối softmax nhọn hơn. Khi đó loss tập trung vào các **mẫu âm khó** (có $s^-$ gần $s^+$). $\tau$ quá nhỏ thì huấn luyện kém ổn định; $\tau$ quá lớn thì mọi mẫu âm bị đối xử như nhau.

Có thể viết lại (1) thành $\mathcal{L}=\log\big(1+\sum_j e^{(s^-_j-s^+)/\tau}\big)$ để thấy rõ phần đóng góp của từng mẫu âm. Trong ví dụ, mẫu âm khó nhất (0.5) chiếm 47% tổng $\sum_j e^{(s^-_j-s^+)/\tau}$ khi $\tau=1$, nhưng tới **98%** khi $\tau=0.1$: phần loss còn lại gần như chỉ do nó tạo ra.

**Liên hệ với mutual information:** với $N$ ứng viên, InfoNCE cho cận dưới

$$I(v_1; v_2) \ \ge\ \log N - \mathcal{L} \tag{2}$$

Cận này không thể vượt $\log N$, vì vậy **càng nhiều mẫu âm thì cận càng có thể chặt hơn**. Thêm mẫu âm cũng làm bài toán khó hơn (phải thắng nhiều đối thủ hơn). Đó là lý do các phương pháp như CMC dùng **memory bank** lưu sẵn 16,384 mẫu âm thay vì chỉ dùng các ảnh trong batch. Với $N = 16{,}385$, $\log N \approx 9.70$ nat.

**Kiểm tra nhanh:** nếu mạng chưa học gì, mọi điểm số bằng nhau, thì $\mathcal{L}=\log N$. Ở ví dụ trên, $N=4$ nên mức "đoán mò" là $\log 4 = 1.386$.

<a id="deep-clustering"></a>
## 5. Deep clustering

Thay vì phân biệt **từng ảnh**, ta phân biệt **từng nhóm ảnh**. Vòng lặp chung: phân cụm đặc trưng → dùng chỉ số cụm làm **pseudo-label** → huấn luyện mạng dự đoán pseudo-label → đặc trưng tốt hơn → phân cụm lại.

| Kiểu | Phân cụm khi nào | Ví dụ |
|---|---|---|
| **Offline** | Sau mỗi epoch, chạy trên **toàn bộ** dữ liệu | DeepCluster (2018) |
| **Online** | Ngay trong từng batch | SwAV (2020) |

**Vì sao cần deep clustering?** Mỗi pretext task phải được **thiết kế tay** và dựa vào một tín hiệu riêng của dữ liệu (màu, vị trí, hướng xoay). Gán nhãn cho bộ dữ liệu cỡ internet thì quá đắt, còn dùng metadata làm nhãn lại mang thiên lệch. Phân cụm là phương pháp không giám sát kinh điển, cần ít hiểu biết về miền dữ liệu, nhưng trước DeepCluster chưa ai huấn luyện được CNN end-to-end bằng nó ở quy mô lớn: chạy k-means "ngây thơ" trên đặc trưng đang học sẽ **sụp về lời giải tầm thường**. Câu hỏi đặt ra: có học được đặc trưng tốt từ dữ liệu lớn không nhãn mà **không cần pretext task thiết kế tay** không?

<a id="kmeans"></a>
### 5.1 Nhắc lại k-means

Cho $n$ điểm và $k$ tâm $\mu_1,\dots,\mu_k$, k-means cực tiểu

$$J = \sum_{i=1}^{n} \lVert x_i - \mu_{c(i)} \rVert^2 \tag{3}$$

bằng cách lặp hai bước: **gán** mỗi điểm vào tâm gần nhất, rồi **cập nhật** mỗi tâm bằng trung bình các điểm của nó. Mỗi bước không làm $J$ tăng, nên thuật toán hội tụ, nhưng chỉ tới một **cực tiểu địa phương** phụ thuộc cách khởi tạo. Số cụm $k$ do ta chọn.

Kết quả của k-means phụ thuộc **không gian đặc trưng**: trên pixel thô, hai ảnh gần nhau thường chỉ giống nhau về màu; trên đặc trưng tốt, chúng mới cùng lớp. DeepCluster chính là k-means trên đặc trưng sâu, đặt trong vòng lặp huấn luyện.

> **💡 Ví dụ:** 6 điểm $(0,0),(1,0),(0,1),(5,5),(6,5),(5,6)$, tâm khởi tạo $(0,0)$ và $(1,0)$.
> - Gán: $(1,0)$ và cả ba điểm xa đều gần $(1,0)$ hơn; $J = 0+0+1+41+50+52 = 144$.
> - Cập nhật: $\mu_1 = (0, 0.5)$, $\mu_2 = (4.25, 4)$.
> - Gán lại: ba điểm đầu về cụm 1, ba điểm sau về cụm 2; $J = 11.9375$. Một vòng nữa sẽ cho đúng hai nhóm tự nhiên.

<figure class="fig"><img src="img/kmeans-steps.webp" alt="Ba bước k-means trên 6 điểm" loading="lazy"><figcaption><b>Hình 3.</b> <b>Một vòng k-means trên ví dụ.</b> Dấu X là tâm cụm, đường mảnh nối mỗi điểm với tâm của nó. Ở ①, điểm $(1,0)$ trùng với tâm thứ hai nên bị dấu X che.</figcaption></figure>

<a id="deepcluster"></a>
### 5.2 DeepCluster

**Quan sát xuất phát:** theo bài báo DeepCluster, một AlexNet **khởi tạo ngẫu nhiên**, chỉ huấn luyện thêm một MLP ở trên, đã đạt khoảng 12% trên ImageNet, so với 0.1% nếu đoán mò (1000 lớp). Kiến trúc CNN tự nó đã mang một "thiên kiến" có ích, đủ để phân cụm ra những nhóm có ý nghĩa bước đầu: **đặc trưng tốt tự tạo thành cụm, kể cả khi không có nhãn**.

**Ý tưởng:** lặp hai bước: (1) phân cụm đặc trưng của mọi ảnh bằng k-means; (2) huấn luyện mạng dự đoán chỉ số cụm của từng ảnh như một pseudo-label.

<figure class="fig"><img src="img/deepcluster-loop.webp" alt="Vòng lặp DeepCluster" loading="lazy"><figcaption><b>Hình 4.</b> <b>Một epoch DeepCluster.</b> Chỉ CNN được giữ qua các epoch; lớp phân loại được tạo mới mỗi lần vì chỉ số cụm thay đổi.</figcaption></figure>

**Mỗi epoch:**
1. Đưa toàn bộ ảnh qua CNN (đầu vào qua bộ lọc **Sobel** để bỏ màu, buộc mạng dựa vào cạnh và hình dạng).
2. Giảm chiều đặc trưng bằng **PCA còn 256 chiều**, whitening, rồi chuẩn hóa L2.
3. Chạy **k-means với $k=10{,}000$** trên 1.3 triệu ảnh (trung bình 130 ảnh/cụm).
4. Gán chỉ số cụm làm pseudo-label, khởi tạo lại **lớp phân loại mới** (vì chỉ số cụm giữa hai epoch không tương ứng nhau).
5. Huấn luyện bằng cross-entropy, lấy mẫu **đều theo pseudo-label**.

**Hai cái bẫy và cách tránh:**

| Bẫy | Hiện tượng | Cách sửa |
|---|---|---|
| **Cụm rỗng** | Một tâm không còn điểm nào | Gán cho cụm rỗng tâm của một cụm khác (chọn ngẫu nhiên) đang có điểm, xê dịch nhẹ |
| **Tham số hóa tầm thường** | Một cụm khổng lồ chứa gần hết ảnh, mạng chỉ cần luôn đoán cụm đó | Lấy mẫu với xác suất tỉ lệ nghịch kích thước cụm, mỗi pseudo-label đóng góp như nhau |

Thiếu hai cách sửa này, phần lớn ảnh sẽ rơi vào vài cụm.

**Ưu điểm:**
- **Đơn giản:** chỉ là loss phân loại chuẩn trên pseudo-label, không phải so sánh từng cặp ảnh.
- **Tận dụng nhóm ngữ nghĩa:** ảnh giống nhau dùng chung nhãn.
- Chạy với CNN thông dụng (AlexNet, VGG-16) và mở rộng được lên dữ liệu lớn (ImageNet, YFCC100M).

**Hạn chế:** phải đi qua toàn bộ dữ liệu sau mỗi epoch để phân cụm, rất tốn kém với dữ liệu lớn. Trong lúc huấn luyện, DeepCluster theo dõi **NMI** giữa các cụm và nhãn ImageNet (chỉ để quan sát, không dùng để học) để thấy cụm ngày càng có nghĩa (xem mục 6).

<a id="swav"></a>
### 5.3 SwAV

SwAV (Swapping Assignments between Views) phân cụm **online** trong từng batch:

- Giữ $K$ vector **prototype** học được, đóng vai trò tâm cụm.
- Với mỗi view, tính **code** $q$: phân phối mềm của ảnh trên các prototype. Code được tính bằng thuật toán **Sinkhorn-Knopp** với ràng buộc **chia đều**: trong một batch, mỗi prototype nhận số mẫu xấp xỉ bằng nhau. Ràng buộc này chặn sụp đổ về một cụm.
- **Swapped prediction:** dùng đặc trưng của view 1 để dự đoán code của view 2, và ngược lại.
- **Multi-crop:** ngoài 2 crop lớn, thêm vài crop nhỏ độ phân giải thấp, rẻ mà tăng số cặp so sánh.

Theo bài báo, SwAV đạt 75.3% top-1 linear evaluation trên ImageNet với ResNet-50 mà **không cần so sánh trực tiếp với từng mẫu âm**: các ảnh được so qua prototype.

| | DeepCluster (ECCV 2018) | SwAV (NeurIPS 2020) |
|---|---|---|
| Phân cụm | k-means trên toàn bộ dữ liệu, mỗi epoch một lần | Prototype học được, tính trong từng batch |
| Nhãn | Pseudo-label **cứng**, head mới mỗi epoch | Code **mềm** (Sinkhorn-Knopp) |
| Chống sụp đổ | Luật tay: gán lại cụm rỗng, lấy mẫu đều | Ràng buộc chia đều |
| Chi phí | Một lượt qua toàn bộ dữ liệu trước mỗi epoch: khó mở rộng | Online, không cần lượt riêng |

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

> **💡 Ví dụ ACC:** nhãn thật $[0,0,1,1,2,2]$, cụm dự đoán $[2,2,0,0,1,1]$. Accuracy thô bằng 0, nhưng ánh xạ $2\to0,\ 0\to1,\ 1\to2$ khớp hoàn toàn, nên ACC $=1$. Trường hợp này NMI và ARI cũng bằng 1.

<a id="nmi-ari"></a>
> **💡 Ví dụ ba chỉ số trên cùng một phân cụm chưa hoàn hảo:** nhãn thật $y=[0,0,0,1,1,1]$, cụm $c=[1,1,0,0,0,0]$. Bảng đếm (contingency):
>
> | | Cụm 0 | Cụm 1 | Tổng |
> |---|---|---|---|
> | Lớp 0 | 1 | 2 | 3 |
> | Lớp 1 | 3 | 0 | 3 |
> | Tổng | 4 | 2 | 6 |
>
> - **ACC:** ánh xạ cụm 1 → lớp 0, cụm 0 → lớp 1 cho $2+3=5$ đúng: ACC $=5/6\approx0.833$.
> - **NMI** (log tự nhiên, chuẩn hóa theo trung bình hai entropy): $H(y)=\ln2=0.693$, $H(c)=0.637$, $I(y;c)=0.318$, nên $\text{NMI}=\dfrac{0.318}{(0.693+0.637)/2}\approx0.479$.
> - **ARI:** số cặp cùng ô $=\binom22+\binom32=4$; cặp cùng cụm $=\binom42+\binom22=7$; cặp cùng lớp $=\binom32+\binom32=6$; tổng $\binom62=15$ cặp. Kỳ vọng ngẫu nhiên $=7\cdot6/15=2.8$, nên $\text{ARI}=\dfrac{4-2.8}{(7+6)/2-2.8}=\dfrac{1.2}{3.7}\approx0.324$.
>
> ACC trông khá cao (0.83), nhưng NMI và ARI cho thấy phân cụm này còn xa mức hoàn hảo: cụm 0 trộn cả hai lớp. Nên báo cáo nhiều chỉ số cùng lúc.

<a id="cmc"></a>
## 7. Contrastive Multiview Coding (CMC)

Tian, Krishnan & Isola (ECCV 2020) xem mỗi ảnh có nhiều **góc nhìn (view)**: kênh sáng (L), kênh màu (ab), độ sâu, phân đoạn ngữ nghĩa… Giả thuyết: thông tin **chung giữa các view** là thông tin quan trọng (vật thể là gì), còn nhiễu riêng từng view thì không.

- Mỗi view có **encoder riêng**.
- Cặp dương: hai view của **cùng** ảnh. Cặp âm: view của ảnh khác, lấy từ **memory bank**.
- Loss: InfoNCE (1) giữa từng cặp view; tối đa cận dưới (2) của mutual information.

Điểm khác với các phương pháp **predictive** (ví dụ tô màu: đoán kênh màu ab từ kênh sáng L, so ở không gian **pixel**): CMC so hai view trong **không gian biểu diễn**.

Với $M$ view có hai cách ghép cặp:

| Cách | Số hàm mục tiêu | Ý nghĩa |
|---|---|---|
| **Core view** | $M-1$ | Một view trung tâm ghép với từng view còn lại |
| **Full graph** | $\binom{M}{2}$ | Mọi cặp view; với 4 view là 6 hàm mục tiêu |

<figure class="fig medium"><img src="img/cmc-graph.webp" alt="Core view và full graph với 4 view" loading="lazy"><figcaption><b>Hình 5.</b> <b>Hai cách ghép cặp 4 view.</b> Mỗi cạnh là một hàm InfoNCE. Core view lấy kênh sáng L làm trung tâm (3 cạnh); full graph dùng mọi cặp (6 cạnh).</figcaption></figure>

**Ưu điểm và cái giá của CMC:**
- **Bất biến theo view:** đặc trưng giữ lại phần thông tin các view cùng chia sẻ.
- **Bao nhiêu view cũng được:** loss mở rộng từ 2 view lên nhiều view, và **thêm view thì biểu diễn tốt hơn**.
- **Contrastive tốt hơn predictive:** so sánh trong không gian biểu diễn cho kết quả tốt hơn tái tạo view này từ view kia.
- **Hợp với dữ liệu đa phương thức** (ảnh và độ sâu; về sau là ảnh và văn bản trong CLIP, mục 9).
- **Cái giá:** như các phương pháp contrastive khác, cần rất nhiều mẫu âm (memory bank).

<a id="sfda"></a>
## 8. Source-free domain adaptation: SHOT

**Bối cảnh:** mô hình huấn luyện ở **miền nguồn** (có nhãn) cần chạy ở **miền đích** (không nhãn, khác phân phối). Trong SFDA ta **chỉ còn mô hình nguồn**, không còn dữ liệu nguồn (ví dụ vì quyền riêng tư), nên phải dùng lại các công cụ không giám sát đã học (entropy, phân cụm, pseudo-label) trên dữ liệu đích.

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

<figure class="fig"><img src="img/shot.webp" alt="Sơ đồ SHOT" loading="lazy"><figcaption><b>Hình 6.</b> <b>SHOT.</b> Classifier nguồn được giữ nguyên làm "giả thuyết" (hypothesis); chỉ extractor $g_t$ được học trên ảnh đích không nhãn.</figcaption></figure>

> **💡 Ví dụ IM với 2 lớp, 2 mẫu** (log tự nhiên):
>
> | Dự đoán | Trung bình $H(p_i)$ | $H(\bar p)$ | $\mathcal{L}_{IM}$ |
> |---|---|---|---|
> | $(1,0)$, $(0,1)$: tự tin, đa dạng | 0 | $\ln 2 = 0.693$ | $-0.693$ (tốt nhất) |
> | $(1,0)$, $(1,0)$: sụp về một lớp | 0 | 0 | 0 |
> | $(0.5,0.5)$, $(0.5,0.5)$: không chắc | 0.693 | 0.693 | 0 |
> | $(0.9,0.1)$, $(0.2,0.8)$ | 0.413 | 0.688 | $-0.275$ |

**Ví dụ y khoa** (Bateson et al., MedIA 2022):
- **Vì sao cần SFDA:** quy định về quyền riêng tư giữ ảnh của bệnh viện A ở lại bệnh viện A; chỉ **mô hình** được chia sẻ. Bệnh viện B không có nhãn, và máy chụp khác làm thống kê ảnh thay đổi nên độ chính xác giảm.
- **Thí nghiệm:** phân đoạn tuyến tiền liệt trên MRI, nguồn là máy Siemens 3T (Radboud UMC), đích là máy Philips 1.5T (Boston Medical Center), không dùng ảnh nguồn. Bài báo còn thử cột sống giữa các loại MRI và tim từ MRI sang CT.
- **Công thức giống SHOT:** cực tiểu entropy dự đoán trên ảnh đích, cộng một **tiên nghiệm về tỉ lệ các lớp** (kiến thức giải phẫu) để mô hình không thể đoán "toàn bộ là nền".

> **⚠️ Thất bại thầm lặng:** không có nhãn miền đích thì không có tín hiệu báo lỗi. Loss có thể giảm đẹp trong khi mô hình tự tin dự đoán sai. Trong y khoa luôn cần một tập kiểm tra có nhãn ở miền đích trước khi dùng thật.

<a id="ung-dung"></a>
## 9. Ứng dụng

| Ứng dụng | Cách dùng dữ liệu không nhãn |
|---|---|
| **UDA với DANN** (Ganin & Lempitsky 2015). Dùng cho y khoa (bệnh viện, máy chụp mới), xe tự lái (thành phố, thời tiết mới), viễn thám | Thêm bộ phân biệt miền; lớp **gradient reversal** đảo dấu gradient để extractor học đặc trưng không phân biệt được miền |
| **Semi-supervised** | Huấn luyện chung: loss có giám sát trên phần có nhãn + loss không giám sát (pseudo-label, nhất quán dự đoán) trên phần không nhãn |
| **Pretraining** | Tiền huấn luyện SSL cho điểm khởi tạo tốt và tổng quát hơn, rồi fine-tune với ít nhãn |
| **Multimodal: CLIP** | Contrastive giữa ảnh và chú thích văn bản; phân loại **zero-shot** bằng cách so ảnh với câu "A photo of a {class}" |

CLIP là instance discrimination trên hai **phương thức** (ảnh và văn bản): trong một batch $N$ cặp, mỗi ảnh phải nhận ra đúng chú thích của nó trong $N$ chú thích: cặp khớp là dương, mọi cặp khác trong batch là âm.

<a id="collapse"></a>
## 10. Sụp đổ biểu diễn và cách chặn

Nếu chỉ yêu cầu "hai view phải giống nhau", lời giải dễ nhất là **ánh xạ mọi ảnh về cùng một vector**: loss bằng 0 nhưng biểu diễn vô dụng. Mỗi phương pháp có một cơ chế chặn riêng:

| Phương pháp | Sụp đổ trông như thế nào | Cơ chế chống sụp đổ |
|---|---|---|
| DeepCluster | Cụm rỗng; phần lớn ảnh dồn vào vài cụm | Gán lại tâm cho cụm rỗng + lấy mẫu đều theo pseudo-label |
| CMC, SimCLR, MoCo | Mọi embedding giống hệt nhau | **Mẫu âm**: phải đẩy ảnh khác ra xa |
| SwAV | Mọi ảnh nhận cùng một code | Ràng buộc **chia đều** prototype (Sinkhorn-Knopp) |
| BYOL (không mẫu âm) | Đầu ra là hằng số | Nhánh **predictor** + mạng đích cập nhật chậm bằng **EMA** |
| SHOT | Mọi mẫu đích bị xếp vào một lớp | Số hạng **đa dạng** $-H(\bar p)$ trong IM |

**Cách phát hiện:** theo dõi độ lệch chuẩn của đặc trưng theo từng chiều, hoặc phân phối kích thước cụm. Độ lệch chuẩn về gần 0 hay một cụm chiếm gần hết dữ liệu là dấu hiệu sụp đổ.

<a id="xa-hon"></a>
## 11. Đọc thêm

| Phương pháp | Ý chính |
|---|---|
| Phương pháp | Nơi công bố | Ý chính |
|---|---|---|
| SimCLR | Chen et al., ICML 2020 | Instance discrimination, augmentation mạnh, batch lớn làm mẫu âm |
| MoCo | He et al., CVPR 2020 | Hàng đợi mẫu âm + encoder momentum |
| BYOL | Grill et al., NeurIPS 2020 | Không cần mẫu âm: mạng online dự đoán mạng đích momentum |
| SwAV | Caron et al., NeurIPS 2020 | Phân cụm online, hoán đổi code giữa hai view (mục 5.3) |
| SCAN | Van Gansbeke et al., ECCV 2020 | Phân cụm trên đặc trưng tự học để phân loại ảnh không cần nhãn |
| DINO, DINOv2, DINOv3 | Caron et al., ICCV 2021; Oquab et al., TMLR 2024; Siméoni et al., arXiv 2025 | Self-distillation với ViT, mở rộng thành foundation model cho thị giác |
| MAE | He et al., CVPR 2022 | Che 75% patch rồi tái tạo; ảnh 224×224, patch 16×16 thì chỉ 49/196 patch vào encoder |
| I-JEPA | Assran et al., CVPR 2023 | Dự đoán vùng bị che trong không gian biểu diễn, không phải pixel |
| TENT | Wang et al., ICLR 2021 | Cực tiểu entropy lúc test |
| NRC, AaD | Yang et al., NeurIPS 2021 và 2022 | SFDA dựa trên láng giềng |

<a id="demo"></a>
### Ba demo trong buổi học

| Demo | Nội dung | Nên để ý |
|---|---|---|
| 1. DeepCluster | Vòng lặp phân cụm → pseudo-label → huấn luyện | Kích thước các cụm qua từng epoch: có cụm rỗng hay cụm khổng lồ không; NMI có tăng không |
| 2. CMC | Hai view (ví dụ L và ab), mỗi view một encoder, InfoNCE với memory bank | Ảnh hưởng của $\tau$ và số mẫu âm lên loss và linear probe |
| 3. DINOv2 + k-means | Trích đặc trưng bằng DINOv2 đã huấn luyện sẵn rồi chạy k-means | Phân cụm trên đặc trưng tốt cho cụm có nghĩa hơn hẳn phân cụm trên pixel (mục 5.1) |

Notebook demo nằm trong tài liệu của giảng viên.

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
