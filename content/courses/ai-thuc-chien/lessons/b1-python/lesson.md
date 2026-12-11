<a id="boi-canh"></a>
## 1. Bài này ôn gì

Phần **B (Lập trình & dữ liệu)** thường có ba dạng câu:

- **Đoán output:** cho một đoạn Python ngắn, hỏi đoạn đó in ra gì. Đoạn code hay chứa một cái bẫy (slicing, list lồng nhau, giá trị mặc định, lambda trong vòng lặp…).
- **Độ phức tạp và hệ thống:** đoạn code này chạy $O(?)$; gửi lại request ba lần thì sao; cache hết hạn cùng lúc thì chuyện gì xảy ra.
- **Viết code tay:** viết một hàm ngắn có đầu vào, đầu ra rõ ràng, xử lý trường hợp biên.

Bài này đi qua các điểm Python hay bị hỏi nhất. Bài **B2** sẽ nói về NumPy, pandas và SQL. Tab **Project** có 6 hàm "viết tay" để luyện, chấm tự động ngay trên web.

> **🧭 Cách học:** Với mỗi đoạn code trong bài, **che phần kết quả và tự đoán trước**, rồi mới đọc. Mọi kết quả in ra trong bài đều đã được chạy thật bằng Python 3.

<a id="slicing"></a>
## 2. Chỉ số và slicing

Cú pháp `a[start:stop:step]`: lấy từ `start` (có), dừng **trước** `stop` (không lấy), mỗi lần nhảy `step`. Chỉ số âm đếm từ cuối: `a[-1]` là phần tử cuối.

```python
a = [10, 20, 30, 40, 50, 60]
a[1:5:2]    # [20, 40]       vị trí 1, 3 (dừng trước 5)
a[::-2]     # [60, 40, 20]   bước âm: đi ngược từ cuối
a[-2:]      # [50, 60]       hai phần tử cuối
a[4:1:-1]   # [50, 40, 30]   bước âm thì start phải lớn hơn stop
a[10:]      # []             slicing vượt biên KHÔNG báo lỗi
a[:-1]      # [10, 20, 30, 40, 50]   bỏ phần tử cuối
```

Ba điều cần nhớ:

1. Slicing **không bao giờ** báo `IndexError`, còn `a[10]` thì có.
2. Độ dài của `a[i:j]` (bước 1, $0 \le i \le j \le n$) là $j - i$.
3. Slicing tạo **list mới** (bản sao nông), nên `a[:]` là một cách sao chép list.

<a id="tham-chieu"></a>
## 3. Biến là "nhãn dán", không phải "cái hộp"

Trong Python, phép gán `b = a` **không sao chép** dữ liệu: nó dán thêm nhãn `b` lên cùng một đối tượng. Với kiểu **mutable** (list, dict, set, đối tượng tự định nghĩa), sửa qua nhãn này thì nhãn kia thấy ngay.

```python
a = [10, 20, 30, 40, 50, 60]
b = a
b.append(70)
print(a)    # [10, 20, 30, 40, 50, 60, 70]
```

### 3.1. Bốn cái bẫy kinh điển

**Bẫy 1: nhân list lồng nhau.** `[[0]*3]*2` tạo **hai tham chiếu tới cùng một list con**.

```python
g = [[0] * 3] * 2
g[0][0] = 9
print(g)    # [[9, 0, 0], [9, 0, 0]]   cả hai hàng cùng đổi!

g = [[0] * 3 for _ in range(2)]   # đúng: mỗi hàng là một list riêng
g[0][0] = 9
print(g)    # [[9, 0, 0], [0, 0, 0]]
```

**Bẫy 2: giá trị mặc định là list hoặc dict.** Giá trị mặc định được tạo **một lần** lúc định nghĩa hàm, rồi dùng chung cho mọi lần gọi.

```python
def add(x, ds=[]):
    ds.append(x)
    return ds

print(add(1), add(2))   # [1, 2] [1, 2]
```

Cả hai lần gọi trả về **cùng một list**, nên khi `print` chạy thì list đó đã là `[1, 2]`. Cách sửa: dùng `ds=None`, rồi trong thân hàm viết `if ds is None: ds = []`.

**Bẫy 3: sao chép nông và sao chép sâu.**

```python
import copy
x = [[1, 2], [3]]
s = x.copy()            # nông: list ngoài mới, list con dùng chung
d = copy.deepcopy(x)    # sâu: sao chép mọi tầng
s[0].append(99)         # sửa list con dùng chung
s.append([7])           # chỉ sửa list ngoài của s
print(x)    # [[1, 2, 99], [3]]
print(d)    # [[1, 2], [3]]
```

