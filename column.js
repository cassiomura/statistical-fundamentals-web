/*
 * Statistical Fundamentals, the web version: a step's block in the column, set by the page from the values of
 * statistical_fundamentals/explorers/drawn_column.py: the table of the simulated designs, the coefficient of prognosis over its
 * check (or the competition), the optimum, the steps of the RDO.
 *
 * No method here: every number comes written; what this file computes is where a point of the check stands. A design under the
 * mouse in the map, in a 3D view or here is one design, lit in all of them (Figures.watch).
 */
"use strict";
window.Column = (() => {
  const { pen } = window.Figures;
  const { make, said, tipped } = pen;
  const NS = "http://www.w3.org/2000/svg";
  const CHECK = { left: 34, right: 3, top: 5, bottom: 22, dot: 2.6, near: 14 };     // the check's room around its square, its marks

  let sent = {};                         // the step's blocks, as they came last: their key to their content
  let shown = {};                        // what is on the page: a block's key to {node, content, lit(design), again()}
  let hovered = null, ask = () => {};

  const cell = (tag, props, ...children) => make(tag, props, ...children);
  const row = (props, ...cells) => make("tr", props, ...cells);
  function drawn(name, attributes, text) {
    const node = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // ---------------------------------------------------------------- the designs: a table the browser scrolls
  function designs(content) {
    const last = content.heads.length - content.outputs;
    const wide = (k) => (k === 0 ? "10%" : k >= last && content.outputs === 1 ? 1.25 : 1);
    const parts = content.heads.slice(1).reduce((sum, _head, k) => sum + wide(k + 1), 0);
    const table = make("table", { class: "set-designs" },
      make("colgroup", {}, ...content.heads.map((_head, k) => make("col", { style: "width:" + (k ? (82 * wide(k) / parts).toFixed(2) + "%" : wide(0)) })), make("col", { style: "width:8%" })),
      make("thead", {}, row({}, ...content.heads.map((head) => cell("th", { scope: "col" }, ...said(head, 14))), cell("th", { "aria-hidden": "true" }))));
    const body = make("tbody", {}), rows = content.rows.map((texts, i) => row({ "data-design": String(i), class: i === content.lit ? "lit" : "" },
      ...texts.map((text) => cell("td", {}, text)), cell("td", {}, make("i", { "aria-hidden": "true" }))));
    body.append(...rows);
    table.append(body);
    const node = make("div", { class: "set-scroll", tabindex: "0" }, table);
    let inks = "", near = null;
    node.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      const on = event.target.closest && event.target.closest("[data-design]");
      pen.hover(on ? Number(on.dataset.design) : null);
    });
    node.addEventListener("pointerleave", () => pen.hover(null));
    const into = (i) => {                // a row out of sight brought in, the headings standing over the rows
      const one = rows[i], over = table.tHead.offsetHeight;
      if (!one) return;
      if (one.offsetTop - over < node.scrollTop) node.scrollTop = one.offsetTop - over;
      else if (one.offsetTop + one.offsetHeight > node.scrollTop + node.clientHeight) node.scrollTop = one.offsetTop + one.offsetHeight - node.clientHeight;
    };
    return { node, came: () => { if (content.rest !== null) into(content.rest); },
      again() {                          // each design's own colour, the map's
        const now = rows.map((_row, i) => pen.tone(i)), key = now.map((one) => one.ink + one.failed).join();
        if (key === inks) return;
        inks = key;
        now.forEach((one, i) => {
          const dot = rows[i].lastChild.firstChild;
          dot.classList.toggle("failed", one.failed);
          dot.style.background = one.failed ? "" : one.ink;
        });
      },
      lit(design) {
        if (near !== null && rows[near]) rows[near].classList.remove("near");
        near = design;
        if (near === null || !rows[near]) return;
        rows[near].classList.add("near");
        if (!node.matches(":hover")) into(near);
      } };
  }

  // ---------------------------------------------------------------- the coefficient of prognosis, its bar, its check
  const bar = (share) => make("div", { class: "set-bar", "aria-hidden": "true" }, make("i", { style: "width:" + (100 * share).toFixed(1) + "%" }));
  function prognosis(content) {
    const several = content.cops.length > 1, one = content.cops[content.shown], parts = [];
    if (several) {
      parts.push(make("div", { class: "segmented set-cops", role: "group" }, ...content.cops.map((cop, k) => {
        const on = make("button", { class: "segment" + (k === content.shown ? " checked" : "") + (cop.poor ? " poor" : ""), type: "button", "aria-pressed": String(k === content.shown) },
                        make("span", { class: "set-name" }, cop.name), " " + cop.said);
        on.addEventListener("click", () => { if (k !== content.shown) ask("response", k); });
        return on;
      })));
    } else if (!content.contest) {
      parts.push(make("div", { class: "set-number" + (one.poor ? " poor" : "") }, make("b", {}, one.said)));
    }
    if (content.contest) {
      const list = make("button", { class: "set-contest", type: "button" }, ...content.contest.map((entry) => make("span", { class: "set-entry" + (entry.first ? " lit" : "") },
        make("span", {}, entry.name), make("b", {}, entry.said === "\u2014" ? content.none : entry.said), bar(entry.share))));
      list.addEventListener("click", () => ask("contest", 0));
      return { node: make("div", { class: "set-prognosis" }, ...parts, list) };
    }
    parts.push(bar(one.share));
    if (content.cannot) parts.push(make("p", { class: "set-cannot" }, content.cannot));
    const chart = content.check && checked(content.check);
    if (chart) parts.push(chart.node);
    return { node: make("div", { class: "set-prognosis" }, ...parts), lit: chart && chart.lit, again: chart && chart.again };
  }
  function checked(check) {
    const node = make("div", { class: "set-check" }), svg = drawn("svg", { role: "img", "aria-label": check.names[1] + " \u00d7 " + check.names[0] });
    const [low, high] = check.window, part = (v) => (v - low) / (high - low);
    let size = "", places = [], dots = [], near = null;
    node.append(svg);
    function draw() {
      const wide = node.clientWidth, tall = node.clientHeight;
      if (!wide || !tall || size === wide + "x" + tall) return;
      size = wide + "x" + tall;
      const right = wide - CHECK.right, foot = tall - CHECK.bottom;
      const x = (v) => CHECK.left + part(v) * (right - CHECK.left), y = (v) => foot - part(v) * (foot - CHECK.top);
      const ticks = check.ticks.filter((v) => part(v) > 0.01 && part(v) < 0.99), lines = drawn("g", { class: "lines" }), numbers = drawn("g", { class: "numbers" });
      for (const v of ticks) {
        lines.append(drawn("path", { d: `M${x(v).toFixed(1)} ${CHECK.top}V${foot}M${CHECK.left} ${y(v).toFixed(1)}H${right}` }));
        numbers.append(drawn("text", { x: x(v).toFixed(1), y: tall - 6, "text-anchor": "middle" }, pen.written(v)),
                       drawn("text", { x: CHECK.left - 6, y: (y(v) + 4).toFixed(1), "text-anchor": "end" }, pen.written(v)));
      }
      numbers.append(drawn("text", { class: "name", x: CHECK.left + 6, y: CHECK.top + 12 }, check.names[1]),
                     drawn("text", { class: "name", x: right - 4, y: foot - 7, "text-anchor": "end" }, check.names[0]));
      const marks = [drawn("path", { class: "same", d: `M${CHECK.left} ${foot}L${right} ${CHECK.top}` })];
      if (check.limit !== null && part(check.limit) > 0 && part(check.limit) < 1) {
        marks.push(drawn("path", { class: "limit", d: `M${x(check.limit).toFixed(1)} ${CHECK.top}V${foot}M${CHECK.left} ${y(check.limit).toFixed(1)}H${right}` }));
      }
      places = check.points.map(([a, b]) => [x(a), y(b)]);
      dots = places.map(([a, b]) => drawn("circle", { cx: a.toFixed(1), cy: b.toFixed(1), r: CHECK.dot }));
      svg.setAttribute("viewBox", `0 0 ${wide} ${tall}`);
      svg.replaceChildren(lines, ...marks, drawnAll("dots", dots), numbers);
      lit(near);
    }
    const drawnAll = (name, nodes) => { const group = drawn("g", { class: name }); group.append(...nodes); return group; };
    function lit(design) {
      if (near !== null && dots[near]) dots[near].classList.remove("near");
      near = design;
      if (near === null || !dots[near]) return;
      dots[near].classList.add("near");
      dots[near].parentNode.append(dots[near]);
    }
    node.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      const box = node.getBoundingClientRect();
      pen.hover(pen.nearest(places.map((at, i) => ({ i, at })), [event.clientX - box.left, event.clientY - box.top]), true);
    });
    node.addEventListener("pointerleave", () => pen.hover(null));
    if (window.ResizeObserver) new ResizeObserver(draw).observe(node);
    return { node, lit, again: draw };
  }

  // ---------------------------------------------------------------- the optimum
  function optimum(content) {
    const muted = (text) => (content.unknown.includes(text) ? " unknown" : "");
    const star = drawn("svg", { viewBox: "0 0 12 12", class: "set-star", "aria-hidden": "true" });
    star.append(drawn("path", { d: "M6 .6 7.6 4.2 11.5 4.6 8.6 7.2 9.4 11 6 9 2.6 11 3.4 7.2.5 4.6 4.4 4.2Z" }));
    const head = row({}, cell("td", {}), cell("th", { scope: "col" }, star, content.heads[0]),
                     cell("th", { scope: "col" }, make("i", { class: "set-ring", "aria-hidden": "true" }), content.heads[1]));
    const rows = content.rows.map((one) => row({ class: one.kind }, cell("th", { scope: "row" }, ...said(one.name, 15), one.unit ? make("small", {}, " [" + one.unit + "]") : ""),
      cell("td", {}, ...one.found.flatMap((text, k) => [k ? make("span", { class: "unknown" }, " | ") : "", make("span", { class: "value" + muted(text) }, text)])),
      cell("td", {}, make("span", { class: "value" + muted(one.true) }, one.true))));
    const won = content.gained.map(([name, value, kind]) => make("p", { class: "set-foot " + kind }, make("span", {}, name), make("span", {}, value)));
    // what the study won comes under the rest: in a window too low for the whole column it is brought on screen, once the
    // column's foot has its new height too
    const came = won.length ? () => requestAnimationFrame(() => won[won.length - 1].scrollIntoView({ block: "nearest" })) : null;
    return { came, node: make("div", { class: "set-optimum" }, make("table", {}, make("thead", {}, head), make("tbody", {}, ...rows)),
                        make("p", { class: "set-foot" }, make("span", {}, content.steps[0]), make("span", {}, content.steps[1])),
                        ...won) };
  }

  // ---------------------------------------------------------------- the steps of the RDO: a press puts one in focus
  function rdo(content) {
    const rows = content.rows.map((texts, k) => {
      const one = row({ class: k === content.lit ? "lit" : "", tabindex: "0", role: "button", "aria-pressed": String(k === content.lit) }, ...texts.map((text) => cell("td", {}, text)),
                      cell("td", { class: content.held[k] ? "held" : "short" }, content.held[k] ? "\u2713" : "\u2717"));
      one.addEventListener("click", () => ask("focus", k));
      one.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); ask("focus", k); } });
      return one;
    });
    return { node: make("div", { class: "set-rdo" },
      make("table", {}, make("thead", {}, row({}, ...content.heads.map((head) => cell("th", { scope: "col" }, head)), cell("th", { "aria-hidden": "true" }))), make("tbody", {}, ...rows)),
      ...content.said.map((text, k) => make("p", { class: k ? "set-answer" : "set-foot" }, text))) };
  }

  const KINDS = { designs, prognosis, optimum, rdo };

  // ---------------------------------------------------------------- the page's way in
  // The values of the step, and the cards of its blocks as app.js laid them out; whether a block was made again: the column fits anew
  function show(drawing, cards) {
    let made = false;
    const came = drawing.parts && drawing.parts.column;
    if (came) sent = came.column;
    for (const [key, content] of Object.entries(sent)) {
      const card = cards && cards[key];
      if (!card || !card.set) continue;
      let now = shown[key];
      if (!now || now.content !== content || now.node.parentNode !== card.set) {
        made = true;
        const place = now && now.content.kind === content.kind && now.node.parentNode === card.set ? now.node.scrollTop : null;
        now = shown[key] = Object.assign({ content }, KINDS[content.kind](content));
        card.set.dataset.kind = content.kind;
        card.set.replaceChildren(now.node);
        if (place !== null) now.node.scrollTop = place;
        if (now.came) now.came();
        if (now.lit) now.lit(hovered);
      }
      if (now.again) now.again();
    }
    for (const key of Object.keys(shown)) if (!sent[key]) delete shown[key];
    return made;
  }
  window.Figures.watch((design) => {
    if (design === hovered) return;
    hovered = design;
    for (const now of Object.values(shown)) if (now.lit) now.lit(design);
  });

  // The keys of the step's blocks, those that come with `drawing` or the last that came
  const keys = (drawing) => Object.keys(drawing && drawing.parts && drawing.parts.column ? drawing.parts.column.column : sent);

  return { show, keys, listen(told) { ask = told; } };
})();
