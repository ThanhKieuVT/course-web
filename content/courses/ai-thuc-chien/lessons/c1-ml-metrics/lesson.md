<a id="boi-canh"></a>
## 1. Bài này ôn gì

Phần **C (Kiến thức AI & tư duy sản phẩm)** của bài đánh giá hay hỏi ba kiểu câu:

- **Nhận diện:** bài toán này là loại gì, mô hình đang overfit hay underfit, dữ liệu có bị rò rỉ không.
- **Tính nhanh:** từ một bảng confusion matrix hoặc vài con số, tính precision, recall, F1, MAE, RMSE.
- **Chọn và giải thích:** với bài toán của doanh nghiệp, nên dùng metric nào, đặt ngưỡng ở đâu, vì sao accuracy cao vẫn có thể là mô hình tệ.

Ngoài ra, người dự thi các đợt trước chia sẻ rằng đề có bài **tự viết code tính Accuracy, Precision, Recall, F1 mà không dùng scikit-learn**. Tab **Project** của bài này luyện đúng dạng đó, chạy và chấm ngay trên web.

> **🧭 Mạch bài học:** Hiểu mình đang giải bài toán gì (mục 2), chia dữ liệu sao cho kết quả đánh giá đáng tin (mục 3), đọc được lỗi của mô hình (mục 4), rồi mới đến đo lường: confusion matrix (mục 5), cái bẫy của accuracy và tỉ lệ nền (mục 6), ngưỡng và chi phí lỗi (mục 7), nhiều lớp (mục 8), hồi quy (mục 9). Mục 10 gom lại thành bảng chọn metric, mục 11 là các bẫy hay gặp.

### Ký hiệu dùng trong bài

| Ký hiệu | Ý nghĩa |
|---|---|
| $y$, $\hat y$ | Nhãn thật và nhãn (hoặc giá trị) mô hình dự đoán |
| $s$ | Điểm số mô hình trả về, ví dụ xác suất thuộc lớp positive |
| $t$ | Ngưỡng: dự đoán positive khi $s \ge t$ |
| $TP, FP, FN, TN$ | Số mẫu đúng positive, báo nhầm, bỏ sót, đúng negative |
| $P, R$ | Precision, Recall |
| $\pi$ | Tỉ lệ nền: phần trăm mẫu thật sự positive trong dữ liệu |
| $n$ | Số mẫu |

<a id="loai-bai-toan"></a>
## 2. Nhận ra loại bài toán

| Loại | Học từ đâu | Ví dụ |
|---|---|---|
| **Supervised** (có giám sát) | Dữ liệu có nhãn | Phân loại email spam (classification), dự báo doanh số (regression) |
| **Unsupervised** (không giám sát) | Dữ liệu không có nhãn mục tiêu | Phân nhóm khách hàng (K-means), giảm chiều (PCA), phát hiện bất thường |
| **Semi-supervised** | Ít dữ liệu có nhãn, nhiều dữ liệu không nhãn | Phân loại ảnh khi chỉ gán nhãn được 5% |
| **Self-supervised** | Tự tạo nhãn từ chính dữ liệu | Che một từ rồi đoán lại, đoán token tiếp theo (pretraining LLM) |
| **Reinforcement learning** | Phần thưởng sau mỗi hành động | Robot, game, tối ưu chính sách |

Cách nhận nhanh trong đề:

- Đầu ra là **một nhóm** (có/không, loại A/B/C) → classification. Đầu ra là **một con số liên tục** (doanh số, giá, thời gian) → regression.
- Đề **không có cột nhãn** và hỏi "chia nhóm", "tìm điểm lạ" → unsupervised.
- Đề nói "xếp hạng", "gợi ý top 10" → bài toán ranking/recommendation, đo bằng Recall@K, NDCG chứ không phải accuracy.

<a id="chia-du-lieu"></a>
## 3. Chia dữ liệu và rò rỉ dữ liệu

### 3.1. Train, validation, test

| Tập | Dùng để | Không được dùng để |
|---|---|---|
| **Train** | Học tham số của mô hình | Báo cáo kết quả |
| **Validation** | Chọn mô hình, chọn siêu tham số, chọn ngưỡng | Học tham số |
| **Test** | Đo kết quả cuối cùng, **một lần** | Chọn bất cứ thứ gì |

