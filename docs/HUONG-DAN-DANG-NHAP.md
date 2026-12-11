# Hướng dẫn bật đăng nhập, phân quyền và lưu điểm

Web là trang tĩnh trên GitHub Pages, nên phần tài khoản dùng **Supabase**. Supabase là dịch vụ có gói miễn phí, cung cấp đăng nhập bằng email và cơ sở dữ liệu Postgres.

Khi chưa điền thông tin Supabase, web vẫn chạy như cũ: không có nút Đăng nhập, và tiến độ chỉ lưu trên trình duyệt. Bật xong thì có:

- **Đăng ký / đăng nhập / quên mật khẩu** (`site/login.html`).
- **Lưu tiến độ và điểm quiz vào tài khoản.** Học trên máy khác, đăng nhập lại vẫn thấy.
- **Ba vai trò:**
  - **Học viên:** mặc định cho mọi người mới đăng ký.
  - **Giáo viên:** xem bảng điểm cả lớp.
  - **Quản trị:** gán và thu hồi vai trò.
- **Chuyển vai trò qua lại** ở menu tên người dùng (góc phải trên cùng), nếu người đó có nhiều hơn một vai trò.
- **Trang Quản trị** (`site/admin.html`): gán vai trò, có nhật ký ai gán gì cho ai.

Tổng thời gian làm: khoảng 15 phút.

---

## Bước 1. Tạo project Supabase

1. Vào <https://supabase.com>, bấm **Start your project**, đăng nhập bằng GitHub.
2. Bấm **New project**:
   - **Name:** ví dụ `course-web`.
   - **Database Password:** bấm Generate, rồi lưu vào trình quản lý mật khẩu. Web không cần mật khẩu này, nhưng nên giữ.
   - **Region:** chọn gần Việt Nam, ví dụ *Southeast Asia (Singapore)*.
   - **Plan:** Free.
3. Đợi khoảng 1–2 phút cho project khởi tạo xong.

> Gói Free sẽ **tạm dừng project nếu không có ai dùng trong khoảng một tuần**. Khi đó chị vào trang Supabase bấm *Restore* là chạy lại, dữ liệu vẫn còn.

## Bước 2. Tạo bảng và luật phân quyền

1. Trong project, mở **SQL Editor** (biểu tượng `>_` ở thanh bên trái), rồi bấm **New query**.
2. Mở file [`supabase/schema.sql`](../supabase/schema.sql) trong repo, copy **toàn bộ** nội dung, dán vào ô soạn thảo.
3. Bấm **Run**. Kết quả đúng là dòng *Success. No rows returned*.

File này chạy lại nhiều lần cũng không sao, vì nó không xoá dữ liệu cũ. Sau này nếu em cập nhật `schema.sql`, chị chỉ cần dán và Run lại.

File này tạo:

| Bảng | Lưu gì |
|---|---|
| `profiles` | tên hiển thị, email, vai trò đang dùng |
| `user_roles` | các vai trò mỗi người được cấp |
| `quiz_results` | từng câu quiz: đúng/sai, số lần làm, lần đầu làm đúng |
| `lesson_visits` | số lần mở bài, lần mở gần nhất |
| `role_audit` | nhật ký gán / thu hồi vai trò |

Quyền được khoá ngay trong cơ sở dữ liệu (Row Level Security):

- Học viên chỉ đọc được dữ liệu của chính mình.
- Giáo viên và Quản trị đọc được dữ liệu cả lớp.
- Chỉ Quản trị gán được vai trò.
- Không ai tự gán vai trò cho mình được, kể cả khi sửa code trên trình duyệt.

## Bước 3. Khai báo địa chỉ web cho phần đăng nhập

Vào **Authentication → URL Configuration**:

- **Site URL:** `https://thanhkieuvt.github.io/course-web/site/`
- **Redirect URLs:** bấm *Add URL*, thêm 2 dòng:
  - `https://thanhkieuvt.github.io/course-web/site/**`
  - `http://localhost:8000/site/**` (để thử trên máy)

