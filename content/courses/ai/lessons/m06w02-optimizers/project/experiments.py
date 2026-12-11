"""Optimizer Lab — các thí nghiệm của Phần 2–4.

Chạy (trong thư mục project/):
    python experiments.py                 # dùng starter/optimizers.py (bản của bạn)
    OPT_IMPL=solution python experiments.py

Kết quả được ghi vào outputs/: các hình PNG và results.csv.
Toàn bộ dữ liệu là dữ liệu TỔNG HỢP sinh với seed cố định. Kết quả chỉ minh họa
hành vi của optimizer, không phải benchmark.
"""
from __future__ import annotations

import csv
import importlib.util
import os
import pathlib

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent
IMPL = os.environ.get("OPT_IMPL", "starter")
_spec = importlib.util.spec_from_file_location("optimizers", ROOT / IMPL / "optimizers.py")
opt = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(opt)

OUT = ROOT / "outputs"
OUT.mkdir(exist_ok=True)
SEED = 0


# ---------------------------------------------------------------- Phần 2
def f5(w):
    return 0.1 * w[..., 0] ** 2 + 2 * w[..., 1] ** 2


def grad_f5(w):
    return np.array([0.2 * w[0], 4.0 * w[1]])


def double_well(w):
    """f = (w1² - 1)² + w2²: hai cực tiểu (±1, 0), điểm yên ngựa tại (0, 0)."""
    return (w[..., 0] ** 2 - 1) ** 2 + w[..., 1] ** 2


def grad_double_well(w):
    return np.array([4 * w[0] * (w[0] ** 2 - 1), 2 * w[1]])


def part2(rows):
    configs = {
        "GD α=0.4": opt.GD(lr=0.4),
        "Momentum α=0.6 β=0.5": opt.Momentum(lr=0.6, beta=0.5),
        "Nesterov α=0.6 β=0.5": opt.Nesterov(lr=0.3, mu=0.5),  # lr = α(1-β)
        "AdaGrad α=0.3": opt.AdaGrad(lr=0.3),
        "RMSProp α=0.3": opt.RMSProp(lr=0.3),
        "Adam α=0.2": opt.Adam(lr=0.2),
    }
    paths = {}
    for name, o in configs.items():
        p = opt.run(o, [-5.0, -2.0], grad_f5, 30)
        paths[name] = p
        rows.append({"experiment": "f5", "optimizer": name, "steps": 30,
                     "final_w1": p[-1, 0], "final_w2": p[-1, 1], "final_loss": float(f5(p[-1]))})

    # Bắt đầu sát điểm yên ngựa (0, 0) của double well
    saddle = {}
    for name, o in {"GD α=0.05": opt.GD(lr=0.05), "Momentum α=0.05 β=0.9": opt.Momentum(lr=0.05, beta=0.9),
                    "Adam α=0.05": opt.Adam(lr=0.05)}.items():
        p = opt.run(o, [1e-3, 1.0], grad_double_well, 100)
        saddle[name] = p
        rows.append({"experiment": "saddle", "optimizer": name, "steps": 100,
                     "final_w1": p[-1, 0], "final_w2": p[-1, 1], "final_loss": float(double_well(p[-1]))})
    return paths, saddle


# ---------------------------------------------------------------- Phần 3
def make_moons(n=400, noise=0.15, seed=SEED):
    rng = np.random.default_rng(seed)
    t = rng.uniform(0, np.pi, n)
    half = n // 2
    x = np.empty((n, 2))
    x[:half] = np.c_[np.cos(t[:half]), np.sin(t[:half])]
    x[half:] = np.c_[1 - np.cos(t[half:]), 0.5 - np.sin(t[half:])]
    x += rng.normal(0, noise, x.shape)
    y = np.r_[np.zeros(half), np.ones(n - half)]
    return x, y


class MLP:
    """2 → H (tanh) → 1 (sigmoid), tham số gói trong một vector để dùng chung optimizer."""

    def __init__(self, hidden=16, seed=SEED):
        self.h = hidden
        rng = np.random.default_rng(seed)
        self.sizes = [(2, hidden), (hidden,), (hidden, 1), (1,)]
        parts = [rng.normal(0, 1 / np.sqrt(2), (2, hidden)), np.zeros(hidden),
                 rng.normal(0, 1 / np.sqrt(hidden), (hidden, 1)), np.zeros(1)]
        self.w0 = np.concatenate([p.ravel() for p in parts])

    def unpack(self, w):
        out, i = [], 0
        for s in self.sizes:
            k = int(np.prod(s))
            out.append(w[i:i + k].reshape(s))
            i += k
        return out

    def loss_grad(self, w, x, y):
        W1, b1, W2, b2 = self.unpack(w)
        h = np.tanh(x @ W1 + b1)
        p = 1 / (1 + np.exp(-(h @ W2 + b2).ravel()))
        eps = 1e-12
        loss = -np.mean(y * np.log(p + eps) + (1 - y) * np.log(1 - p + eps))
        d = (p - y)[:, None] / len(y)            # dL/dz2
        gW2 = h.T @ d
        gb2 = d.sum(0)
        dh = (d @ W2.T) * (1 - h ** 2)
        gW1 = x.T @ dh
        gb1 = dh.sum(0)
        return loss, np.concatenate([gW1.ravel(), gb1, gW2.ravel(), gb2])

    def accuracy(self, w, x, y):
        W1, b1, W2, b2 = self.unpack(w)
        z = np.tanh(x @ W1 + b1) @ W2 + b2
        return float(np.mean((z.ravel() > 0) == (y == 1)))