Nếu chọn mô hình hay ngưỡng dựa trên tập test, con số trên test không còn là ước lượng khách quan nữa: mình đã vô tình "học" trên nó.

**Cross-validation (k-fold).** Khi dữ liệu ít, chia train thành $k$ phần, lần lượt lấy từng phần làm validation và $k-1$ phần còn lại để train, rồi lấy trung bình $k$ kết quả. Với dữ liệu mất cân bằng, dùng **stratified k-fold** để mỗi phần giữ đúng tỉ lệ các lớp.

**Dữ liệu chuỗi thời gian** (doanh số, giao dịch theo ngày) **không được chia ngẫu nhiên**. Luôn train trên quá khứ, kiểm tra trên tương lai: ví dụ train đến tháng 6, kiểm tra tháng 7; rồi train đến tháng 7, kiểm tra tháng 8 (gọi là *backtesting* hay *time-series split*).

<a id="ro-ri"></a>
### 3.2. Rò rỉ dữ liệu (data leakage)

Rò rỉ là khi mô hình được nhìn thấy thông tin **sẽ không có ở thời điểm dự đoán thật**. Kết quả kiểm tra đẹp bất thường, còn khi triển khai thì sụp đổ.

| Kiểu rò rỉ | Ví dụ | Sửa |
|---|---|---|
| **Target leakage** | Dự đoán khách hàng rời bỏ tháng sau, nhưng có cột "ngày hủy dịch vụ" | Chỉ giữ đặc trưng có sẵn **trước** thời điểm dự đoán |
| **Tiền xử lý trên toàn bộ dữ liệu** | Fit `StandardScaler` hoặc điền giá trị thiếu bằng trung bình của cả train lẫn test | Chia dữ liệu trước, chỉ `fit` trên train rồi `transform` cho test |
| **Oversampling trước khi chia** | Nhân bản mẫu hiếm (SMOTE) rồi mới chia: bản sao rơi vào cả train và test | Chia trước, chỉ oversample trên train |
| **Dùng tương lai đoán quá khứ** | Chia ngẫu nhiên dữ liệu theo ngày; dùng trung bình 7 ngày *xung quanh* thay vì 7 ngày *trước* | Chia theo thời gian, đặc trưng chỉ nhìn về quá khứ |
| **Trùng thực thể** | Ảnh của cùng một bệnh nhân nằm ở cả train và test | Chia theo bệnh nhân (group split) |

> **Dấu hiệu nghi rò rỉ:** accuracy 99% ngay lần đầu, một đặc trưng có độ quan trọng vượt trội mọi đặc trưng khác, hoặc kết quả test tốt hơn hẳn validation.

<a id="bias-variance"></a>
## 4. Overfitting, underfitting và regularization

| Tình trạng | Lỗi train | Lỗi validation | Ý nghĩa |
|---|---|---|---|
| **Underfitting** (bias cao) | Cao | Cao | Mô hình quá đơn giản, chưa học được quy luật |
| **Vừa khớp** | Thấp | Thấp, gần lỗi train | Học được quy luật và tổng quát hóa tốt |
| **Overfitting** (variance cao) | Rất thấp | Cao hơn hẳn | Học thuộc cả nhiễu của tập train |

Trên biểu đồ loss theo epoch, overfitting hiện ra khi **loss train vẫn giảm nhưng loss validation bắt đầu tăng**.

| Muốn giảm | Cách làm |
|---|---|
| **Underfitting** | Mô hình mạnh hơn, thêm đặc trưng tốt, train lâu hơn, giảm regularization |
| **Overfitting** | Thêm dữ liệu, data augmentation, regularization (L1/L2), dropout, early stopping, mô hình đơn giản hơn |

<a id="regularization"></a>
**Regularization** cộng thêm một khoản phạt vào loss để giữ trọng số nhỏ:

$$L_{\text{L2}} = L + \lambda \sum_j w_j^2, \qquad L_{\text{L1}} = L + \lambda \sum_j |w_j| \tag{1}$$

- **L1** đẩy nhiều trọng số về đúng 0, nên còn dùng để chọn đặc trưng (sparsity).
- **L2** làm mọi trọng số nhỏ lại đều đều nhưng hiếm khi bằng 0.
- $\lambda$ càng lớn, mô hình càng bị "kìm", dễ chuyển từ overfit sang underfit.

