"""Project C1: tự cài các metric đánh giá mô hình bằng Python thuần.

Không dùng scikit-learn hay NumPy. Thay mỗi `raise NotImplementedError` bằng code của bạn.
Công thức (2)–(13) nằm trong tab Bài học. Chạy test: nút "▶ Chạy test" trên web, hoặc
    python -m unittest discover -s tests -v
"""
from math import sqrt


def safe_div(a, b):
    """Chia an toàn: mẫu số bằng 0 thì trả 0.0 (giống zero_division=0 của scikit-learn). Đã viết sẵn."""
    return a / b if b else 0.0


# ---------- TODO 1: confusion matrix nhị phân ----------
def confusion_counts(y_true, y_pred, positive=1):
    """Trả về dict {"tp": ..., "fp": ..., "fn": ..., "tn": ...}.

    - Mẫu có nhãn bằng `positive` là positive, mọi nhãn khác là negative.
    - Hai danh sách khác độ dài → raise ValueError.
    - Danh sách rỗng → raise ValueError.
    """
    raise NotImplementedError("TODO 1")


# ---------- TODO 2: accuracy, precision, recall, F1 — công thức (2), (3), (4), (6) ----------
def accuracy(y_true, y_pred):
    raise NotImplementedError("TODO 2")


def precision(y_true, y_pred):
    """Không dự đoán positive lần nào thì trả 0.0 (dùng safe_div)."""
    raise NotImplementedError("TODO 2")


def recall(y_true, y_pred):
    raise NotImplementedError("TODO 2")


def f1(y_true, y_pred):
    raise NotImplementedError("TODO 2")


# ---------- TODO 3: F-beta — công thức (7) ----------
def fbeta(y_true, y_pred, beta=1.0):
    raise NotImplementedError("TODO 3")


# ---------- TODO 4: ngưỡng và chi phí lỗi — công thức (9) ----------
def predict(scores, t):
    """Trả về list nhãn 0/1: 1 khi điểm s >= t."""
    raise NotImplementedError("TODO 4")


def best_threshold(y_true, scores, cost_fp=1.0, cost_fn=1.0):
    """Thử mọi ngưỡng t là một điểm số có trong `scores`.

    Trả về (t, cost) với cost = cost_fp * FP + cost_fn * FN nhỏ nhất.
    Nếu nhiều ngưỡng cùng chi phí nhỏ nhất, chọn ngưỡng LỚN hơn (báo động ít hơn).
    """
    raise NotImplementedError("TODO 4")


# ---------- TODO 5: ROC-AUC — công thức (10) ----------
def roc_auc(y_true, scores):
    """Tỉ lệ cặp (positive, negative) mà positive có điểm cao hơn; bằng điểm thì tính 0.5.

    Thiếu positive hoặc thiếu negative → raise ValueError.
    """
    raise NotImplementedError("TODO 5")


# ---------- TODO 6: nhiều lớp — mục 8 ----------
def macro_f1(y_true, y_pred):
    """Trung bình cộng F1 của từng lớp. Các lớp lấy từ cả y_true lẫn y_pred."""
    raise NotImplementedError("TODO 6")


def weighted_f1(y_true, y_pred):
    """Trung bình F1 từng lớp, trọng số = số mẫu thật (trong y_true) của lớp đó."""
    raise NotImplementedError("TODO 6")


# ---------- TODO 7: hồi quy — công thức (11), (12), (13) ----------
def mae(y_true, y_pred):
    """Khác độ dài hoặc rỗng → raise ValueError (giống ba hàm dưới)."""
    raise NotImplementedError("TODO 7")


def rmse(y_true, y_pred):
    raise NotImplementedError("TODO 7")


def r2(y_true, y_pred):
    """y_true không đổi (mẫu số bằng 0) → raise ValueError."""
    raise NotImplementedError("TODO 7")