Bấm **Save**. Thiếu bước này thì link trong email xác nhận và email quên mật khẩu sẽ không quay về đúng trang web.

### Xác nhận email: bật hay tắt?

Vào **Authentication → Sign In / Providers → Email**, mục **Confirm email**:

- **Bật** (mặc định, nên dùng): người đăng ký phải bấm link trong email rồi mới đăng nhập được. Cách này chặn được việc đăng ký bằng email của người khác.
- **Tắt**: đăng ký xong vào học ngay.

> Dịch vụ gửi email có sẵn của Supabase **chỉ gửi được vài email mỗi giờ**, và chỉ để thử nghiệm. Nếu cả lớp đăng ký cùng lúc, nhiều người sẽ không nhận được email xác nhận. Có hai cách:
> - tạm **tắt Confirm email** trong buổi đầu lớp đăng ký;
> - hoặc cấu hình SMTP riêng (**Authentication → Emails → SMTP Settings**), ví dụ Gmail SMTP hoặc Resend.

## Bước 4. Dán khoá kết nối vào web

1. Vào **Project Settings** (bánh răng), lấy hai giá trị:
   - **Project URL**, dạng `https://abcdxyz.supabase.co`. Nằm ở mục **Data API**, hoặc bấm nút **Connect** trên cùng.
   - Khoá công khai, ở mục **API Keys**. Chọn một trong hai:
     - **Publishable key**, bắt đầu bằng `sb_publishable_...`;
     - hoặc khoá **anon public** (tab *Legacy API keys*, chuỗi dài bắt đầu bằng `eyJ...`).
2. Mở file [`site/js/config.js`](../site/js/config.js) và điền:

   ```js
   export const SUPABASE_URL = "https://abcdxyz.supabase.co";
   export const SUPABASE_ANON_KEY = "sb_publishable_xxxxxxxx";
   ```

3. Commit và push. Khoảng 1 phút sau, GitHub Pages cập nhật và góc phải trên cùng sẽ có nút **Đăng nhập**.

> ⚠️ **Tuyệt đối không dán khoá `service_role` hay `secret`** (`sb_secret_...`). Khoá đó bỏ qua mọi luật phân quyền, và ai xem mã nguồn web cũng đọc được.
>
> Khoá *publishable/anon* thì công khai được: nó chỉ cho làm đúng những gì luật trong `schema.sql` cho phép.

Nếu chị không muốn tự sửa code: gửi em **Project URL** và **Publishable key** là đủ. Hai giá trị này không phải bí mật. Đừng gửi khoá secret.

## Bước 5. Tạo tài khoản Quản trị đầu tiên

Ai đăng ký cũng chỉ là Học viên, nên Quản trị đầu tiên phải tạo bằng SQL. Chỉ cần làm một lần.