<a id="ensemble"></a>
### 4.1. Ensemble: gộp nhiều mô hình

| Cách | Hoạt động | Giảm chủ yếu | Ví dụ |
|---|---|---|---|
| **Bagging** | Train nhiều mô hình **song song** trên các mẫu bootstrap rồi lấy trung bình / bỏ phiếu | Variance | Random Forest |
| **Boosting** | Train **tuần tự**, mô hình sau tập trung sửa lỗi của mô hình trước | Bias | AdaBoost, XGBoost, LightGBM |
| **Stacking** | Một mô hình "meta" học cách kết hợp dự đoán của các mô hình con | Tùy | Stack Logistic Regression lên trên vài mô hình |
| **Voting** | Bỏ phiếu đa số (hard) hoặc trung bình xác suất (soft) | Variance | Ghép 3 mô hình khác loại |

<a id="confusion-matrix"></a>
## 5. Confusion matrix: bảng gốc của mọi metric phân loại

Lấy bài toán phát hiện bệnh, **positive = có bệnh**. Mỗi dự đoán rơi vào đúng một trong bốn ô:

| | Dự đoán **có bệnh** | Dự đoán **khỏe** |
|---|---|---|
| **Thật sự có bệnh** | **TP** – phát hiện đúng | **FN** – bỏ sót |
| **Thật sự khỏe** | **FP** – báo nhầm | **TN** – xác định đúng |

Mẹo nhớ: chữ thứ hai (**P**/**N**) là điều mô hình *nói*; chữ đầu (**T**/**F**) là mô hình nói *đúng hay sai*. FP = mô hình nói Positive và sai.

<a id="precision-recall"></a>
### 5.1. Các công thức cần thuộc

$$\text{Accuracy} = \frac{TP + TN}{TP + FP + FN + TN} \tag{2}$$

$$P = \text{Precision} = \frac{TP}{TP + FP} \tag{3}$$

$$R = \text{Recall} = \text{TPR} = \frac{TP}{TP + FN} \tag{4}$$

$$\text{Specificity} = \frac{TN}{TN + FP}, \qquad \text{FPR} = \frac{FP}{FP + TN} = 1 - \text{Specificity} \tag{5}$$

$$F_1 = \frac{2PR}{P + R} = \frac{2\,TP}{2\,TP + FP + FN} \tag{6}$$

Hai câu để không bao giờ nhầm:

- **Precision:** *trong những gì mô hình báo là positive*, bao nhiêu là đúng? (mẫu số là cột "dự đoán có bệnh")
- **Recall:** *trong những gì thật sự positive*, mô hình bắt được bao nhiêu? (mẫu số là hàng "thật sự có bệnh")

$F_1$ là **trung bình điều hòa** của $P$ và $R$, nên bị kéo về phía số nhỏ hơn: $P = 1$, $R = 0.1$ cho $F_1 \approx 0.18$ chứ không phải $0.55$. Khi muốn nghiêng về một phía, dùng $F_\beta$:

$$F_\beta = \frac{(1+\beta^2)\,P R}{\beta^2 P + R} \tag{7}$$

$\beta > 1$ coi trọng recall hơn (ví dụ $F_2$ trong sàng lọc bệnh), $\beta < 1$ coi trọng precision hơn. Với $P = 0.8$, $R = 0.5$: $F_{0.5} \approx 0.714$, $F_1 \approx 0.615$, $F_2 \approx 0.541$.

Thử thay số ở từng ô để thấy metric nào đổi theo ô nào:

<div class="widget" data-widget="confusion"></div>

**Ví dụ tính tay** (đúng dạng câu code trong đề):

```
y_true = [1, 0, 1, 1, 0, 1, 0, 0, 1, 0]
y_pred = [1, 0, 1, 0, 0, 1, 1, 0, 1, 0]
```

Đi lần lượt từng cặp: $TP = 4$ (vị trí 1, 3, 6, 9), $TN = 4$, $FP = 1$ (vị trí 7), $FN = 1$ (vị trí 4). Vậy Accuracy $= 8/10 = 0.8$, $P = 4/5 = 0.8$, $R = 4/5 = 0.8$, $F_1 = 0.8$.

