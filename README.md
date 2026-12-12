# Bài học tương tác

Web tĩnh chia theo **khoá** (hiện có: **Khoá AI** — AIO 2026). Mỗi bài trong khoá gồm:

- **📘 Bài học:** nội dung Markdown có công thức (KaTeX) và **sân chơi optimizer** chạy ngay trên trình duyệt.
- **📝 Quiz chi tiết:** trắc nghiệm một đáp án, nhiều đáp án và câu tính toán.
  - Mỗi phương án có giải thích riêng.
  - Trả lời sai thì chỉ giải thích lựa chọn sai, chưa lộ đáp án, để người học thử lại.
  - Mỗi câu có link "Ôn lại" về đúng mục trong bài.
  - Tiến độ lưu trong trình duyệt (localStorage); khi bật đăng nhập thì lưu vào tài khoản.
- **🛠️ Project thực hành:** code khung, test tự chấm, script thí nghiệm, thang chấm và lời giải tham khảo.
- **🕸️ Liên kết kiến thức (semantic):** đồ thị khái niệm riêng của từng khoá.
  - Mỗi khái niệm biết nó thuộc bài nào và cần khái niệm nào trước.
  - Từ đó web tự suy ra: bài này cần biết gì trước, bài nào sau dùng lại kiến thức này, và câu quiz nào kiểm tra khái niệm nào.
- **🔐 Đăng nhập và phân quyền (tuỳ chọn, dùng Supabase):**
  - đăng ký / đăng nhập; lưu tiến độ và điểm vào tài khoản;
  - ba vai trò Học viên / Giáo viên / Quản trị, chuyển qua lại ở menu tên;
  - Quản trị gán vai trò; Giáo viên xem bảng điểm lớp.
  - Cách bật: [docs/HUONG-DAN-DANG-NHAP.md](docs/HUONG-DAN-DANG-NHAP.md). Chưa bật thì web chạy như trước.

## Chạy trên máy

```bash
cd course-web
python3 -m http.server 8000
# mở http://localhost:8000/site/
```

> **⚠️ Lưu ý:** Không mở thẳng file `site/index.html` bằng `file://`, vì trình duyệt sẽ chặn việc tải nội dung. Trang cần mạng để tải `marked` và `KaTeX` từ CDN jsDelivr.

## Cấu trúc

```
content/
├── catalog.json                    # danh sách khoá: id, title, subtitle, path
└── courses/<course-id>/            # ví dụ courses/ai/
    ├── course.json                 # danh sách module / bài của khoá (id phải trùng id trong catalog)
    ├── concepts.json               # đồ thị khái niệm (semantic) của khoá
    └── lessons/<lesson-id>/
        ├── lesson.md               # nội dung; <a id="..."></a> trước tiêu đề = anchor cho khái niệm
        ├── quiz.json               # câu hỏi + giải thích
        └── project/                # README (đề + thang chấm), starter/, tests/, experiments.py, solution/
site/                               # giao diện (HTML/CSS/JS thuần, không cần build)
├── index.html                      # danh sách khoá
├── course.html?c=<course-id>       # module và bài của một khoá
├── lesson.html?c=<course-id>&id=<lesson-id>
├── graph.html?c=<course-id>        # bản đồ kiến thức của khoá
├── login.html, account.html        # đăng nhập / đăng ký; tiến độ của tôi
├── manage.html                     # trang quản trị: số liệu lớp, cần chú ý, câu quiz khó (Giáo viên/Quản trị)
├── dashboard.html, admin.html      # bảng điểm lớp (Giáo viên); phân quyền (Quản trị)
├── exams.html, exam.html?a=<id>    # danh sách bài kiểm tra; làm bài / xem kết quả
├── exam-admin.html                 # soạn bài kiểm tra, xem kết quả (Giáo viên)
├── js/config.js                    # URL + khoá publishable của Supabase (để trống = tắt đăng nhập)
├── js/examui.js                    # hiển thị câu hỏi, đồng hồ, CSV cho bài kiểm tra
├── js/widgets.js                   # hình tương tác trong bài (confusion matrix, tỉ lệ nền, kéo ngưỡng + ROC)
└── js/codelab.js, js/pyworker.js   # trình chạy Python (Pyodide) trong tab Project
supabase/schema.sql                 # bảng, luật RLS, hàm gán vai trò, bài kiểm tra — dán vào SQL Editor
supabase/tests/run_local.sh         # chạy test_policies.sql + test_exams.sql trên Postgres cục bộ
tests/e2e/                          # run.mjs, manage.mjs: giao diện với Supabase giả; codelab.mjs: trình chạy code
scripts/validate_content.py     # kiểm tra nội dung trước khi commit
```

