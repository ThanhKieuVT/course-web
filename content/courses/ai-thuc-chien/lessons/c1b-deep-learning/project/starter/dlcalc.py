"""Bài làm project C1b: các phép tính deep learning hay gặp.

Thay mỗi `raise NotImplementedError` bằng code của bạn. Chỉ dùng Python thuần (có sẵn `math`)."""
import math


def conv_output_size(w, k, s=1, p=0):
    """Kích thước đầu ra của tích chập/pooling: floor((w - k + 2p) / s) + 1.

    w, k, s phải dương, p >= 0; đầu ra <= 0 (kernel lớn hơn đầu vào đã padding): ValueError.
    """
    raise NotImplementedError("TODO 1")


def conv_params(k, c_in, c_out, bias=True):
    """Số tham số của lớp tích chập k×k: k*k*c_in*c_out, cộng c_out nếu có bias.
    """
    raise NotImplementedError("TODO 2")


def depthwise_separable_params(k, c_in, c_out):
    """Số tham số (bỏ bias) của depthwise k×k (mỗi kênh một bộ lọc) rồi pointwise 1×1.
    """
    raise NotImplementedError("TODO 3")


def receptive_field(layers):
    """Vùng nhìn sau một dãy lớp [(kernel, stride), ...] tính từ đầu vào.

    r = 1 + tổng (k_i - 1) * tích các stride của những lớp đứng trước. Danh sách rỗng: 1.
    """
    raise NotImplementedError("TODO 4")


def softmax(xs):
    """Softmax ổn định số học (cho sẵn, không cần sửa)."""
    m = max(xs)
    e = [math.exp(x - m) for x in xs]
    z = sum(e)
    return [v / z for v in e]


def attention(Q, K, V):
    """Scaled dot-product attention: softmax(Q Kᵀ / sqrt(d_k)) V.

    Q, K, V là list các dòng (list số). Trả về list các dòng, mỗi dòng ứng với một query.
    Dùng hàm softmax có sẵn ở trên (đã ổn định số học).
    K, V khác số dòng hoặc rỗng, hay q khác số chiều với k: ValueError.
    """
    raise NotImplementedError("TODO 5")


def iou(a, b):
    """IoU của hai hộp (x1, y1, x2, y2) với x1 < x2, y1 < y2. Không giao nhau: 0.0.
    """
    raise NotImplementedError("TODO 6")


def nms(boxes, scores, threshold):
    """Non-Maximum Suppression.

    Xét các hộp theo điểm giảm dần (bằng điểm thì chỉ số nhỏ trước); giữ một hộp nếu IoU của nó
    với MỌI hộp đã giữ <= threshold. Trả về list chỉ số các hộp được giữ, theo thứ tự đã giữ.
    """
    raise NotImplementedError("TODO 7")


def dice(mask_a, mask_b):
    """Hệ số Dice của hai mask 0/1 (list các dòng): 2|A∩B| / (|A| + |B|).

    Cả hai mask rỗng (toàn 0): 1.0. Khác kích thước: ValueError.
    """
    raise NotImplementedError("TODO 8")
