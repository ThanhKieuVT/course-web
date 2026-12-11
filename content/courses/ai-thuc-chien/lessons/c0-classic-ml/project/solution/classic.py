"""Lời giải mẫu project C0: các thuật toán học máy cổ điển viết bằng Python thuần."""
import math
from collections import Counter


def entropy(labels):
    """Entropy (cơ số 2) của danh sách nhãn. Danh sách rỗng trả về 0.0."""
    n = len(labels)
    if n == 0:
        return 0.0
    return -sum((c / n) * math.log2(c / n) for c in Counter(labels).values())


def gini(labels):
    """Gini impurity = 1 - tổng bình phương tỉ lệ các lớp. Danh sách rỗng trả về 0.0."""
    n = len(labels)
    if n == 0:
        return 0.0
    return 1.0 - sum((c / n) ** 2 for c in Counter(labels).values())


def information_gain(parent, children):
    """Entropy của nút cha trừ trung bình có trọng số entropy các nút con."""
    n = len(parent)
    if n == 0:
        return 0.0
    return entropy(parent) - sum(len(ch) / n * entropy(ch) for ch in children)


def best_threshold(xs, ys):
    """Tìm ngưỡng chia tốt nhất cho một đặc trưng số theo Gini có trọng số."""
    if len(xs) != len(ys):
        raise ValueError("xs và ys phải cùng độ dài")
    values = sorted(set(xs))
    best = None
    n = len(xs)
    for a, b in zip(values, values[1:]):
        t = (a + b) / 2
        left = [y for x, y in zip(xs, ys) if x <= t]
        right = [y for x, y in zip(xs, ys) if x > t]
        score = len(left) / n * gini(left) + len(right) / n * gini(right)
        if best is None or score < best[1] - 1e-12:
            best = (t, score)
    return best


def knn_predict(train_X, train_y, x, k):
    """Dự đoán nhãn của x bằng kNN (khoảng cách Euclid, biểu quyết đa số)."""
    if not 1 <= k <= len(train_X):
        raise ValueError("k phải nằm trong [1, số điểm huấn luyện]")
    order = sorted(range(len(train_X)), key=lambda i: (math.dist(train_X[i], x), i))[:k]
    votes = Counter(train_y[i] for i in order)
    top = max(votes.values())
    for i in order:  # hoà phiếu: nhãn có láng giềng gần nhất thắng
        if votes[train_y[i]] == top:
            return train_y[i]


def nb_fit(docs, labels, alpha=1.0):
    """Huấn luyện Naive Bayes đa thức trên danh sách văn bản đã tách từ."""
    vocab = sorted({w for d in docs for w in d})
    classes = sorted(set(labels))
    model = {"vocab": vocab, "alpha": alpha, "prior": {}, "counts": {}, "totals": {}}
    for c in classes:
        cdocs = [d for d, l in zip(docs, labels) if l == c]
        cnt = Counter(w for d in cdocs for w in d)
        model["prior"][c] = len(cdocs) / len(docs)
        model["counts"][c] = dict(cnt)
        model["totals"][c] = sum(cnt.values())
    return model


def nb_predict_proba(model, doc):
    """Xác suất hậu nghiệm của từng lớp cho văn bản doc (bỏ qua từ ngoài từ vựng)."""
    vocab = set(model["vocab"])
    V, a = len(vocab), model["alpha"]
    logs = {}
    for c, prior in model["prior"].items():
        s = math.log(prior)
        for w in doc:
            if w in vocab:
                s += math.log((model["counts"][c].get(w, 0) + a) / (model["totals"][c] + a * V))
        logs[c] = s
    m = max(logs.values())
    exp = {c: math.exp(v - m) for c, v in logs.items()}
    z = sum(exp.values())
    return {c: v / z for c, v in exp.items()}


def kmeans_step(points, centroids):
    """Một vòng K-means: gán điểm vào tâm gần nhất, rồi cập nhật tâm."""
    assign = [min(range(len(centroids)), key=lambda j: (math.dist(p, centroids[j]), j)) for p in points]
    new = []
    for j, c in enumerate(centroids):
        members = [p for p, a in zip(points, assign) if a == j]
        if not members:
            new.append(tuple(c))
        else:
            new.append(tuple(sum(col) / len(members) for col in zip(*members)))
    return assign, new


def standardize(train, test):
    """Chuẩn hoá z-score một cột, học trung bình và độ lệch chuẩn (tổng thể) trên train."""
    if not train:
        raise ValueError("train rỗng")
    mu = sum(train) / len(train)
    sd = math.sqrt(sum((x - mu) ** 2 for x in train) / len(train))
    f = (lambda x: 0.0) if sd == 0 else (lambda x: (x - mu) / sd)
    return [f(x) for x in train], [f(x) for x in test]


def one_hot(train_values, values):
    """One-hot: học danh mục (sắp xếp) từ train_values, mã hoá values; giá trị lạ cho toàn 0."""
    cats = sorted(set(train_values))
    return cats, [[1 if v == c else 0 for c in cats] for v in values]
