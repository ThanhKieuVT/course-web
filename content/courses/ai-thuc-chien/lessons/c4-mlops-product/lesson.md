<a id="boi-canh"></a>
## 1. Bài này ôn gì

Câu hỏi tình huống hay kết thúc bằng: *"mô hình đã chạy thật, giờ làm sao?"*. Bài này ôn phần sau khi huấn luyện xong:

- **Tái lập và đóng gói:** phiên bản hoá code, dữ liệu, mô hình; lệch giữa lúc huấn luyện và lúc chạy thật.
- **Triển khai an toàn:** shadow, canary, rollback; quy tắc số 3.
- **Giám sát:** các loại drift, tính PSI, vì sao accuracy giảm dù mô hình không đổi.
- **Cổng đánh giá:** golden set, LLM làm giám khảo và các thiên lệch của nó, hệ số kappa.
- **Vận hành định lượng:** định luật Little, ước số GPU và chi phí.
- **Sản phẩm AI:** chỉ số offline và online, chỉ số bảo vệ, khởi động lạnh, giải thích cho người dùng.

Bài kết thúc bằng một khung trả lời cho tình huống kinh điển *"accuracy giảm trong production"*.

<a id="tai-lap"></a>
## 2. Tái lập và đóng gói

Một mô hình chạy thật phải trả lời được: **mô hình này được tạo ra từ đâu?** Cần ghi lại đủ để chạy lại ra cùng kết quả.

| Thành phần | Ghi lại gì | Công cụ hay gặp |
|---|---|---|
| Code | Commit Git | Git |
| Dữ liệu | Phiên bản hoặc mã băm (hash) của tập train/val/test, ngày cắt dữ liệu | DVC, bảng có phiên bản, snapshot |
| Cấu hình | Siêu tham số, seed, tiền xử lý | File cấu hình đi kèm commit |
| Môi trường | Phiên bản thư viện, driver, phần cứng | Lockfile, **Docker image** |
| Mô hình | File trọng số, chỉ số đánh giá, liên kết tới 4 thứ trên | **Model registry**, công cụ theo dõi thí nghiệm (MLflow, W&B) |

**Training-serving skew** (lệch huấn luyện và phục vụ) là lỗi rất hay gặp: cùng một đặc trưng nhưng tính hai cách khác nhau.

- Lúc huấn luyện, "số đơn 30 ngày qua" được tính bằng SQL trên kho dữ liệu, **có cả đơn bị huỷ**. Lúc chạy thật, dịch vụ tính lại bằng Python, **bỏ đơn huỷ**. Mô hình nhận đầu vào khác hẳn những gì nó đã học.
- Tiền xử lý văn bản khác nhau (viết thường hay không, bỏ dấu hay không).
- Lúc huấn luyện vô tình dùng thông tin **tương lai** (bài C1, rò rỉ dữ liệu) mà lúc chạy thật không có.

Cách phòng: dùng **chung một đoạn code** (hoặc một feature store) để tính đặc trưng cho cả hai phía, và ghi log đầu vào thật để so với dữ liệu huấn luyện.

<a id="trien-khai"></a>
## 3. Triển khai an toàn

| Cách | Làm gì | Khi nào dùng |
|---|---|---|
| **Shadow** (chạy bóng) | Mô hình mới nhận bản sao request thật, kết quả **chỉ ghi log**, không trả cho người dùng | Kiểm tra độ trễ, lỗi, độ khớp với mô hình cũ mà không có rủi ro |
| **Canary** | Chuyển một phần nhỏ lưu lượng (1%, 5%, 25%...) sang mô hình mới, theo dõi rồi tăng dần | Khi đã qua shadow; muốn rủi ro nhỏ |
| **Blue-green** | Hai môi trường song song, chuyển toàn bộ lưu lượng một lần, giữ môi trường cũ để quay lại | Chuyển nhanh, quay lại nhanh |
| **A/B test** | Chia ngẫu nhiên người dùng để **đo tác động** lên chỉ số kinh doanh | Khi câu hỏi là "có tốt hơn không", không chỉ "có chạy ổn không" (mục 7) |

**Rollback** (quay lại bản cũ) phải được chuẩn bị **trước** khi triển khai: giữ bản cũ sẵn sàng, đặt ngưỡng tự động (tỉ lệ lỗi, độ trễ p95) để quay lại không cần chờ họp.