> **Bẫy chia cho 0:** nếu mô hình không dự đoán positive lần nào thì $TP + FP = 0$ và precision không xác định. Khi tự viết code, phải xử lý trường hợp này (thường quy ước trả về 0, như `zero_division=0` của scikit-learn) thay vì để chương trình báo `ZeroDivisionError`.

<a id="nghich-ly-accuracy"></a>
## 6. Vì sao accuracy cao vẫn có thể là mô hình tệ

**Nghịch lý accuracy.** Có 1.000 giao dịch, trong đó 10 giao dịch gian lận. Một "mô hình" luôn trả lời *bình thường* có $TN = 990$, $FN = 10$:

- Accuracy $= 990/1000 = 99\%$.
- Recall $= 0/10 = 0\%$: không bắt được giao dịch gian lận nào.

Với dữ liệu mất cân bằng, **accuracy chủ yếu đo khả năng đoán lớp đông**. Hãy nhìn recall, precision, F1 hoặc PR-AUC của lớp hiếm.

<a id="ti-le-nen"></a>
### 6.1. Tỉ lệ nền: báo động có đáng tin không?

Một xét nghiệm có recall 90% và specificity 95% nghe rất tốt. Nhưng nếu chỉ 1% dân số mắc bệnh ($\pi = 0.01$), khi xét nghiệm báo *dương tính*, xác suất người đó thật sự mắc bệnh chính là precision, tính bằng định lý Bayes:

$$P = \frac{R\,\pi}{R\,\pi + (1 - \text{Specificity})(1-\pi)} \tag{8}$$

Với 10.000 người: 100 người bệnh → $TP = 90$, $FN = 10$; 9.900 người khỏe → $FP = 495$, $TN = 9405$. Precision $= 90 / (90 + 495) \approx 15.4\%$, trong khi accuracy vẫn là $94.95\%$.

Nghĩa là **cứ khoảng 6–7 lần báo động thì chỉ 1 lần đúng**. Đây là lý do hệ thống chống gian lận hay sàng lọc bệnh thường cần bước kiểm tra thứ hai. Kéo thanh tỉ lệ nền để thấy precision tụt nhanh thế nào khi bệnh càng hiếm:

<div class="widget" data-widget="baserate"></div>

<a id="nguong"></a>
## 7. Ngưỡng, chi phí lỗi và ROC-AUC

### 7.1. Ngưỡng quyết định

Phần lớn mô hình phân loại trả về một điểm $s$ (ví dụ xác suất), rồi ta chọn ngưỡng $t$: dự đoán positive khi $s \ge t$. **Ngưỡng 0.5 không có gì đặc biệt**, chỉ là mặc định.

- **Hạ ngưỡng** → nhiều mẫu được báo positive hơn → recall tăng (hoặc giữ nguyên), FP tăng, precision thường giảm.
- **Tăng ngưỡng** → báo ít hơn nhưng chắc hơn → precision thường tăng, recall giảm.

Ví dụ 10 mẫu, 5 positive có điểm 0.95, 0.85, 0.7, 0.55, 0.4 và 5 negative có điểm 0.8, 0.6, 0.35, 0.2, 0.1:

| Ngưỡng $t$ | TP | FP | FN | TN | Precision | Recall |
|---|---|---|---|---|---|---|
| 0.3 | 5 | 3 | 0 | 2 | 62.5% | 100% |
| 0.5 | 4 | 2 | 1 | 3 | 66.7% | 80% |
| 0.65 | 3 | 1 | 2 | 4 | 75% | 60% |
| 0.9 | 1 | 0 | 4 | 5 | 100% | 20% |

<div class="widget" data-widget="threshold"></div>

<a id="chi-phi-loi"></a>
### 7.2. Chọn ngưỡng theo chi phí lỗi

Mỗi loại lỗi có giá khác nhau. Gọi $c_{FP}$ và $c_{FN}$ là chi phí của một lần báo nhầm và một lần bỏ sót. Ngưỡng tốt là ngưỡng làm tổng chi phí nhỏ nhất **trên tập validation**:

$$\text{Cost}(t) = c_{FP}\cdot FP(t) + c_{FN}\cdot FN(t) \tag{9}$$

Với 10 mẫu ở trên:

