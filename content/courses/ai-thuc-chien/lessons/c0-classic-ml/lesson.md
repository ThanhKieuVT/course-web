<a id="boi-canh"></a>
## 1. Bài này ôn gì

Bài C1 ôn cách **đánh giá** mô hình. Bài này ôn bản thân các **mô hình học máy cổ điển**: chúng hoạt động thế nào, khi nào dùng, và các phép tính tay hay gặp.

- Hồi quy logistic, kNN, Naive Bayes, cây quyết định, SVM.
- Random forest và boosting ở mức ý tưởng.
- Học không giám sát: K-means và các cách phân cụm khác.
- Xử lý đặc trưng: chuẩn hoá, mã hoá biến phân loại, giá trị thiếu, và rò rỉ khi xử lý sai thứ tự.

Tab **Project** có 9 hàm (entropy, Gini, tìm ngưỡng chia, kNN, Naive Bayes, một bước K-means, chuẩn hoá, one-hot) để tự cài và chấm ngay trên web. Các ví dụ trong bài đều tính lại bằng chính các hàm đó.

<a id="ban-do"></a>
## 2. Bản đồ các thuật toán

| Thuật toán | Ý tưởng | Cần chuẩn hoá đặc trưng? | Điểm mạnh | Điểm yếu |
|---|---|---|---|---|
| Hồi quy tuyến tính / logistic | Tổ hợp tuyến tính các đặc trưng | Nên (nhất là khi có regularization) | Nhanh, dễ giải thích | Chỉ ranh giới tuyến tính, trừ khi tự tạo đặc trưng |
| kNN | Nhìn $k$ điểm gần nhất | **Bắt buộc** | Không cần huấn luyện | Dự đoán chậm với dữ liệu lớn; kém khi nhiều chiều |
| Naive Bayes | Bayes + giả định các đặc trưng độc lập | Không | Rất nhanh, tốt với văn bản, ít dữ liệu | Xác suất thường bị lệch về 0 hoặc 1 |
| Cây quyết định | Chia dữ liệu bằng chuỗi câu hỏi có/không | **Không** | Dễ giải thích, xử lý quan hệ phi tuyến | Dễ quá khớp, không ổn định |
| Random forest | Nhiều cây trên mẫu ngẫu nhiên, lấy biểu quyết | Không | Mạnh, ít phải tinh chỉnh | Khó giải thích hơn một cây |
| Gradient boosting (XGBoost, LightGBM) | Cây sau sửa lỗi của các cây trước | Không | Thường tốt nhất với dữ liệu bảng | Nhiều siêu tham số, dễ quá khớp nếu chỉnh ẩu |
| SVM | Tìm ranh giới có lề rộng nhất | **Bắt buộc** | Tốt với dữ liệu vừa, nhiều chiều | Chậm với dữ liệu rất lớn |
| K-means | Gom điểm quanh $k$ tâm | **Bắt buộc** | Đơn giản, nhanh | Phải chọn $k$; giả định cụm tròn, kích thước gần nhau |

Quy tắc nhớ nhanh: thuật toán nào **dựa vào khoảng cách hoặc độ lớn của hệ số** (kNN, SVM, K-means, hồi quy có regularization, mạng nơ-ron) thì cần chuẩn hoá. Thuật toán **dựa trên cây** chỉ so sánh ngưỡng nên không cần.

<a id="logistic"></a>
## 3. Hồi quy logistic

Mô hình tính $z = w \cdot x + b$ rồi đưa qua hàm sigmoid để ra xác suất:

$$p = \sigma(z) = \frac{1}{1 + e^{-z}}$$

- $z = 0$ thì $p = 0{,}5$. Ví dụ $z = 0{,}8$ thì $p \approx 0{,}69$.
- Ranh giới quyết định $w \cdot x + b = 0$ là **tuyến tính**.
- Huấn luyện bằng cách tối thiểu **cross-entropy** (bài A2), không dùng MSE.

**Đọc hệ số:** $z$ chính là log của odds, $\ln\frac{p}{1-p}$. Khi một đặc trưng tăng 1 đơn vị, odds được **nhân với** $e^{w}$. Ví dụ $w = 0{,}7$: odds nhân khoảng $2{,}01$ lần, tức gấp đôi; **xác suất** thì không gấp đôi.

Bẫy hay gặp: so sánh độ lớn hệ số để kết luận đặc trưng nào quan trọng hơn khi các đặc trưng **khác đơn vị** (tuổi tính bằng năm, thu nhập tính bằng đồng). Phải chuẩn hoá trước.

<a id="knn"></a>
## 4. kNN (k láng giềng gần nhất)

Dự đoán cho một điểm mới: tìm $k$ điểm huấn luyện gần nhất, lấy nhãn chiếm đa số (phân loại) hoặc trung bình (hồi quy).

