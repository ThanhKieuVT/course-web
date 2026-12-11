// Kết nối Supabase cho đăng nhập, phân quyền và lưu tiến độ.
// Lấy hai giá trị trong Supabase → Project Settings → API (xem docs/HUONG-DAN-DANG-NHAP.md).
// Để trống thì web vẫn chạy bình thường, chỉ không có đăng nhập (tiến độ lưu trên máy).
//
// Khoá "anon"/"publishable" được phép công khai: mọi quyền đều do Row Level Security
// trong supabase/schema.sql kiểm soát. TUYỆT ĐỐI KHÔNG dán khoá "service_role"/"secret" vào đây.
export const SUPABASE_URL = "https://mfovmedyutgysjmzqine.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_AxE5ByqxEIxOjcO25IoNQQ_MD22ehVS";
