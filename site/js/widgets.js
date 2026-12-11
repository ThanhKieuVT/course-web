// Các ô tương tác nhỏ nhúng trong lesson.md: <div class="widget" data-widget="tên"></div>
// Mỗi widget tự vẽ bằng HTML/SVG thuần, không cần thư viện.
const pct = (x) => (Number.isFinite(x) ? `${(100 * x).toFixed(2).replace(/\.?0+$/, "")}%` : "—");
const div = (a, b) => (b ? a / b : NaN);
const num = (x) => Number(x).toLocaleString("vi-VN", { maximumFractionDigits: 1 });

const WIDGETS = { confusion, baserate, threshold };

export function mountWidget(host) {
  const fn = WIDGETS[host.dataset.widget];
  if (fn) fn(host);
  else host.innerHTML = `<p class="error">Không có widget "${host.dataset.widget}".</p>`;
}

// ---------- 1. Confusion matrix: sửa 4 ô, xem các metric ----------
function confusion(host) {
  const START = { tp: 40, fn: 10, fp: 5, tn: 45 };
  const cell = (k, label, hint) => `<label class="wg-cell wg-${k}"><b>${label}</b><input type="number" min="0" max="99999" step="1" data-k="${k}" aria-label="${label}"><small>${hint}</small></label>`;
  host.innerHTML = `
    <div class="wg-head"><strong>🧮 Confusion matrix tương tác</strong><span class="wg-tag">sửa số ở từng ô</span></div>
    <div class="wg-body wg-cm">
      <div class="wg-grid">
        <span></span><span class="wg-colh">Dự đoán<br><b>có bệnh</b></span><span class="wg-colh">Dự đoán<br><b>khỏe</b></span>
        <span class="wg-rowh">Thật sự<br><b>có bệnh</b></span>${cell("tp", "TP", "phát hiện đúng")}${cell("fn", "FN", "bỏ sót")}
        <span class="wg-rowh">Thật sự<br><b>khỏe</b></span>${cell("fp", "FP", "báo nhầm")}${cell("tn", "TN", "xác định đúng")}
      </div>
      <div><table class="wg-table"><tbody></tbody></table>
        <button type="button" class="ghost" data-act="reset">Đặt lại ví dụ</button></div>
    </div>`;
  const inputs = [...host.querySelectorAll("input[data-k]")];
  const set = (v) => inputs.forEach((i) => (i.value = v[i.dataset.k]));
  const render = () => {
    const v = Object.fromEntries(inputs.map((i) => [i.dataset.k, Math.max(0, Math.floor(+i.value || 0))]));
    const { tp, fn, fp, tn } = v, n = tp + fn + fp + tn;
    const P = div(tp, tp + fp), R = div(tp, tp + fn), F1 = div(2 * tp, 2 * tp + fp + fn);
    const rows = [
      ["Accuracy", `(${tp} + ${tn}) / ${n}`, div(tp + tn, n), "đúng trên tổng số mẫu"],
      ["Precision", `${tp} / (${tp} + ${fp})`, P, "trong số báo có bệnh, bao nhiêu đúng"],
      ["Recall", `${tp} / (${tp} + ${fn})`, R, "trong số có bệnh thật, bắt được bao nhiêu"],
      ["F1", `2·${tp} / (2·${tp} + ${fp} + ${fn})`, F1, "trung bình điều hoà của P và R"],
      ["Specificity", `${tn} / (${tn} + ${fp})`, div(tn, tn + fp), "trong số khỏe thật, nhận đúng bao nhiêu"],
      ["FPR", `${fp} / (${fp} + ${tn})`, div(fp, fp + tn), "tỉ lệ báo nhầm trên người khỏe"],
    ];
    host.querySelector("tbody").innerHTML = rows.map(([k, f, x, m]) =>
      `<tr><th>${k}<div class="small muted wg-m">${m}</div></th><td class="wg-f">${f}</td><td class="wg-v">${Number.isFinite(x) ? pct(x) : "chia cho 0"}</td></tr>`).join("");
  };
  inputs.forEach((i) => i.addEventListener("input", render));
  host.querySelector("[data-act=reset]").addEventListener("click", () => { set(START); render(); });
  set(START); render();
}

