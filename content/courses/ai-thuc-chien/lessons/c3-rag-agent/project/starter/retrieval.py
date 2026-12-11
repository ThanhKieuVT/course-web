"""Bài làm project C3: chia đoạn, gộp kết quả bằng RRF và các chỉ số đánh giá truy xuất.

Thay mỗi `raise NotImplementedError` bằng code của bạn. Chỉ dùng Python thuần (có sẵn `math`)."""
import math


def chunk_words(text, size, overlap):
    """Chia văn bản thành các đoạn, mỗi đoạn tối đa `size` từ (tách bằng khoảng trắng),
    hai đoạn liền nhau chồng lên nhau `overlap` từ.

    - Đoạn sau bắt đầu sau đoạn trước (size - overlap) từ.
    - Dừng khi đoạn vừa tạo đã chứa từ cuối cùng (không tạo đoạn thừa chỉ toàn phần chồng).
    - Văn bản rỗng trả về [].
    - size <= 0, overlap < 0 hoặc overlap >= size: báo ValueError.
    Mỗi đoạn là chuỗi các từ nối bằng một dấu cách.
    """
    raise NotImplementedError("TODO 1")


def rrf(rankings, k=60):
    """Reciprocal Rank Fusion: gộp nhiều danh sách xếp hạng.

    rankings: list các danh sách id tài liệu, mỗi danh sách xếp từ tốt nhất (hạng 1).
    Điểm của tài liệu d = tổng 1 / (k + hạng của d) trên các danh sách có chứa d.
    Trả về list (id, điểm) sắp theo điểm giảm dần; bằng điểm thì id tăng dần.
    """
    raise NotImplementedError("TODO 2")


def recall_at_k(retrieved, relevant, k):
    """Tỉ lệ tài liệu liên quan nằm trong k kết quả đầu. relevant rỗng: báo ValueError."""
    raise NotImplementedError("TODO 3")


def precision_at_k(retrieved, relevant, k):
    """Tỉ lệ trong k kết quả đầu là liên quan (mẫu số luôn là k). k <= 0: báo ValueError."""
    raise NotImplementedError("TODO 4")


def mrr(results):
    """Mean Reciprocal Rank. results: list các cặp (retrieved, relevant) cho từng câu hỏi.

    Mỗi câu hỏi: 1 / hạng của tài liệu liên quan ĐẦU TIÊN (không có thì 0). Trả về trung bình.
    """
    raise NotImplementedError("TODO 5")


def ndcg_at_k(retrieved, grades, k):
    """nDCG@k với mức liên quan nhiều bậc.

    grades: dict id -> mức liên quan (0, 1, 2, ...); id không có trong dict coi là 0.
    DCG@k = tổng grade(d_i) / log2(i + 1) với i = 1..k.
    IDCG@k = DCG@k của thứ tự lý tưởng (các grade sắp giảm dần).
    IDCG bằng 0 thì trả về 0.0.
    """
    raise NotImplementedError("TODO 6")