Ví dụ: lớp A gồm $(1,1), (2,1), (1,2)$; lớp B gồm $(4,4), (5,3), (3; 3{,}5)$. Điểm mới $q = (2{,}5; 2{,}5)$.

| Điểm | Lớp | Khoảng cách tới $q$ |
|---|---|---|
| $(3; 3{,}5)$ | B | 1,118 |
| $(1, 2)$ | A | 1,581 |
| $(2, 1)$ | A | 1,581 |
| $(1, 1)$ | A | 2,121 |
| $(4, 4)$ | B | 2,121 |
| $(5, 3)$ | B | 2,550 |

- $k = 1$: điểm gần nhất là B, dự đoán **B**.
- $k = 3$: 2 điểm A, 1 điểm B, dự đoán **A**.

| $k$ nhỏ | $k$ lớn |
|---|---|
| Ranh giới gồ ghề, nhạy với nhiễu: **phương sai cao** | Ranh giới mượt, có thể bỏ qua cấu trúc nhỏ: **độ chệch cao** |

Chọn $k$ bằng validation. Với 2 lớp nên chọn $k$ lẻ để tránh hoà.

**Vì sao phải chuẩn hoá.** Khách 1 (25 tuổi, thu nhập 20.000 nghìn đồng), khách 2 (60 tuổi, 20.500), khách 3 (26 tuổi, 23.000). Khoảng cách chưa chuẩn hoá: khách 1 tới khách 2 khoảng 501, tới khách 3 khoảng 3.000. Khách 1 bị coi là "giống" người 60 tuổi hơn, vì chênh 35 tuổi gần như không đáng kể so với chênh hàng trăm nghìn đồng.

**Lời nguyền nhiều chiều:** khi số chiều rất lớn, khoảng cách giữa mọi cặp điểm trở nên gần bằng nhau, "láng giềng gần nhất" mất ý nghĩa. Cần giảm chiều (PCA, bài A2) hoặc dùng embedding tốt.

<a id="naive-bayes"></a>
## 5. Naive Bayes

Áp dụng Bayes (bài A3), với giả định "ngây thơ" rằng các đặc trưng **độc lập với nhau khi đã biết lớp**:

$$P(\text{lớp} \mid x_1, \dots, x_n) \propto P(\text{lớp}) \prod_i P(x_i \mid \text{lớp})$$

**Làm mịn Laplace:** một từ chưa từng xuất hiện trong lớp sẽ có xác suất 0 và làm cả tích bằng 0. Cộng thêm 1 vào mọi số đếm:

$$P(w \mid c) = \frac{\text{số lần } w \text{ trong lớp } c + 1}{\text{tổng số từ của lớp } c + \lvert V \rvert}$$

với $\lvert V \rvert$ là số từ khác nhau trong toàn bộ dữ liệu.

Ví dụ: 4 email, 2 spam và 2 thường.

| Email | Lớp |
|---|---|
| free offer free | spam |
| free money | spam |
| meeting tomorrow | thường |
| project meeting offer | thường |

Từ vựng có 6 từ; mỗi lớp có 5 từ. Phân loại email "free meeting":

| | Spam | Thường |
|---|---|---|
| Tiên nghiệm | 0,5 | 0,5 |
| $P(\text{free} \mid c)$ | $(3+1)/(5+6) = 4/11$ | $(0+1)/11 = 1/11$ |
| $P(\text{meeting} \mid c)$ | $(0+1)/11 = 1/11$ | $(2+1)/11 = 3/11$ |
| Tích | $0{,}5 \times 4/121$ | $0{,}5 \times 3/121$ |

Chuẩn hoá: $P(\text{spam} \mid \text{email}) = 4/(4+3) \approx 0{,}571$. Không có làm mịn thì cả hai lớp đều bằng 0 và không phân loại được.

Thực tế nhân nhiều xác suất nhỏ sẽ bị tràn số dưới (underflow), nên người ta **cộng log** thay vì nhân.

<a id="cay"></a>
## 6. Cây quyết định

Cây chọn câu hỏi chia dữ liệu sao cho các nhóm con **thuần** nhất (gần như chỉ một lớp). Hai thước đo độ "lẫn lộn" của một nhóm có tỉ lệ các lớp $p_1, p_2, \dots$:

$$\text{Entropy} = -\sum_i p_i \log_2 p_i \qquad \text{Gini} = 1 - \sum_i p_i^2$$

Cả hai bằng 0 khi nhóm thuần. Với 2 lớp, entropy lớn nhất là 1 (tỉ lệ 50/50), Gini lớn nhất là 0,5.

**Information gain** = entropy của nút cha − trung bình có trọng số (theo số mẫu) entropy của các nút con.

