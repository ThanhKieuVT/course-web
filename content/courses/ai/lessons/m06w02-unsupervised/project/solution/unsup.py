"""Unsupervised Lab — lời giải mẫu (Python thuần, không cần thư viện ngoài).

Các hàm nhỏ tái hiện phần tính toán cốt lõi của bài M06W02 — Self/Unsupervised Learning.
"""
import itertools
import math


# ---------- Pretext task: rotation ----------
def rotate90(img):
    """Xoay ảnh (list các hàng) 90° ngược chiều kim đồng hồ."""
    return [list(row) for row in zip(*img)][::-1]


def rotation_batch(img):
    """Sinh 4 cặp (ảnh xoay, nhãn) với nhãn 0,1,2,3 ứng với 0°, 90°, 180°, 270°."""
    out, cur = [], [list(r) for r in img]
    for k in range(4):
        out.append((cur, k))
        cur = rotate90(cur)
    return out


# ---------- Instance discrimination ----------
def cosine(a, b):
    """Cosine similarity của hai vector."""
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return dot / (na * nb)


def info_nce(s_pos, s_negs, tau=1.0):
    """InfoNCE: -log( e^{s+/τ} / (e^{s+/τ} + Σ e^{s-/τ}) ), tính ổn định số."""
    logits = [s_pos / tau] + [s / tau for s in s_negs]
    m = max(logits)
    lse = m + math.log(sum(math.exp(z - m) for z in logits))
    return lse - logits[0]


# ---------- Deep clustering ----------
def kmeans_assign(points, centroids):
    """Gán mỗi điểm vào tâm gần nhất (khoảng cách Euclid bình phương)."""
    labels = []
    for p in points:
        d = [sum((a - b) ** 2 for a, b in zip(p, c)) for c in centroids]
        labels.append(d.index(min(d)))
    return labels


def kmeans_update(points, labels, k, old_centroids, eps=1e-3):
    """Tâm mới = trung bình các điểm của cụm.

    Cụm rỗng (theo cách của DeepCluster): lấy tâm của một cụm khác đang có điểm rồi xê dịch nhẹ.
    Để kết quả tất định, ở đây chọn cụm ĐÔNG NHẤT (chỉ số nhỏ nhất nếu hòa) và cộng eps vào mọi tọa độ;
    bài báo gốc chọn ngẫu nhiên một cụm khác rỗng.
    """
    new, empty = [], []
    for j in range(k):
        members = [p for p, l in zip(points, labels) if l == j]
        if not members:
            new.append(None)
            empty.append(j)
        else:
            new.append([sum(col) / len(members) for col in zip(*members)])
    if empty:
        counts = [labels.count(j) for j in range(k)]
        donor = counts.index(max(counts))
        for j in empty:
            new[j] = [c + eps for c in new[donor]]
    return new


def kmeans_objective(points, labels, centroids):
    """Σ ||x_i - μ_{c(i)}||²."""
    return sum(sum((a - b) ** 2 for a, b in zip(p, centroids[l])) for p, l in zip(points, labels))


def uniform_sampling_weights(labels, k):
    """Trọng số lấy mẫu mỗi điểm ∝ 1/|cụm| để mọi pseudo-label được lấy đều (DeepCluster)."""
    counts = [labels.count(j) for j in range(k)]
    used = sum(1 for c in counts if c > 0)
    return [1.0 / (used * counts[l]) for l in labels]


# ---------- Đánh giá clustering ----------
def cluster_accuracy(y_true, y_pred):
    """ACC với ánh xạ cụm→lớp tốt nhất (vét cạn hoán vị, đủ cho k nhỏ)."""
    classes = sorted(set(y_true))
    clusters = sorted(set(y_pred))
    k = max(len(classes), len(clusters))
    best = 0
    for perm in itertools.permutations(range(k), len(clusters)):
        mapping = {c: perm[i] for i, c in enumerate(clusters)}
        hit = sum(1 for t, p in zip(y_true, y_pred)
                  if mapping[p] < len(classes) and classes[mapping[p]] == t)
        best = max(best, hit)
    return best / len(y_true)


# ---------- Source-free DA: SHOT ----------
def entropy(p):
    """H(p) = -Σ p log p (log tự nhiên), bỏ qua p = 0."""
    return -sum(x * math.log(x) for x in p if x > 0)


def im_loss(probs):
    """Information maximization của SHOT: trung bình H(p_i) − H(trung bình p_i)."""
    n, k = len(probs), len(probs[0])
    mean_ent = sum(entropy(p) for p in probs) / n
    p_bar = [sum(p[j] for p in probs) / n for j in range(k)]
    return mean_ent - entropy(p_bar)
