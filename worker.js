/*
 * Statistical Fundamentals, the web version: the worker that runs the laboratory in Python.
 *
 * Pyodide (CPython compiled to WebAssembly) from jsDelivr, at the exact version web/build.py stamps here, with NumPy
 * and matplotlib, all asked for at once with app.zip, the application's own package (the cores, explorers/, the catalogs), web/bridge.py,
 * web/faces.py and the faces of the figure (fonts/: Selawik), unpacked into Pyodide's file system. The faces are added
 * to matplotlib's font manager (faces.register) before the bridge is imported, since explorers/panels.py resolves its
 * faces once, at import: the figure is then set in Selawik, as the page. Every number and every picture comes from that
 * Python code, the desktop's: the page (app.js) only shows them. The worker keeps the page from freezing while Python
 * computes.
 *
 * Messages from the page: {type: "start", build}, then {type: "ask", id, request} (a request of bridge.Bridge.handle).
 * Messages to the page: {type: "progress", stage, fraction}, {type: "ready"}, {type: "failed", error}, and
 * {type: "reply", id, text, meta, pixels, blockPixels} (the view as JSON text, the figure's geometry as JSON text, and
 * its RGBA pixels as a transferred ArrayBuffer, or null when the picture on the page is still the right one; the pixels
 * of each block of the column drawn anew, {key: ArrayBuffer}, transferred too, their geometry in meta.blocks; a step's
 * small window asked for comes the same way, under "popover:" and its key, its geometry in meta.popover).
 */
"use strict";
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.29.5/full/";
const LOCK = {"info":{"abi_version":"2025_0","arch":"wasm32","platform":"emscripten_4_0_9","python":"3.13.2"},"packages":{"numpy":{"depends":[],"file_name":"numpy-2.2.5-cp313-cp313-pyemscripten_2025_0_wasm32.whl","imports":[],"install_dir":"site","name":"numpy","package_type":"package","sha256":"800c98edc0c864dfa49f07005680c699b4b42b84eae1f8cb19d35b3634e7f05c","unvendored_tests":false,"version":"2.2.5"},"matplotlib":{"depends":["contourpy","cycler","kiwisolver","numpy","packaging","pillow","pyparsing","python-dateutil"],"file_name":"matplotlib-3.8.4-cp313-cp313-pyemscripten_2025_0_wasm32.whl","imports":[],"install_dir":"site","name":"matplotlib","package_type":"package","sha256":"b919d426f1703c055b3c12a06871af40b8eb07d82339f4f9d7e45279fd93e81f","unvendored_tests":true,"version":"3.8.4"},"contourpy":{"depends":["numpy"],"file_name":"contourpy-1.3.1-cp313-cp313-pyemscripten_2025_0_wasm32.whl","imports":[],"install_dir":"site","name":"contourpy","package_type":"package","sha256":"65f63bc91d211c5d44e2e81dab7397b2da5f195688cf2785586be3cba6d732a7","unvendored_tests":false,"version":"1.3.1"},"cycler":{"depends":["six"],"file_name":"cycler-0.12.1-py3-none-any.whl","imports":[],"install_dir":"site","name":"cycler","package_type":"package","sha256":"6eedeaff76b9be1d5e5b759fa9b84c3b384b3684cabea98defd97e974112865f","unvendored_tests":false,"version":"0.12.1"},"six":{"depends":[],"file_name":"six-1.17.0-py2.py3-none-any.whl","imports":[],"install_dir":"site","name":"six","package_type":"package","sha256":"bc830cfdc71a224b6d0e4337183a87ea53f21b6623deca5771ee3bc866fd8da2","unvendored_tests":false,"version":"1.17.0"},"kiwisolver":{"depends":[],"file_name":"kiwisolver-1.4.8-cp313-cp313-pyemscripten_2025_0_wasm32.whl","imports":[],"install_dir":"site","name":"kiwisolver","package_type":"package","sha256":"23e3ec0666ab7e747f902c18f9009103b094c8424458aaeeb2504338dac9100f","unvendored_tests":false,"version":"1.4.8"},"packaging":{"depends":[],"file_name":"packaging-26.2-py3-none-any.whl","imports":[],"install_dir":"site","name":"packaging","package_type":"package","sha256":"7a0e80a4de677fefa2782ea4d34063708a3ac3d54469298f22cedcc4c7bebb4b","unvendored_tests":false,"version":"26.2"},"pillow":{"depends":[],"file_name":"pillow-11.3.0-cp313-cp313-pyemscripten_2025_0_wasm32.whl","imports":[],"install_dir":"site","name":"Pillow","package_type":"package","sha256":"57d88e2ac283c21830b4ee920cb73fbbf5c46df62d967089fce5fec46548bd7b","unvendored_tests":false,"version":"11.3.0"},"pyparsing":{"depends":[],"file_name":"pyparsing-3.2.1-py3-none-any.whl","imports":[],"install_dir":"site","name":"pyparsing","package_type":"package","sha256":"67a97ce758343bf6e651a1cc63731f19fd6720a2d6617eab71528021552ee3dc","unvendored_tests":false,"version":"3.2.1"},"python-dateutil":{"depends":["six"],"file_name":"python_dateutil-2.9.0.post0-py2.py3-none-any.whl","imports":[],"install_dir":"site","name":"python-dateutil","package_type":"package","sha256":"1fe3a0346ef21bc85b295227256d6aed72aa8116178b019fc5ae5d57fbd213cf","unvendored_tests":false,"version":"2.9.0.post0"}}};                   // web/pyodide-lock.json: the packages asked for, each with its SHA-256
const APP_DIR = "/home/pyodide/app";
let pyodide = null;
let bridge = null;

