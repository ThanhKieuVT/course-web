// Thanh trên cùng (logo cỏ bốn lá) + chân trang (mèo ngủ), dùng chung cho mọi trang.
// Hình minh hoạ chỉ để trang trí nên đều có aria-hidden.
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
    <nav class="topnav"><a href="index.html">Các khoá</a><a href="graph.html">🕸️ Bản đồ kiến thức</a></nav>
  </div></div>`);

// Liên kết "bỏ qua" trỏ tới <main>; không đổi id sẵn có vì các script khác dùng id đó.
const main = document.querySelector("main");
if (main) { main.id ||= "main"; document.querySelector(".skip").href = `#${main.id}`; }

document.body.insertAdjacentHTML("beforeend", `
  <footer class="foot"><div class="wrap">
    <img src="img/cat-sleeping.svg" alt="" aria-hidden="true" width="96" height="48">
    <p>Mỗi ngày một chút, rồi sẽ tới. <span class="muted">Mèo ngủ rồi, mình học tiếp nhé.</span></p>
  </div></footer>`);
