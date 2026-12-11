<a id="boi-canh"></a>
## 1. Bài này ôn gì

Phần B còn hỏi về **xử lý dữ liệu**: đọc một đoạn NumPy, pandas hoặc SQL rồi cho biết kết quả (shape, số dòng, giá trị), hoặc chỉ ra lỗi làm số liệu bị sai. Những câu này hầu như luôn xoay quanh vài cái bẫy quen thuộc:

- **NumPy:** `axis` nào bị "gộp mất", broadcasting có hợp lệ không, slice là *view* hay *copy*.
- **pandas:** `loc` và `iloc`, NaN trong groupby, `merge` làm **nhân dòng** vì khoá trùng.
- **SQL:** `NULL`, `WHERE` và `HAVING`, `LEFT JOIN` bị `WHERE` biến thành `INNER JOIN`, các hàm cửa sổ `RANK`.

Mọi kết quả trong bài đều đã chạy thật bằng NumPy, pandas (bản 2.2 và 3.0 cho cùng kết quả) và SQLite. Tab **Project** có 4 hàm pandas và 2 câu SQL để luyện, chấm ngay trên web.

> **🧭 Mẹo đọc đề:** Trước khi tính, hãy viết ra **shape** hoặc **số dòng** của từng bước trung gian. Phần lớn lỗi nằm ở chỗ số dòng thay đổi mà mình không để ý.

<a id="numpy"></a>
## 2. NumPy: shape, axis, broadcasting

### 2.1. `axis` là trục bị gộp

```python
A = np.arange(6).reshape(2, 3)   # [[0, 1, 2],
                                 #  [3, 4, 5]]   shape (2, 3)
A.sum(axis=0)   # [3, 5, 7]      gộp theo hàng → còn 3 cột
A.sum(axis=1)   # [3, 12]        gộp theo cột → còn 2 hàng
A.mean()        # 2.5            không ghi axis: gộp tất cả
```

Cách nhớ: `axis=k` **biến mất** khỏi shape. Shape `(2, 3)` với `axis=0` còn `(3,)`, với `axis=1` còn `(2,)`.

### 2.2. Broadcasting

Hai mảng cộng được với nhau nếu, so từ **trục cuối cùng** ngược về trước, mỗi cặp kích thước **bằng nhau hoặc một trong hai bằng 1**.

| Shape 1 | Shape 2 | Kết quả |
|---|---|---|
| `(3, 1)` | `(4,)` | `(3, 4)`: trục 1 kéo dãn thành 4, trục 4 thêm chiều thành `(1, 4)` rồi kéo thành 3 |
| `(3,)` | `(4,)` | **lỗi**: 3 và 4 khác nhau và không cái nào bằng 1 |
| `(32, 10)` | `(10,)` | `(32, 10)`: cộng bias cho cả batch |
| `(32, 10)` | `(32,)` | **lỗi**: so trục cuối 10 với 32. Phải đổi thành `(32, 1)` |

**Chuẩn hoá từng cột (z-score)** là ứng dụng hay gặp nhất:

```python
X = np.array([[1., 2.], [3., 4.], [5., 6.]])    # 3 mẫu, 2 đặc trưng
mu, sd = X.mean(axis=0), X.std(axis=0)          # [3, 4], [1.633, 1.633]
Z = (X - mu) / sd                               # (3,2) - (2,) → broadcasting theo hàng
# [[-1.225, -1.225], [0, 0], [1.225, 1.225]]
np.linalg.norm(X, axis=1)                       # độ dài từng hàng: [2.236, 5.0, 7.81]
```

> **⚠️ Rò rỉ dữ liệu:** `mu` và `sd` phải tính trên **tập train**, rồi dùng lại cho validation và test (xem bài C1).

### 2.3. View và copy

