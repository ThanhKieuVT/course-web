"""Test tự chấm cho Optimizer Lab.

Mặc định kiểm tra bản của học viên (starter/). Kiểm tra lời giải mẫu:
    OPT_IMPL=solution python -m unittest discover -s tests -v

Mọi giá trị kỳ vọng lấy từ ví dụ tính tay trong bài đọc và slide M06W02.
"""
import importlib.util
import os
import pathlib
import unittest

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[1]
IMPL = os.environ.get("OPT_IMPL", "starter")
_spec = importlib.util.spec_from_file_location("optimizers", ROOT / IMPL / "optimizers.py")
opt = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(opt)


def grad_f5(w):
    """Hàm (5): f = 0.1 w1² + 2 w2²."""
    return np.array([0.2 * w[0], 4.0 * w[1]])


W0 = np.array([-5.0, -2.0])


class TestGD(unittest.TestCase):
    def test_parabola_three_steps(self):
        path = opt.run(opt.GD(lr=0.25), [5.0], lambda w: 2 * (w - 3), 3)
        np.testing.assert_allclose(path[:, 0], [5, 4, 3.5, 3.25])

    def test_slide_square_function(self):
        path = opt.run(opt.GD(lr=0.1), [70.0], lambda x: 2 * x, 4)
        np.testing.assert_allclose(path[-1], [28.672])

    def test_diverges_on_20x2(self):
        path = opt.run(opt.GD(lr=0.1), [2.0], lambda x: 40 * x, 4)
        np.testing.assert_allclose(path[:, 0], [2, -6, 18, -54, 162])

    def test_f5_alpha_04_after_30_steps(self):
        w = opt.run(opt.GD(lr=0.4), W0, grad_f5, 30)[-1]
        self.assertAlmostEqual(w[0], -0.41, places=2)
        self.assertLess(abs(w[1]), 1e-6)


class TestMomentum(unittest.TestCase):
    def test_ema_form_equals_heavy_ball(self):
        a = opt.run(opt.Momentum(lr=0.6, beta=0.5), W0, grad_f5, 15)
        b = opt.run(opt.HeavyBall(lr=0.3, mu=0.5), W0, grad_f5, 15)
        np.testing.assert_allclose(a, b, atol=1e-12)

    def test_momentum_vs_nesterov_w2(self):
        m = opt.run(opt.HeavyBall(lr=0.3, mu=0.5), W0, grad_f5, 2)
        n = opt.run(opt.Nesterov(lr=0.3, mu=0.5), W0, grad_f5, 2)
        np.testing.assert_allclose(m[1:, 1], [0.4, 1.12], atol=1e-12)
        np.testing.assert_allclose(n[1:, 1], [0.4, -0.32], atol=1e-12)

    def test_slide_momentum_overshoot(self):
        path = opt.run(opt.HeavyBall(lr=0.1, mu=0.9), [90.0], lambda x: 2 * x, 4)
        np.testing.assert_allclose(path[:, 0], [90, 72, 41.4, 5.58, -27.774], atol=1e-9)

    def test_coasts_on_flat_region(self):
        o = opt.Momentum(lr=1.0, beta=0.9)
        w = o.step(np.array([0.0]), lambda w: np.array([10.0]))  # V = 1
        w2 = o.step(w, lambda w: np.array([0.0]))  # gradient 0 nhưng vẫn đi tiếp
        self.assertNotEqual(w2[0], w[0])


class TestAdaptive(unittest.TestCase):
    def test_adagrad_two_steps(self):
        path = opt.run(opt.AdaGrad(lr=0.3), W0, grad_f5, 2)
        np.testing.assert_allclose(path[1], [-4.7, -1.7], atol=1e-6)
        np.testing.assert_allclose(path[2], [-4.4945, -1.5057], atol=1e-4)

    def test_rmsprop_slide(self):
        path = opt.run(opt.RMSProp(lr=0.1, gamma=0.9, eps=1e-7), [9.0], lambda x: 2 * x, 3)
        np.testing.assert_allclose(path[1:, 0], [8.6838, 8.4583, 8.2715], atol=1e-4)

    def test_rmsprop_beats_adagrad_on_shallow_axis(self):
        a = opt.run(opt.AdaGrad(lr=0.3), W0, grad_f5, 30)[-1]
        r = opt.run(opt.RMSProp(lr=0.3), W0, grad_f5, 30)[-1]
        self.assertAlmostEqual(a[0], -2.50, places=1)
        self.assertLess(abs(r[0]), abs(a[0]))


class TestAdam(unittest.TestCase):
    def test_first_step_moves_exactly_lr(self):
        w1 = opt.run(opt.Adam(lr=0.2), W0, grad_f5, 1)[-1]
        np.testing.assert_allclose(w1, [-4.8, -1.8], atol=1e-6)

    def test_no_bias_correction_first_step_is_larger(self):
        w1 = opt.run(opt.Adam(lr=0.2, bias_correction=False), W0, grad_f5, 1)[-1]
        np.testing.assert_allclose(w1, [-5 + 0.2 * 0.1 / np.sqrt(0.001)] + [-2 + 0.2 * 0.1 / np.sqrt(0.001)], atol=1e-6)

    def test_scale_invariance(self):
        a = opt.run(opt.Adam(lr=0.05), W0, grad_f5, 20)
        b = opt.run(opt.Adam(lr=0.05), W0, lambda w: 10 * grad_f5(w), 20)
        np.testing.assert_allclose(a, b, atol=1e-6)

    def test_adam_l2_matches_adam_on_f5(self):
        a = opt.run(opt.Adam(lr=0.2), W0, grad_f5, 30)
        b = opt.run(opt.Adam(lr=0.2, l2=0.1), W0, grad_f5, 30)
        np.testing.assert_allclose(a[2], [-4.6003, -1.6008], atol=1e-4)
        np.testing.assert_allclose(a[-1], [-0.114, 0.068], atol=1e-3)
        np.testing.assert_allclose(a, b, atol=1e-6)

    def test_adamw_first_step(self):
        w1 = opt.run(opt.AdamW(lr=0.2, weight_decay=0.1), W0, grad_f5, 1)[-1]
        np.testing.assert_allclose(w1, [-4.7, -1.76], atol=1e-6)

    def test_adamw_differs_from_adam(self):
        a = opt.run(opt.Adam(lr=0.2), W0, grad_f5, 30)[-1]
        b = opt.run(opt.AdamW(lr=0.2, weight_decay=0.1), W0, grad_f5, 30)[-1]
        self.assertGreater(np.abs(a - b).max(), 1e-2)


class TestInterface(unittest.TestCase):
    def test_rejects_non_positive_lr(self):
        with self.assertRaises(ValueError):
            opt.GD(lr=0)

    def test_reset_clears_state(self):
        o = opt.Adam(lr=0.2)
        first = opt.run(o, W0, grad_f5, 5)
        again = opt.run(o, W0, grad_f5, 5)  # run() gọi reset()
        np.testing.assert_allclose(first, again)


if __name__ == "__main__":
    unittest.main()