### Quy tắc số 3

Canary chạy $n$ request, **không có lỗi nào**. Có kết luận được tỉ lệ lỗi bằng 0 không? Không. Ta chỉ nói được: với độ tin cậy 95%, tỉ lệ lỗi **nhỏ hơn khoảng $3/n$**.

Lý do: nếu tỉ lệ lỗi thật là $p$, xác suất không gặp lỗi nào trong $n$ lần là $(1-p)^n \approx e^{-np}$. Đặt bằng 5% thì $np \approx \ln 20 \approx 3$.

| Số request không lỗi | Cận trên 95% của tỉ lệ lỗi |
|---|---|
| 1.000 | khoảng 0,3% |
| 2.000 | khoảng 0,15% |
| 3.000 | khoảng 0,1% |

Muốn khẳng định tỉ lệ lỗi dưới 0,1% thì canary cần khoảng **3.000** request sạch. Kiểm tra: nếu $p = 0{,}3\%$ thì xác suất 1.000 request đều sạch là $0{,}997^{1000} \approx 5\%$.

<a id="drift"></a>
## 4. Giám sát và drift

| Loại | Cái gì thay đổi | Ví dụ |
|---|---|---|
| **Data drift** (covariate shift) | Phân phối đầu vào $P(X)$ | Ứng dụng mở rộng sang khách hàng trẻ hơn; camera mới chụp ảnh sáng hơn |
| **Concept drift** | Quan hệ giữa đầu vào và nhãn $P(Y \mid X)$ | Kẻ gian đổi cách gian lận; sau dịch bệnh, hành vi mua sắm đổi hẳn |
| **Label shift** | Tỉ lệ các lớp $P(Y)$ | Mùa dịch, tỉ lệ ca dương tính tăng mạnh |
| **Lỗi dữ liệu** (không phải drift thật) | Pipeline hỏng | Một cột đổi đơn vị từ nghìn đồng sang đồng; cột bị null toàn bộ sau khi đổi API |

Vấn đề thực tế: **nhãn thường đến muộn** (biết khách có vỡ nợ không phải chờ vài tháng). Vì vậy cần giám sát nhiều tầng:

1. **Sức khoẻ hệ thống:** độ trễ, tỉ lệ lỗi, lưu lượng.
2. **Chất lượng dữ liệu đầu vào:** tỉ lệ null, khoảng giá trị, schema, phân phối từng đặc trưng (PSI).
3. **Phân phối đầu ra:** tỉ lệ dự đoán dương, phân phối điểm số.
4. **Chất lượng thật** khi có nhãn, và **chỉ số kinh doanh**.

### PSI (Population Stability Index)

Chia đặc trưng thành các nhóm (bin) theo dữ liệu huấn luyện. Gọi $e_i$ là tỉ lệ ở nhóm $i$ lúc huấn luyện, $a_i$ là tỉ lệ lúc chạy thật:

$$\text{PSI} = \sum_i (a_i - e_i)\,\ln\frac{a_i}{e_i}$$

Ví dụ: 4 nhóm, lúc huấn luyện mỗi nhóm 25%; hiện tại 10%, 20%, 30%, 40%.

| Nhóm | $e_i$ | $a_i$ | $a_i - e_i$ | $\ln(a_i/e_i)$ | Đóng góp |
|---|---|---|---|---|---|
| 1 | 0,25 | 0,10 | −0,15 | −0,916 | 0,137 |
| 2 | 0,25 | 0,20 | −0,05 | −0,223 | 0,011 |
| 3 | 0,25 | 0,30 | 0,05 | 0,182 | 0,009 |
| 4 | 0,25 | 0,40 | 0,15 | 0,470 | 0,071 |
| | | | | **Tổng** | **≈ 0,228** |

Mỗi số hạng luôn $\ge 0$ (hai thừa số cùng dấu). Ngưỡng hay dùng theo kinh nghiệm (không phải chuẩn bắt buộc): **dưới 0,1** ổn định, **0,1 đến 0,25** thay đổi vừa (cần xem xét), **trên 0,25** thay đổi lớn. Ví dụ trên ra 0,228: đáng điều tra. Lưu ý: nhóm có tỉ lệ 0 làm $\ln$ không xác định, nên thực tế cộng thêm một số rất nhỏ.