1. Lên web, bấm **Đăng nhập → Đăng ký**, tạo tài khoản bằng email của chị (xác nhận email nếu đang bật).
2. Vào Supabase **SQL Editor → New query**, dán đoạn sau, sửa email thành email của chị, rồi bấm **Run**:

   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'admin' from auth.users where email = 'email-cua-chi@gmail.com'
   on conflict do nothing;
   ```

3. Tải lại trang web. Trong menu tên của chị giờ có ô chọn vai trò **Học viên / Quản trị**.

Từ đây trở đi, việc gán vai trò làm hết trên web, không cần vào Supabase nữa.

## Bước 6. Dùng hằng ngày

### Chuyển vai trò

Bấm vào **tên mình** ở góc phải trên cùng, chọn vai trò trong ô **Vai trò**. Menu sẽ đổi theo vai trò:

| Vai trò đang dùng | Menu có |
|---|---|
| Học viên | 📈 Tiến độ của tôi |
| Giáo viên | 📊 Bảng điểm lớp, 📈 Tiến độ của tôi |
| Quản trị | 📊 Bảng điểm lớp, 🛡️ Phân quyền, 📈 Tiến độ của tôi |

"Vai trò đang dùng" giúp chị xem web đúng như học viên thấy. Quyền thật vẫn do các vai trò đã được cấp quyết định.

### Trang quản trị (Giáo viên / Quản trị)

Menu tên → **🛠️ Trang quản trị**. Chọn xem 7 ngày, 30 ngày hoặc tất cả:

- **4 ô số:** số học viên (và số người mới), số người có học, tỉ lệ câu quiz làm đúng, số bài kiểm tra đang mở.
- **Số người học mỗi ngày:** rê chuột vào cột để xem số người và số câu quiz. Web chỉ lưu lần học gần nhất của mỗi bài, nên số ở các ngày cũ có thể thấp hơn thực tế.
- **Cần chú ý:** người chưa học 7 ngày, người đăng ký mà chưa học bài nào, bài kiểm tra đang mở chưa ai nộp, bài sắp đóng, bài còn là bản nháp.
- **Câu quiz khó nhất:** 5 câu có tỉ lệ đúng thấp nhất; bấm để mở tab Quiz của bài.
- **Mới đăng ký:** 5 người mới nhất. Quản trị có nút **Gán vai trò** dẫn thẳng tới người đó trong trang Phân quyền.

Giáo viên thấy cùng trang, trừ phần phân quyền và nhật ký vai trò.

### Gán vai trò cho người khác (Quản trị)

1. Chuyển sang vai trò **Quản trị**, mở **🛡️ Phân quyền**.
2. Tìm người theo tên hoặc email (người đó phải **đăng ký trước**).
3. Tích hoặc bỏ tích ô **Học viên / Giáo viên / Quản trị**. Thay đổi lưu ngay và được ghi vào nhật ký bên dưới.

Để tránh mất quyền quản lý, web có các chặn sau:

- Không thu hồi được **Quản trị cuối cùng**.
- Không bỏ được vai trò duy nhất của một người.
- Tự bỏ quyền Quản trị của mình thì web hỏi lại trước khi làm.

### Xem điểm (Giáo viên / Quản trị)

**📊 Bảng điểm lớp** có:

- bảng học viên × bài: số câu đúng / tổng số câu và lần học gần nhất;
- bấm vào một ô để xem từng câu;
- ô tìm kiếm;
- nút **Tải CSV**, mở bằng Excel hoặc Google Sheets được.

### Học viên

- Làm quiz như bình thường. Mỗi câu trả lời được gửi lên tài khoản ngay. Trong menu tên có trạng thái *☁️ Đã lưu*.
  - Nếu mất mạng, web ghi tạm trên máy và gửi lại ở lần mở trang sau.
- **📈 Tiến độ của tôi**: điểm từng bài, số lần học, đổi tên hiển thị.
  - Nếu trước khi đăng ký đã làm quiz, ở đây có nút **Đưa vào tài khoản** để chuyển tiến độ trên máy này vào tài khoản.

## Bài kiểm tra (chấm trên máy chủ)

Khác với quiz luyện tập, **đề và đáp án bài kiểm tra chỉ nằm trong cơ sở dữ liệu Supabase**, không có trong repo GitHub hay trong trang web. Học viên chỉ nhận được đề (không kèm đáp án). Máy chủ chấm điểm khi nộp bài, nên sửa code trên trình duyệt cũng không tự cho mình "đúng" được.

> Cần chạy lại `supabase/schema.sql` một lần (dán vào SQL Editor → Run) để có các bảng bài kiểm tra. Dữ liệu cũ vẫn giữ nguyên.

### Giáo viên / Quản trị: soạn bài

1. Chuyển sang vai trò **Giáo viên** hoặc **Quản trị**, vào menu tên → **🧪 Soạn bài kiểm tra** → **➕ Bài kiểm tra mới**.
2. Điền thông tin:
   - **Tên**, **bài học** liên quan (không bắt buộc), **mô tả**;
   - **Mở lúc / Đóng lúc**: để trống = không giới hạn. Hết giờ đóng, bài đang làm dở được tự nộp và chấm;
   - **Thời gian làm (phút)**: tính từ lúc học viên bấm Bắt đầu. Hết giờ thì tự nộp;
   - **Số lần được làm** (1–20);
   - **Xem đáp án**: sau khi nộp / sau khi bài kiểm tra đóng / không cho xem;
   - **Mở cho học viên**: bỏ tích thì là bản nháp, học viên không thấy.
3. **Câu hỏi** dán dạng JSON, cùng định dạng với `quiz.json` của bài học, thêm `points` (điểm của câu, mặc định 1). Bấm **⬇️ Tải file mẫu** để có file mẫu, sửa rồi **📂 Chọn file đề** để nạp lại. Ô xem trước bên dưới hiện đề kèm đáp án để chị soát.
   ```json
   { "questions": [
     { "id": "c1", "type": "single", "points": 1, "prompt": "Đề, viết Markdown và $công thức$",
       "options": [{ "text": "A", "correct": true, "why": "vì sao" }, { "text": "B", "correct": false }],
       "explanation": "lời giải" },
     { "id": "c3", "type": "numeric", "points": 1, "prompt": "Tính $w_4$.",
       "answer": 28.672, "tolerance": 0.001 }
   ] }
   ```
4. Bấm **💾 Lưu**.

Lưu ý:

- Khi đã có học viên làm, **câu hỏi bị khoá** để mọi người được chấm trên cùng một đề. Vẫn sửa được tên, giờ, số lần làm và chế độ xem đáp án. Muốn đổi câu thì tạo bài mới.
- Câu `multi` chỉ được điểm khi chọn **đúng và đủ** các phương án đúng. Câu `numeric` đúng khi lệch không quá `tolerance`.
- Thứ tự phương án được xáo khác nhau cho mỗi bài làm.

**📊 Kết quả** của một bài kiểm tra có: bảng học viên × câu, tỉ lệ đúng từng câu, điểm trung bình, ô tìm kiếm, **Xem bài** của từng người và **Tải CSV**.

### Học viên: làm bài

- Menu tên → **📝 Bài kiểm tra** → **Bắt đầu làm bài**.
- Mỗi câu trả lời được lưu lên máy chủ ngay. Lỡ đóng trang thì mở lại và bấm **▶ Tiếp tục làm bài**, bài vẫn còn.
- Thanh trên cùng có đồng hồ đếm ngược và số câu đã làm. Hết giờ thì bài tự nộp.
- Sau khi nộp, xem được điểm. Xem đáp án hay không là tuỳ chế độ giáo viên chọn.

## Chạy code project ngay trên web

Ở tab **Project** của bài M06W02 có khung **🐍 Làm project ngay trên web**, bấm **Mở trình chạy code**:

- Học viên sửa file `starter/optimizers.py` ngay trên trang, bấm **▶ Chạy test** (hoặc Ctrl/⌘ + Enter) để chạy bộ test của project. Kết quả hiện "Đạt hết: n/m" và lý do từng test sai.
- Mục **🧪 Thử nhanh một đoạn code** để chạy vài dòng Python tuỳ ý; `opt = load_student()` lấy code đang sửa.
- Code được tự lưu **trên máy đang dùng** (theo từng tài khoản), không gửi lên máy chủ. Có nút **⬇️ Tải file** và **↺ Về code gốc**.

Cách hoạt động: Python (Pyodide, có numpy) chạy ngay trong trình duyệt, trong một luồng riêng. Không có máy chủ chạy code nên không tốn tiền và không ai chạy được gì trên máy chủ của chị.

- Lần đầu mở cần mạng và tải khoảng 10–15 MB, mất vài giây. Các lần sau nhanh hơn.
- Một lần chạy quá 30 giây (ví dụ vòng lặp vô tận) thì bị dừng.
- Kết quả này chỉ để học viên tự kiểm tra, **không được ghi điểm**. Muốn chấm thì dùng bài kiểm tra.

Muốn bật cho một bài khác, thêm mục `codelab` vào bài đó trong `course.json` (xem README).

## Bảo mật đã có

- **Quyền kiểm tra trong cơ sở dữ liệu (RLS):** sửa code trên trình duyệt cũng không tự nâng quyền hay xem điểm người khác được.
- **Chống spam ghi dữ liệu:**
  - mỗi người tối đa 300 lần ghi điểm và 60 lần ghi lượt học mỗi phút;
  - tối đa 5000 câu và 1000 bài lưu cho một tài khoản;
  - mã khoá / bài / câu chỉ nhận chữ, số và `- _ .`;
  - tên hiển thị tối đa 60 ký tự.
- **Thư viện đăng nhập để ngay trong repo** (`site/vendor/`), không tải từ CDN, kèm mã băm. Các thư viện còn tải từ CDN (marked, KaTeX) cũng có mã băm (SRI). File bị sửa thì trình duyệt từ chối chạy.
- **File CSV bảng điểm:** ô bắt đầu bằng `= + - @` được thêm dấu `'`, để Excel không chạy nó như công thức.
- **Trang đăng nhập:** bấm nút khi trang chưa tải xong cũng không làm mật khẩu hiện lên thanh địa chỉ.

