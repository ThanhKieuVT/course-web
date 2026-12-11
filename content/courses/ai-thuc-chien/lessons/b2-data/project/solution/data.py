"""Lời giải mẫu project B2: làm sạch và tổng hợp đơn hàng bằng pandas, cộng hai câu SQL."""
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
    out = df.copy()
    out["customer"] = out["customer"].astype(str).str.strip()
    amt = out["amount"].astype(str).str.replace(",", "", regex=False).str.strip()
    out["amount"] = pd.to_numeric(amt.replace({"": None, "None": None, "nan": None}), errors="coerce").astype(float)
    out["ts"] = pd.to_datetime(out["ts"])
    out = out.dropna(subset=["amount"])
    out = out.sort_values(["order_id", "ts"]).drop_duplicates("order_id", keep="last")
    return out.reset_index(drop=True)


def monthly_revenue(df):
    """Tổng amount theo tháng của bảng ĐÃ làm sạch: dict {"YYYY-MM": tổng}, khoá tăng dần."""
    g = df.groupby(df["ts"].dt.strftime("%Y-%m"))["amount"].sum()
    return {k: float(v) for k, v in sorted(g.items())}


def add_share(df):
    """Trả bản sao có thêm cột share = amount / tổng amount của cùng customer.

    Giữ nguyên số dòng và thứ tự dòng.
    """
    out = df.copy()
    out["share"] = out["amount"] / out.groupby("customer")["amount"].transform("sum")
    return out


def top_n_per_customer(df, n):
    """Mỗi customer lấy n đơn có amount lớn nhất (hoà thì order_id nhỏ hơn đứng trước).

    Kết quả sắp theo customer tăng dần, rồi amount giảm dần, rồi order_id tăng dần; index 0..k-1.
    """
    out = df.sort_values(["customer", "amount", "order_id"], ascending=[True, False, True])
    return out.groupby("customer").head(n).reset_index(drop=True)


# Bảng dùng cho hai câu SQL (giống bài học, mục 9):
#   kh(id, ten, tinh)        dh(id, kh_id, tien, ngay)

# Mỗi khách có bao nhiêu đơn, KỂ CẢ khách chưa có đơn nào (0).
# Trả hai cột (ten, so_don), sắp theo ten tăng dần.
SQL_ORDERS_PER_CUSTOMER = """
SELECT k.ten, COUNT(d.id) AS so_don
FROM kh k LEFT JOIN dh d ON d.kh_id = k.id
GROUP BY k.id, k.ten
ORDER BY k.ten
"""

# Đơn có tiền lớn nhất của MỖI khách (bỏ đơn tiền NULL; hoà thì lấy đơn id nhỏ hơn).
# Trả ba cột (kh_id, id, tien), sắp theo kh_id tăng dần. Khách không có đơn thì không xuất hiện.
SQL_TOP_ORDER = """
SELECT kh_id, id, tien FROM (
  SELECT kh_id, id, tien,
         ROW_NUMBER() OVER (PARTITION BY kh_id ORDER BY tien DESC, id) AS rn
  FROM dh WHERE tien IS NOT NULL
) WHERE rn = 1
ORDER BY kh_id
"""