function progress(stage, fraction) {
  postMessage({ type: "progress", stage, fraction });
}

// Everything is asked for at once, so the stage shown is the first whose file is not here yet, in the order they are named.
const FILES = [["python", 0.03, "/pyodide.asm.wasm"], ["numpy", 0.4, "/numpy-"], ["matplotlib", 0.55, "/matplotlib-"],
               ["app", 0.85, "/app.zip"]];
function arrivals() {
  progress(FILES[0][0], FILES[0][1]);
  if (typeof PerformanceObserver === "undefined") return null;
  const left = FILES.slice();
  let shown = left[0];
  const here = new Set();
  const watch = new PerformanceObserver((list) => {
    for (const { name } of list.getEntries()) for (const file of FILES) if (name.includes(file[2])) here.add(file);
    while (left.length > 1 && here.has(left[0])) left.shift();
    if (left[0] !== shown) progress((shown = left[0])[0], shown[1]);
  });
  watch.observe({ type: "resource", buffered: true });
  return watch;
}

async function start(build) {
  const watch = arrivals();
  const app = fetch("app.zip?v=" + encodeURIComponent(build)).then((response) => {
    if (!response.ok) throw new Error("app.zip: " + response.status + " " + response.statusText);
    return response.arrayBuffer();
  });
  app.catch(() => {});                                              // told below, where it is waited for
  importScripts(PYODIDE + "pyodide.js");
  pyodide = await loadPyodide({ indexURL: PYODIDE, packages: ["numpy", "matplotlib"], lockFileContents: LOCK, packageBaseUrl: PYODIDE });
  if (watch) watch.disconnect();
  progress("app", 0.85);
  pyodide.unpackArchive(await app, "zip", { extractDir: APP_DIR });
  progress("cover", 0.93);
  pyodide.runPython(
    "import sys\n" +
    "sys.path.insert(0, '" + APP_DIR + "')\n" +
    "import matplotlib\n" +
    "matplotlib.use('Agg')\n" +
    "import faces\n" +
    "faces.register('" + APP_DIR + "/fonts')\n"          // Selawik, before the bridge imports explorers/panels.py
  );
  bridge = pyodide.pyimport("bridge").Bridge();
}

function copied(array) {
  // An RGBA picture of the bridge (a NumPy array) copied out of WebAssembly's memory into an ArrayBuffer.
  const view = array.getBuffer("u8clamped");
  try {
    return new Uint8ClampedArray(view.data).buffer;
  } finally {
    view.release();
    array.destroy();
  }
}

function ask(id, request) {
  const result = bridge.handle(JSON.stringify(request));
  let text, meta, pixels = null;
  const blockPixels = {};
  const transfer = [];
  try {
    text = result.get(0);
    meta = result.get(2);
    const array = result.get(1);
    if (array !== undefined && array !== null) {
      pixels = copied(array);
      transfer.push(pixels);
    }
    const blocks = result.get(3);                                   // [(key, pixels)] of the blocks drawn anew
    if (blocks !== undefined && blocks !== null) {
      try {
        for (let i = 0; i < blocks.length; i++) {
          const pair = blocks.get(i);
          try {
            const buffer = copied(pair.get(1));
            blockPixels[pair.get(0)] = buffer;
            transfer.push(buffer);
          } finally {
            pair.destroy();
          }
        }
      } finally {
        blocks.destroy();
      }
    }
  } finally {
    result.destroy();
  }
  postMessage({ type: "reply", id, text, meta, pixels, blockPixels }, transfer);
}

onmessage = async (event) => {
  const message = event.data;                                       // only the page that made this worker can post here
  if (!message || typeof message !== "object") return;
  if (message.type === "start") {
    if (pyodide !== null) return;                                   // started once
    pyodide = false;
    try {
      await start(message.build);
      postMessage({ type: "ready" });
    } catch (error) {
      postMessage({ type: "failed", error: String(error && error.message ? error.message : error) });
    }
  } else if (message.type === "ask" && bridge !== null && Number.isInteger(message.id)) {
    try {
      ask(message.id, message.request);
    } catch (error) {
      postMessage({ type: "reply", id: message.id, text: null, meta: "{}", pixels: null, blockPixels: {},
                    error: String(error && error.stack ? error.stack : error) });
    }
  }
};
