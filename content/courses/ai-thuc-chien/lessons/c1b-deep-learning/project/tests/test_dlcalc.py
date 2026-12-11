"""Test tự chấm cho project C1b (phép tính deep learning).

Mặc định kiểm tra bản của học viên (starter/). Kiểm tra lời giải mẫu:
    DLCALC_IMPL=solution python -m unittest discover -s tests -v

Các giá trị kỳ vọng là ví dụ trong bài học C1b.
"""
import importlib.util
import os
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
IMPL = os.environ.get("DLCALC_IMPL", "starter")
_spec = importlib.util.spec_from_file_location("dlcalc", ROOT / IMPL / "dlcalc.py")
d = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(d)


class TestConv(unittest.TestCase):
    def test_output_size_lesson_table(self):
        self.assertEqual(d.conv_output_size(32, 3), 30)
        self.assertEqual(d.conv_output_size(56, 3, 1, 1), 56)
        self.assertEqual(d.conv_output_size(224, 7, 2, 3), 112)
        self.assertEqual(d.conv_output_size(227, 11, 4, 0), 55)

    def test_pooling_and_floor(self):
        self.assertEqual(d.conv_output_size(112, 2, 2), 56)
        self.assertEqual(d.conv_output_size(7, 2, 2), 3)

    def test_invalid(self):
        for args in ((3, 5, 1, 0), (32, 3, 0, 0), (32, 3, 1, -1)):
            with self.assertRaises(ValueError):
                d.conv_output_size(*args)

    def test_conv_params(self):
        self.assertEqual(d.conv_params(3, 64, 128), 73856)
        self.assertEqual(d.conv_params(1, 256, 64), 16448)
        self.assertEqual(d.conv_params(3, 256, 256, bias=False) * 2, 1179648)

    def test_bottleneck_vs_basic(self):
        b = d.conv_params(1, 256, 64, False) + d.conv_params(3, 64, 64, False) + d.conv_params(1, 64, 256, False)
        self.assertEqual(b, 69632)

    def test_depthwise_separable(self):
        self.assertEqual(d.depthwise_separable_params(3, 128, 128), 17536)
        self.assertAlmostEqual(d.conv_params(3, 128, 128, False) / d.depthwise_separable_params(3, 128, 128), 8.41, places=2)


class TestReceptiveField(unittest.TestCase):
    def test_stacked_3x3(self):
        self.assertEqual(d.receptive_field([(3, 1), (3, 1)]), 5)
        self.assertEqual(d.receptive_field([(3, 1)] * 3), 7)

    def test_with_stride(self):
        self.assertEqual(d.receptive_field([(3, 2), (3, 1)]), 7)
        self.assertEqual(d.receptive_field([]), 1)


class TestAttention(unittest.TestCase):
    def test_lesson_example(self):
        out = d.attention([[1, 0]], [[1, 0], [0, 1]], [[1, 2], [3, 4]])
        self.assertAlmostEqual(out[0][0], 1.6605, places=4)
        self.assertAlmostEqual(out[0][1], 2.6605, places=4)

    def test_equal_scores_average(self):
        out = d.attention([[0, 0], [5, 5]], [[1, 1], [1, 1]], [[2, 0], [4, 10]])
        self.assertEqual([[round(x, 6) for x in r] for r in out], [[3.0, 5.0], [3.0, 5.0]])

    def test_large_scores_stable(self):
        out = d.attention([[1000.0]], [[1.0], [0.0]], [[7.0], [1.0]])
        self.assertAlmostEqual(out[0][0], 7.0)

    def test_dim_mismatch(self):
        with self.assertRaises(ValueError):
            d.attention([[1, 2, 3]], [[1, 0]], [[1]])


class TestDetection(unittest.TestCase):
    def test_iou_lesson(self):
        self.assertAlmostEqual(d.iou((0, 0, 4, 4), (2, 2, 6, 6)), 1 / 7)
        self.assertAlmostEqual(d.iou((0, 0, 4, 4), (1, 0, 5, 4)), 0.6)

    def test_iou_disjoint_and_same(self):
        self.assertEqual(d.iou((0, 0, 1, 1), (2, 2, 3, 3)), 0.0)
        self.assertEqual(d.iou((0, 0, 2, 2), (0, 0, 2, 2)), 1.0)

    def test_nms(self):
        boxes = [(0, 0, 4, 4), (1, 0, 5, 4), (10, 10, 12, 12), (0, 0, 4, 4.2)]
        scores = [0.9, 0.8, 0.7, 0.95]
        self.assertEqual(d.nms(boxes, scores, 0.5), [3, 2])
        self.assertEqual(d.nms(boxes, scores, 0.99), [3, 0, 1, 2])

    def test_dice(self):
        a = [[1, 1, 0], [0, 0, 0]]
        b = [[0, 1, 1], [0, 0, 0]]
        self.assertAlmostEqual(d.dice(a, b), 0.5)
        self.assertEqual(d.dice([[0, 0]], [[0, 0]]), 1.0)
        with self.assertRaises(ValueError):
            d.dice([[1]], [[1, 0]])


if __name__ == "__main__":
    unittest.main()
