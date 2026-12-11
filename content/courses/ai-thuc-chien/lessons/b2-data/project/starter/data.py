"""Bài làm project B2: làm sạch và tổng hợp đơn hàng bằng pandas, rồi viết hai câu SQL.

Thay mỗi `raise NotImplementedError` bằng code của bạn, và điền hai chuỗi SQL ở cuối file."""
import pandas as pd


def clean_orders(df):
    """Làm sạch bảng đơn hàng. KHÔNG sửa df đầu vào.

    Đầu vào có các cột: order_id, customer, amount, ts.
      - customer: chuỗi, có thể thừa khoảng trắng hai đầu.
      - amount: số hoặc chuỗi kiểu " 1,200 " (dấu phẩy phân cách hàng nghìn); có thể trống (None/NaN/"").
      - ts: chuỗi thời gian "YYYY-MM-DD HH:MM".
    Kết quả:
      - customer đã strip; amount là float; ts là datetime.
      - bỏ dòng không có amount.
      - mỗi order_id chỉ giữ bản ghi có ts MỚI NHẤT.
      - sắp theo order_id tăng dần, index 0..n-1.
    """
    raise NotImplementedError("TODO 1")


def monthly_revenue(df):
    """Tổng amount theo tháng của bảng ĐÃ làm sạch: dict {"YYYY-MM": tổng}, khoá tăng dần."""
    raise NotImplementedError("TODO 2")


def add_share(df):
    """Trả bản sao có thêm cột share = amount / tổng amount của cùng customer.

    Giữ nguyên số dòng và thứ tự dòng.
    """
    raise NotImplementedError("TODO 3")


def top_n_per_customer(df, n):
    """Mỗi customer lấy n đơn có amount lớn nhất (hoà thì order_id nhỏ hơn đứng trước).

    Kết quả sắp theo customer tăng dần, rồi amount giảm dần, rồi order_id tăng dần; index 0..k-1.
    """
    raise NotImplementedError("TODO 4")


# Bảng dùng cho hai câu SQL (giống bài học, mục 9):
#   kh(id, ten, tinh)        dh(id, kh_id, tien, ngay)

# Mỗi khách có bao nhiêu đơn, KỂ CẢ khách chưa có đơn nào (0).
# Trả hai cột (ten, so_don), sắp theo ten tăng dần.
SQL_ORDERS_PER_CUSTOMER = """
-- TODO 5: viết câu SQL ở đây
"""

# Đơn có tiền lớn nhất của MỖI khách (bỏ đơn tiền NULL; hoà thì lấy đơn id nhỏ hơn).
# Trả ba cột (kh_id, id, tien), sắp theo kh_id tăng dần. Khách không có đơn thì không xuất hiện.
SQL_TOP_ORDER = """
-- TODO 6: viết câu SQL ở đây
"""
