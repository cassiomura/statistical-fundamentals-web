/*
 * Statistical Fundamentals, the web version: what a bench of TWO OBJECTIVES adds to the figure the page draws (figures.js), from
 * the values of statistical_fundamentals/explorers/drawn_front.py.
 *
 * In the step's column, the objective space: each design by its two objectives, the white mark the one of the design space and
 * of the two surfaces, the region better than it in both; on step 2 the check of the cross-validation beside it. Under the
 * design space, how much of it is better in both, and, once NSGA-II has run on the metamodels, the walk along its front.
 *
 * No method here: which design beats which, the front and the share come computed. The lattice behind the front is the image of
 * the two grids of the surfaces, drawn only with the walk: earlier it would tell the answer.
 */
"use strict";
(() => {
  const { pen, drawStrip } = window.Figures;
  const { INK, make, tipped, part, stroke, disc, write, symbol, clamp, written } = pen;
  const chart = (name) => {
    const canvas = make("canvas", { class: "drawn-objectives", role: "img" }), title = make("h3", {});
    return { canvas, title, node: part("drawn-panel " + name, title, part("drawn-hold", canvas)), box: null };
  };
  const space = chart("space"), check = chart("agreed");
  let scene = null, held = false;

  // ---------------------------------------------------------------- a small plane: its frame, its numbers, its names
  function frame(chart, window_, ticks) {
    const [ctx, size] = pen.cleared(chart.canvas);
    ctx.font = "11px " + getComputedStyle(chart.canvas).fontFamily;
    const left = Math.max(30, ...ticks[1].map((value) => Math.ceil(ctx.measureText(written(value)).width) + 10));     // room for the widest number
    const box = chart.box = { x: left, y: 7, w: Math.max(size.wide - left - 8, 20), h: Math.max(size.tall - 27, 20) };
    if (box.h < 90 || box.w < 130) ticks = [box.w < 130, box.h < 90].map((few, axis) => (few ? [ticks[axis][0], ticks[axis][ticks[axis].length - 1]] : ticks[axis]));
    const at = ([u, v]) => [box.x + u * box.w, box.y + (1 - v) * box.h], part = (axis, value) => (value - window_[axis][0]) / (window_[axis][1] - window_[axis][0]);
    ctx.strokeStyle = INK.frame;
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
    for (const value of ticks[0]) {
      const x = at([part(0, value), 0])[0];
      stroke(ctx, [[x, box.y + box.h], [x, box.y + box.h + 4]], INK.tick);
      write(ctx, written(value), x, box.y + box.h + 12, "center", null, 11);
    }
    for (const value of ticks[1]) {
      const y = at([0, part(1, value)])[1];
      stroke(ctx, [[box.x, y], [box.x - 4, y]], INK.tick);
      write(ctx, written(value), box.x - 7, y, "right", null, 11);
    }
    return { ctx, box, at, part, shown: ticks };
  }
  const clear = (ticks, part) => {       // the middle of the widest room between two numbers of an axis
    const at = ticks.map(part);
    return at.slice(1).map((v, k) => [v - at[k], (v + at[k]) / 2]).sort((p, q) => q[0] - p[0])[0] || [1, 0.5];
  };

  function drawSpace(point, hovered) {
    const own = scene.space, { ctx, box, at, part, shown } = frame(space, own.window, own.ticks);
    const units = own.names.some((name) => name[3]);                 // a name with its unit has no room between two numbers: inside
    if (!units) symbol(ctx, own.names[0], at([clear(shown[0], (v) => part(0, v))[1], 0])[0], box.y + box.h + 12, "center", INK.muted, 14);
    if (!units) symbol(ctx, own.names[1], box.x - 7, at([0, clear(shown[1], (v) => part(1, v))[1]])[1], "right", INK.muted, 14);
    const place = (values) => values.map((v, axis) => clamp(part(axis, v), 0, 1)), views = scene.views;
    if (scene.walk && views[0].grid && views[1].grid) {              // the design space as the two metamodels see it
      const n = views[0].grid.length, node = (i, j) => at(place([views[0].grid[j][i], views[1].grid[j][i]]));
      for (let k = 0; k < n; k += 4) {
        stroke(ctx, Array.from({ length: n }, (_, i) => node(i, k)), "rgba(138, 152, 168, 0.22)", 0.8);
        stroke(ctx, Array.from({ length: n }, (_, i) => node(k, i)), "rgba(138, 152, 168, 0.22)", 0.8);
      }
    }
    const moved = pen.hand(), mark = moved && views.every((view) => view.grid) ? place(views.map((view) => pen.between(view.grid, ...moved))) : point.place;
    if (mark) {
      const [x, y] = at(mark);
      if (point.better) { ctx.fillStyle = "rgba(169, 227, 234, 0.16)"; ctx.fillRect(box.x, y, x - box.x, box.y + box.h - y); }
      stroke(ctx, [[box.x, y], [x, y], [x, box.y + box.h]], "rgba(255, 255, 255, 0.4)", 1);
    }
    for (const one of [...own.marks, ...(point.among || [])]) pen.marked(ctx, one, at, box);
    scene.seen.forEach((u, i) => {
      if (scene.ringed && scene.ringed.includes(i)) disc(ctx, ...at(u), 4.6, null, INK.bright, 1.2);
      if (i !== hovered) disc(ctx, ...at(u), 2.4, scene.quiet ? "rgba(170, 184, 200, 0.55)" : "#AAB8C8", INK.edge, 0.8);
    });
    if (hovered !== null && scene.seen[hovered]) disc(ctx, ...at(scene.seen[hovered]), 3.8, INK.white, INK.edge, 1);
    if (mark) pen.reticle(ctx, ...at(mark));
    if (units) {                         // in the corner a front that goes down leaves empty, each with its axis' arrow
      [["\u2191", own.names[1], 12], ["\u2192", own.names[0], 30]].forEach(([arrow, name, y]) => {
        const long = symbol(ctx, name, box.x + box.w - 6, box.y + y, "right", INK.muted, 14);
        write(ctx, arrow, box.x + box.w - 11 - long, box.y + y, "right", INK.muted, 12);
      });
    }
  }

  function drawCheck(point, hovered) {
    const own = scene.check, { ctx, box, at, part } = frame(check, [own.window, own.window], [own.ticks, own.ticks]);
    if (!own.points) return;
    stroke(ctx, [at([0, 0]), at([1, 1])], INK.tick, 1);
    own.points.forEach((values, i) => {
      const p = at(values.map((v) => part(0, v))), apart = point.apart && point.apart.includes(i);
      if (apart) disc(ctx, ...p, 5, null, INK.white, 1.2);
      disc(ctx, ...p, i === hovered ? 3.8 : 2.6, i === hovered ? INK.white : INK.cyan, INK.edge, 0.8);
    });
    write(ctx, own.names[1], box.x + 6, box.y + 9, "left", INK.muted, 11);
    write(ctx, own.names[0], box.x + box.w - 5, box.y + box.h - 9, "right", INK.muted, 11);
  }

  // ---------------------------------------------------------------- the hand
  const nearest = (chart, places, event) => pen.nearest(places.map(([u, v], i) => ({ i, at: [chart.box.x + u * chart.box.w, chart.box.y + (1 - v) * chart.box.h] })), pen.local(chart.canvas, event), pen.finger(event));
  function along(event, live) {          // the member of the front nearest to the pointer
    const [x, y] = pen.local(space.canvas, event), { box } = space;
    const far = scene.walk.map(([u, v]) => Math.hypot(box.x + u * box.w - x, box.y + (1 - v) * box.h - y));
    pen.look("walk", far.indexOf(Math.min(...far)), live);
  }
  space.canvas.addEventListener("pointerdown", (event) => {
    if (event.button > 0 || !scene || !scene.walk) return;
    held = true;
    pen.capture(space.canvas, event);
    along(event, true);
  });
  space.canvas.addEventListener("pointermove", (event) => {
    if (held) along(event, true);
    else if (scene && space.box && event.pointerType === "mouse") pen.hover(nearest(space, scene.seen, event));
  });
  for (const over of ["pointerup", "pointercancel"]) {
    space.canvas.addEventListener(over, (event) => { if (held) { held = false; along(event, false); } });
  }
  check.canvas.addEventListener("pointermove", (event) => {
    if (!scene || !check.box || !scene.check || !scene.check.points || event.pointerType !== "mouse") return;
    const [low, high] = scene.check.window;
    pen.hover(nearest(check, scene.check.points.map((values) => values.map((v) => (v - low) / (high - low))), event), true);
  });
  for (const { canvas } of [space, check]) canvas.addEventListener("pointerleave", () => { if (!held) pen.hover(null); });

  // ---------------------------------------------------------------- the strip under the design space
  const row = { title: make("span", {}), share: make("b", {}), said: make("span", {}), walk: make("input", { type: "range", class: "slider", min: "0", step: "1" }) };
  const line = make("p", { class: "drawn-better" }, row.title, row.share, row.said), way = make("label", { class: "drawn-walk" }, make("span", {}), row.walk);
  const front = make("table", { class: "drawn-front" }), steps = make("p", { class: "drawn-steps" });
  let written_ = "";
  function table(texts, { rows, steps: made }) {                     // the run's front beside the validated one, and what it took
    const now = JSON.stringify([texts.heads, rows, made]);
    if (now === written_) return;
    written_ = now;
    const cells = (tag, items) => items.map((said) => make(tag, {}, said));
    front.replaceChildren(make("tr", {}, tipped(make("th", {}, texts.front[0]), texts.front[1]), ...cells("th", texts.heads)),
                          ...rows.map(([name, ...values]) => make("tr", {}, make("th", {}, name), ...cells("td", values))));
    steps.replaceChildren(make("span", {}, texts.steps), " ", made);
  }
  row.walk.addEventListener("input", () => pen.look("walk", Number(row.walk.value), true));
  row.walk.addEventListener("change", () => pen.look("walk", Number(row.walk.value), false));
  drawStrip.better = (texts, { share, member, table: found }) => {
    if (!pen.strip.contains(line)) {
      pen.strip.replaceChildren(...(texts.walk ? [part("drawn-run", line, way, steps), front] : [line]));
      if (texts.sum) pen.strip.append(make("p", {}, texts.sum));
      tipped(row.title, texts.tip).textContent = texts.title;
      if (texts.walk) way.firstChild.textContent = texts.walk;
    }
    line.classList.toggle("none", !share);
    row.share.textContent = share ? share[0] : "";
    row.said.textContent = share ? share[1] : "";
    if (texts.walk) {
      table(texts, found);
      way.classList.toggle("off", !scene.walk);                      // its room kept: the plane does not move when the run ends
      const last = scene.walk ? scene.walk.length - 1 : 0;
      row.walk.max = String(last);
      if (member !== null && member !== undefined) row.walk.value = String(member);
      row.walk.style.setProperty("--fill", last ? (100 * Number(row.walk.value) / last).toFixed(1) + "%" : "0%");
    }
    if (texts.sum) drawStrip.sum(texts.sum);
  };

  window.Figures.extend("front", {
    aside: [space.node, check.node],
    fresh(found) {
      scene = found;
      if (scene.space) {
        tipped(space.title, scene.space.tip).textContent = scene.space.title;
        space.canvas.setAttribute("aria-label", scene.space.title);
      }
      check.node.hidden = !scene.check;
      space.node.parentNode.hidden = !!scene.contest;                // the competition of the metamodels takes the column
      if (scene.check) {
        check.title.textContent = scene.check.title;
        check.canvas.setAttribute("aria-label", scene.check.title);
      }
    },
    draw(found, point, hovered) {
      scene = found;
      const box = space.node.parentNode;                             // two of them: one over the other where the column is tall
      if (box) box.classList.toggle("beside", !!scene.check && box.clientHeight < 400);
      space.canvas.classList.toggle("walks", !!scene.walk);
      if (scene.space && space.canvas.clientWidth) drawSpace(point, hovered);
      if (scene.check && check.canvas.clientWidth) drawCheck(point, hovered);
    },
  });
})();