- Bỏ sót đắt gấp 10 lần ($c_{FP} = 1$, $c_{FN} = 10$, ví dụ sàng lọc ung thư): ngưỡng tốt nhất là $t = 0.4$, bắt hết 5 ca, chấp nhận 2 lần báo nhầm, chi phí 2.
- Báo nhầm đắt gấp 5 lần ($c_{FP} = 5$, $c_{FN} = 1$, ví dụ tự động khóa tài khoản): ngưỡng tốt nhất là $t = 0.85$, không báo nhầm lần nào, chấp nhận bỏ sót 3 ca, chi phí 3.

Cùng một mô hình, **ngưỡng tốt nhất đổi theo bài toán kinh doanh**. Đây là ý hay để ghi điểm trong câu tự luận.

<a id="roc-auc"></a>
### 7.3. ROC-AUC và PR-AUC

Quét ngưỡng từ cao xuống thấp, mỗi ngưỡng cho một điểm (FPR, TPR). Nối các điểm lại được **đường ROC**. Diện tích dưới đường này là **ROC-AUC**, có một cách hiểu rất gọn:

$$\text{AUC} = \Pr\big(s_{\text{positive}} > s_{\text{negative}}\big) \tag{10}$$

tức là xác suất một mẫu positive chọn ngẫu nhiên được chấm điểm cao hơn một mẫu negative chọn ngẫu nhiên (bằng điểm thì tính một nửa). Ở ví dụ trên có $5 \times 5 = 25$ cặp, trong đó 20 cặp positive cao hơn, nên AUC $= 20/25 = 0.8$.

- AUC $= 0.5$: không hơn đoán ngẫu nhiên. AUC $= 1$: tách hai lớp hoàn hảo.
- AUC **không phụ thuộc ngưỡng**: nó đo khả năng *xếp hạng*, chưa nói gì về ngưỡng nên dùng.
- Khi lớp positive rất hiếm, ROC-AUC có thể vẫn cao trong khi precision thấp (vì FPR chia cho số negative rất lớn). Lúc đó nên xem **PR-AUC** (diện tích dưới đường Precision–Recall).

<a id="nhieu-lop"></a>
## 8. Nhiều lớp: macro, micro, weighted

Với nhiều lớp, tính precision/recall/F1 cho **từng lớp** (coi lớp đó là positive, các lớp còn lại là negative), rồi gộp lại theo một trong ba cách:

| Cách gộp | Cách tính | Khi nào dùng |
|---|---|---|
| **Macro** | Trung bình cộng F1 các lớp, mỗi lớp như nhau | Muốn lớp hiếm được coi trọng ngang lớp đông |
| **Weighted** | Trung bình F1 có trọng số theo số mẫu thật của mỗi lớp | Báo cáo tổng thể, sát với phân bố dữ liệu |
| **Micro** | Cộng dồn TP, FP, FN của mọi lớp rồi mới tính | Mỗi *mẫu* như nhau |

Ví dụ 3 lớp A, B, C (hàng là nhãn thật, cột là dự đoán):

| | A | B | C |
|---|---|---|---|
| **A** (10 mẫu) | 8 | 1 | 1 |
| **B** (10 mẫu) | 2 | 5 | 3 |
| **C** (20 mẫu) | 0 | 1 | 19 |

- Lớp A: $P = 8/10$, $R = 8/10$, $F_1 = 0.8$. Lớp B: $P = 5/7$, $R = 5/10$, $F_1 \approx 0.588$. Lớp C: $P = 19/23$, $R = 19/20$, $F_1 \approx 0.884$.
- Macro F1 $\approx (0.8 + 0.588 + 0.884)/3 \approx 0.757$. Weighted F1 $\approx 0.789$.
- Micro F1 $= 32/40 = 0.8$, **đúng bằng accuracy**.

> **Câu bẫy hay gặp:** với bài toán nhiều lớp mà mỗi mẫu chỉ có **một** nhãn, micro F1 = micro precision = micro recall = accuracy (vì mỗi lỗi vừa là một FP của lớp này vừa là một FN của lớp kia). Điều này **không** đúng với bài toán multi-label.

<a id="hoi-quy"></a>
## 9. Metric cho hồi quy

$$\text{MAE} = \frac{1}{n}\sum_i |y_i - \hat y_i| \tag{11}$$

$$\text{MSE} = \frac{1}{n}\sum_i (y_i - \hat y_i)^2, \qquad \text{RMSE} = \sqrt{\text{MSE}} \tag{12}$$