Mỗi khoá có `concepts.json` riêng, nhưng **bản đồ kiến thức nối mọi bài của mọi khoá** (`site/graph.html`, xem theo bài học hoặc theo khái niệm). Trong `requires`, ghi `id` cho khái niệm cùng khoá, ghi `khoá:id` (ví dụ `eda:mean`) cho khái niệm của khoá khác. Tab "Liên kết kiến thức" của mỗi bài cũng tính trên toàn bộ web: bài nào cần học trước, bài nào học sau.

Tiến độ quiz lưu theo khoá `<course-id>/<lesson-id>`, nên hai khoá có bài trùng id cũng không đè nhau.

## Thêm một khoá mới (ví dụ eDA)

1. Tạo `content/courses/eda/course.json` với `"id": "eda"` và `"modules": []`.
2. Tạo `content/courses/eda/concepts.json` với `{"concepts": []}`.
3. Thêm khoá vào `content/catalog.json`:
   `{"id": "eda", "title": "Khoá eDA", "subtitle": "...", "path": "courses/eda"}`.

Trang chủ sẽ tự hiện khoá mới.

## Thêm một bài mới vào khoá

1. Tạo `content/courses/<course-id>/lessons/<id>/` gồm `lesson.md`, `quiz.json` và `project/`. Có thể chép từ `courses/ai/lessons/m06w02-optimizers`.
2. Thêm bài vào `course.json` của khoá. `path` của bài tính từ thư mục khoá, ví dụ `lessons/<id>`.
3. Trong `concepts.json` của khoá:
   - thêm các khái niệm của bài (`lesson`, `anchor`, `requires`);
   - nếu bài mới dạy một khái niệm đang là "kiến thức nền", ví dụ `backprop`, gán `lesson` của khái niệm đó sang bài mới.

   Liên kết giữa các bài sẽ tự cập nhật.
4. Kiểm tra trước khi commit:
   ```bash
   python3 scripts/validate_content.py
   ```
   Sau đó mở `http://localhost:8000/site/selftest.html`. Trang này tự trả lời đúng và sai mọi câu quiz của mọi khoá để kiểm tra cách chấm.

### Hình minh hoạ và tài liệu của bài

- Đặt ảnh trong `lessons/<id>/img/` và chèn vào `lesson.md` bằng HTML, đường dẫn tính từ thư mục bài:
  ```html
  <figure class="fig"><img src="img/slide-17.webp" alt="..." loading="lazy"><figcaption><b>Ý chính.</b> Nhìn vào đâu, thấy gì.<span class="src">Slide 17</span></figcaption></figure>
  ```
  Bọc nhiều hình trong `<div class="figrow">…</div>` để xếp cạnh nhau. Người học bấm vào hình để xem lớn. Luôn ghi nguồn (số slide, số hình trong bài đọc).
- Link tài liệu (summary, slide, reading…) khai báo trong `course.json` của khoá, ở mục `resources` của bài. Mục nào có `url` sẽ hiện thành nút dưới tiêu đề bài:
  ```json
  "resources": [{ "type": "summary", "label": "Summary bài", "url": "https://..." }]
  ```
  `type` là `summary`, `slide`, `reading`, `video` hoặc `code`. Mục chưa có link thì để `"url": null`.

- Hình tương tác: chèn `<div class="widget" data-widget="confusion"></div>` vào `lesson.md`. Có sẵn `confusion`, `baserate`, `threshold` (xem `site/js/widgets.js`).

`validate_content.py` báo lỗi nếu ảnh trong `lesson.md` không tồn tại hoặc `requires` trỏ tới khái niệm không có.

### Định dạng câu hỏi (`quiz.json`)

```json
{ "id": "q01", "type": "single | multi | numeric", "level": "dễ | trung bình | khó",
  "concept": "<id trong concepts.json của khoá>", "prompt": "Markdown + $toán$",
  "options": [{ "text": "...", "correct": true, "why": "giải thích phương án" }],
  "answer": 3.25, "tolerance": 0.001, "hint": "...", "explanation": "lời giải đầy đủ" }
```

`options` dùng cho câu `single`/`multi`; `answer`/`tolerance` dùng cho câu `numeric`.

## Project của bài M06W02 (Khoá AI)

```bash
cd content/courses/ai/lessons/m06w02-optimizers/project
python3 -m unittest discover -s tests -v                       # chấm bài của học viên (starter/)
OPT_IMPL=solution python3 -m unittest discover -s tests -v     # kiểm tra lời giải mẫu
OPT_IMPL=solution python3 experiments.py                       # sinh outputs/*.png, results.csv
```

Bài Self/Unsupervised Learning (`m06w02-unsupervised`) có project Python thuần, 19 test, không cần gói ngoài:

```bash
cd content/courses/ai/lessons/m06w02-unsupervised/project
python3 -m unittest discover -s tests -v                       # chấm starter/
UNSUP_IMPL=solution python3 -m unittest discover -s tests -v   # kiểm tra lời giải mẫu
```