### Accuracy giảm mà mô hình không hề đổi

Mô hình có accuracy 92% với khách cũ và 70% với khách mới, **không đổi theo thời gian**.

- Tháng trước: 90% khách cũ, 10% khách mới → accuracy $0{,}9 \times 92\% + 0{,}1 \times 70\% = 89{,}8\%$.
- Tháng này: 70% khách cũ, 30% khách mới → $0{,}7 \times 92\% + 0{,}3 \times 70\% = 85{,}4\%$.

Accuracy tổng giảm 4,4 điểm chỉ vì **tỉ lệ các nhóm đổi**. Vì vậy luôn **chia chỉ số theo phân khúc** trước khi kết luận "mô hình bị xuống cấp".

<a id="eval-gate"></a>
## 5. Cổng đánh giá (eval gate)

Mỗi lần đổi mô hình, prompt hay dữ liệu, bản mới phải **qua cổng** trước khi triển khai:

- **Golden set:** tập ví dụ có đáp án do người kiểm, đại diện cho các tình huống quan trọng (kể cả ca khó, ca hiếm, ca từng gây sự cố). **Không** dùng để tinh chỉnh, nếu không nó không còn khách quan.
- **Kiểm tra hồi quy:** bản mới không được tệ hơn bản cũ quá một ngưỡng **ở từng phân khúc**, không chỉ ở chỉ số tổng.
- Lấy mẫu **phân tầng** (stratified) để các nhóm nhỏ nhưng quan trọng có đủ ví dụ.
- Cổng tự động (chặn khi rớt ngưỡng) + **người duyệt** với thay đổi rủi ro cao.

### LLM làm giám khảo (LLM-as-judge)

Dùng LLM chấm câu trả lời của LLM khác thì rẻ và nhanh, nhưng có các thiên lệch đã biết:

| Thiên lệch | Biểu hiện | Cách giảm |
|---|---|---|
| **Vị trí** | Khi so 2 câu trả lời, hay chọn câu đứng trước (hoặc sau) | Chấm cả hai thứ tự, chỉ tính khi kết quả nhất quán |
| **Độ dài** | Ưu ái câu trả lời dài hơn | Rubric rõ ràng; kiểm soát độ dài khi so sánh |
| **Tự ưu ái** | Ưu ái câu trả lời do chính mô hình cùng họ tạo ra | Dùng giám khảo khác họ với mô hình được chấm |
| **Bị thuyết phục bởi giọng tự tin** | Chấm cao câu trả lời sai nhưng viết trôi chảy | Cho giám khảo tài liệu nguồn hoặc đáp án chuẩn để đối chiếu |

Trước khi tin giám khảo, phải **đo mức đồng thuận** của nó với người chấm trên một mẫu.

### Hệ số kappa của Cohen

Tỉ lệ đồng ý thô có thể cao chỉ vì **may mắn**. Kappa trừ đi phần đồng ý do ngẫu nhiên:

$$\kappa = \frac{p_o - p_e}{1 - p_e}$$

Ví dụ: người và LLM cùng chấm 100 câu trả lời "đạt / không đạt".

| | LLM: đạt | LLM: không đạt | Tổng |
|---|---|---|---|
| **Người: đạt** | 60 | 15 | 75 |
| **Người: không đạt** | 5 | 20 | 25 |
| **Tổng** | 65 | 35 | 100 |

- Đồng ý thực tế: $p_o = (60 + 20)/100 = 0{,}80$.
- Đồng ý do ngẫu nhiên: $p_e = 0{,}75 \times 0{,}65 + 0{,}25 \times 0{,}35 = 0{,}575$.
- $\kappa = (0{,}80 - 0{,}575)/(1 - 0{,}575) \approx 0{,}53$.

Đồng ý 80% nghe cao, nhưng kappa chỉ khoảng 0,53 (mức "vừa phải" theo thang hay dùng). Nhìn bảng: LLM cho "đạt" 15 câu mà người chấm "không đạt", tức là LLM **dễ dãi**. Cần sửa rubric trước khi dùng làm cổng.

<a id="van-hanh"></a>
## 6. Vận hành định lượng

### Định luật Little

Trong hệ thống ổn định: **số request đang xử lý cùng lúc = tốc độ đến × thời gian xử lý trung bình**.

$$L = \lambda W$$

