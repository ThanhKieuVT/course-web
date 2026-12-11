"""Test tự chấm cho project C1 (metrics).

Mặc định kiểm tra bản của học viên (starter/). Kiểm tra lời giải mẫu:
    METRICS_IMPL=solution python -m unittest discover -s tests -v

Mọi giá trị kỳ vọng lấy từ ví dụ tính tay trong bài học C1.
"""
import importlib.util
import os
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
IMPL = os.environ.get("METRICS_IMPL", "starter")
_spec = importlib.util.spec_from_file_location("metrics", ROOT / IMPL / "metrics.py")
m = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(m)

Y_TRUE = [1, 0, 1, 1, 0, 1, 0, 0, 1, 0]   # ví dụ mục 5.1
Y_PRED = [1, 0, 1, 0, 0, 1, 1, 0, 1, 0]
SCORES = [0.95, 0.85, 0.7, 0.55, 0.4, 0.8, 0.6, 0.35, 0.2, 0.1]   # ví dụ mục 7
LABELS = [1, 1, 1, 1, 1, 0, 0, 0, 0, 0]


def multiclass_example():
    """Bảng 3 lớp ở mục 8: hàng = nhãn thật, cột = dự đoán."""
    table = {"A": {"A": 8, "B": 1, "C": 1}, "B": {"A": 2, "B": 5, "C": 3}, "C": {"A": 0, "B": 1, "C": 19}}
    y_true, y_pred = [], []
    for t, row in table.items():
        for p, n in row.items():
            y_true += [t] * n
            y_pred += [p] * n
    return y_true, y_pred


class TestConfusion(unittest.TestCase):
    def test_counts_lesson_example(self):
        self.assertEqual(m.confusion_counts(Y_TRUE, Y_PRED), {"tp": 4, "fp": 1, "fn": 1, "tn": 4})

    def test_other_positive_label(self):
        c = m.confusion_counts(["spam", "ok", "spam"], ["spam", "spam", "ok"], positive="spam")
        self.assertEqual(c, {"tp": 1, "fp": 1, "fn": 1, "tn": 0})

    def test_length_mismatch(self):
        with self.assertRaises(ValueError):
            m.confusion_counts([1, 0, 1], [1, 0])

    def test_empty(self):
        with self.assertRaises(ValueError):
            m.confusion_counts([], [])


class TestBasicMetrics(unittest.TestCase):
    def test_lesson_example_all_point_eight(self):
        for fn in (m.accuracy, m.precision, m.recall, m.f1):
            self.assertAlmostEqual(fn(Y_TRUE, Y_PRED), 0.8, msg=fn.__name__)

    def test_accuracy_paradox(self):
        y_true = [1] * 10 + [0] * 990     # 10 gian lận / 1000 giao dịch
        y_pred = [0] * 1000               # luôn đoán "bình thường"
        self.assertAlmostEqual(m.accuracy(y_true, y_pred), 0.99)
        self.assertEqual(m.recall(y_true, y_pred), 0.0)

    def test_no_positive_prediction_gives_zero(self):
        self.assertEqual(m.precision([1, 0, 1], [0, 0, 0]), 0.0)
        self.assertEqual(m.f1([1, 0, 1], [0, 0, 0]), 0.0)

    def test_widget_numbers(self):
        y_true = [1] * 50 + [0] * 50      # TP 40, FN 10, FP 5, TN 45
        y_pred = [1] * 40 + [0] * 10 + [1] * 5 + [0] * 45
        self.assertAlmostEqual(m.precision(y_true, y_pred), 40 / 45)
        self.assertAlmostEqual(m.f1(y_true, y_pred), 80 / 95)


class TestFbeta(unittest.TestCase):
    # P = 0.8, R = 0.5: TP 4, FP 1, FN 4
    y_true = [1] * 8 + [0] * 2
    y_pred = [1] * 4 + [0] * 4 + [1, 0]

    def test_beta_values(self):
        self.assertAlmostEqual(m.fbeta(self.y_true, self.y_pred, 0.5), 0.8 * 0.5 * 1.25 / (0.25 * 0.8 + 0.5))
        self.assertAlmostEqual(m.fbeta(self.y_true, self.y_pred, 2), 0.54054054, places=6)

    def test_beta_one_is_f1(self):
        self.assertAlmostEqual(m.fbeta(self.y_true, self.y_pred, 1), m.f1(self.y_true, self.y_pred))


