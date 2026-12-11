"""Test tự chấm cho project C0 (thuật toán học máy cổ điển).

Mặc định kiểm tra bản của học viên (starter/). Kiểm tra lời giải mẫu:
    CLASSIC_IMPL=solution python -m unittest discover -s tests -v

Các giá trị kỳ vọng là ví dụ trong bài học C0.
"""
import importlib.util
import math
import os
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
IMPL = os.environ.get("CLASSIC_IMPL", "starter")
_spec = importlib.util.spec_from_file_location("classic", ROOT / IMPL / "classic.py")
c = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(c)

PARENT = list("yyyyyynnnn")  # 6 có, 4 không (bài học mục 6)


class TestImpurity(unittest.TestCase):
    def test_entropy_lesson(self):
        self.assertAlmostEqual(c.entropy(PARENT), 0.971, places=3)

    def test_entropy_pure_and_half(self):
        self.assertEqual(c.entropy(["a", "a", "a"]), 0.0)
        self.assertAlmostEqual(c.entropy(["a", "b"]), 1.0)
        self.assertEqual(c.entropy([]), 0.0)

    def test_entropy_three_classes(self):
        self.assertAlmostEqual(c.entropy(["a", "b", "c", "d"]), 2.0)

    def test_gini_lesson(self):
        self.assertAlmostEqual(c.gini(PARENT), 0.48)
        self.assertAlmostEqual(c.gini(["a", "b"]), 0.5)
        self.assertEqual(c.gini(["x"]), 0.0)
        self.assertEqual(c.gini([]), 0.0)

    def test_information_gain_lesson(self):
        self.assertAlmostEqual(c.information_gain(PARENT, [list("yyyy"), list("yynnnn")]), 0.420, places=3)
        self.assertAlmostEqual(c.information_gain(PARENT, [list("yyyyyn"), list("ynnn")]), 0.256, places=3)

    def test_useless_split_zero_gain(self):
        self.assertAlmostEqual(c.information_gain(PARENT, [list("yyynn"), list("yyynn")]), 0.0)


class TestBestThreshold(unittest.TestCase):
    def test_perfect_split(self):
        self.assertEqual(c.best_threshold([1, 2, 3, 4, 5, 6], [0, 0, 0, 1, 1, 1]), (3.5, 0.0))

    def test_unsorted_input(self):
        t, g = c.best_threshold([3, 1, 2, 10, 11], ["a", "a", "b", "b", "b"])
        self.assertEqual(t, 6.5)
        self.assertAlmostEqual(g, 0.2667, places=4)

    def test_single_value_no_split(self):
        self.assertIsNone(c.best_threshold([5, 5, 5], [0, 1, 0]))

    def test_length_mismatch(self):
        with self.assertRaises(ValueError):
            c.best_threshold([1, 2], [0])


A = [(1, 1), (2, 1), (1, 2)]
B = [(4, 4), (5, 3), (3, 3.5)]
X, Y = A + B, ["A"] * 3 + ["B"] * 3


class TestKNN(unittest.TestCase):
    def test_lesson_k1_k3(self):
        self.assertEqual(c.knn_predict(X, Y, (2.5, 2.5), 1), "B")
        self.assertEqual(c.knn_predict(X, Y, (2.5, 2.5), 3), "A")

    def test_tie_goes_to_nearest(self):
        self.assertEqual(c.knn_predict([(0,), (3,)], ["x", "y"], (1,), 2), "x")

    def test_invalid_k(self):
        for k in (0, 7):
            with self.assertRaises(ValueError):
                c.knn_predict(X, Y, (0, 0), k)


DOCS = ["free offer free".split(), "free money".split(), "meeting tomorrow".split(), "project meeting offer".split()]
LABELS = ["spam", "spam", "ham", "ham"]


class TestNaiveBayes(unittest.TestCase):
    def test_lesson_example(self):
        p = c.nb_predict_proba(c.nb_fit(DOCS, LABELS), ["free", "meeting"])
        self.assertAlmostEqual(p["spam"], 4 / 7)
        self.assertAlmostEqual(p["ham"], 3 / 7)

    def test_unknown_words_ignored(self):
        p = c.nb_predict_proba(c.nb_fit(DOCS, LABELS), ["xyz"])
        self.assertAlmostEqual(p["spam"], 0.5)

    def test_prior_matters(self):
        m = c.nb_fit([["a"], ["a"], ["a"], ["b"]], ["x", "x", "x", "y"])
        self.assertAlmostEqual(sum(c.nb_predict_proba(m, ["a"]).values()), 1.0)
        self.assertGreater(c.nb_predict_proba(m, [])["x"], 0.7)

    def test_long_doc_no_underflow(self):
        p = c.nb_predict_proba(c.nb_fit(DOCS, LABELS), ["free"] * 2000)
        self.assertFalse(math.isnan(p["spam"]))
        self.assertGreater(p["spam"], 0.99)


class TestKMeans(unittest.TestCase):
    def test_lesson_two_rounds(self):
        pts = [(1,), (2,), (4,), (8,), (9,), (11,)]
        a, cen = c.kmeans_step(pts, [(2,), (4,)])
        self.assertEqual(a, [0, 0, 1, 1, 1, 1])
        self.assertEqual([round(x[0], 3) for x in cen], [1.5, 8.0])
        a, cen = c.kmeans_step(pts, cen)
        self.assertEqual(a, [0, 0, 0, 1, 1, 1])
        self.assertEqual([round(x[0], 3) for x in cen], [2.333, 9.333])

    def test_2d_and_empty_cluster_kept(self):
        a, cen = c.kmeans_step([(0, 0), (0, 2)], [(0, 1), (10, 10)])
        self.assertEqual(a, [0, 0])
        self.assertEqual(cen[0], (0.0, 1.0))
        self.assertEqual(tuple(cen[1]), (10, 10))


class TestPreprocess(unittest.TestCase):
    def test_standardize_fit_on_train(self):
        tr, te = c.standardize([2, 4, 6], [8])
        self.assertAlmostEqual(tr[1], 0.0)
        self.assertAlmostEqual(tr[2], 1.2247, places=4)
        self.assertAlmostEqual(te[0], 2.4495, places=4)

    def test_standardize_constant(self):
        self.assertEqual(c.standardize([3, 3], [5]), ([0.0, 0.0], [0.0]))

    def test_one_hot_unknown(self):
        cats, m = c.one_hot(["HN", "HCM", "HN"], ["HCM", "DN", "HN"])
        self.assertEqual(cats, ["HCM", "HN"])
        self.assertEqual(m, [[1, 0], [0, 0], [0, 1]])


if __name__ == "__main__":
    unittest.main()
