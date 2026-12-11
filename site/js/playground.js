// Sân chơi optimizer: chạy trực tiếp trên trình duyệt với hàm tổng hợp 2 biến.
// Cài đặt khớp với project/solution/optimizers.py.

const FUNCS = {
  ellipse: {
    name: "Hàm (6): 0.1·w₁² + 2·w₂²",
    f: (x, y) => 0.1 * x * x + 2 * y * y,
    g: (x, y) => [0.2 * x, 4 * y],
    box: [-6, 6, -3, 3], start: [-5, -2], min: [[0, 0]],
  },
  doublewell: {
    name: "Hai thung lũng + điểm yên ngựa: (w₁²−1)² + w₂²",
    f: (x, y) => (x * x - 1) ** 2 + y * y,
    g: (x, y) => [4 * x * (x * x - 1), 2 * y],
    box: [-1.8, 1.8, -1.3, 1.3], start: [0.02, 1.1], min: [[-1, 0], [1, 0]],
  },
  rosenbrock: {
    name: "Thung lũng cong (Rosenbrock): (1−w₁)² + 10(w₂−w₁²)²",
    f: (x, y) => (1 - x) ** 2 + 10 * (y - x * x) ** 2,
    g: (x, y) => [-2 * (1 - x) - 40 * x * (y - x * x), 20 * (y - x * x)],
    box: [-2, 2, -1, 3], start: [-1.5, 2.5], min: [[1, 1]],
  },
};

const OPTS = {
  gd:       { label: "GD",       color: "#e53e3e", params: { lr: 0.4 } },
  momentum: { label: "Momentum", color: "#dd6b20", params: { lr: 0.6, beta: 0.5 } },
  nesterov: { label: "Nesterov", color: "#38a169", params: { lr: 0.6, beta: 0.5 } },
  adagrad:  { label: "AdaGrad",  color: "#805ad5", params: { lr: 0.3 } },
  rmsprop:  { label: "RMSProp",  color: "#3182ce", params: { lr: 0.3, beta: 0.9 } },
  adam:     { label: "Adam",     color: "#2c7a7b", params: { lr: 0.2, beta1: 0.9, beta2: 0.999 } },
  adamw:    { label: "AdamW",    color: "#b83280", params: { lr: 0.2, beta1: 0.9, beta2: 0.999, wd: 0.1 } },
};

const PRESETS = {
  ellipse:  { fn: "ellipse", on: ["gd"], steps: 30,
              note: "Kéo learning rate của GD qua 0.1 → 0.4 → 0.52 để thấy: chậm → zigzag → phân kỳ (ngưỡng 0.5)." },
  momentum: { fn: "ellipse", on: ["gd", "momentum", "nesterov"], steps: 15,
              note: "Momentum và Nesterov cùng α=0.6, β=0.5. Nesterov tính gradient ở điểm nhìn trước nên hãm dao động theo w₂ sớm hơn." },
  adaptive: { fn: "ellipse", on: ["adagrad", "rmsprop", "adam", "adamw"], steps: 30,
              note: "AdaGrad chậm dần theo w₁; RMSProp lấy lại tốc độ; AdamW bị kéo thêm về gốc so với Adam." },
};

function makeStepper(kind, p) {
  let V = [0, 0], S = [0, 0], R = [0, 0], t = 0;
  const eps = 1e-8;
  return (w, grad) => {
    t++;
    if (kind === "gd") { const g = grad(...w); return [w[0] - p.lr * g[0], w[1] - p.lr * g[1]]; }
    if (kind === "momentum") {
      const g = grad(...w);
      V = V.map((v, i) => p.beta * v + (1 - p.beta) * g[i]);
      return w.map((x, i) => x - p.lr * V[i]);
    }
    if (kind === "nesterov") {
      // công thức (15): gradient tại điểm nhìn trước W - α·β·V
      const look = w.map((x, i) => x - p.lr * p.beta * V[i]);
      const g = grad(...look);
      V = V.map((v, i) => p.beta * v + (1 - p.beta) * g[i]);
      return w.map((x, i) => x - p.lr * V[i]);
    }
    if (kind === "adagrad") {
      const g = grad(...w);
      R = R.map((r, i) => r + g[i] * g[i]);
      return w.map((x, i) => x - (p.lr / (Math.sqrt(R[i]) + eps)) * g[i]);
    }
    if (kind === "rmsprop") {
      const g = grad(...w);
      S = S.map((s, i) => p.beta * s + (1 - p.beta) * g[i] * g[i]);
      return w.map((x, i) => x - (p.lr / Math.sqrt(S[i] + eps)) * g[i]);
    }
    // adam / adamw
    const g = grad(...w);
    V = V.map((v, i) => p.beta1 * v + (1 - p.beta1) * g[i]);
    S = S.map((s, i) => p.beta2 * s + (1 - p.beta2) * g[i] * g[i]);
    const c1 = 1 - p.beta1 ** t, c2 = 1 - p.beta2 ** t;
    return w.map((x, i) => {
      let u = V[i] / c1 / (Math.sqrt(S[i] / c2) + eps);
      if (kind === "adamw") u += p.wd * x;
      return x - p.lr * u;
    });
  };
}