Ví dụ: 10 mẫu, 6 "có" và 4 "không". Entropy nút cha $\approx 0{,}971$, Gini $= 1 - 0{,}36 - 0{,}16 = 0{,}48$.

| Cách chia | Nút trái | Nút phải | Entropy sau chia | Information gain | Gini sau chia |
|---|---|---|---|---|---|
| Đặc trưng X | 4 mẫu: 4 có, 0 không | 6 mẫu: 2 có, 4 không | $0{,}6 \times 0{,}918 \approx 0{,}551$ | **0,420** | 0,267 |
| Đặc trưng Y | 6 mẫu: 5 có, 1 không | 4 mẫu: 1 có, 3 không | 0,715 | 0,256 | 0,317 |

Chọn X: gain lớn hơn (Gini sau chia nhỏ hơn). Nút trái của X đã thuần, entropy bằng 0.

Với đặc trưng số, cây thử các ngưỡng (thường là điểm giữa hai giá trị liền nhau sau khi sắp xếp) và chọn ngưỡng tốt nhất.

**Chống quá khớp:** để cây mọc hết thì mỗi lá chỉ còn 1 mẫu, đúng 100% trên tập huấn luyện. Giới hạn `max_depth`, số mẫu tối thiểu ở lá, hoặc tỉa cây (pruning).

**Lưu ý:** information gain thiên vị đặc trưng có **rất nhiều giá trị** (ví dụ mã khách hàng chia mỗi khách một nhánh, nút nào cũng thuần) nhưng hoàn toàn vô dụng với dữ liệu mới.

<a id="ensemble"></a>
## 7. Random forest và boosting

| | Bagging / Random forest | Boosting (AdaBoost, Gradient boosting) |
|---|---|---|
| Cách huấn luyện | Nhiều cây **song song**, mỗi cây trên một mẫu bootstrap, mỗi lần chia chỉ xét một tập con ngẫu nhiên các đặc trưng | Các cây **nối tiếp**, cây sau học phần lỗi (phần dư) của các cây trước |
| Giảm chủ yếu | **Phương sai** | **Độ chệch** |
| Cây con | Sâu (quá khớp riêng lẻ, trung bình lại thì ổn) | Nông |
| Rủi ro | Ít quá khớp khi thêm cây | Quá khớp nếu quá nhiều vòng hoặc learning rate lớn; dùng early stopping |

Random forest còn cho **out-of-bag error**: mỗi cây không thấy khoảng 37% mẫu (vì $(1 - 1/n)^n \approx e^{-1}$), dùng phần đó để ước lượng lỗi mà không cần tập validation riêng.

Với dữ liệu dạng bảng (khách hàng, giao dịch), gradient boosting thường là lựa chọn mạnh nhất, thường hơn cả mạng nơ-ron.

<a id="svm"></a>
## 8. SVM

SVM tìm siêu phẳng $w \cdot x + b = 0$ phân tách hai lớp với **lề** rộng nhất. Độ rộng lề là $2/\lVert w \rVert$. Ví dụ $w = (3, 4)$ thì lề là $2/5 = 0{,}4$.

- Chỉ các điểm nằm trên lề hoặc vi phạm lề (**vector hỗ trợ**) quyết định ranh giới; bỏ điểm khác đi thì ranh giới không đổi.
- Tham số **C**: lớn thì phạt nặng điểm vi phạm (lề hẹp, dễ quá khớp); nhỏ thì chấp nhận vài lỗi để lề rộng hơn.
- **Kernel** (RBF, đa thức) cho phép ranh giới phi tuyến mà không phải tự tạo đặc trưng.

<a id="phan-cum"></a>
## 9. Học không giám sát: phân cụm

**K-means** lặp hai bước cho đến khi các tâm không đổi:

1. **Gán:** mỗi điểm vào cụm của tâm gần nhất.
2. **Cập nhật:** mỗi tâm là trung bình các điểm của cụm.

Ví dụ một chiều: điểm $1, 2, 4, 8, 9, 11$, hai tâm ban đầu là 2 và 4.

| Vòng | Gán | Tâm mới |
|---|---|---|
| 1 | {1, 2} và {4, 8, 9, 11} | 1,5 và 8 |
| 2 | {1, 2, 4} và {8, 9, 11} | 2,33 và 9,33 |
| 3 | Không đổi | Dừng |

Các điểm cần nhớ:

- Kết quả phụ thuộc **tâm ban đầu**: chạy nhiều lần, hoặc dùng k-means++.
- Chọn $k$ bằng **phương pháp khuỷu tay** (elbow: tổng bình phương khoảng cách trong cụm giảm chậm lại) hoặc **silhouette**. Tổng bình phương luôn giảm khi tăng $k$, nên không thể chọn $k$ làm nó nhỏ nhất.
- K-means hợp với cụm tròn, kích thước gần nhau. Cụm hình dạng lạ hoặc có nhiều nhiễu thì dùng **DBSCAN** (dựa trên mật độ, tự tìm số cụm, đánh dấu điểm nhiễu). Muốn xem cấu trúc lồng nhau thì dùng **phân cụm phân cấp**.
- Đánh giá phân cụm khó vì không có nhãn: dùng chỉ số nội tại (silhouette) và quan trọng nhất là **cụm có ý nghĩa kinh doanh** hay không.

<a id="dac-trung"></a>
## 10. Xử lý đặc trưng

| Việc | Cách | Bẫy |
|---|---|---|
| **Chuẩn hoá** | Standardization $z = (x - \mu)/\sigma$; min-max về $[0, 1]$ | Tính $\mu$, $\sigma$ **chỉ trên tập train**, rồi áp dụng cho validation và test |
| **Biến phân loại không thứ tự** (thành phố, màu) | **One-hot**: mỗi giá trị một cột 0/1 | Đánh số 1, 2, 3 (label encoding) cho mô hình tuyến tính sẽ tạo thứ tự giả: "Hà Nội < Huế < TP.HCM" |
| **Biến có thứ tự** (S, M, L) | Đánh số theo thứ tự | |
| **Biến rất nhiều giá trị** (mã sản phẩm hàng chục nghìn giá trị) | Gộp giá trị hiếm thành "khác", target encoding, embedding | Target encoding tính trên cả tập (hoặc có dòng hiện tại) gây **rò rỉ** |
| **Giá trị thiếu** | Điền trung vị/mốt, thêm cột "có bị thiếu không", mô hình cây xử lý được | Thiếu có thể mang thông tin (khách không khai thu nhập) |
| **Lệch phải** (thu nhập, giá) | Biến đổi log | |
| **Giá trị mới lúc chạy thật** | One-hot cho ra toàn 0 hoặc nhóm "khác" | Mô hình báo lỗi nếu không xử lý |

**Thứ tự đúng:** chia train/test trước, rồi mới học các tham số tiền xử lý (trung bình, độ lệch chuẩn, danh sách giá trị, target encoding) trên **train**. Dùng `Pipeline` để không quên. Học trên toàn bộ dữ liệu là rò rỉ dữ liệu (bài C1).

<a id="chon"></a>
## 11. Chọn thuật toán theo tình huống

| Tình huống | Gợi ý đầu tiên |
|---|---|
| Dữ liệu bảng, vài chục nghìn dòng, cần độ chính xác cao | Gradient boosting |
| Cần giải thích rõ ràng cho cơ quan quản lý (tín dụng) | Logistic regression, cây nông, hoặc boosting kèm SHAP (bài C4) |
| Phân loại văn bản ngắn, ít dữ liệu, cần làm nhanh một baseline | Naive Bayes hoặc logistic trên TF-IDF |
| Phân khúc khách hàng, chưa có nhãn | K-means sau khi chuẩn hoá; kiểm tra ý nghĩa của từng cụm |
| Tìm sản phẩm tương tự | Láng giềng gần nhất trên embedding |
| Ảnh, âm thanh, văn bản dài | Mạng nơ-ron, mô hình huấn luyện sẵn (bài C1b) |

Luôn bắt đầu bằng **baseline đơn giản**, rồi mới thử mô hình phức tạp; nếu mô hình phức tạp không hơn rõ rệt thì giữ cái đơn giản.

<a id="tong-ket"></a>
## 12. Tổng kết

| Câu hỏi | Trả lời nhanh |
|---|---|
| Cần chuẩn hoá? | kNN, SVM, K-means, mô hình tuyến tính có regularization, mạng nơ-ron: có. Cây: không |
| Hệ số logistic $w$? | Odds nhân $e^w$ khi đặc trưng tăng 1 đơn vị |
| $k$ trong kNN nhỏ? | Phương sai cao, nhạy nhiễu |
| Naive Bayes xác suất 0? | Làm mịn Laplace; cộng log |
| Entropy, Gini? | $-\sum p\log_2 p$; $1 - \sum p^2$; chọn cách chia giảm nhiều nhất |
| Cây quá khớp? | `max_depth`, số mẫu tối thiểu ở lá, tỉa cây, hoặc dùng rừng |
| Bagging và boosting? | Song song, giảm phương sai; nối tiếp, giảm độ chệch |
| Lề SVM? | $2/\lVert w \rVert$; C lớn thì lề hẹp |
| K-means chọn $k$? | Elbow, silhouette, ý nghĩa kinh doanh; chạy nhiều khởi tạo |
| Tiền xử lý? | Học tham số trên train; one-hot cho biến không thứ tự; coi chừng target encoding |