### Chạy code ngay trên web (`codelab`)

Bài có mục `codelab` trong `course.json` sẽ có trình chạy Python ở tab Project:

```json
"codelab": { "edit": "starter/optimizers.py", "support": ["tests/test_optimizers.py"],
             "packages": ["numpy"], "tests": "tests", "module": "optimizers",
             "snippet": "import numpy as np\nopt = load_student()\n..." }
```

- `edit`: file học viên sửa. `support`: file chỉ đọc, chép kèm. Đường dẫn tính từ `project/`.
- `packages`: gói Pyodide cần nạp. `tests`: thư mục chạy `unittest discover`.
- `module`: tên module mà `load_student()` nạp. `snippet`: code mẫu cho ô thử nhanh.
- Nút tải file ở tab Project mặc định là `edit` + `support`. Muốn liệt kê khác thì thêm `"downloads": [...]` vào bài (đường dẫn tính từ `project/`).

Code của học viên chỉ lưu trong localStorage của trình duyệt. Kết quả test không được ghi điểm.

## Project của khoá AI Thực Chiến

Mỗi project có `starter/` (code khung có TODO), `solution/` (lời giải mẫu) và `tests/`. Mặc định test chấm `starter/`; đặt biến môi trường để chấm lời giải mẫu.

| Bài | Thư mục `project/` | Biến môi trường | Số test | Cần gói |
|---|---|---|---|---|
| C0 | `lessons/c0-classic-ml/project` | `CLASSIC_IMPL=solution` | 22 | không |
| C1b | `lessons/c1b-deep-learning/project` | `DLCALC_IMPL=solution` | 16 | không |
| B1 | `lessons/b1-python/project` | `HANDCODE_IMPL=solution` | 23 | không |
| B2 | `lessons/b2-data/project` | `DATA_IMPL=solution` | 14 | pandas (đã thử 2.2 và 3.0) |
| C1 | `lessons/c1-ml-metrics/project` | `METRICS_IMPL=solution` | 26 | không |
| C3 | `lessons/c3-rag-agent/project` | `RETRIEVAL_IMPL=solution` | 17 | không |

```bash
cd content/courses/ai-thuc-chien/lessons/c1-ml-metrics/project
python3 -m unittest discover -s tests -v                          # chấm starter/ (chưa làm: 1/26)
METRICS_IMPL=solution python3 -m unittest discover -s tests -v    # lời giải mẫu: 26/26
```

`node tests/e2e/codelab.mjs` chạy cả 6 project này trong trình duyệt (Pyodide; B2 dùng pandas và sqlite3).

## Đề thi thử cho chế độ kiểm tra

`content/courses/ai-thuc-chien/exams/de-thi-thu-01.json` (40 câu, 69 điểm, bài T1) và `de-thi-thu-02.json` (30 câu, 53 điểm, bài T2, trọng tâm ML và deep learning), đúng định dạng nhập của trang `exam-admin.html` (`{title, questions}`, mỗi câu có `points`, loại `single` / `multi` / `numeric`). Giáo viên bấm **📂 Chọn file đề (.json)** khi tạo bài kiểm tra. Mỗi file được sinh cùng `quiz.json` của bài tương ứng nên hai bản luôn khớp nhau.

## Nguồn nội dung

Khoá **AI Thực Chiến** là tài liệu ôn tập tự soạn, tổng hợp từ tài liệu ôn riêng và các sổ tay ôn thi do cộng đồng chia sẻ. Đây **không phải** tài liệu chính thức của kỳ thi. Câu hỏi được viết mới, không chép từ ngân hàng đề; mọi con số trong bài và quiz đã được tính lại bằng code.

Phần pháp luật (bài D2) theo **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15** (hiệu lực 01/01/2026, thay cho Nghị định 13/2023) và **Luật Trí tuệ nhân tạo số 134/2025/QH15** (hiệu lực 01/03/2026). Khi có văn bản hướng dẫn mới cần rà lại bài D2 và các câu liên quan trong T1.

Bài M06W02 được biên soạn lại từ tài liệu AIO2026:

- **[Reading] Optimizers** của Nguyễn Thọ Anh Khoa và Nguyễn Phúc Thịnh.
- **[Slide] Optimization Algorithms in Deep Learning** của Quang-Vinh Dinh.

Hình minh hoạ trong bài là ảnh trích từ slide và bài đọc, mỗi hình ghi rõ số slide hoặc số hình gốc. Các con số trong ví dụ và quiz đã được tính lại bằng code (xem `project/tests`). Thí nghiệm trong project dùng **dữ liệu tổng hợp**, chỉ để minh họa hành vi của optimizer, không phải benchmark.
