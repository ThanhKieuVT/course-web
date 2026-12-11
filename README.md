# Bài học tương tác

Web tĩnh chia theo **khoá** (hiện có: **Khoá AI** — AIO 2026). Mỗi bài trong khoá gồm:

- **📘 Bài học:** nội dung Markdown có công thức (KaTeX) và **sân chơi optimizer** chạy ngay trên trình duyệt.
- **📝 Quiz chi tiết:** trắc nghiệm một đáp án, nhiều đáp án và câu tính toán.
  - Mỗi phương án có giải thích riêng.
  - Trả lời sai thì chỉ giải thích lựa chọn sai, chưa lộ đáp án, để người học thử lại.
  - Mỗi câu có link "Ôn lại" về đúng mục trong bài.
  - Tiến độ lưu trong trình duyệt (localStorage).
- **🛠️ Project thực hành:** code khung, test tự chấm, script thí nghiệm, thang chấm và lời giải tham khảo.
- **🕸️ Liên kết kiến thức (semantic):** đồ thị khái niệm riêng của từng khoá.
  - Mỗi khái niệm biết nó thuộc bài nào và cần khái niệm nào trước.
  - Từ đó web tự suy ra: bài này cần biết gì trước, bài nào sau dùng lại kiến thức này, và câu quiz nào kiểm tra khái niệm nào.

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
└── graph.html?c=<course-id>        # bản đồ kiến thức của khoá
scripts/validate_content.py     # kiểm tra nội dung trước khi commit
```

Mỗi khoá có đồ thị khái niệm riêng. Liên kết chỉ nối các bài trong cùng một khoá. Tiến độ quiz lưu theo khoá `<course-id>/<lesson-id>`, nên hai khoá có bài trùng id cũng không đè nhau.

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

## Nguồn nội dung

Bài M06W02 được biên soạn lại từ tài liệu AIO2026:

- **[Reading] Optimizers** của Nguyễn Thọ Anh Khoa và Nguyễn Phúc Thịnh.
- **[Slide] Optimization Algorithms in Deep Learning** của Quang-Vinh Dinh.

Các con số trong ví dụ và quiz đã được tính lại bằng code (xem `project/tests`). Thí nghiệm trong project dùng **dữ liệu tổng hợp**, chỉ để minh họa hành vi của optimizer, không phải benchmark.