Ví dụ: 50 request/giây, mỗi request mất trung bình 2 giây → trung bình **100 request đang chạy cùng lúc**. Nếu mỗi GPU phục vụ tối đa 8 request đồng thời thì cần ít nhất $\lceil 100/8 \rceil = 13$ GPU. Thuê 2 USD/giờ mỗi GPU, chạy cả tháng 30 ngày: $13 \times 2 \times 24 \times 30 = 18.720$ USD.

Đây là **mức tối thiểu cho tải trung bình**. Thực tế còn cần dư cho giờ cao điểm, cho độ trễ p95 (bài A1), và không nên chạy GPU ở 100% vì hàng đợi sẽ dài ra rất nhanh khi gần đầy tải.

Đọc ngược định luật: muốn giảm số GPU mà lưu lượng không đổi thì phải **giảm $W$** (mô hình nhỏ hơn, lượng tử hoá, ngắn output, cache) hoặc **tăng số request mỗi GPU** (batching).

### Các đòn bẩy chi phí và độ trễ

| Đòn bẩy | Lợi | Đánh đổi |
|---|---|---|
| **Batching** (gộp request) | Tăng thông lượng mỗi GPU | Mỗi request có thể phải chờ gom batch, độ trễ tăng |
| **Autoscaling** | Trả tiền theo tải | Khởi động máy mới mất thời gian; cần giữ một mức tối thiểu |
| **Xử lý theo lô (offline)** | Rẻ hơn nhiều với việc không cần trả lời ngay | Kết quả có độ trễ (ví dụ chạy đêm) |
| **Định tuyến mô hình** | Câu dễ dùng mô hình nhỏ, câu khó dùng mô hình lớn | Cần bộ phân loại và giám sát chất lượng |
| **Cache** (bài C2) | Bỏ qua tính toán cho câu lặp lại | Rủi ro trả lời cũ hoặc trúng sai |

<a id="san-pham"></a>
## 7. Sản phẩm AI: offline và online

Mô hình tốt hơn trên tập kiểm tra **không đảm bảo** sản phẩm tốt hơn. Lý do hay gặp:

- Chỉ số offline không khớp mục tiêu thật: AUC tăng nhưng thứ người dùng thấy (top 5 gợi ý) không đổi.
- Dữ liệu offline được tạo ra **bởi mô hình cũ** (vòng phản hồi): người dùng chỉ click những gì đã được hiển thị.
- Độ trễ tăng làm người dùng bỏ đi, xoá mất lợi ích của độ chính xác.

Vì vậy quyết định cuối cùng dựa trên **A/B test** (bài A3 có cách tính cỡ mẫu và các bẫy):

- Một **chỉ số chính** chọn trước (ví dụ tỉ lệ đặt hàng).
- Các **chỉ số bảo vệ** (guardrail) không được xấu đi: độ trễ, tỉ lệ khiếu nại, tỉ lệ huỷ, doanh thu.
- Coi chừng **hiệu ứng mới lạ** (novelty): người dùng click nhiều vì thấy lạ, vài tuần sau giảm. Chạy đủ lâu, xem chỉ số theo thời gian.

### Hệ gợi ý: các vấn đề kinh điển

| Vấn đề | Biểu hiện | Hướng xử lý |
|---|---|---|
| **Khởi động lạnh** (cold start) | Người dùng hoặc sản phẩm mới chưa có lịch sử | Dùng nội dung/thuộc tính, sản phẩm phổ biến theo phân khúc, hỏi sở thích lúc đăng ký |
| **Thiên lệch phổ biến** | Chỉ gợi ý hàng bán chạy, hàng mới không bao giờ được thấy | Trộn một phần khám phá (exploration), đo độ đa dạng |
| **Vòng phản hồi** | Mô hình học từ click do chính nó tạo ra, ngày càng hẹp | Giữ một phần lưu lượng ngẫu nhiên để có dữ liệu không thiên lệch |

<a id="giai-thich"></a>
## 8. Giải thích mô hình

| Cách | Trả lời câu hỏi | Ghi chú |
|---|---|---|
| **Feature importance** toàn cục | Nhìn chung, mô hình dựa vào đặc trưng nào nhiều nhất? | Không giải thích từng quyết định |
| **SHAP** | Với **ca này**, mỗi đặc trưng đẩy điểm lên hay xuống bao nhiêu so với mức trung bình? | Các đóng góp cộng lại bằng chênh lệch giữa dự đoán và mức nền |
| **Counterfactual** | Cần thay đổi gì **ít nhất** để kết quả khác đi? | Hữu ích cho người bị từ chối: "nếu thu nhập trên X thì được duyệt" |

