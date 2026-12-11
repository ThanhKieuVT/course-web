"""Lời giải tham khảo — Optimizer Lab (M06W02).

Mọi optimizer dùng chung giao diện:

    opt = Adam(lr=0.2)
    w = opt.step(w, grad_fn)   # grad_fn(w) -> gradient tại w (np.ndarray)

Dùng grad_fn thay vì truyền sẵn gradient vì Nesterov cần gradient tại điểm nhìn trước.
Ký hiệu bám theo bài học: V_t (moment bậc 1), S_t (moment bậc 2), R_t (tổng AdaGrad).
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
        self.t = 0  # số bước đã cập nhật

    def reset(self) -> None:
        self.t = 0

    def step(self, w: np.ndarray, grad_fn: GradFn) -> np.ndarray:
        raise NotImplementedError


class GD(Optimizer):
    """W_t = W_{t-1} - α dW_t  (công thức 5)."""

    def step(self, w, grad_fn):
        self.t += 1
        return w - self.lr * grad_fn(w)


class Momentum(Optimizer):
    """Dạng trung bình trượt (công thức 14): V_t = βV_{t-1} + (1-β)dW_t ; W_t = W_{t-1} - αV_t."""

    def __init__(self, lr: float, beta: float = 0.9):
        super().__init__(lr)
        self.beta = beta
        self.V = None

    def reset(self):
        super().reset()
        self.V = None

    def step(self, w, grad_fn):
        self.t += 1
        g = grad_fn(w)
        if self.V is None:
            self.V = np.zeros_like(g)
        self.V = self.beta * self.V + (1 - self.beta) * g
        return w - self.lr * self.V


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
        if self.v is None:
            self.v = np.zeros_like(w, dtype=float)
        self.v = self.mu * self.v - self.lr * grad_fn(w)
        return w + self.v


class Nesterov(HeavyBall):
    """v_t = β·v_{t-1} - lr·∇f(W_{t-1} + β·v_{t-1}) ; W_t = W_{t-1} + v_t  (`mu` là β). Trùng công thức (15) khi lr = α(1-β)."""

    def step(self, w, grad_fn):
        self.t += 1
        if self.v is None:
            self.v = np.zeros_like(w, dtype=float)
        lookahead = w + self.mu * self.v
        self.v = self.mu * self.v - self.lr * grad_fn(lookahead)
        return w + self.v


class AdaGrad(Optimizer):
    """R_t = R_{t-1} + dW_t² ; W_t = W_{t-1} - α/(√R_t + ε) · dW_t  (công thức 16)."""

    def __init__(self, lr: float, eps: float = 1e-8):
        super().__init__(lr)
        self.eps = eps
        self.R = None

    def reset(self):
        super().reset()
        self.R = None

    def step(self, w, grad_fn):
        self.t += 1
        g = grad_fn(w)
        if self.R is None:
            self.R = np.zeros_like(g)
        self.R = self.R + g * g
        return w - self.lr / (np.sqrt(self.R) + self.eps) * g


class RMSProp(Optimizer):
    """S_t = βS_{t-1} + (1-β)dW_t² ; W_t = W_{t-1} - α/√(S_t + ε) · dW_t  (công thức 17; tham số `gamma` là β)."""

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
        g = grad_fn(w)
        if self.S is None:
            self.S = np.zeros_like(g)
        self.S = self.gamma * self.S + (1 - self.gamma) * g * g
        return w - self.lr / np.sqrt(self.S + self.eps) * g


class Adam(Optimizer):
    """Công thức (18)–(19), có thêm tùy chọn l2 (công thức 22) và weight_decay tách riêng (công thức 23).

    - l2 > 0           : Adam + L2 — cộng l2·W vào gradient trước khi tính moment.
    - weight_decay > 0 : AdamW — trừ thêm α·λ·W_{t-1} ngoài phần thích nghi.
    - bias_correction=False: Adam bản đơn giản, không hiệu chỉnh độ lệch.
    """

    def __init__(
        self,
        lr: float = 1e-3,
        beta1: float = 0.9,
        beta2: float = 0.999,
        eps: float = 1e-8,
        l2: float = 0.0,
        weight_decay: float = 0.0,
        bias_correction: bool = True,
    ):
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
        g = grad_fn(w)
        if self.l2:
            g = g + self.l2 * w
        if self.V is None:
            self.V = np.zeros_like(g)
            self.S = np.zeros_like(g)
        self.V = self.beta1 * self.V + (1 - self.beta1) * g
        self.S = self.beta2 * self.S + (1 - self.beta2) * g * g
        if self.bias_correction:
            V_hat = self.V / (1 - self.beta1 ** self.t)
            S_hat = self.S / (1 - self.beta2 ** self.t)
        else:
            V_hat, S_hat = self.V, self.S
        update = V_hat / (np.sqrt(S_hat) + self.eps)
        if self.weight_decay:
            update = update + self.weight_decay * w
        return w - self.lr * update


class AdamW(Adam):
    def __init__(self, lr: float = 1e-3, weight_decay: float = 1e-2, **kw):
        super().__init__(lr=lr, weight_decay=weight_decay, **kw)


def run(opt: Optimizer, w0, grad_fn: GradFn, steps: int) -> np.ndarray:
    """Chạy `steps` bước, trả về quỹ đạo shape (steps+1, dim), dòng đầu là w0."""
    opt.reset()
    w = np.asarray(w0, dtype=float)
    path = [w.copy()]
    for _ in range(steps):
        w = opt.step(w, grad_fn)
        path.append(w.copy())
    return np.array(path)