function runPath(kind, params, fn, start, steps) {
  const step = makeStepper(kind, params);
  const path = [start];
  let w = start;
  for (let k = 0; k < steps; k++) {
    w = step(w, fn.g);
    if (!w.every(Number.isFinite) || Math.abs(w[0]) > 1e6 || Math.abs(w[1]) > 1e6) { path.push(w); break; }
    path.push(w);
  }
  return path;
}

export function mountPlayground(host) {
  const preset = PRESETS[host.dataset.preset] || PRESETS.ellipse;
  const state = {
    fn: preset.fn, steps: preset.steps, start: [...FUNCS[preset.fn].start],
    opts: Object.fromEntries(Object.entries(OPTS).map(([k, o]) => [k, { on: preset.on.includes(k), ...o.params }])),
  };
  host.innerHTML = `
    <div class="pg-head"><strong>🧪 Sân chơi optimizer</strong>
      <span class="pg-tag">mô phỏng trên hàm tổng hợp · bấm vào hình để đổi điểm xuất phát</span></div>
    <p class="pg-note">${preset.note}</p>
    <div class="pg-body">
      <canvas width="640" height="360"></canvas>
      <div class="pg-ctrl">
        <label>Hàm <select data-k="fn">${Object.entries(FUNCS).map(([k, f]) => `<option value="${k}">${f.name}</option>`).join("")}</select></label>
        <label>Số bước <input type="range" min="1" max="200" data-k="steps"><output></output></label>
        <table class="pg-opts"><thead><tr><th></th><th>Optimizer</th><th>α</th><th>β (β₁)</th></tr></thead><tbody>
        ${Object.entries(OPTS).map(([k, o]) => {
          const p = state.opts[k];
          const second = "beta" in p ? "beta" : "beta1" in p ? "beta1" : null;
          return `<tr><td><input type="checkbox" data-o="${k}" data-p="on"></td>
            <td><span class="dot" style="background:${o.color}"></span>${o.label}${k === "adamw" ? ` <small>λ=${p.wd}</small>` : ""}</td>
            <td><input type="number" step="0.01" min="0.001" data-o="${k}" data-p="lr"></td>
            <td>${second ? `<input type="number" step="0.05" min="0" max="0.999" data-o="${k}" data-p="${second}">` : ""}</td></tr>`;
        }).join("")}
        </tbody></table>
        <button type="button" data-act="reset">Đặt lại</button>
        <div class="pg-out"></div>
      </div>
    </div>`;
  const cv = host.querySelector("canvas"), ctx = cv.getContext("2d");
  const out = host.querySelector(".pg-out");

  const sync = () => {
    host.querySelector('[data-k="fn"]').value = state.fn;
    const st = host.querySelector('[data-k="steps"]');
    st.value = state.steps; st.nextElementSibling.textContent = state.steps;
    host.querySelectorAll("[data-o]").forEach((el) => {
      const v = state.opts[el.dataset.o][el.dataset.p];
      if (el.type === "checkbox") el.checked = v; else el.value = v;
    });
  };

  let bg = null;
  const toPx = ([x, y]) => {
    const [x0, x1, y0, y1] = FUNCS[state.fn].box;
    return [((x - x0) / (x1 - x0)) * cv.width, (1 - (y - y0) / (y1 - y0)) * cv.height];
  };
  const drawBg = () => {
    const F = FUNCS[state.fn], [x0, x1, y0, y1] = F.box;
    const img = ctx.createImageData(cv.width, cv.height);
    let lo = Infinity, hi = -Infinity;
    const vals = new Float32Array(cv.width * cv.height);
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) {
      const v = Math.log1p(F.f(x0 + (i / cv.width) * (x1 - x0), y1 - (j / cv.height) * (y1 - y0)));
      vals[j * cv.width + i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v);
    }
    for (let k = 0; k < vals.length; k++) {
      const s = (vals[k] - lo) / (hi - lo);
      const band = Math.abs(((s * 18) % 1) - 0.5) < 0.04 ? 0.82 : 1; // đường mức
      img.data[4 * k] = (238 - 120 * s) * band;
      img.data[4 * k + 1] = (246 - 90 * s) * band;
      img.data[4 * k + 2] = (240 - 40 * s) * band;
      img.data[4 * k + 3] = 255;
    }
    bg = img;
  };
  const draw = () => {
    ctx.putImageData(bg, 0, 0);
    const F = FUNCS[state.fn];
    ctx.fillStyle = "#1a202c";
    F.min.forEach((m) => { const [px, py] = toPx(m); ctx.font = "18px sans-serif"; ctx.fillText("★", px - 7, py + 6); });
    const rows = [];
    Object.entries(state.opts).forEach(([k, p]) => {
      if (!p.on) return;
      const path = runPath(k, p, F, state.start, state.steps);
      ctx.strokeStyle = OPTS[k].color; ctx.fillStyle = OPTS[k].color; ctx.lineWidth = 2;
      ctx.beginPath();
      path.forEach((w, i) => { const [px, py] = toPx(w); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
      ctx.stroke();
      path.forEach((w) => { const [px, py] = toPx(w); ctx.beginPath(); ctx.arc(px, py, 2.2, 0, 7); ctx.fill(); });
      const last = path[path.length - 1];
      const diverged = !last.every(Number.isFinite) || Math.abs(last[0]) > 1e6 || Math.abs(last[1]) > 1e6;
      rows.push(`<tr><td><span class="dot" style="background:${OPTS[k].color}"></span>${OPTS[k].label}</td>
        <td>${diverged ? "phân kỳ" : `(${last[0].toFixed(4)}, ${last[1].toFixed(4)})`}</td>
        <td>${diverged ? "—" : F.f(...last).toExponential(2)}</td></tr>`);
    });
    const [sx, sy] = toPx(state.start);
    ctx.fillStyle = "#2f855a"; ctx.beginPath(); ctx.moveTo(sx, sy - 7); ctx.lineTo(sx + 7, sy); ctx.lineTo(sx, sy + 7); ctx.lineTo(sx - 7, sy); ctx.fill();
    out.innerHTML = `<table><thead><tr><th></th><th>W sau ${state.steps} bước</th><th>f(W)</th></tr></thead><tbody>${rows.join("")}</tbody></table>
      <small>Xuất phát (${state.start.map((v) => v.toFixed(2)).join(", ")})</small>`;
  };

  host.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.k === "fn") { state.fn = el.value; state.start = [...FUNCS[state.fn].start]; drawBg(); }
    else if (el.dataset.k === "steps") { state.steps = +el.value; el.nextElementSibling.textContent = el.value; }
    else if (el.dataset.o) {
      const v = el.type === "checkbox" ? el.checked : parseFloat(el.value);
      if (el.type !== "checkbox" && !(v > 0)) return;
      state.opts[el.dataset.o][el.dataset.p] = v;
    }
    draw();
  });
  host.querySelector('[data-act="reset"]').addEventListener("click", () => {
    state.fn = preset.fn; state.steps = preset.steps; state.start = [...FUNCS[preset.fn].start];
    Object.entries(OPTS).forEach(([k, o]) => (state.opts[k] = { on: preset.on.includes(k), ...o.params }));
    sync(); drawBg(); draw();
  });
  cv.addEventListener("click", (e) => {
    const r = cv.getBoundingClientRect();
    const [x0, x1, y0, y1] = FUNCS[state.fn].box;
    state.start = [x0 + ((e.clientX - r.left) / r.width) * (x1 - x0), y1 - ((e.clientY - r.top) / r.height) * (y1 - y0)];
    draw();
  });
  sync(); drawBg(); draw();
}
