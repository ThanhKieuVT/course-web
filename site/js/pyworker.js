// Chạy Python (Pyodide) trong Web Worker: không làm đơ trang, không đọc được localStorage
// (nơi giữ phiên đăng nhập), và trang chính có thể dừng hẳn worker khi code chạy quá lâu.
//
// Pyodide tải từ CDN, ghim phiên bản. File chính pyodide.mjs được kiểm tra mã băm SHA-384
// trước khi chạy; các gói (numpy...) được Pyodide tự kiểm tra sha256 theo pyodide-lock.json.
// Đổi phiên bản: sửa PYODIDE_VERSION rồi tính lại mã băm:
//   curl -s https://cdn.jsdelivr.net/pyodide/v<phiên bản>/full/pyodide.mjs | openssl dgst -sha384 -binary | openssl base64 -A
const PYODIDE_VERSION = "314.0.8";
const PYODIDE_HASH = "sha384-VR+eYp8LZKGhhQ7Nql3TONJIMizM0VRxz87k6V7IyuQHElicjy7ULmkOuB2LFR3b";
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const HOME = "/home/pyodide/project";

let py = null;
const post = (type, data = {}) => postMessage({ type, ...data });

async function boot(packages) {
  post("status", { text: "Đang tải Python (lần đầu mất khoảng 10–30 giây)…" });
  const buf = await (await fetch(`${INDEX_URL}pyodide.mjs`)).arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-384", buf));
  const got = "sha384-" + btoa(String.fromCharCode(...digest));
  if (got !== PYODIDE_HASH) throw new Error("Thư viện Python tải về không khớp mã băm, đã dừng để an toàn.");
  const { loadPyodide } = await import(URL.createObjectURL(new Blob([buf], { type: "text/javascript" })));
  py = await loadPyodide({ indexURL: INDEX_URL });
  py.setStdout({ batched: (s) => post("out", { text: s + "\n" }) });
  py.setStderr({ batched: (s) => post("out", { text: s + "\n", err: true }) });
  if (packages?.length) {
    post("status", { text: `Đang tải gói ${packages.join(", ")}…` });
    await py.loadPackage(packages, { messageCallback: () => {} });
  }
}

function writeFiles(files) {
  for (const [rel, text] of Object.entries(files)) {
    const path = `${HOME}/${rel}`;
    const parts = path.split("/").slice(1, -1);
    let dir = "";
    for (const p of parts) { dir += `/${p}`; try { py.FS.mkdir(dir); } catch { /* đã có */ } }
    py.FS.writeFile(path, text);
  }
}

// Mã Python chạy mỗi lần: dọn module cũ để lần chạy sau dùng đúng code mới nhất.
const PRELUDE = (moduleName, editPath) => `
import sys, os, importlib, importlib.util
os.chdir(${JSON.stringify(HOME)})
for _m in [m for m in list(sys.modules) if m.startswith("test_") or m == ${JSON.stringify(moduleName)}]:
    del sys.modules[_m]
importlib.invalidate_caches()
def load_student():
    spec = importlib.util.spec_from_file_location(${JSON.stringify(moduleName)}, ${JSON.stringify(`${HOME}/${editPath}`)})
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod
`;

const RUN_TESTS = (testsDir) => `
import io, json, unittest
_buf = io.StringIO()
_suite = unittest.defaultTestLoader.discover(${JSON.stringify(testsDir)}, top_level_dir=${JSON.stringify(testsDir)})
_res = unittest.TextTestRunner(stream=_buf, verbosity=2).run(_suite)
json.dumps({"output": _buf.getvalue(), "run": _res.testsRun, "failures": len(_res.failures),
            "errors": len(_res.errors), "skipped": len(_res.skipped), "ok": _res.wasSuccessful()})
`;

onmessage = async ({ data }) => {
  try {
    if (!py) await boot(data.packages);
    post("status", { text: data.cmd === "test" ? "Đang chạy test…" : "Đang chạy…" });
    writeFiles(data.files);
    const ns = py.globals.get("dict")();
    await py.runPythonAsync(PRELUDE(data.module, data.edit), { globals: ns });
    if (data.cmd === "test") {
      const out = await py.runPythonAsync(RUN_TESTS(data.tests), { globals: ns });
      post("done", { result: JSON.parse(out) });
    } else {
      await py.runPythonAsync(data.code, { globals: ns });
      post("done", { result: null });
    }
    ns.destroy();
  } catch (e) {
    // Lỗi Python: chỉ giữ phần traceback từ code của người học cho dễ đọc
    const msg = String(e.message || e);
    const i = msg.indexOf('File "<exec>"');
    post("error", { text: i > 0 ? `Traceback (most recent call last):\n  ${msg.slice(i)}` : msg });
  }
};
