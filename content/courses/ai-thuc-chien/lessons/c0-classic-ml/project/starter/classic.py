"""Bài làm project C0: các thuật toán học máy cổ điển.

Thay mỗi `raise NotImplementedError` bằng code của bạn. Chỉ dùng Python thuần (có sẵn `math`, `Counter`)."""
import math
from collections import Counter


def entropy(labels):
    """Entropy (cơ số 2) của danh sách nhãn: -tổng p*log2(p). Danh sách rỗng trả về 0.0.
    """
    raise NotImplementedError("TODO 1")


def gini(labels):
    """Gini impurity = 1 - tổng bình phương tỉ lệ các lớp. Danh sách rỗng trả về 0.0.
    """
    raise NotImplementedError("TODO 2")


def information_gain(parent, children):
    """Entropy của nút cha trừ trung bình có trọng số (theo số mẫu) entropy các nút con.

    parent: list nhãn; children: list các list nhãn.
    """
    raise NotImplementedError("TODO 3")


def best_threshold(xs, ys):
    """Tìm ngưỡng chia tốt nhất cho một đặc trưng số theo Gini có trọng số.

    - Ngưỡng ứng viên: điểm giữa hai giá trị khác nhau liền kề (sau khi sắp xếp).
    - Nhánh trái: x <= ngưỡng; nhánh phải: x > ngưỡng.
    - Trả về (ngưỡng, Gini có trọng số) nhỏ nhất; bằng nhau thì lấy ngưỡng nhỏ hơn.
    - Chỉ có một giá trị khác nhau: trả về None. Khác độ dài: ValueError.
    """
    raise NotImplementedError("TODO 4")


def knn_predict(train_X, train_y, x, k):
    """Dự đoán nhãn của x bằng kNN (khoảng cách Euclid, biểu quyết đa số).

    - Khoảng cách bằng nhau: điểm đứng trước trong train_X được ưu tiên.
    - Hoà phiếu: nhãn có láng giềng gần nhất (trong k điểm) thắng.
    - k ngoài [1, len(train_X)]: ValueError.
    """
    raise NotImplementedError("TODO 5")


def nb_fit(docs, labels, alpha=1.0):
    """Huấn luyện Naive Bayes đa thức trên danh sách văn bản đã tách từ.

    Trả về một dict bất kỳ (model) chứa đủ thông tin cho nb_predict_proba:
    tiên nghiệm mỗi lớp, số đếm từ mỗi lớp, tổng số từ mỗi lớp, từ vựng, alpha.
    """
    raise NotImplementedError("TODO 6")


def nb_predict_proba(model, doc):
    """Xác suất hậu nghiệm của từng lớp, dạng dict {lớp: xác suất}, tổng bằng 1.

    - Làm mịn Laplace: (đếm + alpha) / (tổng từ của lớp + alpha * |V|).
    - Bỏ qua từ không có trong từ vựng.
    - Cộng log thay vì nhân để không bị tràn số với văn bản dài.
    """
    raise NotImplementedError("TODO 7")


def kmeans_step(points, centroids):
    """Một vòng K-means.

    points, centroids: list các tuple toạ độ. Trả về (assign, new_centroids):
    - assign[i]: chỉ số tâm gần nhất của điểm i (bằng nhau thì chọn chỉ số nhỏ hơn).
    - new_centroids[j]: tuple trung bình các điểm của cụm j; cụm rỗng giữ nguyên tâm cũ.
    """
    raise NotImplementedError("TODO 8")


def standardize(train, test):
    """Chuẩn hoá z-score một cột: học trung bình và độ lệch chuẩn (chia n) CHỈ trên train.

    Trả về (train_đã_chuẩn_hoá, test_đã_chuẩn_hoá). Độ lệch chuẩn bằng 0: trả về toàn 0.0.
    train rỗng: ValueError.
    """
    raise NotImplementedError("TODO 9")


def one_hot(train_values, values):
    """One-hot: học danh mục (sắp xếp tăng dần) từ train_values, rồi mã hoá values.

    Trả về (danh_mục, ma_trận); giá trị không có trong danh mục cho dòng toàn 0.
    """
    raise NotImplementedError("TODO 10")
