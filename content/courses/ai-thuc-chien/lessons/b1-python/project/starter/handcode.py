"""Bài làm: viết 6 hàm "viết tay" hay gặp. Thay mỗi `raise NotImplementedError` bằng code của bạn.

Chỉ dùng Python thuần. Đọc kỹ docstring: trường hợp biên đều được test."""
import re


def top_k_words(text, k):
    """k từ xuất hiện nhiều nhất (không phân biệt hoa thường).

    Từ = chuỗi ký tự chữ/số liên tiếp (regex \\w+). Trả về list (từ, số lần),
    sắp theo số lần giảm dần, hoà thì theo từ tăng dần. k <= 0 trả về [].
    """
    raise NotImplementedError("TODO 1")


def dedupe_latest(records, key="id", ts="ts"):
    """Mỗi khoá chỉ giữ bản ghi có ts lớn nhất (bằng nhau thì giữ bản ghi xuất hiện SAU).

    Kết quả sắp theo khoá tăng dần. Không sửa list đầu vào.
    """
    raise NotImplementedError("TODO 2")


def moving_average(xs, w):
    """Trung bình trượt cửa sổ w, độ dài len(xs) - w + 1, chạy O(n).

    Báo ValueError nếu w <= 0 hoặc w > len(xs).
    """
    raise NotImplementedError("TODO 3")


def merge_intervals(intervals):
    """Gộp các khoảng [a, b] chồng nhau hoặc chạm nhau (b1 >= a2). Trả về list các [a, b] đã sắp."""
    raise NotImplementedError("TODO 4")


def chunked(iterable, n):
    """Generator: chia iterable thành các list dài n (list cuối có thể ngắn hơn). n <= 0 báo ValueError."""
    raise NotImplementedError("TODO 5")


class TransientError(Exception):
    """Lỗi tạm thời (timeout, 429, 503): nên thử lại."""


def retry(fn, attempts=3, base_delay=1.0, sleep=None):
    """Gọi fn(); nếu fn báo TransientError thì chờ base_delay * 2**i rồi thử lại.

    - Tổng cộng tối đa `attempts` lần gọi; hết lượt thì báo lại lỗi của lần cuối.
    - Lỗi KHÁC TransientError báo ngay, không thử lại.
    - `sleep` là hàm chờ (mặc định time.sleep), truyền vào để test không phải chờ thật.
    """
    raise NotImplementedError("TODO 6")