def part3(rows, epochs=60, batch=32):
    x, y = make_moons()
    rng = np.random.default_rng(SEED)
    idx = rng.permutation(len(y))
    tr, va = idx[:300], idx[300:]
    model = MLP()
    configs = {
        "SGD lr=0.5": opt.GD(lr=0.5),
        "Momentum(PyTorch) lr=0.1 β=0.9": opt.HeavyBall(lr=0.1, mu=0.9),
        "RMSProp lr=0.01": opt.RMSProp(lr=0.01),
        "Adam lr=0.01": opt.Adam(lr=0.01),
        "AdamW lr=0.01 λ=0.01": opt.AdamW(lr=0.01, weight_decay=0.01),
    }
    curves = {}
    for name, o in configs.items():
        o.reset()
        w = model.w0.copy()
        r = np.random.default_rng(SEED + 1)  # cùng thứ tự batch cho mọi optimizer
        hist = []
        for _ in range(epochs):
            order = tr[r.permutation(len(tr))]
            for s in range(0, len(order), batch):
                b = order[s:s + batch]
                w = o.step(w, lambda ww: model.loss_grad(ww, x[b], y[b])[1])
            hist.append(model.loss_grad(w, x[tr], y[tr])[0])
        curves[name] = hist
        rows.append({"experiment": "moons_mlp", "optimizer": name, "steps": epochs * int(np.ceil(len(tr) / batch)),
                     "final_loss": hist[-1], "val_accuracy": model.accuracy(w, x[va], y[va])})
    return curves


# ---------------------------------------------------------------- Phần 4
def part4(rows, steps=3000, runs=500, lr=0.01, lam=0.1):
    """Tham số khởi tạo 1, gradient là nhiễu trung bình 0 với độ lớn khác nhau (Hình 12 bên phải trong bài học)."""
    rng = np.random.default_rng(SEED)
    results = {}
    for scale in (0.01, 1.0, 10.0):
        for name, make in (("Adam+L2", lambda: opt.Adam(lr=lr, l2=lam)),
                           ("AdamW", lambda: opt.AdamW(lr=lr, weight_decay=lam))):
            o = make()
            o.reset()
            w = np.ones(runs)  # 500 lần chạy song song, vector hóa theo phần tử
            noise = rng.normal(0, scale, (steps, runs))
            mean = []
            for t in range(steps):
                w = o.step(w, lambda _w, t=t: noise[t])
                mean.append(w.mean())
            results[f"{name}, |g|={scale:g}"] = mean
            rows.append({"experiment": "decay_noise", "optimizer": f"{name} |g|={scale:g}", "steps": steps,
                         "mean_w_final": mean[-1], "expected_adamw": (1 - lr * lam) ** steps})
    return results


def plot(paths, saddle, curves, decay):
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError:
        print("Không có matplotlib — bỏ qua phần vẽ hình, vẫn ghi results.csv")
        return
    g1, g2 = np.meshgrid(np.linspace(-6, 6, 200), np.linspace(-3, 3, 200))
    fig, ax = plt.subplots(figsize=(8, 4.5))
    ax.contour(g1, g2, f5(np.stack([g1, g2], -1)), levels=20, cmap="viridis", alpha=0.5)
    for name, p in paths.items():
        ax.plot(p[:, 0], p[:, 1], ".-", label=name, ms=3)
    ax.plot(0, 0, "k*", ms=12)
    ax.set(title="Phần 2 — 30 bước trên hàm (6)", xlabel="w1", ylabel="w2")
    ax.legend(fontsize=8)
    fig.savefig(OUT / "part2_f5.png", dpi=130, bbox_inches="tight")

    g1, g2 = np.meshgrid(np.linspace(-1.8, 1.8, 200), np.linspace(-1.3, 1.3, 200))
    fig, ax = plt.subplots(figsize=(7, 4.5))
    ax.contour(g1, g2, double_well(np.stack([g1, g2], -1)), levels=25, cmap="viridis", alpha=0.5)
    for name, p in saddle.items():
        ax.plot(p[:, 0], p[:, 1], ".-", label=name, ms=3)
    ax.set(title="Phần 2 — xuất phát sát điểm yên ngựa (0,0)", xlabel="w1", ylabel="w2")
    ax.legend(fontsize=8)
    fig.savefig(OUT / "part2_saddle.png", dpi=130, bbox_inches="tight")

    fig, ax = plt.subplots(figsize=(7, 4))
    for name, h in curves.items():
        ax.plot(h, label=name)
    ax.set(title="Phần 3 — MLP trên two-moons (dữ liệu tổng hợp)", xlabel="epoch", ylabel="train loss", yscale="log")
    ax.legend(fontsize=8)
    fig.savefig(OUT / "part3_mlp.png", dpi=130, bbox_inches="tight")

    fig, ax = plt.subplots(figsize=(7, 4))
    for name, m in decay.items():
        ax.plot(m, ":" if name.startswith("AdamW") else "-", label=name)
    ax.set(title="Phần 4 — tham số chỉ nhận gradient nhiễu, λ′=λ=0.1, α=0.01", xlabel="step", ylabel="mean w_t")
    ax.legend(fontsize=8)
    fig.savefig(OUT / "part4_decay.png", dpi=130, bbox_inches="tight")


def main():
    rows: list[dict] = []
    paths, saddle = part2(rows)
    curves = part3(rows)
    decay = part4(rows)
    plot(paths, saddle, curves, decay)
    keys = sorted({k for r in rows for k in r})
    with open(OUT / "results.csv", "w", newline="") as fh:
        wr = csv.DictWriter(fh, fieldnames=keys)
        wr.writeheader()
        wr.writerows(rows)
    for r in rows:
        print({k: (round(v, 5) if isinstance(v, float) else v) for k, v in r.items()})
    print(f"\nĐã ghi {OUT}/results.csv và các hình PNG (implementation: {IMPL}).")


if __name__ == "__main__":
    main()
