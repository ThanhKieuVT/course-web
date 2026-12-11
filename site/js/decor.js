// Thanh trên cùng (logo, menu, tài khoản) + chân trang (mèo ngủ), dùng chung cho mọi trang.
import { authReady, configured, state, activeRole, setActiveRole, signOut, ROLE_LABEL, displayName } from "./auth.js";
import { escapeHtml } from "./common.js";

const fav = document.createElement("link");
fav.rel = "icon";
fav.href = "img/favicon.svg";
document.head.append(fav);

document.body.insertAdjacentHTML("afterbegin", `
  <a class="skip" href="#main">Bỏ qua tới nội dung</a>
  <div class="topbar"><div class="wrap">
    <a class="brand" href="index.html">
      <span class="brand-mark"><img src="img/clover.svg" alt="" width="22" height="22"></span>
      <span><b>Bài học tương tác</b><small>học chậm mà chắc 🍀</small></span>
    </a>
    <nav class="topnav"><a href="index.html">Các khoá</a><a href="graph.html">🕸️ Bản đồ kiến thức</a><span id="account" class="account"></span></nav>
  </div></div>`);

// Liên kết "bỏ qua" trỏ tới <main>; không đổi id sẵn có vì các script khác dùng id đó.
const main = document.querySelector("main");
if (main) { main.id ||= "main"; document.querySelector(".skip").href = `#${main.id}`; }

document.body.insertAdjacentHTML("beforeend", `
  <footer class="foot"><div class="wrap">
    <img src="img/cat-sleeping.svg" alt="" aria-hidden="true" width="96" height="48">
    <p>Mỗi ngày một chút, rồi sẽ tới. <span class="muted">Mèo ngủ rồi, mình học tiếp nhé.</span></p>
  </div></footer>`);

// Menu theo vai trò đang dùng. Chỉ để điều hướng; quyền thật do cơ sở dữ liệu kiểm tra.
const MENU = {
  student: [["exams.html", "📝 Bài kiểm tra"], ["account.html", "📈 Tiến độ của tôi"]],
  teacher: [["manage.html", "🛠️ Trang quản trị"], ["dashboard.html", "📊 Bảng điểm lớp"], ["exam-admin.html", "🧪 Soạn bài kiểm tra"], ["account.html", "👤 Tài khoản"]],
  admin: [["manage.html", "🛠️ Trang quản trị"], ["dashboard.html", "📊 Bảng điểm lớp"], ["exam-admin.html", "🧪 Soạn bài kiểm tra"], ["admin.html", "🛡️ Phân quyền"], ["account.html", "👤 Tài khoản"]],
};

async function renderAccount() {
  const box = document.getElementById("account");
  if (!configured) return;  // chưa bật đăng nhập: giữ web như cũ
  await authReady;
  if (!state.user) {
    const next = encodeURIComponent(location.pathname.split("/").pop() + location.search);
    box.innerHTML = `<a class="login-btn" href="login.html?next=${next}">Đăng nhập</a>`;
    return;
  }
  const role = activeRole();
  const switcher = state.roles.length > 1
    ? `<select id="role-select" aria-label="Vai trò đang dùng">${state.roles.map((r) => `<option value="${r}" ${r === role ? "selected" : ""}>${ROLE_LABEL[r]}</option>`).join("")}</select>`
    : `<span class="role-pill">${ROLE_LABEL[role]}</span>`;
  box.innerHTML = `
    <details class="user-menu"><summary><span class="avatar">${escapeHtml(displayName(state.profile).slice(0, 1).toUpperCase())}</span>
      <span class="uname">${escapeHtml(displayName(state.profile))}</span><span class="role-pill">${ROLE_LABEL[role]}</span></summary>
      <div class="menu-pop">
        <div class="menu-head"><b>${escapeHtml(displayName(state.profile))}</b><small>${escapeHtml(state.profile.email)}</small></div>
        <div class="menu-role">Vai trò đang dùng: ${switcher}</div>
        ${(MENU[role] || MENU.student).map(([href, label]) => `<a href="${href}">${label}</a>`).join("")}
        <span id="sync-status" class="sync"></span>
        <button type="button" class="ghost" id="logout">Đăng xuất</button>
      </div></details>`;
  document.getElementById("logout").addEventListener("click", () => signOut());
  document.getElementById("role-select")?.addEventListener("change", async (e) => {
    try { await setActiveRole(e.target.value); location.reload(); }
    catch (err) { alert(err.message); e.target.value = role; }
  });
}
renderAccount();
