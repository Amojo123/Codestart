const $ = (s) => document.querySelector(s);
const names = { html: "HTML", css: "CSS", javascript: "JavaScript", python: "Python" };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let done = [];
try { done = JSON.parse(localStorage.getItem("done")) || []; } catch {}

async function get(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error();
  return r.json();
}

async function drawNav() {
  try {
    const list = await get("/api/lessons?q=" + encodeURIComponent($("#search").value));
    $("#nav").innerHTML = Object.keys(names).map((t) => {
      const items = list.filter((l) => l.track === t);
      return items.length ? `<h2 class="${t}">${names[t]}</h2>` + items.map((l) =>
        `<a href="#${l.id}" ${location.hash === "#" + l.id ? 'aria-current="page"' : ""}>${esc(l.title)}${done.includes(l.id) ? " ✓" : ""}</a>`).join("") : "";
    }).join("") || "<p>No lessons match. Try another word.</p>";
  } catch { $("#nav").textContent = "Could not load lessons. Refresh the page."; }
}

async function drawLesson() {
  const id = location.hash.slice(1);
  if (!id) {
    $("#main").innerHTML = `<h1>Write your first line of code today</h1><p>Read a short lesson, change the example, and run it in your browser.</p><p><a href="#html-basics">Start with HTML</a></p>`;
    return;
  }
  let l;
  try { l = await get("/api/lessons?id=" + encodeURIComponent(id)); }
  catch { $("#main").textContent = "Could not load that lesson. Pick another from the list."; return; }
  const web = l.track === "html" || l.track === "css";
  $("#main").innerHTML = `<h1>${esc(l.title)}</h1>${l.body.map((p) => `<p>${esc(p)}</p>`).join("")}
    <p><strong>Your turn:</strong> ${esc(l.task)}</p>
    <textarea id="code" spellcheck="false" aria-label="Code editor"></textarea>
    <button id="run">Run code</button><button id="mark">Mark as done</button>
    ${l.track === "python" ? '<pre id="out"></pre>' : '<iframe id="frame" sandbox="allow-scripts" title="Result"></iframe>'}`;
  $("#code").value = l.code;
  $("#run").onclick = () => {
    const code = $("#code").value;
    if (l.track === "python") return runPython(code);
    $("#frame").srcdoc = web ? code : `<pre id="o"></pre><script>
      console.log=(...a)=>o.textContent+=a.join(" ")+"\\n";
      onerror=(m)=>console.log("Error:",m);<\/script><script>${code}<\/script>`;
  };
  $("#mark").onclick = () => {
    if (!done.includes(id)) done.push(id);
    try { localStorage.setItem("done", JSON.stringify(done)); } catch {}
    drawNav();
  };
}

let pyodide;
function loadScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = () => { s.remove(); fail(new Error("Could not download Python. Check your connection.")); };
    document.head.append(s);
  });
}
async function runPython(code) {
  const out = $("#out");
  out.textContent = "Loading Python (the first run takes a while)...";
  try {
    if (!pyodide) {
      if (!window.loadPyodide) await loadScript("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");
      pyodide = await loadPyodide();
    }
    let text = "";
    pyodide.setStdout({ batched: (s) => (text += s + "\n") });
    await pyodide.runPythonAsync(code);
    out.textContent = text || "Finished with no output.";
  } catch (e) { out.textContent = e.message; }
}

$("#search").oninput = drawNav;
onhashchange = () => { drawNav(); drawLesson(); };
drawNav(); drawLesson();
