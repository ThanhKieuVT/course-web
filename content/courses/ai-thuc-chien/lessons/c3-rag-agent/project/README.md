# Project C3 — Tự viết bộ đánh giá truy xuất cho RAG

**Mục tiêu:** cài các thành phần đo và gộp kết quả truy xuất mà đề hay hỏi tính tay: chia đoạn có chồng lấn, Reciprocal Rank Fusion, Recall@k, Precision@k, MRR và nDCG. Khi đã tự viết được, bạn sẽ tính tay nhanh và chắc hơn trong phòng thi.

**Thời lượng gợi ý:** 60 phút · **Yêu cầu:** Python 3.10+, không cần thư viện nào.

```
project/
├── starter/retrieval.py    ← BẠN LÀM Ở ĐÂY (6 TODO)
├── tests/test_retrieval.py ← 17 test, giá trị lấy từ ví dụ trong bài học
└── solution/retrieval.py   ← lời giải tham khảo
```

## Các TODO

| TODO | Hàm | Trong bài học |
|---|---|---|
| 1 | `chunk_words`: chia đoạn theo số từ, có chồng lấn | mục 3 |
| 2 | `rrf`: gộp nhiều danh sách xếp hạng | mục 4, công thức (1) |
| 3 | `recall_at_k` | mục 7.1 |
| 4 | `precision_at_k` (mẫu số luôn là $k$) | mục 7.1 |
| 5 | `mrr` | mục 7.1 |
| 6 | `ndcg_at_k` với mức liên quan nhiều bậc | mục 7.2, công thức (2) |

## Cách làm

- **Trên web:** bấm **Mở trình chạy code**, sửa code rồi bấm **▶ Chạy test**. Code tự lưu trên máy bạn.
- **Trên máy:**
  ```bash
  cd content/courses/ai-thuc-chien/lessons/c3-rag-agent/project
  python -m unittest discover -s tests -v                            # chấm bài của bạn
  RETRIEVAL_IMPL=solution python -m unittest discover -s tests -v    # kiểm tra lời giải mẫu
  ```

## Luyện tính tay

Không chạy code, hãy tính cho danh sách `B7, B2, B5, B1` với tài liệu liên quan {B1, B5}: Recall@2, Precision@3, reciprocal rank. Rồi chạy hàm của bạn để kiểm tra. (Đáp án: 0; 1/3; 1/3.)