```python
a = np.arange(5); v = a[1:4]; v[0] = 99
print(a)    # [ 0 99  2  3  4]   slice thường là VIEW: sửa v là sửa a

a = np.arange(5); c = a[[1, 2, 3]]; c[0] = 99
print(a)    # [0 1 2 3 4]        fancy indexing (list chỉ số) và lọc bằng mask tạo COPY
```

Muốn chắc chắn có bản sao riêng thì gọi `.copy()`.

### 2.4. Vài điểm khác

- `*` nhân **từng phần tử**: `[1, 2, 3] * [4, 5, 6]` cho `[4, 10, 18]`. `@` là **tích vô hướng / nhân ma trận**: cho `32`.
- Chia `/` luôn ra số thực; `//` chia lấy phần nguyên.
- **Vector hoá** (thao tác trên cả mảng) chạy trong mã C nên nhanh hơn vòng lặp Python hàng chục đến hàng trăm lần. Gặp `for i in range(len(df))` trên dữ liệu lớn là dấu hiệu nên viết lại.

<a id="pandas-loc"></a>
## 3. pandas: chọn dòng và lọc

```python
df = pd.DataFrame({"ten": ["An", "Bình", "Chi", "Dũng"], "diem": [7, 9, 6, 8]},
                  index=[10, 11, 12, 13])
df.loc[11, "ten"]          # 'Bình'   loc theo NHÃN index
df.iloc[1]["ten"]          # 'Bình'   iloc theo VỊ TRÍ (0, 1, 2…)
df.loc[10:12, "ten"]       # An, Bình, Chi   loc với nhãn: LẤY CẢ điểm cuối
df.iloc[0:2]["ten"]        # An, Bình        iloc: dừng trước điểm cuối như Python
```

**Lọc nhiều điều kiện** dùng `&`, `|`, `~` và **bắt buộc có ngoặc** quanh từng điều kiện:

```python
df[(df.diem > 6) & (df.diem < 9)]       # An, Dũng
df[df.ten.isin(["An", "Chi"])]          # lọc theo danh sách
df[df.diem > 6 & df.diem < 9]           # LỖI ValueError: & được tính trước >, <
```

Không dùng `and`/`or` với Series: Python không biết một Series "đúng" hay "sai" nên cũng báo `ValueError`.

<a id="groupby"></a>
## 4. groupby: agg, transform, size, count

```python
s = pd.DataFrame({"pb": ["A", "A", "B", "B", "B"],
                  "luong": [10, 20, 30, None, 60]})
s.groupby("pb")["luong"].mean()        # A: 15.0, B: 45.0   NaN bị bỏ qua: (30+60)/2
s.groupby("pb").size()                 # A: 2, B: 3         đếm DÒNG, kể cả NaN
s.groupby("pb")["luong"].count()       # A: 2, B: 2         đếm giá trị KHÁC NaN
s.groupby("pb")["luong"].transform("mean")
# [15, 15, 45, 45, 45]   giữ nguyên số dòng, mỗi dòng nhận giá trị của nhóm mình
```

| Phép | Số dòng kết quả | Dùng khi |
|---|---|---|
| `.agg(...)` / `.mean()` | **số nhóm** | Báo cáo tổng hợp theo nhóm |
| `.transform(...)` | **bằng số dòng gốc** | Tạo cột mới theo nhóm: tỉ trọng trong nhóm, trừ trung bình nhóm |

Ví dụ tỉ trọng mỗi đơn trong tổng của khách: `df["tien"] / df.groupby("kh")["tien"].transform("sum")`.

`value_counts()` đếm số lần mỗi giá trị, sắp giảm dần; thêm `normalize=True` để ra tỉ lệ: với cột `pb` ở trên là `B: 0.6, A: 0.4`.

<a id="nan"></a>
## 5. NaN và kiểu dữ liệu

Cùng cột `luong = [10, 20, 30, NaN, 60]`:

| Thao tác | Kết quả | Vì sao |
|---|---|---|
| `.mean()` | 30.0 | bỏ NaN: $120 / 4$ |
| `.fillna(0).mean()` | 24.0 | NaN thành 0 và **vẫn được đếm**: $120 / 5$ |
| `.isna().sum()` | 1 | đếm số ô trống |
| `.astype(int)` | **lỗi** `IntCastingNaNError` | số nguyên NumPy không chứa được NaN |
| `.astype("Int64")` | `[10, 20, 30, <NA>, 60]` | kiểu số nguyên của pandas cho phép thiếu |

Điền 0 vào dữ liệu thiếu **làm thay đổi trung bình**. Trước khi `fillna`, hãy hỏi: thiếu nghĩa là "bằng 0" thật, hay là "không biết"?

**Số lưu dưới dạng chuỗi** sắp xếp sai: `sorted(["10", "9", "100"])` cho `['10', '100', '9']` (so từng ký tự). Chuyển sang số trước: `pd.to_numeric(col)` hoặc `.astype(int)`, khi đó thứ tự là `[9, 10, 100]`. Chuỗi kiểu `"1,200"` phải bỏ dấu phẩy trước khi chuyển.

<a id="merge"></a>
## 6. merge và concat

```python
kh = pd.DataFrame({"kh": [1, 2, 2], "hang": ["Vàng", "Bạc", "Bạc"]})   # khách 2 bị TRÙNG
dh = pd.DataFrame({"kh": [1, 2, 3], "tien": [100, 200, 300]})          # tổng tiền thật: 600
m = dh.merge(kh, on="kh", how="left")
len(m), m["tien"].sum()     # (4, 800)   đơn của khách 2 bị nhân đôi!
```

> **⚠️ Bẫy số 1 của merge:** khoá ở bảng bên phải bị trùng thì mỗi dòng bên trái được ghép với **mọi** dòng khớp, nên số dòng tăng và tổng bị cộng sai. Luôn kiểm tra trước: `kh["kh"].is_unique`, hoặc dùng `validate="many_to_one"` để pandas báo lỗi ngay.

| `how` | Giữ dòng nào |
|---|---|
| `inner` | Chỉ khoá có ở **cả hai** bảng. Ví dụ trên: đơn của khách 3 (không có trong `kh`) bị **mất** |
| `left` | Mọi dòng bảng trái; không khớp thì cột bên phải là NaN |
| `outer` | Mọi dòng của cả hai bảng |

Dùng `inner` khi tính tỉ lệ có thể làm **mất mẫu số**: ví dụ tính tỉ lệ khách có đơn hàng mà lại inner join khách với đơn hàng, thì mọi khách còn lại đều có đơn và tỉ lệ thành 100%.

Hai bảng có cột trùng tên (ngoài khoá) thì pandas thêm hậu tố `_x`, `_y` (đổi bằng `suffixes=`). `pd.concat([a, b])` **xếp chồng dòng**, không ghép theo khoá.

<a id="thoi-gian"></a>
## 7. Dữ liệu thời gian

```python
log = pd.DataFrame({"uid": [1, 1, 2, 2, 1],
                    "ts": pd.to_datetime(["2026-01-01 09:00", "2026-01-01 09:05",
                                          "2026-01-01 09:01", "2026-01-01 09:20",
                                          "2026-01-01 09:03"]),
                    "v": ["a", "b", "c", "d", "e"]})

# Giữ bản ghi MỚI NHẤT của mỗi người: sắp theo thời gian rồi giữ dòng cuối
log.sort_values("ts").drop_duplicates("uid", keep="last")    # uid 1 → 'b', uid 2 → 'd'

# Đếm số sự kiện mỗi 10 phút
log.set_index("ts").resample("10min").size()                  # [4, 0, 1]
```

Chú ý: `drop_duplicates` **không tự sắp xếp**. Bỏ bước `sort_values` thì `keep="last"` giữ dòng nằm cuối trong bảng, không phải dòng mới nhất. `resample` tạo đủ mọi khung thời gian, kể cả khung không có sự kiện nào (khung 09:10–09:20 ở trên có 0).