Lời giải thích phải **hợp với người nhận**:

- **Khách hàng bị từ chối vay:** lý do chính bằng ngôn ngữ thường và việc họ có thể làm; không đưa biểu đồ SHAP.
- **Nhân viên thẩm định:** các yếu tố chính của ca này, mức tin cậy, để họ quyết định cuối cùng (bài D2: giám sát của con người).
- **Đội kỹ thuật và kiểm toán:** SHAP, phân tích theo phân khúc, kiểm tra công bằng.

Giải thích cho biết **mô hình** dựa vào gì, **không** chứng minh quan hệ nhân quả ngoài đời thực.

<a id="tinh-huong"></a>
## 9. Tình huống: accuracy giảm trong production

> Mô hình phân loại khiếu nại có accuracy 91% lúc kiểm thử. Sau 3 tháng, bộ phận chăm sóc khách hàng báo "mô hình phân sai nhiều hơn hẳn". Bạn làm gì?

Một câu trả lời tốt đi theo thứ tự, **xác minh trước khi sửa**:

1. **Xác nhận và đo:** "sai nhiều hơn" là cảm nhận hay số liệu? Lấy mẫu gần đây, gán nhãn, tính chỉ số **theo từng phân khúc** (kênh, sản phẩm, vùng). Kiểm tra cách đo có giống lúc kiểm thử không.
2. **Loại trừ lỗi kỹ thuật trước:** pipeline có đổi không (schema, đơn vị, null tăng), training-serving skew, phiên bản mô hình đang chạy có đúng không.
3. **Tìm loại drift:** PSI của đầu vào, phân phối đầu ra; có sản phẩm mới, loại khiếu nại mới (concept mới) không; tỉ lệ phân khúc có đổi không (mục 4).
4. **Xử lý ngắn hạn:** đưa các ca độ tin cậy thấp cho người xử lý; nếu nghiêm trọng thì quay lại bản trước hoặc quy tắc dự phòng.
5. **Xử lý gốc:** gán nhãn dữ liệu mới (ưu tiên ca mô hình không chắc chắn: **active learning**), thêm nhãn mới nếu có loại khiếu nại mới, huấn luyện lại, qua **eval gate** (golden set cũ + ca mới), triển khai canary.
6. **Phòng về sau:** giám sát tự động có ngưỡng cảnh báo, lịch đánh giá định kỳ, kênh để nhân viên báo ca sai (vừa là nhãn mới).
7. **Đo bằng chỉ số kinh doanh:** thời gian xử lý khiếu nại, tỉ lệ chuyển sai bộ phận, không chỉ accuracy.

Điểm trừ hay gặp: nhảy ngay vào "huấn luyện lại với mô hình lớn hơn" mà chưa biết nguyên nhân.

<a id="tong-ket"></a>
## 10. Tổng kết

| Câu hỏi | Trả lời nhanh |
|---|---|
| Tái lập mô hình cần gì? | Code + dữ liệu (hash) + cấu hình/seed + môi trường (Docker) + registry |
| Đặc trưng lúc chạy khác lúc học? | Training-serving skew: dùng chung code tính đặc trưng |
| Thử mô hình mới không rủi ro? | Shadow, rồi canary, có rollback tự động |
| Canary $n$ request không lỗi? | Cận trên 95% của tỉ lệ lỗi $\approx 3/n$ |
| PSI? | $\sum (a-e)\ln(a/e)$; dưới 0,1 ổn, trên 0,25 lớn |
| Accuracy giảm mà mô hình không đổi? | Tỉ lệ phân khúc đổi: chia theo phân khúc |
| LLM làm giám khảo? | Thiên lệch vị trí, độ dài, tự ưu ái; đo kappa với người |
| Cần bao nhiêu request chạy song song? | Little: $L = \lambda W$ |
| Offline tốt, online không? | Chỉ số lệch mục tiêu, vòng phản hồi, độ trễ; quyết bằng A/B + guardrail |
| Giải thích cho khách? | Lý do chính, ngôn ngữ thường, counterfactual; không phải nhân quả |
