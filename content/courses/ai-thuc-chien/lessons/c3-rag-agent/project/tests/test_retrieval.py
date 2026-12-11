"""Test tự chấm cho project C3 (chia đoạn, RRF, chỉ số truy xuất).

Mặc định kiểm tra bản của học viên (starter/). Kiểm tra lời giải mẫu:
    RETRIEVAL_IMPL=solution python -m unittest discover -s tests -v

Các giá trị kỳ vọng là ví dụ trong bài học C3 (mục 3, 4, 7).
"""
import importlib.util
import os
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
IMPL = os.environ.get("RETRIEVAL_IMPL", "starter")
_spec = importlib.util.spec_from_file_location("retrieval", ROOT / IMPL / "retrieval.py")
r = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(r)

RET = ["D4", "D2", "D9", "D1", "D5"]
REL = {"D1", "D2", "D8"}


class TestChunk(unittest.TestCase):
    def test_lesson_example(self):
        self.assertEqual(r.chunk_words("a b c d e f g h i j", 4, 1), ["a b c d", "d e f g", "g h i j"])

    def test_no_trailing_overlap_only_chunk(self):
        self.assertEqual(r.chunk_words("a b c d e f", 4, 2), ["a b c d", "c d e f"])

    def test_short_and_empty(self):
        self.assertEqual(r.chunk_words("  xin   chào ", 5, 1), ["xin chào"])
        self.assertEqual(r.chunk_words("", 3, 1), [])

    def test_no_overlap(self):
        self.assertEqual(r.chunk_words("a b c d e", 2, 0), ["a b", "c d", "e"])

    def test_invalid(self):
        for size, ov in ((0, 0), (3, 3), (3, -1)):
            with self.assertRaises(ValueError):
                r.chunk_words("a b c", size, ov)


class TestRRF(unittest.TestCase):
    def test_lesson_example(self):
        out = r.rrf([["D3", "D1", "D7", "D2"], ["D1", "D9", "D3", "D4"]])
        self.assertEqual([d for d, _ in out], ["D1", "D3", "D9", "D7", "D2", "D4"])
        self.assertAlmostEqual(out[0][1], 1 / 62 + 1 / 61)
        self.assertAlmostEqual(out[1][1], 1 / 61 + 1 / 63)

    def test_custom_k(self):
        out = dict(r.rrf([["A", "B"], ["B"]], k=1))
        self.assertAlmostEqual(out["A"], 1 / 2)
        self.assertAlmostEqual(out["B"], 1 / 3 + 1 / 2)

    def test_empty(self):
        self.assertEqual(r.rrf([]), [])


class TestRecallPrecision(unittest.TestCase):
    def test_recall(self):
        self.assertAlmostEqual(r.recall_at_k(RET, REL, 3), 1 / 3)
        self.assertAlmostEqual(r.recall_at_k(RET, REL, 5), 2 / 3)
        self.assertAlmostEqual(r.recall_at_k(RET, REL, 50), 2 / 3)

    def test_precision(self):
        self.assertAlmostEqual(r.precision_at_k(RET, REL, 3), 1 / 3)
        self.assertAlmostEqual(r.precision_at_k(RET, REL, 5), 0.4)
        self.assertAlmostEqual(r.precision_at_k(["D1"], REL, 4), 0.25)   # mẫu số luôn là k

    def test_invalid(self):
        with self.assertRaises(ValueError):
            r.recall_at_k(RET, set(), 3)
        with self.assertRaises(ValueError):
            r.precision_at_k(RET, REL, 0)


class TestMRR(unittest.TestCase):
    def test_lesson_example(self):
        self.assertAlmostEqual(r.mrr([(RET, REL), (["A", "B"], {"A"}), (["X", "Y", "Z"], {"Q"})]), 0.5)

    def test_first_relevant_only(self):
        self.assertAlmostEqual(r.mrr([(["N", "A", "B"], {"A", "B"})]), 0.5)

    def test_empty(self):
        with self.assertRaises(ValueError):
            r.mrr([])


class TestNDCG(unittest.TestCase):
    G = {"D1": 3, "D2": 2, "D3": 1}

    def test_lesson_example(self):
        self.assertAlmostEqual(r.ndcg_at_k(["D3", "D1", "D9"], self.G, 3), 0.6074915, places=6)

    def test_ideal_is_one(self):
        self.assertAlmostEqual(r.ndcg_at_k(["D1", "D2", "D3"], self.G, 3), 1.0)

    def test_no_relevant(self):
        self.assertEqual(r.ndcg_at_k(["A"], {}, 3), 0.0)
        self.assertEqual(r.ndcg_at_k(["X", "Y"], self.G, 2), 0.0)


if __name__ == "__main__":
    unittest.main()
