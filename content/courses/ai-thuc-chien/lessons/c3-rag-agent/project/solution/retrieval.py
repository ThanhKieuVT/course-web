"""Lời giải mẫu project C3: chia đoạn, gộp kết quả bằng RRF và các chỉ số đánh giá truy xuất."""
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
    if size <= 0 or overlap < 0 or overlap >= size:
        raise ValueError("cần size > 0 và 0 <= overlap < size")
    words = text.split()
    chunks = []
    step = size - overlap
    start = 0
    while start < len(words):
        chunks.append(" ".join(words[start:start + size]))
        if start + size >= len(words):
            break
        start += step
    return chunks


def rrf(rankings, k=60):
    """Reciprocal Rank Fusion: gộp nhiều danh sách xếp hạng.

    rankings: list các danh sách id tài liệu, mỗi danh sách xếp từ tốt nhất (hạng 1).
    Điểm của tài liệu d = tổng 1 / (k + hạng của d) trên các danh sách có chứa d.
    Trả về list (id, điểm) sắp theo điểm giảm dần; bằng điểm thì id tăng dần.
    """
    scores = {}
    for ranking in rankings:
        for rank, doc in enumerate(ranking, start=1):
            scores[doc] = scores.get(doc, 0.0) + 1.0 / (k + rank)
    return sorted(scores.items(), key=lambda kv: (-kv[1], kv[0]))


def recall_at_k(retrieved, relevant, k):
    """Tỉ lệ tài liệu liên quan nằm trong k kết quả đầu. relevant rỗng: báo ValueError."""
    relevant = set(relevant)
    if not relevant:
        raise ValueError("relevant rỗng")
    return len(set(retrieved[:k]) & relevant) / len(relevant)


def precision_at_k(retrieved, relevant, k):
    """Tỉ lệ trong k kết quả đầu là liên quan (mẫu số luôn là k). k <= 0: báo ValueError."""
    if k <= 0:
        raise ValueError("k phải dương")
    relevant = set(relevant)
    return sum(1 for d in retrieved[:k] if d in relevant) / k


def mrr(results):
    """Mean Reciprocal Rank. results: list các cặp (retrieved, relevant) cho từng câu hỏi.

    Mỗi câu hỏi: 1 / hạng của tài liệu liên quan ĐẦU TIÊN (không có thì 0). Trả về trung bình.
    """
    if not results:
        raise ValueError("không có câu hỏi nào")
    total = 0.0
    for retrieved, relevant in results:
        rel = set(relevant)
        for rank, d in enumerate(retrieved, start=1):
            if d in rel:
                total += 1.0 / rank
                break
    return total / len(results)


def ndcg_at_k(retrieved, grades, k):
    """nDCG@k với mức liên quan nhiều bậc.

    grades: dict id -> mức liên quan (0, 1, 2, ...); id không có trong dict coi là 0.
    DCG@k = tổng grade(d_i) / log2(i + 1) với i = 1..k.
    IDCG@k = DCG@k của thứ tự lý tưởng (các grade sắp giảm dần).
    IDCG bằng 0 thì trả về 0.0.
    """
    def dcg(gs):
        return sum(g / math.log2(i + 1) for i, g in enumerate(gs, start=1))
    got = dcg([grades.get(d, 0) for d in retrieved[:k]])
    ideal = dcg(sorted(grades.values(), reverse=True)[:k])
    return 0.0 if ideal == 0 else got / ideal