class TestThreshold(unittest.TestCase):
    def test_predict(self):
        self.assertEqual(m.predict(SCORES, 0.5), [1, 1, 1, 1, 0, 1, 1, 0, 0, 0])
        self.assertEqual(m.predict([0.5], 0.5), [1], "s >= t mới là positive")

    def test_table_in_lesson(self):
        for t, (p, r) in {0.3: (0.625, 1.0), 0.5: (4 / 6, 0.8), 0.65: (0.75, 0.6), 0.9: (1.0, 0.2)}.items():
            pred = m.predict(SCORES, t)
            self.assertAlmostEqual(m.precision(LABELS, pred), p, msg=f"t={t}")
            self.assertAlmostEqual(m.recall(LABELS, pred), r, msg=f"t={t}")

    def test_missing_is_expensive(self):
        self.assertEqual(m.best_threshold(LABELS, SCORES, cost_fp=1, cost_fn=10), (0.4, 2))

    def test_false_alarm_is_expensive(self):
        self.assertEqual(m.best_threshold(LABELS, SCORES, cost_fp=5, cost_fn=1), (0.85, 3))

    def test_tie_prefers_higher_threshold(self):
        self.assertEqual(m.best_threshold([1, 0], [0.9, 0.1], 1, 1), (0.9, 0))
        # t=0.9: FN 1 → chi phí 1; t=0.4: FP 1 → chi phí 1; t=0.6 và t=0.2: chi phí 2. Hoà → chọn 0.9
        self.assertEqual(m.best_threshold([1, 0, 1, 0], [0.9, 0.6, 0.4, 0.2], 1, 1), (0.9, 1))


class TestAuc(unittest.TestCase):
    def test_lesson_example(self):
        self.assertAlmostEqual(m.roc_auc(LABELS, SCORES), 0.8)

    def test_ties_count_half(self):
        self.assertAlmostEqual(m.roc_auc([1, 0], [0.5, 0.5]), 0.5)

    def test_perfect_and_reversed(self):
        self.assertEqual(m.roc_auc([1, 1, 0], [0.9, 0.8, 0.1]), 1.0)
        self.assertEqual(m.roc_auc([1, 1, 0], [0.1, 0.2, 0.9]), 0.0)

    def test_single_class_raises(self):
        with self.assertRaises(ValueError):
            m.roc_auc([1, 1], [0.3, 0.6])


class TestMulticlass(unittest.TestCase):
    def test_macro_and_weighted(self):
        y_true, y_pred = multiclass_example()
        self.assertAlmostEqual(m.macro_f1(y_true, y_pred), 0.757318741, places=6)
        self.assertAlmostEqual(m.weighted_f1(y_true, y_pred), 0.788919289, places=6)

    def test_micro_equals_accuracy_context(self):
        y_true, y_pred = multiclass_example()
        correct = sum(a == b for a, b in zip(y_true, y_pred))
        self.assertEqual(correct, 32)

    def test_class_only_in_prediction_counts(self):
        # lớp "C" chỉ xuất hiện trong dự đoán: F1 của nó là 0 và vẫn được tính vào trung bình
        self.assertAlmostEqual(m.macro_f1(["A", "B"], ["A", "C"]), (1 + 0 + 0) / 3)


class TestRegression(unittest.TestCase):
    y, yh = [3, 5, 2, 7], [2.5, 5, 4, 8]

    def test_values(self):
        self.assertAlmostEqual(m.mae(self.y, self.yh), 0.875)
        self.assertAlmostEqual(m.rmse(self.y, self.yh), 1.3125 ** 0.5)
        self.assertAlmostEqual(m.r2(self.y, self.yh), 1 - 5.25 / 14.75)

    def test_outlier_hurts_rmse_more(self):
        yh = [2.5, 5, 4, 17]
        self.assertAlmostEqual(m.mae(self.y, yh), 3.125)
        self.assertAlmostEqual(m.rmse(self.y, yh), 5.1051444, places=6)

    def test_r2_can_be_negative(self):
        self.assertLess(m.r2([1, 2, 3], [3, 2, 1]), 0)

    def test_errors(self):
        with self.assertRaises(ValueError):
            m.mae([1, 2], [1])
        with self.assertRaises(ValueError):
            m.r2([4, 4, 4], [4, 4, 5])


if __name__ == "__main__":
    unittest.main()
