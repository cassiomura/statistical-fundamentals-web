/*
 * Statistical Fundamentals, the web version: what a bench of more than two inputs adds to the figure the page draws itself.
 *
 * A module of figures.js (Figures.extend), whose values come from statistical_fundamentals/explorers/drawn_many.py. Under the
 * map, one low profile per input: the response along it through the point, the other inputs fixed, where each limit is crossed,
 * in its own dash, and the part that fails it darkened. The mark of a profile is dragged, and so is the slice's own handle where
 * the point has coordinates of its own (step 3); the two buttons under a profile put its input on an axis of the map. Beside the
 * formula of each constraint, how much of its limit the point on screen has used: the limit is the tick at the middle.
 *
 * NOTHING of a method is written here: every line, value and share is Python's. What is computed is geometry: where a line
 * crosses a level between two of its points (the straight line), where a value stands on the screen.
 */
"use strict";
(() => {
  const { pen, drawStrip } = window.Figures;
  const { INK, clamp, written, write, stroke, disc, make, part, tipped } = pen;
  const LEFT = 38, RIGHT = 8, GAP = 20, TOP = 8, FOOT = 18;          // the lane: the room of its numbers, and between two profiles
  const NAMED = 48, NARROW = 520;                                   // pixels: narrower and tall (a phone), two to a row, the names under each
  const STEP = 0.02, PAGE = 0.1;                                    // an arrow's and a page key's move, in the range of the input
  const DARK = "rgba(16, 21, 28, 0.62)", FAINT = "rgba(255, 255, 255, 0.45)";
  const lane = make("canvas", { class: "drawn-lane", "aria-hidden": "true" });
  const picture = (name) => { const mark = make("span", { class: "icon", "aria-hidden": "true" }); mark.style.setProperty("--icon", 'url("icons/' + name + '.svg")'); return mark; };

  let units = [], home = null, bars = [], measures = [];            // the nodes of the profiles, of the chip, of the limits
  let held = null;                                                  // what the hand holds: {i, kind, at, point (once let go)}
  let again = null;                                                 // the button to hold the focus once the strip is made again
  let boxes = [], seen = null;                                      // the profiles' boxes on the lane; the last [scene, point]

  // ---------------------------------------------------------------- the hand
  function ask(i, kind, at, live) {
    const v = clamp(at, 0, 1);
    held = { i, kind, at: v, point: live ? null : seen && seen[1] };
    pen.look(kind, [i, v, live], live);
    pen.redraw();
  }
  function slider(i, kind) {                                        // the mark of a profile, or the handle of the slice on it
    const node = make("div", { class: "drawn-" + (kind === "slice" ? "handle" : "profile"), role: "slider", "aria-valuemin": "0", "aria-valuemax": "100" });
    let apart = 0;                                                  // from the pointer to the handle's middle, kept while dragged
    const at = (event) => (pen.local(lane, event)[0] - apart - boxes[i].x) / boxes[i].w;
    const moves = () => held && !held.point && held.i === i && held.kind === node.dataset.kind;
    node.addEventListener("pointerdown", (event) => {
      if (event.button > 0 || !node.dataset.kind || !boxes[i]) return;
      pen.capture(node, event);
      apart = kind === "slice" ? pen.local(lane, event)[0] - boxes[i].x - boxes[i].w * seen[1].profiles.marks[i].held : 0;
      ask(i, node.dataset.kind, at(event), true);
    });
    node.addEventListener("pointermove", (event) => {
      if (moves()) ask(i, node.dataset.kind, at(event), true);
      else if (kind !== "slice" && event.pointerType === "mouse" && seen && seen[0].profile.scattered) {
        pen.hover(pen.nearest(spots(seen[0], i), pen.local(lane, event)));
      }
    });
    const dropped = () => { if (moves()) ask(i, node.dataset.kind, held.at, false); };
    node.addEventListener("pointerup", dropped);
    node.addEventListener("pointercancel", dropped);
    node.addEventListener("pointerleave", () => { if (!moves() && seen && seen[0].profile.scattered) pen.hover(null); });
    node.addEventListener("keydown", (event) => {
      const way = { ArrowLeft: -STEP, ArrowDown: -STEP, ArrowRight: STEP, ArrowUp: STEP, PageDown: -PAGE, PageUp: PAGE, Home: -1, End: 1 }[event.key];
      if (!way || !node.dataset.kind) return;
      event.preventDefault();
      event.stopPropagation();
      node.classList.remove("pointed");
      const mark = seen[1].profiles.marks[i], own = kind === "slice" || mark.at === null ? mark.held : mark.at;
      ask(i, node.dataset.kind, (held && held.i === i && held.kind === node.dataset.kind ? held.at : own) + way, false);
    });
    return node;
  }

  // ---------------------------------------------------------------- the nodes, made once per scene
  function fresh(scene) {
    const { profile } = scene;
    held = null;
    units = profile.inputs.map((name, i) => {
      const said = make("span", { class: "drawn-named" }), on = profile.pair.indexOf(i);
      const picks = [["across", 0], ["up", 1]].map(([key, axis]) => {
        const button = tipped(make("button", { class: "drawn-axis", type: "button", "aria-pressed": String(on === axis),
                                               "aria-label": name + ", " + profile.texts[key][0], "data-key": key + i }, picture("axis_" + key)), profile.texts[key][1]);
        button.addEventListener("click", () => { if (on === axis) return; again = key + i; pen.look(key, i, false); });
        return button;
      });
      const mark = slider(i, "input"), slice = slider(i, "slice");
      mark.setAttribute("aria-label", name + ", " + profile.texts.point[0]);
      slice.setAttribute("aria-label", name + ", " + profile.texts.slice[0]);
      tipped(slice, profile.texts.slice[1]);
      return { mark, slice, said, row: part("drawn-input", picks[0], said, picks[1]) };
    });
    home = make("button", { class: "drawn-axis drawn-home", type: "button", hidden: "" }, picture("recenter"));
    home.addEventListener("click", () => pen.look("home", null, false));
    measures = make("div", { class: "drawn-measured", hidden: "" });
    pen.strip.replaceChildren(part("drawn-profiles", lane, ...units.flatMap((unit) => [unit.mark, unit.slice])),
                              part("drawn-inputs", home, ...units.map((unit) => unit.row)), measures);
    bars = scene.board.map((line) => {
      const row = part("drawn-board", part("drawn-formula", ...pen.said([line.formula])));
      if (!line.dash) return { row };
      const fill = make("i", {}), said = make("output", {}), bar = make("div", { class: "drawn-used", role: "img" }, fill);
      const sample = document.createElementNS("http://www.w3.org/2000/svg", "svg"), thread = document.createElementNS("http://www.w3.org/2000/svg", "path");
      sample.setAttribute("viewBox", "0 0 30 4");
      sample.setAttribute("class", "drawn-dash");
      thread.setAttribute("d", "M0 2H30");
      thread.setAttribute("stroke-dasharray", line.dash.join(" "));
      sample.append(thread);
      row.append(sample, bar, said);
      return { row, fill, said, bar };
    });
    pen.chart.replaceChildren(...bars.map((bar) => bar.row));
    if (again) {
      const button = pen.strip.querySelector('[data-key="' + again + '"]');
      if (button) button.focus({ preventScroll: true });
      again = null;
    }
  }
  function told(node, text) { if (node.textContent !== text) node.textContent = text; }
  function put(node, x, y, w, h) {
    const at = [x, y, w, h].map((v) => v.toFixed(1)).join();
    if (node.dataset.put === at) return;
    node.dataset.put = at;
    Object.assign(node.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
  }
  function control(node, kind, at, text) {                          // a slider of the page, as the point is
    node.dataset.kind = kind || "";
    node.classList.toggle("moves", !!kind);
    if (kind) {
      node.tabIndex = 0;
      node.setAttribute("aria-valuenow", String(Math.round(100 * at)));
      node.setAttribute("aria-valuetext", text);
    } else node.removeAttribute("tabindex");
  }

  // ---------------------------------------------------------------- a profile
  function read(values, at) {                                       // a line's value between two of its points
    const last = values.length - 1, k = clamp(Math.floor(at * last), 0, last - 1);
    return values[k] + (values[k + 1] - values[k]) * (at * last - k);
  }
  function crossings(values, level) {                               // where a line crosses a level
    const last = values.length - 1, found = [];
    for (let k = 0; k < last; k++) {
      const a = values[k], b = values[k + 1];
      if ((a > level) !== (b > level)) found.push((k + (level - a) / (b - a)) / last);
    }
    return found;
  }
  const height = (scene, v) => { const [low, high] = scene.views[0].window; return clamp((v - low) / (high - low), 0, 1); };
  const spots = (scene, i) => scene.spots.map((u, k) => ({ i: k, at: [boxes[i].x + u[i] * boxes[i].w, boxes[i].y + (1 - height(scene, scene.values[k])) * boxes[i].h] }));

  function limits(ctx, box, scene, rows) {                          // each limit crossed, in its dash; what fails one, darkened
    const cut = rows.map((row, k) => (row ? crossings(row, scene.profile.levels[k]) : []));
    const ends = [0, ...cut.flat(), 1].sort((a, b) => a - b);
    ctx.fillStyle = DARK;
    for (let k = 1; k < ends.length; k++) {
      const middle = (ends[k - 1] + ends[k]) / 2;
      if (rows.some((row, j) => row && read(row, middle) > scene.profile.levels[j])) ctx.fillRect(box.x + ends[k - 1] * box.w, box.y, (ends[k] - ends[k - 1]) * box.w, box.h);
    }
    cut.forEach((places, k) => places.forEach((at) => {
      const x = box.x + at * box.w;
      stroke(ctx, [[x, box.y], [x, box.y + box.h]], INK.limit, 1.3, scene.profile.dashes[k]);
    }));
  }
  function draw(scene, point, hovered) {
    if (!scene.profile || !point.profiles || !units.length) return;
    seen = [scene, point];
    if (held && held.point && held.point !== point) held = null;     // let go, and answered
    if (!lane.clientWidth) { limited(scene, point, hovered); return; }                      // behind another tab of a phone
    const [ctx, size] = pen.cleared(lane), found = point.profiles, n = units.length;
    const paired = size.wide < NARROW && size.tall > 200, across = paired ? 2 : n, tall = size.tall / Math.ceil(n / across);
    const wide = (size.wide - LEFT - RIGHT - GAP * (across - 1)) / across;
    boxes = units.map((_unit, i) => ({ x: LEFT + (i % across) * (wide + GAP), y: TOP + Math.floor(i / across) * tall, w: wide,
                                       h: tall - TOP - FOOT - (paired ? NAMED : 0) }));
    const view = scene.views[0], one = boxes[0], rise = (box, v) => box.y + (1 - height(scene, v)) * box.h;
    const shown = view.ticks.filter((v) => v >= view.window[0] && v <= view.window[1]);
    (one.h < 70 ? [shown[0], shown[shown.length - 1]] : shown.filter((_v, k) => shown.length < 5 || k % 2 === 0)).forEach((v) => {
      boxes.forEach((box, i) => { if (i % across === 0) write(ctx, written(v), LEFT - 7, rise(box, v), "right", INK.quiet, 11); });
    });
    units.forEach((unit, i) => {
      const box = boxes[i], mark = found.marks[i], on = scene.profile.pair.includes(i), drag = held && held.i === i ? held : null;
      const x = (at) => box.x + at * box.w, up = (v) => rise(box, v);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.w, box.h);
      ctx.clip();
      shown.forEach((v) => stroke(ctx, [[box.x, up(v)], [box.x + box.w, up(v)]], INK.cell));
      limits(ctx, box, scene, found.limits.map((rows) => rows && rows[i]));
      const line = (rows, ink, width, dash) => { if (rows) stroke(ctx, rows[i].map((v, k) => [x(found.axis[k]), up(v)]), ink, width, dash); };
      line(found.truth, INK.truth, found.fitted ? 1 : 1.5, found.fitted ? [3, 3] : []);
      line(found.fitted, INK.bright, 1.6);
      ctx.restore();
      ctx.strokeStyle = INK.frame;
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x, box.y, box.w, box.h);
      const own = drag && drag.kind === (found.marks[i].held === null ? "input" : "slice") ? drag.at : mark.held;
      let taken = [Infinity, -Infinity];                            // where the slice's own value stands: an end of the axis gives way
      if (mark.held !== null) {                                     // the slice the map shows: its handle stands on the axis
        const at = x(own);
        stroke(ctx, [[at, box.y], [at, box.y + box.h]], FAINT, 1);
        ctx.fillStyle = INK.white;
        ctx.beginPath();
        ctx.moveTo(at, box.y + box.h - 5);
        ctx.lineTo(at - 6, box.y + box.h + 5);
        ctx.lineTo(at + 6, box.y + box.h + 5);
        ctx.fill();
        if (mark.at !== null) {                                     // its value, beside it: the text under the profile is the point's
          const right = at < box.x + 44;
          const value = mark.slice.split(" = ")[1].split(" ")[0], from = at + (right ? 9 : -9);      // its unit is under the profile
          write(ctx, value, from, box.y + box.h + 10, right ? "left" : "right", INK.text, 11);
          const long = ctx.measureText(value).width;
          taken = right ? [at - 6, from + long] : [from - long, at + 6];
        }
      }
      [box.x, box.x + box.w].forEach((x, k) => {
        if (x + 12 < taken[0] || x - 12 > taken[1]) write(ctx, scene.profile.ends[i][k], x, box.y + box.h + 10, "center", INK.quiet, 11);
      });
      if (scene.profile.scattered) {                                // no response shown: what was simulated along the input
        spots(scene, i).forEach(({ i: k, at }) => { if (k !== hovered) pen.design(ctx, at[0], at[1], 2.6, scene.values[k], scene.failed[k], false); });
        if (hovered !== null && scene.spots[hovered]) pen.design(ctx, ...spots(scene, i)[hovered].at, 3.4, scene.values[hovered], scene.failed[hovered], true);
      }
      if (found.path && !(held && held.kind === "input")) {
        const way = found.path.map((p) => [x(p[i]), up(p[n])]);
        stroke(ctx, way, INK.bright, 1.2);
        way.forEach(([a, b]) => disc(ctx, a, b, 2, INK.edge, INK.bright, 1.1));
      }
      if (found.goal && !(held && held.kind === "input")) pen.goal(ctx, x(found.goal[i]), up(found.goal[n]));
      if (mark.at !== null) {
        const at = drag && drag.kind === "input" ? drag.at : mark.at, rows = found.fitted || found.truth;
        if (!found.goal || mark.held === null) stroke(ctx, [[x(at), box.y], [x(at), box.y + box.h]], "rgba(255, 255, 255, 0.22)", 1);
        if (rows) pen.reticle(ctx, x(at), up(read(rows[i], at)));
        else stroke(ctx, [[x(at), box.y], [x(at), box.y + box.h]], INK.white, 1.4);
      }

      const spare = scene.names.some((name) => name[3]) ? GAP / 2 - 1 : 0;      // a value with its unit takes the gap between two
      unit.row.style.left = box.x - spare + "px";
      unit.row.style.width = box.w + 2 * spare + "px";
      unit.row.style.top = paired ? box.y + box.h + FOOT - size.tall + "px" : "";     // over the lane's own room for the names
      unit.row.classList.toggle("held", !on);
      told(unit.said, mark.said);
      const kind = mark.at !== null ? "input" : mark.held !== null ? "slice" : null, both = mark.at !== null && mark.held !== null;
      control(unit.mark, kind, kind === "slice" ? mark.held : mark.at, kind === "slice" ? mark.slice : mark.said);
      const words = scene.profile.texts[kind === "slice" ? "slice" : "point"];
      if (unit.mark.dataset.words !== String(kind)) {
        unit.mark.dataset.words = String(kind);
        tipped(unit.mark, kind ? words[1] : "");
        unit.mark.setAttribute("aria-label", scene.profile.inputs[i] + ", " + words[0]);
      }
      put(unit.mark, box.x, box.y, box.w, box.h);
      unit.slice.hidden = !both;
      control(unit.slice, both ? "slice" : null, mark.held, mark.slice);
      if (both) put(unit.slice, x(own) - 14, box.y + box.h - 10, 28, 26);
    });
    home.hidden = !point.home;
    if (point.home && home.dataset.tip !== point.home.tip) { tipped(home, point.home.tip); home.setAttribute("aria-label", point.home.said); }
    limited(scene, point, hovered);
    measured(scene);
  }

  // ---------------------------------------------------------------- the limits used, and what the sample is worth
  function limited(scene, point, hovered) {
    const used = (hovered !== null && scene.used && scene.used[hovered]) || point.used;
    bars.filter((bar) => bar.bar).forEach((bar, k) => {
      const now = used && used[k];
      bar.fill.style.width = (now ? 100 * now.share : 0) + "%";
      bar.row.classList.toggle("past", !!now && now.failed);
      bar.bar.setAttribute("aria-label", now ? now.named : "");
      told(bar.said, now ? now.said : "");
    });
  }
  function measured(scene) {
    if (measures.of === scene.measures) return;
    measures.of = scene.measures;
    measures.hidden = !scene.measures;
    measures.replaceChildren(...(scene.measures || []).map(({ light, title, value, tip, kind }) =>
      pen.lights(tipped(make("button", { class: "drawn-measure", type: "button", "data-light": light },
                             make("b", kind ? { class: "kind-" + kind } : {}, value), " " + title), tip))));
  }

  window.Figures.extend("profiles", { fresh, draw });
  drawStrip.profiles = () => {};                                    // the strip is this module's: nothing of the common figure's
})();