// ---------- 2. Tỉ lệ nền: báo động dương tính đúng bao nhiêu phần trăm ----------
function baserate(host) {
  const PREV = [0.001, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5];
  const N = 10000;
  const st = { p: 2, r: 90, s: 95 };
  host.innerHTML = `
    <div class="wg-head"><strong>🎯 Tỉ lệ nền và độ tin của báo động</strong><span class="wg-tag">tính trên ${num(N)} người</span></div>
    <div class="wg-body wg-br">
      <div class="wg-ctrl">
        <label>Tỉ lệ mắc bệnh π <input type="range" min="0" max="${PREV.length - 1}" step="1" data-k="p"><output></output></label>
        <label>Recall (độ nhạy) <input type="range" min="50" max="100" step="1" data-k="r"><output></output></label>
        <label>Specificity <input type="range" min="80" max="99.9" step="0.1" data-k="s"><output></output></label>
        <button type="button" class="ghost" data-act="reset">Đặt lại ví dụ</button>
      </div>
      <div class="wg-out"></div>
    </div>`;
  const out = host.querySelector(".wg-out");
  const ins = [...host.querySelectorAll("input[data-k]")];
  const sync = () => ins.forEach((i) => (i.value = st[i.dataset.k]));
  const render = () => {
    const pi = PREV[st.p], R = st.r / 100, S = st.s / 100;
    const pos = N * pi, neg = N - pos, tp = R * pos, fn = pos - tp, fp = (1 - S) * neg, tn = neg - fp;
    const P = div(tp, tp + fp), acc = (tp + tn) / N;
    ins[0].nextElementSibling.textContent = pct(pi);
    ins[1].nextElementSibling.textContent = `${st.r}%`;
    ins[2].nextElementSibling.textContent = `${(+st.s).toFixed(1)}%`;
    const wTP = tp + fp ? (100 * tp) / (tp + fp) : 0;
    out.innerHTML = `
      <table class="wg-table wg-counts"><thead><tr><th></th><th>Báo dương tính</th><th>Báo âm tính</th></tr></thead><tbody>
        <tr><th>Có bệnh (${num(pos)})</th><td><b>TP ${num(tp)}</b></td><td>FN ${num(fn)}</td></tr>
        <tr><th>Khỏe (${num(neg)})</th><td><b>FP ${num(fp)}</b></td><td>TN ${num(tn)}</td></tr></tbody></table>
      <p class="wg-big"><b>${pct(P)}</b> số lần báo dương tính là đúng (precision)</p>
      <div class="wg-stack" role="img" aria-label="Trong ${num(tp + fp)} lần báo dương tính: ${num(tp)} đúng, ${num(fp)} báo nhầm">
        <span class="s-ok" style="flex-basis:${wTP}%" title="TP ${num(tp)}"></span><span class="s-bad" style="flex-basis:${100 - wTP}%" title="FP ${num(fp)}"></span></div>
      <p class="small"><span class="key s-ok"></span> đúng ${num(tp)} · <span class="key s-bad"></span> báo nhầm ${num(fp)} · accuracy vẫn là <b>${pct(acc)}</b></p>`;
  };
  ins.forEach((i) => i.addEventListener("input", () => { st[i.dataset.k] = +i.value; render(); }));
  host.querySelector("[data-act=reset]").addEventListener("click", () => { Object.assign(st, { p: 2, r: 90, s: 95 }); sync(); render(); });
  sync(); render();
}