<a id="bo-nho"></a>
## 8. Dữ liệu lớn và bộ nhớ

| Kỹ thuật | Hiệu quả (đo thật) |
|---|---|
| `float64` → `float32` | 1 triệu số: 8 MB → 4 MB (mỗi số 8 byte → 4 byte) |
| Chuỗi lặp lại → `category` | 300.000 tên tỉnh (3 giá trị khác nhau): khoảng 21,3 MB → 0,3 MB |
| Đọc từng khúc `pd.read_csv(..., chunksize=50_000)` | Chỉ giữ một khúc trong RAM; xử lý xong khúc nào ghi ra khúc đó |
| Parquet thay CSV | Lưu theo **cột**, có nén và lưu sẵn kiểu dữ liệu; đọc vài cột thì không phải quét cả file |

Ước lượng nhanh bộ nhớ của một bảng số: $\text{số dòng} \times \text{số cột} \times \text{số byte mỗi ô}$. Ví dụ 10 triệu dòng × 20 cột `float64` = $10^7 \times 20 \times 8$ byte = 1,6 GB.

<a id="sql-null"></a>
## 9. SQL: NULL, WHERE và HAVING

Các ví dụ dùng hai bảng nhỏ:

```sql
kh(id, ten, tinh):  (1,'An','HN'), (2,'Bình',NULL), (3,'Chi','HN'), (4,'Dũng','ĐN')
dh(id, kh_id, tien, ngay):
  (1,1,100,'2026-01-02'), (2,1,300,'2026-01-05'), (3,2,200,'2026-01-03'),
  (4,3,300,'2026-01-04'), (5,1,300,'2026-01-09'), (6,3,NULL,'2026-01-07')
```

**NULL nghĩa là "không biết"**, nên mọi phép so sánh với NULL đều cho kết quả *không biết*, và dòng đó bị loại khỏi `WHERE`.

| Truy vấn | Kết quả | Ghi chú |
|---|---|---|
| `SELECT COUNT(*), COUNT(tinh), COUNT(DISTINCT tinh) FROM kh` | 4, 3, 2 | `COUNT(cột)` bỏ NULL |
| `... WHERE tinh = NULL` | 0 dòng | luôn sai; phải viết `IS NULL` (cho 1 dòng) |
| `... WHERE tinh <> 'HN'` | 1 dòng (Dũng) | Bình (NULL) **không** được tính |
| `... WHERE id NOT IN (SELECT tien FROM dh)` | 0 dòng | danh sách có NULL thì `NOT IN` không bao giờ đúng. Dùng `NOT EXISTS` |
| `SELECT AVG(tien) FROM dh WHERE kh_id = 3` | 300 | `AVG`, `SUM` bỏ NULL: chỉ có một giá trị 300 |

**Thứ tự thực thi** của một câu `SELECT`: `FROM/JOIN` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`. Vì vậy:

- `WHERE` lọc **từng dòng trước khi gộp**, nên không dùng được `SUM()`, `COUNT()`.
- `HAVING` lọc **nhóm sau khi gộp**: `GROUP BY kh_id HAVING SUM(tien) > 250` giữ khách 1 (700) và khách 3 (300), loại khách 2 (200).

<a id="sql-join"></a>
## 10. SQL: JOIN

**Đếm số đơn của từng khách, kể cả khách chưa có đơn:**

```sql
SELECT k.ten, COUNT(d.id)
FROM kh k LEFT JOIN dh d ON d.kh_id = k.id
GROUP BY k.id;
-- An 3, Bình 1, Chi 2, Dũng 0
```

Hai lỗi hay gặp:

| Viết sai | Kết quả | Vì sao |
|---|---|---|
| `COUNT(*)` thay cho `COUNT(d.id)` | Dũng **1** | LEFT JOIN vẫn tạo một dòng cho Dũng (các cột của `d` là NULL); `COUNT(*)` đếm cả dòng đó |
| Thêm `WHERE d.tien >= 200` | Dũng **biến mất** | Dòng của Dũng có `d.tien` là NULL nên bị `WHERE` loại: LEFT JOIN thành INNER JOIN |

Muốn lọc đơn mà vẫn giữ mọi khách, đưa điều kiện vào `ON`:

```sql
SELECT k.ten, COUNT(d.id)
FROM kh k LEFT JOIN dh d ON d.kh_id = k.id AND d.tien >= 200
GROUP BY k.id;
-- An 2, Bình 1, Chi 1, Dũng 0
```

<a id="sql-window"></a>
## 11. SQL: hàm cửa sổ

Hàm cửa sổ tính trên một "cửa sổ" các dòng liên quan nhưng **không gộp dòng** (giống `transform` của pandas).

```sql
SELECT id, tien,
       ROW_NUMBER() OVER (ORDER BY tien DESC, id),
       RANK()       OVER (ORDER BY tien DESC),
       DENSE_RANK() OVER (ORDER BY tien DESC)
