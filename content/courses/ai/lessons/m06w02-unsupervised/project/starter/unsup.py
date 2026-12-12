"""Unsupervised Lab — code khung: hoàn thành các chỗ TODO (Python thuần, không cần thư viện ngoài).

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
    # TODO 1
    raise NotImplementedError


# ---------- Instance discrimination ----------
def cosine(a, b):
    """Cosine similarity của hai vector."""
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return dot / (na * nb)


def info_nce(s_pos, s_negs, tau=1.0):
    """InfoNCE: -log( e^{s+/τ} / (e^{s+/τ} + Σ e^{s-/τ}) ), tính ổn định số."""
    # TODO 2
    raise NotImplementedError


# ---------- Deep clustering ----------
def kmeans_assign(points, centroids):
    """Gán mỗi điểm vào tâm gần nhất (khoảng cách Euclid bình phương)."""
    # TODO 3
    raise NotImplementedError


def kmeans_update(points, labels, k, old_centroids, eps=1e-3):
    """Tâm mới = trung bình các điểm của cụm.

    Cụm rỗng (theo cách của DeepCluster): lấy tâm của một cụm khác đang có điểm rồi xê dịch nhẹ.
    Để kết quả tất định, ở đây chọn cụm ĐÔNG NHẤT (chỉ số nhỏ nhất nếu hòa) và cộng eps vào mọi tọa độ;
    bài báo gốc chọn ngẫu nhiên một cụm khác rỗng.
    """
    # TODO 4
    raise NotImplementedError


def kmeans_objective(points, labels, centroids):
    """Σ ||x_i - μ_{c(i)}||²."""
    return sum(sum((a - b) ** 2 for a, b in zip(p, centroids[l])) for p, l in zip(points, labels))


def uniform_sampling_weights(labels, k):
    """Trọng số lấy mẫu mỗi điểm ∝ 1/|cụm| để mọi pseudo-label được lấy đều (DeepCluster)."""
    # TODO 5
    raise NotImplementedError


# ---------- Đánh giá clustering ----------
def cluster_accuracy(y_true, y_pred):
    """ACC với ánh xạ cụm→lớp tốt nhất (vét cạn hoán vị, đủ cho k nhỏ)."""
    # TODO 6
    raise NotImplementedError


# ---------- Source-free DA: SHOT ----------
def entropy(p):
    """H(p) = -Σ p log p (log tự nhiên), bỏ qua p = 0."""
    return -sum(x * math.log(x) for x in p if x > 0)


def im_loss(probs):
    """Information maximization của SHOT: trung bình H(p_i) − H(trung bình p_i)."""
    # TODO 7
    raise NotImplementedError
