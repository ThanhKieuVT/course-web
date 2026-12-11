"""Lời giải mẫu project C1b: các phép tính deep learning hay gặp, viết bằng Python thuần."""
import math


def conv_output_size(w, k, s=1, p=0):
    """Kích thước đầu ra của tích chập/pooling: floor((w - k + 2p) / s) + 1."""
    if w <= 0 or k <= 0 or s <= 0 or p < 0:
        raise ValueError("tham số không hợp lệ")
    out = (w - k + 2 * p) // s + 1
    if out <= 0:
        raise ValueError("kernel lớn hơn đầu vào đã padding")
    return out


def conv_params(k, c_in, c_out, bias=True):
    """Số tham số của lớp tích chập k×k."""
    return k * k * c_in * c_out + (c_out if bias else 0)


def depthwise_separable_params(k, c_in, c_out):
    """Số tham số (bỏ bias) của depthwise k×k rồi pointwise 1×1."""
    return k * k * c_in + c_in * c_out


def receptive_field(layers):
    """Vùng nhìn sau một dãy lớp [(kernel, stride), ...]."""
    r, jump = 1, 1
    for k, s in layers:
        r += (k - 1) * jump
        jump *= s
    return r


def softmax(xs):
    m = max(xs)
    e = [math.exp(x - m) for x in xs]
    z = sum(e)
    return [v / z for v in e]


def attention(Q, K, V):
    """Scaled dot-product attention: softmax(Q Kᵀ / sqrt(d_k)) V."""
    if len(K) != len(V) or not K:
        raise ValueError("K và V phải cùng số dòng, khác rỗng")
    dk = len(K[0])
    out = []
    for q in Q:
        if len(q) != dk:
            raise ValueError("q và k phải cùng số chiều")
        w = softmax([sum(a * b for a, b in zip(q, k)) / math.sqrt(dk) for k in K])
        out.append([sum(wi * v[j] for wi, v in zip(w, V)) for j in range(len(V[0]))])
    return out


def iou(a, b):
    """IoU của hai hộp (x1, y1, x2, y2)."""
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    area = lambda r: (r[2] - r[0]) * (r[3] - r[1])
    union = area(a) + area(b) - inter
    return inter / union if union > 0 else 0.0


def nms(boxes, scores, threshold):
    """Non-Maximum Suppression; trả về chỉ số các hộp được giữ, theo điểm giảm dần."""
    order = sorted(range(len(boxes)), key=lambda i: (-scores[i], i))
    keep = []
    for i in order:
        if all(iou(boxes[i], boxes[j]) <= threshold for j in keep):
            keep.append(i)
    return keep


def dice(mask_a, mask_b):
    """Hệ số Dice của hai mask 0/1 (list các dòng). Cả hai rỗng: 1.0."""
    a = [x for row in mask_a for x in row]
    b = [x for row in mask_b for x in row]
    if len(a) != len(b):
        raise ValueError("hai mask phải cùng kích thước")
    inter = sum(1 for x, y in zip(a, b) if x and y)
    total = sum(1 for x in a if x) + sum(1 for y in b if y)
    return 1.0 if total == 0 else 2 * inter / total