**Bẫy 4: `==` và `is`.** `==` so sánh **giá trị**, còn `is` so sánh có phải **cùng một đối tượng** không. `[1, 2] == [1, 2]` là `True`, nhưng `[1, 2] is [1, 2]` là `False`. Chỉ dùng `is` để so với `None`.

> **💡 Tuple bất biến, nhưng thứ nằm trong nó thì chưa chắc.** `t = (1, [2]); t[1].append(3)` vẫn chạy và `t` thành `(1, [2, 3])`. Tuple chỉ cấm *thay* phần tử, không cấm *sửa bên trong* một phần tử mutable.

<a id="dict-chuoi"></a>
## 4. Dict, chuỗi, comprehension, f-string

### 4.1. Đếm bằng dict

```python
d = {}
for w in "a b a c a b".split():
    d[w] = d.get(w, 0) + 1      # get trả 0 nếu khoá chưa có, không báo KeyError
print(d)    # {'a': 3, 'b': 2, 'c': 1}
```

Cách tương đương: `collections.Counter("a b a c a b".split())`, rồi lấy top bằng `.most_common(k)`. Từ Python 3.7, dict **giữ thứ tự chèn**.

### 4.2. Chuỗi

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `"  Xin, chào ,AI ".strip().split(",")` | `['Xin', ' chào ', 'AI']` | `strip` chỉ cắt hai đầu cả chuỗi, không cắt từng phần |
| `[p.strip() for p in " a, b ,c".split(",")]` | `['a', 'b', 'c']` | cắt từng phần sau khi tách |
| `", ".join(["a", "b"])` | `'a, b'` | `join` là phương thức của **chuỗi nối**, không phải của list |
| `f"{0.12345:.1%}"` | `'12.3%'` | nhân 100 và thêm dấu % |
| `f"{1234567.891:,.2f}"` | `'1,234,567.89'` | phân cách hàng nghìn, 2 chữ số thập phân |
| `f"{7:03d}"` | `'007'` | đệm số 0 cho đủ 3 chữ số |

Chuỗi là **bất biến**: `s.upper()` trả về chuỗi mới, `s` không đổi.

### 4.3. Comprehension

```python
[x for x in range(10) if x % 3 == 0]     # [0, 3, 6, 9]
{k: v for k, v in d.items() if v > 1}    # {'a': 3, 'b': 2}
list(zip("ab", [1, 2, 3]))               # [('a', 1), ('b', 2)]   zip dừng ở dãy ngắn nhất
list(enumerate("xy", start=1))           # [(1, 'x'), (2, 'y')]
```

### 4.4. Vài kết quả hay bị hỏi