$$R^2 = 1 - \frac{\sum_i (y_i - \hat y_i)^2}{\sum_i (y_i - \bar y)^2} \tag{13}$$

Ví dụ $y = (3, 5, 2, 7)$, $\hat y = (2.5, 5, 4, 8)$, sai số tuyệt đối là $(0.5, 0, 2, 1)$:

- MAE $= 3.5/4 = 0.875$; MSE $= 5.25/4 = 1.3125$; RMSE $\approx 1.146$.
- $\bar y = 4.25$, tổng bình phương quanh trung bình là $14.75$, nên $R^2 = 1 - 5.25/14.75 \approx 0.644$.

Nếu dự đoán cuối bị lệch nặng ($\hat y_4 = 17$ thay vì 8), MAE tăng lên $3.125$ còn RMSE vọt lên $\approx 5.105$: **RMSE phạt nặng sai số lớn** vì bình phương, còn MAE coi mọi sai số như nhau.

| Metric | Đơn vị | Đặc điểm |
|---|---|---|
| **MAE** | Như $y$ | Dễ giải thích ("lệch trung bình 0.9 đơn vị"), ít nhạy với ngoại lai |
| **RMSE** | Như $y$ | Phạt nặng sai số lớn; luôn $\ge$ MAE |
| **$R^2$** | Không đơn vị | So với việc luôn đoán bằng trung bình; có thể **âm** nếu mô hình tệ hơn cách đó |
| **MAPE** | % | Dễ hiểu với người kinh doanh nhưng không dùng được khi $y$ gần 0 |
| **WAPE** | % | $\sum|y-\hat y| / \sum|y|$; hay dùng cho dự báo doanh số nhiều sản phẩm |

<a id="chon-metric"></a>
## 10. Chọn metric theo bài toán

| Bài toán | Metric nên ưu tiên | Vì sao |
|---|---|---|
| Sàng lọc ung thư | Recall (hoặc $F_2$) | Bỏ sót rất đắt |
| Tự động chặn email spam | Precision | Chặn nhầm thư quan trọng rất đắt |
| Phát hiện gian lận | PR-AUC, recall ở mức precision chấp nhận được | Lớp rất hiếm, cả hai loại lỗi đều có giá |
| Phân loại nhiều lớp mất cân bằng | Macro F1 | Accuracy che mất lớp hiếm |
| Dự báo doanh số | MAE, RMSE, WAPE | Đo sai số dự báo theo đơn vị kinh doanh |
| Tìm kiếm, RAG, gợi ý | Recall@K, MRR, NDCG | Quan tâm thứ hạng của kết quả đúng |
| Phát hiện vật thể / phân vùng ảnh | mAP, IoU / Dice | Đo cả việc phân loại lẫn vị trí |

Metric kỹ thuật chỉ là phương tiện. Trong câu tự luận, hãy nối nó với **metric kinh doanh**: tỉ lệ gian lận lọt lưới, số khách bị khóa nhầm, chi phí tồn kho, thời gian xử lý của nhân viên.

<a id="tong-ket"></a>
## 11. Tổng kết và các bẫy hay gặp

- Chia dữ liệu **trước**, chỉ `fit` tiền xử lý trên train. Dữ liệu theo thời gian thì chia theo thời gian.
- Train tốt, validation kém → overfitting. Cả hai cùng kém → underfitting.
- Precision nhìn **cột dự đoán**, recall nhìn **hàng thực tế**. $F_1$ bị kéo về phía số nhỏ hơn.
- Accuracy cao trên dữ liệu mất cân bằng chưa nói lên gì. Lớp càng hiếm, precision của báo động càng thấp (công thức (8)).
- Ngưỡng 0.5 chỉ là mặc định. Chọn ngưỡng trên **validation**, theo chi phí của từng loại lỗi (công thức (9)).
- AUC đo khả năng xếp hạng, không phụ thuộc ngưỡng. Lớp hiếm thì xem thêm PR-AUC.
- Nhiều lớp một nhãn: micro F1 = accuracy. Muốn coi trọng lớp hiếm, dùng macro F1.
- RMSE $\ge$ MAE, và RMSE nhạy với ngoại lai hơn. $R^2$ có thể âm.
- Tự viết metric thì nhớ kiểm tra hai danh sách cùng độ dài và xử lý chia cho 0.
