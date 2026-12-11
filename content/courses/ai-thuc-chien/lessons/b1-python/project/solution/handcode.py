"""Lời giải mẫu: 6 hàm "viết tay" hay gặp (Python thuần, không thư viện ngoài)."""
import re


def top_k_words(text, k):
    """k từ xuất hiện nhiều nhất (không phân biệt hoa thường).

    Từ = chuỗi ký tự chữ/số liên tiếp (regex \\w+). Trả về list (từ, số lần),
    sắp theo số lần giảm dần, hoà thì theo từ tăng dần. k <= 0 trả về [].
    """
    if k <= 0:
        return []
    counts = {}
    for w in re.findall(r"\w+", text.lower()):
        counts[w] = counts.get(w, 0) + 1
    return sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:k]


def dedupe_latest(records, key="id", ts="ts"):
    """Mỗi khoá chỉ giữ bản ghi có ts lớn nhất (bằng nhau thì giữ bản ghi xuất hiện SAU).

    Kết quả sắp theo khoá tăng dần. Không sửa list đầu vào.
    """
    best = {}
    for r in records:
        k = r[key]
        if k not in best or r[ts] >= best[k][ts]:
            best[k] = r
    return [best[k] for k in sorted(best)]


def moving_average(xs, w):
    """Trung bình trượt cửa sổ w, độ dài len(xs) - w + 1, chạy O(n).

    Báo ValueError nếu w <= 0 hoặc w > len(xs).
    """
    if w <= 0 or w > len(xs):
        raise ValueError("w phải nằm trong 1..len(xs)")
    s = sum(xs[:w])
    out = [s / w]
    for i in range(w, len(xs)):
        s += xs[i] - xs[i - w]
        out.append(s / w)
    return out


def merge_intervals(intervals):
    """Gộp các khoảng [a, b] chồng nhau hoặc chạm nhau (b1 >= a2). Trả về list các [a, b] đã sắp."""
    out = []
    for a, b in sorted(intervals):
        if out and a <= out[-1][1]:
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return out


def chunked(iterable, n):
    """Generator: chia iterable thành các list dài n (list cuối có thể ngắn hơn). n <= 0 báo ValueError."""
    if n <= 0:
        raise ValueError("n phải dương")
    buf = []
    for x in iterable:
        buf.append(x)
        if len(buf) == n:
            yield buf
            buf = []
    if buf:
        yield buf


class TransientError(Exception):
    """Lỗi tạm thời (timeout, 429, 503): nên thử lại."""


def retry(fn, attempts=3, base_delay=1.0, sleep=None):
    """Gọi fn(); nếu fn báo TransientError thì chờ base_delay * 2**i rồi thử lại.

    - Tổng cộng tối đa `attempts` lần gọi; hết lượt thì báo lại lỗi của lần cuối.
    - Lỗi KHÁC TransientError báo ngay, không thử lại.
    - `sleep` là hàm chờ (mặc định time.sleep), truyền vào để test không phải chờ thật.
    """
    if attempts < 1:
        raise ValueError("attempts phải >= 1")
    if sleep is None:
        import time
        sleep = time.sleep
    for i in range(attempts):
        try:
            return fn()
        except TransientError:
            if i == attempts - 1:
                raise
            sleep(base_delay * 2 ** i)