Nếu chị đã chạy `schema.sql` trước khi có các mục trên, hãy dán và **Run lại một lần**. Dữ liệu cũ vẫn giữ nguyên.

## Điều cần biết

- **Điểm quiz luyện tập chỉ để theo dõi.** Đáp án quiz nằm trong file công khai và được chấm ngay trên trình duyệt, nên người rành kỹ thuật có thể tự ghi "đúng". Điểm cần tin được thì dùng **Bài kiểm tra** (ở trên).
- **Dữ liệu nằm ở đâu:** trong project Supabase của chị. Xem và xuất được ở **Table Editor**.
  - Xoá một người: **Authentication → Users → Delete user**. Toàn bộ điểm của họ bị xoá theo.
- **Đổi tên miền web:** sửa lại Site URL và Redirect URLs ở Bước 3.
- **Tắt đăng nhập:** để trống hai dòng trong `config.js`. Web quay về lưu tiến độ trên máy.

## Gặp lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Không thấy nút Đăng nhập | `config.js` chưa có URL/khoá, hoặc GitHub Pages chưa cập nhật (đợi 1–2 phút, tải lại bằng Ctrl+Shift+R). |
| "Email chưa được xác nhận" | Chưa bấm link xác nhận trong email (xem cả thư mục Spam). |
| "Sai email hoặc mật khẩu" | Gõ lại, hoặc dùng tab **Quên mật khẩu**. |
| Không nhận được email | Vượt giới hạn gửi email của Supabase. Đợi một giờ, tắt Confirm email, hoặc cấu hình SMTP (Bước 3). |
| Bấm link trong email ra trang lỗi / localhost | Thiếu Redirect URLs ở Bước 3. |
| Trạng thái "⚠️ Chưa lưu được" | Chưa chạy `schema.sql` (Bước 2), hoặc project Supabase đang tạm dừng (vào Supabase bấm Restore). |
| Trang Phân quyền báo "chỉ dành cho Quản trị" | Chưa chạy SQL ở Bước 5, hoặc chưa **chuyển sang vai trò Quản trị** trong menu tên. |

## Kiểm thử (cho người sửa code)

```bash
# Luật phân quyền trong cơ sở dữ liệu: cần Postgres cài trên máy (brew install postgresql@16)
bash supabase/tests/run_local.sh

# Giao diện đăng ký / quiz / phân quyền / bài kiểm tra, chạy với Supabase GIẢ, không cần mạng
node tests/e2e/run.mjs

# Trình chạy code (cần mạng để tải Pyodide)
node tests/e2e/codelab.mjs
# Chi tiết: tests/e2e/README.md
```
