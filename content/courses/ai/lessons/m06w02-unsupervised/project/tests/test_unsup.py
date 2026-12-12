"""Test tự chấm cho Unsupervised Lab.

Mặc định kiểm tra bản của học viên (starter/). Kiểm tra lời giải mẫu:
    UNSUP_IMPL=solution python -m unittest discover -s tests -v

Giá trị kỳ vọng lấy từ ví dụ trong bài học M06W02 — Self/Unsupervised Learning.
"""
import importlib.util
import math
import os
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
IMPL = os.environ.get("UNSUP_IMPL", "starter")
_spec = importlib.util.spec_from_file_location("unsup", ROOT / IMPL / "unsup.py")
u = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(u)

POINTS = [[0, 0], [1, 0], [0, 1], [5, 5], [6, 5], [5, 6]]


class TestRotation(unittest.TestCase):
    def test_four_labels(self):
        batch = u.rotation_batch([[1, 2], [3, 4]])
        self.assertEqual([k for _, k in batch], [0, 1, 2, 3])

    def test_images(self):
        imgs = [im for im, _ in u.rotation_batch([[1, 2], [3, 4]])]
        self.assertEqual(imgs[0], [[1, 2], [3, 4]])
        self.assertEqual(imgs[1], [[2, 4], [1, 3]])
        self.assertEqual(imgs[2], [[4, 3], [2, 1]])
        self.assertEqual(imgs[3], [[3, 1], [4, 2]])


class TestInfoNCE(unittest.TestCase):
    def test_slide_example(self):
        for tau, want in [(1.0, 0.944), (0.5, 0.645), (0.1, 0.049)]:
            self.assertAlmostEqual(u.info_nce(0.8, [0.5, 0.1, -0.3], tau), want, places=3)

    def test_equal_scores_gives_log_n(self):
        self.assertAlmostEqual(u.info_nce(0.3, [0.3] * 7), math.log(8), places=9)

    def test_stable_small_tau(self):
        loss = u.info_nce(1.0, [0.9, -1.0], tau=0.001)
        self.assertTrue(math.isfinite(loss))
        self.assertAlmostEqual(loss, 0.0, places=6)

    def test_hard_negative_raises_loss(self):
        self.assertGreater(u.info_nce(0.5, [0.9]), u.info_nce(0.5, [0.1]))


class TestKMeans(unittest.TestCase):
    def test_assign(self):
        self.assertEqual(u.kmeans_assign(POINTS, [[0, 0], [1, 0]]), [0, 1, 0, 1, 1, 1])

    def test_update(self):
        c = u.kmeans_update(POINTS, [0, 1, 0, 1, 1, 1], 2, [[0, 0], [1, 0]])
        self.assertEqual(c, [[0.0, 0.5], [4.25, 4.0]])

    def test_empty_cluster_copies_largest_cluster(self):
        # Cụm 1 rỗng: lấy tâm của cụm 0 (đông nhất) rồi cộng eps
        c = u.kmeans_update(POINTS, [0] * 6, 2, [[0, 0], [9, 9]], eps=0.01)
        self.assertAlmostEqual(c[0][0], 17 / 6)
        self.assertAlmostEqual(c[1][0], 17 / 6 + 0.01)
        self.assertAlmostEqual(c[1][1], 17 / 6 + 0.01)

    def test_empty_cluster_picks_largest_donor(self):
        c = u.kmeans_update(POINTS, [0, 0, 2, 2, 2, 2], 3, [[0, 0], [9, 9], [1, 1]], eps=0.5)
        self.assertEqual(c[2], [4.0, 4.25])
        self.assertEqual(c[1], [4.5, 4.75])

    def test_objective_decreases(self):
        c0 = [[0, 0], [1, 0]]
        l0 = u.kmeans_assign(POINTS, c0)
        c1 = u.kmeans_update(POINTS, l0, 2, c0)
        l1 = u.kmeans_assign(POINTS, c1)
        self.assertEqual(u.kmeans_objective(POINTS, l0, c0), 144)
        self.assertAlmostEqual(u.kmeans_objective(POINTS, l1, c1), 11.9375)
        self.assertEqual(l1, [0, 0, 0, 1, 1, 1])

    def test_uniform_sampling(self):
        w = u.uniform_sampling_weights([0, 0, 0, 1], 3)
        self.assertAlmostEqual(sum(w[:3]), 0.5)
        self.assertAlmostEqual(w[3], 0.5)
        self.assertAlmostEqual(sum(w), 1.0)


class TestClusterAccuracy(unittest.TestCase):
    def test_permuted_labels_is_perfect(self):
        self.assertEqual(u.cluster_accuracy([0, 0, 1, 1, 2, 2], [2, 2, 0, 0, 1, 1]), 1.0)

    def test_imperfect(self):
        self.assertAlmostEqual(u.cluster_accuracy([0, 0, 0, 1, 1, 1], [1, 1, 0, 0, 0, 0]), 5 / 6)

    def test_one_cluster(self):
        self.assertAlmostEqual(u.cluster_accuracy([0, 0, 1, 1], [7, 7, 7, 7]), 0.5)


class TestIM(unittest.TestCase):
    def test_confident_and_diverse_is_best(self):
        self.assertAlmostEqual(u.im_loss([[1, 0], [0, 1]]), -math.log(2))

    def test_collapse_is_penalised(self):
        self.assertAlmostEqual(u.im_loss([[1, 0], [1, 0]]), 0.0)

    def test_uncertain_is_penalised(self):
        self.assertAlmostEqual(u.im_loss([[0.5, 0.5], [0.5, 0.5]]), 0.0)

    def test_value(self):
        self.assertAlmostEqual(u.im_loss([[0.9, 0.1], [0.2, 0.8]]), -0.2754, places=4)


if __name__ == "__main__":
    unittest.main()