// ---------- 3. Ngưỡng: kéo ngưỡng, xem confusion matrix, precision/recall và điểm trên đường ROC ----------
function threshold(host) {
  const DATA = [
    [0.95, 1], [0.85, 1], [0.7, 1], [0.55, 1], [0.4, 1],
    [0.8, 0], [0.6, 0], [0.35, 0], [0.2, 0], [0.1, 0],
  ];
  const nPos = DATA.filter((d) => d[1]).length, nNeg = DATA.length - nPos;
  const stats = (t) => {
    const tp = DATA.filter(([s, y]) => y && s >= t).length, fp = DATA.filter(([s, y]) => !y && s >= t).length;
    return { tp, fp, fn: nPos - tp, tn: nNeg - fp };
  };
  // Đường ROC: quét ngưỡng qua mọi điểm số (từ cao xuống thấp)
  const cuts = [Infinity, ...[...new Set(DATA.map((d) => d[0]))].sort((a, b) => b - a)];
  const roc = cuts.map((t) => { const s = stats(t); return [s.fp / nNeg, s.tp / nPos]; });
  const auc = DATA.filter((d) => d[1]).reduce((a, [sp]) => a + DATA.filter((d) => !d[1]).reduce((b, [sn]) => b + (sp > sn ? 1 : sp === sn ? 0.5 : 0), 0), 0) / (nPos * nNeg);

  const W = 600, H = 120, L = 24, Rr = 24, X = (s) => L + s * (W - L - Rr);
  const RS = 200, RP = 30, RX = (f) => RP + f * (RS - RP - 10), RY = (t) => RS - RP - t * (RS - RP - 10);
  host.innerHTML = `
    <div class="wg-head"><strong>🎚️ Kéo ngưỡng quyết định</strong><span class="wg-tag">10 mẫu ở bảng trên · dự đoán positive khi s ≥ t</span></div>
    <div class="wg-body wg-th">
      <div>
        <svg viewBox="0 0 ${W} ${H}" class="wg-line" role="img" aria-label="Điểm số của 10 mẫu trên trục từ 0 đến 1">
          <line x1="${L}" x2="${W - Rr}" y1="${H / 2}" y2="${H / 2}" class="ax"/>
          ${[0, 0.25, 0.5, 0.75, 1].map((v) => `<g><line x1="${X(v)}" x2="${X(v)}" y1="${H / 2 - 4}" y2="${H / 2 + 4}" class="ax"/><text x="${X(v)}" y="${H - 4}" text-anchor="middle">${v}</text></g>`).join("")}
          <rect class="th-zone" y="6" height="${H - 26}" rx="6"/>
          <line class="th-line" y1="4" y2="${H - 18}"/>
          ${DATA.map(([s, y]) => y
            ? `<circle class="pt pos" cx="${X(s)}" cy="${H / 2 - 22}" r="8"><title>positive, s = ${s}</title></circle>`
            : `<rect class="pt neg" x="${X(s) - 7}" y="${H / 2 + 15}" width="14" height="14" rx="3"><title>negative, s = ${s}</title></rect>`).join("")}
        </svg>
        <label class="wg-slider">Ngưỡng t <input type="range" min="0.05" max="1" step="0.05" value="0.5" aria-label="Ngưỡng"><output></output></label>
        <p class="small muted"><span class="key pos"></span> positive (hình tròn, phía trên) · <span class="key neg"></span> negative (hình vuông, phía dưới) · vùng tô = được dự đoán positive</p>
        <table class="wg-table wg-counts"><tbody></tbody></table>
      </div>
      <div class="wg-roc">
        <svg viewBox="0 0 ${RS} ${RS}" role="img" aria-label="Đường ROC, AUC = ${auc}">
          <line x1="${RX(0)}" y1="${RY(0)}" x2="${RX(1)}" y2="${RY(0)}" class="ax"/><line x1="${RX(0)}" y1="${RY(0)}" x2="${RX(0)}" y2="${RY(1)}" class="ax"/>
          <line x1="${RX(0)}" y1="${RY(0)}" x2="${RX(1)}" y2="${RY(1)}" class="diag"/>
          <polyline class="roc" points="${roc.map(([f, t]) => `${RX(f)},${RY(t)}`).join(" ")}"/>
          <circle class="roc-pt" r="6"/>
          <text x="${RX(0.5)}" y="${RS - 6}" text-anchor="middle">FPR</text>
          <text x="10" y="${RY(0.5)}" text-anchor="middle" transform="rotate(-90 10 ${RY(0.5)})">TPR (recall)</text>
          <text x="${RX(0) - 4}" y="${RY(0) + 4}" text-anchor="end">0</text><text x="${RX(0) - 4}" y="${RY(1) + 4}" text-anchor="end">1</text><text x="${RX(1)}" y="${RY(0) + 14}" text-anchor="middle">1</text>
        </svg>
        <p class="small">Đường ROC · <b>AUC = ${auc}</b><br><span class="muted">Chấm tròn là ngưỡng đang chọn.</span></p>
      </div>
    </div>`;
  const slider = host.querySelector("input[type=range]");
  const render = () => {
    const t = +slider.value, s = stats(t);
    const P = div(s.tp, s.tp + s.fp), R = s.tp / nPos, F1 = div(2 * s.tp, 2 * s.tp + s.fp + s.fn), FPR = s.fp / nNeg;
    slider.nextElementSibling.textContent = t.toFixed(2);
    const zx = X(Math.min(t, 1));
    host.querySelector(".th-line").setAttribute("x1", zx); host.querySelector(".th-line").setAttribute("x2", zx);
    const z = host.querySelector(".th-zone"); z.setAttribute("x", zx); z.setAttribute("width", Math.max(0, X(1) + 10 - zx));
    host.querySelectorAll(".pt").forEach((el, i) => el.classList.toggle("on", DATA[i][0] >= t));
    const c = host.querySelector(".roc-pt"); c.setAttribute("cx", RX(FPR)); c.setAttribute("cy", RY(R));
    host.querySelector(".wg-counts tbody").innerHTML = `
      <tr><th>TP</th><td>${s.tp}</td><th>FP</th><td>${s.fp}</td><th>Precision</th><td class="wg-v">${Number.isFinite(P) ? pct(P) : "—"}</td></tr>
      <tr><th>FN</th><td>${s.fn}</td><th>TN</th><td>${s.tn}</td><th>Recall</th><td class="wg-v">${pct(R)}</td></tr>
      <tr><td colspan="4" class="small muted">FPR = ${s.fp}/${nNeg} = ${pct(FPR)}</td><th>F1</th><td class="wg-v">${Number.isFinite(F1) ? pct(F1) : "—"}</td></tr>`;
  };
  slider.addEventListener("input", render);
  render();
}