| Biểu thức | Kết quả | Vì sao |
|---|---|---|
| `7 // 2`, `-7 // 2` | `3`, `-4` | `//` làm tròn **xuống** (về $-\infty$), không phải về 0 |
| `7 % 3`, `-7 % 3` | `1`, `2` | phần dư cùng dấu với số chia |
| `round(2.5)`, `round(3.5)` | `2`, `4` | làm tròn về số **chẵn** gần nhất (banker's rounding) |
| `0.1 + 0.2 == 0.3` | `False` | số thực dấu phẩy động có sai số; so sánh bằng `abs(a - b) < 1e-9` hoặc `math.isclose` |
| `bool([])`, `bool("0")` | `False`, `True` | rỗng là False; chuỗi `"0"` không rỗng nên là True |
| `None or "mặc định"` | `'mặc định'` | `or` trả về vế đầu tiên có giá trị "thật" |

<a id="sap-xep"></a>
## 5. Sắp xếp

`sorted(ds, key=..., reverse=...)` trả về **list mới**. `ds.sort()` sắp xếp **tại chỗ** và trả về `None`, nên `ds = ds.sort()` làm mất dữ liệu.

```python
names = ["bob", "Alice", "carol", "Dan"]
sorted(names)                  # ['Alice', 'Dan', 'bob', 'carol']   chữ HOA đứng trước chữ thường
sorted(names, key=str.lower)   # ['Alice', 'bob', 'carol', 'Dan']
sorted(names, key=len)         # ['bob', 'Dan', 'Alice', 'carol']   bằng độ dài thì giữ thứ tự cũ
```

**Sắp xếp ổn định (stable).** Python giữ nguyên thứ tự ban đầu của các phần tử có cùng khoá, kể cả khi `reverse=True`:

```python
sorted(["kiwi", "fig", "apple", "pear"], key=len, reverse=True)
# ['apple', 'kiwi', 'pear', 'fig']    kiwi vẫn đứng trước pear như ban đầu
```

**Sắp xếp nhiều tiêu chí:** dùng tuple làm khoá. Muốn một tiêu chí giảm dần, đổi dấu nó (với số).

```python
sc = [("An", 8), ("Bình", 9), ("Chi", 8), ("Dũng", 9)]
sorted(sc, key=lambda p: (-p[1], p[0]))   # điểm giảm dần, hoà thì theo tên
# [('Bình', 9), ('Dũng', 9), ('An', 8), ('Chi', 8)]
```

<a id="nang-cao"></a>
## 6. Generator, closure, finally, thuộc tính lớp

**Generator chỉ đi được một lần.**

```python
gen = (i * i for i in range(4))
print(sum(gen), sum(gen))    # 14 0     lần hai generator đã cạn
```

Generator tính từng phần tử khi cần, nên đọc file lớn theo từng dòng (`for line in f:`) hoặc dùng `yield` chỉ tốn bộ nhớ cho một phần tử mỗi lúc. Muốn dùng lại kết quả thì chuyển thành list trước.

**Lambda trong vòng lặp: bắt biến muộn (late binding).**

```python
fs = [lambda: i for i in range(3)]
print([f() for f in fs])      # [2, 2, 2]   cả ba cùng đọc i SAU khi vòng lặp xong

fs = [lambda i=i: i for i in range(3)]
print([f() for f in fs])      # [0, 1, 2]   giá trị mặc định "chụp" i tại thời điểm tạo
```

**`finally` luôn chạy**, kể cả khi khối `try` đã `return`:

```python
def f():
    try:
        return "try"
    finally:
        print("finally chạy")

print(f())     # in "finally chạy" trước, rồi mới in "try"
```

Vì vậy `finally` (hoặc `with`) là nơi đóng file, trả kết nối, nhả khoá.

**Thuộc tính lớp mutable bị dùng chung giữa các đối tượng:**

```python
class Cart:
    items = []                 # thuộc tính của LỚP, mọi Cart dùng chung
    def add(self, x):
        self.items.append(x)

c1, c2 = Cart(), Cart()
c1.add("táo")
print(c2.items)    # ['táo']
```

Cách sửa: khởi tạo trong `__init__` (`self.items = []`). Với `@dataclass`, dùng `field(default_factory=list)`. Đây cũng chính là lý do dataclass báo lỗi nếu viết `items: list = []`.

<a id="regex"></a>
## 7. Regex cơ bản

| Ký hiệu | Nghĩa |
|---|---|
| `\d`, `\w`, `\s` | chữ số; chữ, số hoặc `_`; khoảng trắng |
| `.` | **một ký tự bất kỳ** (trừ xuống dòng). Muốn khớp dấu chấm thật thì viết `\.` |
| `*`, `+`, `?`, `{m,n}` | 0+ lần, 1+ lần, 0–1 lần, từ m đến n lần |
| `*?`, `+?` | phiên bản **không tham lam** (khớp ngắn nhất có thể) |
| `^`, `$` | đầu, cuối chuỗi |
| `( )` | nhóm. Khi có nhóm, `findall` trả về **nội dung nhóm**, không phải cả chuỗi khớp |

```python
import re
re.findall(r"\d+", "Đơn 12 giá 350k, mã 7")          # ['12', '350', '7']
re.findall(r"(\w+)@(\w+)\.com", "a@x.com, b@y.com")  # [('a', 'x'), ('b', 'y')]
re.search(r"<.+>", "<b>đậm</b>").group()             # '<b>đậm</b>'   tham lam
re.search(r"<.+?>", "<b>đậm</b>").group()            # '<b>'          không tham lam
re.match(r"\d", "a1")                                # None   match chỉ thử ở ĐẦU chuỗi
re.search(r"\d", "a1").group()                       # '1'    search tìm ở mọi vị trí
re.findall(r"a.c", "abc a.c")                        # ['abc', 'a.c']
re.findall(r"a\.c", "abc a.c")                       # ['a.c']
```

<a id="do-phuc-tap"></a>
## 8. Độ phức tạp thuật toán

Big-O mô tả số phép tính tăng thế nào khi đầu vào $n$ tăng, bỏ qua hằng số.

| Thao tác | Độ phức tạp |
|---|---|
| `x in list`, tìm max của list | $O(n)$ |
| `x in set`, `d[k]` với dict | $O(1)$ trung bình |
| `list.append`, `list.pop()` (cuối) | $O(1)$ |
| `list.insert(0, x)`, `list.pop(0)` | $O(n)$, vì phải dời mọi phần tử. Dùng `collections.deque` để có $O(1)$ |
| `sorted` | $O(n \log n)$ |
| Tìm nhị phân trên mảng đã sắp | $O(\log n)$ |
| `heapq.heappush` / `heappop` | $O(\log n)$. Lấy top-k của $n$ phần tử: $O(n \log k)$ |

**Cách đếm nhanh:**

- **Vòng lặp lồng** `for i in range(n): for j in range(i):` chạy $0 + 1 + \dots + (n-1) = \dfrac{n(n-1)}{2}$ lần, tức $O(n^2)$. Với $n = 10$ là 45 lần.
- **Mỗi bước chia đôi** (`while i < n: i *= 2`) chạy khoảng $\log_2 n$ lần. Với $n = 1024$ là 10 lần.

**Bẫy hay gặp:** kiểm tra `if x in ds` bên trong vòng lặp, với `ds` là list, biến một thuật toán tưởng là $O(n)$ thành $O(n^2)$. Đổi `ds` sang `set` một lần ở đầu thì về lại $O(n)$.

> **🧮 Ước lượng thời gian.** Một thuật toán $O(n^2)$ chạy 4 giây với $n = 10\,000$. Khi $n$ tăng gấp 10, thời gian tăng khoảng $10^2 = 100$ lần, tức khoảng 400 giây. Thuật toán $O(n \log n)$ thì tăng chỉ hơn 10 lần một chút.

<a id="dong-thoi"></a>
## 9. Đồng thời: thread, process, asyncio

CPython có **GIL** (Global Interpreter Lock): trong một tiến trình, tại mỗi thời điểm chỉ một thread chạy bytecode Python.

| Loại việc | Ví dụ | Nên dùng |
|---|---|---|
| **Chờ I/O** | Gọi API LLM, tải file, truy vấn DB | `asyncio` hoặc `ThreadPoolExecutor`. Khi chờ mạng, GIL được nhả nên nhiều request chờ song song được |
| **Tính toán nặng** bằng Python thuần | Vòng lặp xử lý số liệu | `multiprocessing` / `ProcessPoolExecutor` (mỗi tiến trình có GIL riêng), hoặc vector hoá bằng NumPy |
| Tính toán trong thư viện C | NumPy, PyTorch | Thư viện tự nhả GIL và dùng nhiều lõi |

> **💡 Ví dụ:** gọi 100 request API, mỗi request chờ 1 giây. Chạy tuần tự mất khoảng 100 giây. Chạy đồng thời 10 request một lúc mất khoảng 10 giây. Chạy đồng thời cả 100 thì có thể chạm **rate limit** của nhà cung cấp, nên thực tế luôn giới hạn số request đồng thời (semaphore).

<a id="he-thong"></a>
## 10. Tư duy hệ thống: retry, idempotency, cache, hàng đợi

Đề hay hỏi những tình huống thực tế khi code gọi dịch vụ khác qua mạng.

**Retry đúng cách.** Lỗi tạm thời (timeout, HTTP 429, 503) thì nên thử lại, nhưng:

- **Exponential backoff:** chờ $b, 2b, 4b, \dots$ (ví dụ 1 s, 2 s, 4 s) chứ không thử lại liên tục.
- **Jitter:** cộng thêm một khoảng chờ ngẫu nhiên nhỏ, để hàng nghìn client không cùng thử lại vào đúng một thời điểm.
- **Giới hạn số lần thử**, và **không retry lỗi do chính mình** như HTTP 400 (sai tham số) hay 401 (sai khoá): thử lại bao nhiêu lần cũng vẫn sai.

**Idempotency.** Một thao tác là *idempotent* nếu làm một lần hay nhiều lần đều cho cùng kết quả. Ví dụ "đặt trạng thái = đã thanh toán" là idempotent, còn "trừ 100.000đ" thì không.

> **⚠️ Tình huống:** client gửi lệnh trừ tiền, bị timeout nên retry 3 lần, và khách bị trừ tiền 3 lần. Cách sửa: client tạo một **idempotency key** (mã duy nhất cho mỗi giao dịch) và gửi kèm mọi lần thử. Server lưu các key đã xử lý; gặp lại key cũ thì trả lại kết quả cũ, không trừ lần nữa.

**Cache.**

- **Cache stampede:** một khoá cache "nóng" hết hạn, 3.000 request cùng lúc thấy cache trống và cùng gọi vào DB hoặc LLM. Cách chống: chỉ cho một request tính lại (khoá hoặc *single-flight*), các request khác chờ hoặc dùng tạm giá trị cũ; đặt thời hạn (TTL) lệch nhau ngẫu nhiên.
- **Khoá cache phải chứa đủ những gì ảnh hưởng tới kết quả.** Ví dụ cache câu trả lời của chatbot mà khoá chỉ có câu hỏi, không có phiên bản tài liệu hay ngôn ngữ, thì khi chính sách đổi, cache vẫn trả câu trả lời cũ.
- **Cache invalidation:** khi dữ liệu gốc đổi thì phải xoá hoặc cập nhật cache; nếu không thì phải chấp nhận dữ liệu cũ trong khoảng TTL.

**Hàng đợi và rate limit.** Việc chậm (tạo báo cáo, gọi LLM hàng loạt) đưa vào **hàng đợi** để worker xử lý dần, còn người dùng nhận ngay mã công việc. Rate limit (ví dụ *token bucket*: mỗi giây được nạp $r$ "vé", tối đa $b$ vé tích luỹ) bảo vệ dịch vụ khỏi bị một client làm quá tải.

<a id="code-tay"></a>
## 11. Viết code tay và kiểm thử

Khi đề yêu cầu "viết hàm…", người chấm thường nhìn bốn thứ: **đúng**, **xử lý trường hợp biên**, **độ phức tạp hợp lý**, **code dễ đọc**.

**Quy trình 4 bước:**

1. **Hỏi lại đầu vào:** rỗng thì sao? Có trùng không? Có số âm, `None`, chữ hoa thường không? Hoà thì xếp thế nào?
2. **Viết ví dụ nhỏ bằng tay** và kết quả mong đợi, *trước khi* viết code.
3. **Viết code đơn giản nhất đúng trước**, rồi mới tối ưu nếu cần.
4. **Chạy thử trong đầu** với ví dụ ở bước 2 và với trường hợp biên.

**Các mẫu hay gặp:**

| Bài toán | Mẫu |
|---|---|
| Đếm tần suất, top-k | `dict.get` hoặc `Counter`, rồi `sorted(key=(-count, tên))` |
| Gộp nhóm | `dict` với khoá là nhóm, giá trị là list |
| Bỏ trùng giữ bản ghi mới nhất | duyệt một lần, giữ `best[key]` có thời điểm lớn nhất |
| Trung bình trượt, tổng đoạn con | **cửa sổ trượt**: cộng phần tử mới, trừ phần tử rơi ra, $O(n)$ thay vì $O(nk)$ |
| Gộp khoảng thời gian chồng nhau | sắp xếp theo điểm đầu, rồi duyệt một lần |
| Tìm cặp có tổng bằng $T$ | dùng `set` các số đã gặp, $O(n)$ |

**Kiểm thử.** Một bộ test tốt có: trường hợp bình thường, **biên** (rỗng, một phần tử, giá trị bằng đúng ngưỡng), **dữ liệu lỗi** (phải báo lỗi rõ ràng). **Test chập chờn** (lúc đạt lúc không) thường do phụ thuộc thời gian thật, mạng, thứ tự chạy hoặc số ngẫu nhiên không cố định seed. Cách sửa là cố định seed và truyền đồng hồ hoặc hàm `sleep` vào như một tham số để test thay được (xem hàm `retry` ở tab Project).

**Code review.** Phân biệt góp ý **chặn** (sai logic, lỗ hổng bảo mật, thiếu test cho phần quan trọng) với góp ý **nhỏ** (đặt tên, định dạng, thường ghi tiền tố "Nit:"). Một thay đổi quá lớn nên được tách thành nhiều phần nhỏ để review kỹ được.

<a id="tong-ket"></a>
## 12. Tổng kết: 12 bẫy cần nhớ

1. Slicing dừng **trước** `stop` và không báo lỗi khi vượt biên.
2. `b = a` không sao chép; `[[0]*3]*2` dùng chung list con.
3. Giá trị mặc định là list/dict được tạo một lần; dùng `None`.
4. `.copy()` là sao chép nông; list con vẫn dùng chung.
5. `is` chỉ để so với `None`.
6. `list.sort()` trả về `None`.
7. Sắp xếp ổn định; chữ HOA đứng trước chữ thường.
8. Generator chỉ dùng được một lần.
9. Lambda trong vòng lặp đọc biến *sau* vòng lặp; dùng `lambda i=i:`.
10. `finally` luôn chạy, kể cả sau `return`.
11. `x in list` là $O(n)$; trong vòng lặp thì đổi sang `set`.
12. Retry phải đi kèm backoff, giới hạn số lần, và idempotency key cho thao tác có tác dụng phụ.
