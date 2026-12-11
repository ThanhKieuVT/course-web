"""Test tự chấm cho project B1 (hàm viết tay).

Mặc định kiểm tra bản của học viên (starter/). Kiểm tra lời giải mẫu:
    HANDCODE_IMPL=solution python -m unittest discover -s tests -v
"""
import copy
import importlib.util
import os
import pathlib
import types
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
IMPL = os.environ.get("HANDCODE_IMPL", "starter")
_spec = importlib.util.spec_from_file_location("handcode", ROOT / IMPL / "handcode.py")
h = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(h)


class TestTopK(unittest.TestCase):
    def test_basic(self):
        self.assertEqual(h.top_k_words("AI giúp người, người dùng AI. ai?", 2), [("ai", 3), ("người", 2)])

    def test_tie_alphabetical(self):
        self.assertEqual(h.top_k_words("b a c b a", 3), [("a", 2), ("b", 2), ("c", 1)])

    def test_k_larger_than_vocab(self):
        self.assertEqual(h.top_k_words("x y", 10), [("x", 1), ("y", 1)])

    def test_edge(self):
        self.assertEqual(h.top_k_words("", 3), [])
        self.assertEqual(h.top_k_words("a a", 0), [])


class TestDedupe(unittest.TestCase):
    RECS = [
        {"id": "u2", "ts": 5, "v": "cũ"},
        {"id": "u1", "ts": 3, "v": "A"},
        {"id": "u2", "ts": 9, "v": "mới"},
        {"id": "u1", "ts": 1, "v": "B"},
    ]

    def test_keep_latest_sorted_by_key(self):
        out = h.dedupe_latest(self.RECS)
        self.assertEqual([(r["id"], r["v"]) for r in out], [("u1", "A"), ("u2", "mới")])

    def test_tie_keeps_later(self):
        recs = [{"id": 1, "ts": 4, "v": "đầu"}, {"id": 1, "ts": 4, "v": "sau"}]
        self.assertEqual(h.dedupe_latest(recs)[0]["v"], "sau")

    def test_custom_fields_and_no_mutation(self):
        recs = [{"sku": "b", "t": 1}, {"sku": "a", "t": 2}, {"sku": "b", "t": 7}]
        before = copy.deepcopy(recs)
        out = h.dedupe_latest(recs, key="sku", ts="t")
        self.assertEqual(out, [{"sku": "a", "t": 2}, {"sku": "b", "t": 7}])
        self.assertEqual(recs, before)

    def test_empty(self):
        self.assertEqual(h.dedupe_latest([]), [])


class TestMovingAverage(unittest.TestCase):
    def test_basic(self):
        self.assertEqual(h.moving_average([1, 2, 3, 4, 5], 3), [2.0, 3.0, 4.0])

    def test_window_one_and_full(self):
        self.assertEqual(h.moving_average([4, 6], 1), [4.0, 6.0])
        self.assertEqual(h.moving_average([4, 6], 2), [5.0])

    def test_invalid(self):
        for w in (0, -1, 3):
            with self.assertRaises(ValueError):
                h.moving_average([1, 2], w)

    def test_linear_time(self):
        xs = list(range(200_000))
        out = h.moving_average(xs, 1000)
        self.assertEqual(len(out), 199_001)
        self.assertAlmostEqual(out[0], 499.5)
        self.assertAlmostEqual(out[-1], 199_499.5)


class TestMergeIntervals(unittest.TestCase):
    def test_basic(self):
        self.assertEqual(h.merge_intervals([[8, 10], [1, 3], [2, 6], [15, 18]]), [[1, 6], [8, 10], [15, 18]])

    def test_touching_and_nested(self):
        self.assertEqual(h.merge_intervals([[1, 4], [4, 5]]), [[1, 5]])
        self.assertEqual(h.merge_intervals([[1, 10], [2, 3]]), [[1, 10]])

    def test_edge(self):
        self.assertEqual(h.merge_intervals([]), [])
        self.assertEqual(h.merge_intervals([[5, 5]]), [[5, 5]])


class TestChunked(unittest.TestCase):
    def test_basic(self):
        self.assertEqual(list(h.chunked(range(7), 3)), [[0, 1, 2], [3, 4, 5], [6]])

    def test_exact_and_empty(self):
        self.assertEqual(list(h.chunked("abcd", 2)), [["a", "b"], ["c", "d"]])
        self.assertEqual(list(h.chunked([], 4)), [])

    def test_is_lazy_generator(self):
        g = h.chunked(iter(range(10**12)), 2)      # dãy khổng lồ: phải lấy dần, không gom hết
        self.assertIsInstance(g, types.GeneratorType)
        self.assertEqual(next(g), [0, 1])

    def test_invalid(self):
        with self.assertRaises(ValueError):
            list(h.chunked([1], 0))


class TestRetry(unittest.TestCase):
    def flaky(self, fails, exc=None):
        state = {"calls": 0}
        exc = exc or h.TransientError("503")

        def fn():
            state["calls"] += 1
            if state["calls"] <= fails:
                raise exc
            return "ok"
        return fn, state

    def test_success_after_retries_with_backoff(self):
        waits = []
        fn, st = self.flaky(2)
        self.assertEqual(h.retry(fn, attempts=4, base_delay=0.5, sleep=waits.append), "ok")
        self.assertEqual(st["calls"], 3)
        self.assertEqual(waits, [0.5, 1.0])

    def test_gives_up(self):
        waits = []
        fn, st = self.flaky(10)
        with self.assertRaises(h.TransientError):
            h.retry(fn, attempts=3, base_delay=1, sleep=waits.append)
        self.assertEqual(st["calls"], 3)
        self.assertEqual(waits, [1, 2])     # không chờ sau lần thử cuối

    def test_no_retry_on_other_errors(self):
        waits = []
        fn, st = self.flaky(1, exc=ValueError("400: sai tham số"))
        with self.assertRaises(ValueError):
            h.retry(fn, attempts=5, sleep=waits.append)
        self.assertEqual((st["calls"], waits), (1, []))

    def test_first_try_ok(self):
        waits = []
        self.assertEqual(h.retry(lambda: 42, sleep=waits.append), 42)
        self.assertEqual(waits, [])


if __name__ == "__main__":
    unittest.main()