FROM dh WHERE tien IS NOT NULL;
```

| id | tien | ROW_NUMBER | RANK | DENSE_RANK |
|---|---|---|---|---|
| 2 | 300 | 1 | 1 | 1 |
| 4 | 300 | 2 | 1 | 1 |
| 5 | 300 | 3 | 1 | 1 |
| 3 | 200 | 4 | **4** | **2** |
| 1 | 100 | 5 | 5 | 3 |

- `ROW_NUMBER`: luôn 1, 2, 3… Hoà nhau thì thứ tự tuỳ phần `ORDER BY`, nên nên thêm tiêu chí phụ (ở đây là `id`).
- `RANK`: hoà thì cùng hạng, hạng sau **nhảy cóc** (1, 1, 1, 4).
- `DENSE_RANK`: hoà thì cùng hạng, **không nhảy** (1, 1, 1, 2).

**Top-1 mỗi nhóm** (đơn lớn nhất của mỗi khách): đánh số trong từng nhóm bằng `PARTITION BY`, rồi lọc ở truy vấn ngoài, vì `WHERE` chạy trước khi hàm cửa sổ được tính.

```sql
SELECT kh_id, id, tien FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY kh_id ORDER BY tien DESC, id) AS rn
  FROM dh WHERE tien IS NOT NULL
) WHERE rn = 1;
-- (1, 2, 300), (2, 3, 200), (3, 4, 300)
```

**Tổng luỹ kế:** `SUM(tien) OVER (PARTITION BY kh_id ORDER BY ngay)`. Với khách 1 cho 100, 400, 700.

<a id="tong-ket"></a>
## 12. Tổng kết

| Chủ đề | Nhớ một câu |
|---|---|
| `axis` | Trục ghi trong `axis` biến mất khỏi shape |
| Broadcasting | So từ trục cuối: bằng nhau hoặc bằng 1 |
| View/copy | Slice là view; list chỉ số và mask là copy |
| `loc`/`iloc` | `loc` theo nhãn, lấy cả điểm cuối; `iloc` theo vị trí |
| Lọc | `&`, `\|` và ngoặc cho từng điều kiện |
| groupby | `size` đếm dòng, `count` bỏ NaN; `transform` giữ số dòng |
| NaN | `fillna(0)` làm đổi trung bình; `astype(int)` lỗi khi có NaN |
| merge | Khoá trùng thì nhân dòng; `inner` có thể làm mất mẫu số |
| SQL NULL | `IS NULL`; `COUNT(col)` bỏ NULL; `NOT IN` gặp NULL thì rỗng |
| JOIN | Lọc bảng phải của LEFT JOIN thì đặt trong `ON`, không đặt trong `WHERE` |
| Cửa sổ | RANK nhảy cóc, DENSE_RANK không; top-N mỗi nhóm thì lọc ở truy vấn ngoài |
