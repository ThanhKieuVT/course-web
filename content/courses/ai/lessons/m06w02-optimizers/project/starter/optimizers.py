"""Optimizer Lab (M06W02) — FILE CỦA HỌC VIÊN.

Hoàn thành các chỗ `TODO`. Không dùng torch.optim. Chỉ dùng NumPy.

Giao diện chung:
    opt = Adam(lr=0.2)
    w = opt.step(w, grad_fn)   # grad_fn(w) -> gradient tại w

Kiểm tra:  python -m unittest discover -s tests -v   (chạy trong thư mục project/)
"""
from __future__ import annotations

from typing import Callable

import numpy as np

GradFn = Callable[[np.ndarray], np.ndarray]


class Optimizer:
    def __init__(self, lr: float):
        if lr <= 0:
            raise ValueError("lr phải > 0")
        self.lr = lr
        self.t = 0

    def reset(self) -> None:
        self.t = 0

    def step(self, w: np.ndarray, grad_fn: GradFn) -> np.ndarray:
        raise NotImplementedError


class GD(Optimizer):
    """W_t = W_{t-1} - α dW_t"""

    def step(self, w, grad_fn):
        self.t += 1
        # TODO 1: trả về tham số mới
        raise NotImplementedError("TODO 1: GD")


class Momentum(Optimizer):
    """V_t = βV_{t-1} + (1-β)dW_t ; W_t = W_{t-1} - αV_t   (V_0 = 0)"""

    def __init__(self, lr: float, beta: float = 0.9):
        super().__init__(lr)
        self.beta = beta
        self.V = None

    def reset(self):
        super().reset()
        self.V = None

    def step(self, w, grad_fn):
        self.t += 1
        # TODO 2: khởi tạo self.V = 0 ở lần đầu, cập nhật V rồi W
        raise NotImplementedError("TODO 2: Momentum")


class HeavyBall(Optimizer):
    """Dạng PyTorch: v_t = β·v_{t-1} - lr·dW_t ; W_t = W_{t-1} + v_t  (tham số `mu` là β). Trùng công thức (14) khi lr = α(1-β)."""

    def __init__(self, lr: float, mu: float = 0.9):
        super().__init__(lr)
        self.mu = mu
        self.v = None

    def reset(self):
        super().reset()
        self.v = None

    def step(self, w, grad_fn):
        self.t += 1
        # TODO 3
        raise NotImplementedError("TODO 3: HeavyBall")


class Nesterov(HeavyBall):
    """v_t = β·v_{t-1} - lr·∇f(W_{t-1} + β·v_{t-1}) ; W_t = W_{t-1} + v_t  (`mu` là β). Trùng công thức (15) khi lr = α(1-β)."""

    def step(self, w, grad_fn):
        self.t += 1
        # TODO 4: gradient tính tại điểm nhìn trước
        raise NotImplementedError("TODO 4: Nesterov")


class AdaGrad(Optimizer):
    """R_t = R_{t-1} + dW_t² ; W_t = W_{t-1} - α/(√R_t + ε)·dW_t"""

    def __init__(self, lr: float, eps: float = 1e-8):
        super().__init__(lr)
        self.eps = eps
        self.R = None

    def reset(self):
        super().reset()
        self.R = None

    def step(self, w, grad_fn):
        self.t += 1
        # TODO 5
        raise NotImplementedError("TODO 5: AdaGrad")


class RMSProp(Optimizer):
    """S_t = βS_{t-1} + (1-β)dW_t² ; W_t = W_{t-1} - α/√(S_t + ε)·dW_t   (tham số `gamma` là β)"""

    def __init__(self, lr: float, gamma: float = 0.9, eps: float = 1e-8):
        super().__init__(lr)
        self.gamma = gamma
        self.eps = eps
        self.S = None

    def reset(self):
        super().reset()
        self.S = None

    def step(self, w, grad_fn):
        self.t += 1
        # TODO 6
        raise NotImplementedError("TODO 6: RMSProp")


class Adam(Optimizer):
    """Adam (công thức 18–19) + tùy chọn:
    - l2 > 0           : cộng l2·W vào gradient TRƯỚC khi tính V, S (Adam + L2)
    - weight_decay > 0 : trừ thêm α·λ·W_{t-1} NGOÀI phép chia (AdamW)
    - bias_correction=False : bỏ bước chia 1-β^t
    """

    def __init__(self, lr=1e-3, beta1=0.9, beta2=0.999, eps=1e-8,
                 l2=0.0, weight_decay=0.0, bias_correction=True):
        super().__init__(lr)
        self.beta1, self.beta2, self.eps = beta1, beta2, eps
        self.l2, self.weight_decay = l2, weight_decay
        self.bias_correction = bias_correction
        self.V = None
        self.S = None

    def reset(self):
        super().reset()
        self.V = self.S = None

    def step(self, w, grad_fn):
        self.t += 1
        # TODO 7: Adam đầy đủ, nhớ xử lý l2, weight_decay, bias_correction
        raise NotImplementedError("TODO 7: Adam")


class AdamW(Adam):
    def __init__(self, lr=1e-3, weight_decay=1e-2, **kw):
        super().__init__(lr=lr, weight_decay=weight_decay, **kw)


def run(opt: Optimizer, w0, grad_fn: GradFn, steps: int) -> np.ndarray:
    """Chạy `steps` bước, trả về quỹ đạo shape (steps+1, dim)."""
    opt.reset()
    w = np.asarray(w0, dtype=float)
    path = [w.copy()]
    for _ in range(steps):
        w = opt.step(w, grad_fn)
        path.append(w.copy())
    return np.array(path)
