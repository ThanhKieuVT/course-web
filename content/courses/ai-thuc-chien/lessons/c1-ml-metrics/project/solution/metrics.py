"""Lời giải mẫu: tự cài các metric đánh giá mô hình, chỉ dùng Python thuần (không scikit-learn, không NumPy)."""
from math import sqrt


def safe_div(a, b):
    """Chia an toàn: mẫu số bằng 0 thì trả 0.0 (giống zero_division=0 của scikit-learn)."""
    return a / b if b else 0.0


# ---------- TODO 1 ----------
def confusion_counts(y_true, y_pred, positive=1):
    if len(y_true) != len(y_pred):
        raise ValueError("y_true và y_pred phải có cùng số phần tử")
    if len(y_true) == 0:
        raise ValueError("Danh sách rỗng")
    tp = fp = fn = tn = 0
    for y, p in zip(y_true, y_pred):
        if y == positive and p == positive:
            tp += 1
        elif y != positive and p == positive:
            fp += 1
        elif y == positive:
            fn += 1
        else:
            tn += 1
    return {"tp": tp, "fp": fp, "fn": fn, "tn": tn}


# ---------- TODO 2 ----------
def accuracy(y_true, y_pred):
    c = confusion_counts(y_true, y_pred)
    return (c["tp"] + c["tn"]) / len(y_true)


def precision(y_true, y_pred):
    c = confusion_counts(y_true, y_pred)
    return safe_div(c["tp"], c["tp"] + c["fp"])


def recall(y_true, y_pred):
    c = confusion_counts(y_true, y_pred)
    return safe_div(c["tp"], c["tp"] + c["fn"])


def f1(y_true, y_pred):
    p, r = precision(y_true, y_pred), recall(y_true, y_pred)
    return safe_div(2 * p * r, p + r)


# ---------- TODO 3 ----------
def fbeta(y_true, y_pred, beta=1.0):
    p, r = precision(y_true, y_pred), recall(y_true, y_pred)
    b2 = beta * beta
    return safe_div((1 + b2) * p * r, b2 * p + r)


# ---------- TODO 4 ----------
def predict(scores, t):
    return [1 if s >= t else 0 for s in scores]


def best_threshold(y_true, scores, cost_fp=1.0, cost_fn=1.0):
    best = None
    for t in sorted(set(scores), reverse=True):   # duyệt từ ngưỡng lớn xuống: hoà thì giữ ngưỡng lớn hơn
        c = confusion_counts(y_true, predict(scores, t))
        cost = cost_fp * c["fp"] + cost_fn * c["fn"]
        if best is None or cost < best[1]:
            best = (t, cost)
    return best


# ---------- TODO 5 ----------
def roc_auc(y_true, scores):
    pos = [s for y, s in zip(y_true, scores) if y == 1]
    neg = [s for y, s in zip(y_true, scores) if y != 1]
    if not pos or not neg:
        raise ValueError("Cần có cả mẫu positive và negative")
    win = sum(1.0 if a > b else 0.5 if a == b else 0.0 for a in pos for b in neg)
    return win / (len(pos) * len(neg))


# ---------- TODO 6 ----------
def _per_class_f1(y_true, y_pred):
    if len(y_true) != len(y_pred):
        raise ValueError("y_true và y_pred phải có cùng số phần tử")
    labels = sorted(set(y_true) | set(y_pred), key=str)
    out = {}
    for k in labels:
        c = confusion_counts(y_true, y_pred, positive=k)
        out[k] = safe_div(2 * c["tp"], 2 * c["tp"] + c["fp"] + c["fn"])
    return out


def macro_f1(y_true, y_pred):
    f = _per_class_f1(y_true, y_pred)
    return sum(f.values()) / len(f)


def weighted_f1(y_true, y_pred):
    f = _per_class_f1(y_true, y_pred)
    return sum(f[k] * y_true.count(k) for k in f) / len(y_true)


# ---------- TODO 7 ----------
def _check(y_true, y_pred):
    if len(y_true) != len(y_pred):
        raise ValueError("y_true và y_pred phải có cùng số phần tử")
    if not y_true:
        raise ValueError("Danh sách rỗng")


def mae(y_true, y_pred):
    _check(y_true, y_pred)
    return sum(abs(a - b) for a, b in zip(y_true, y_pred)) / len(y_true)


def rmse(y_true, y_pred):
    _check(y_true, y_pred)
    return sqrt(sum((a - b) ** 2 for a, b in zip(y_true, y_pred)) / len(y_true))


def r2(y_true, y_pred):
    _check(y_true, y_pred)
    mean = sum(y_true) / len(y_true)
    sst = sum((a - mean) ** 2 for a in y_true)
    if sst == 0:
        raise ValueError("y_true không đổi nên R² không xác định")
    sse = sum((a - b) ** 2 for a, b in zip(y_true, y_pred))
    return 1 - sse / sst
