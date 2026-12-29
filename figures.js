/*
 * Statistical Fundamentals, the web version: the figure the page draws itself, from the values Python computed.
 *
 * One study on one screen: the design space (the plane, canvas 2D), a strip under it, and the response in 3D, one view or two
 * turning together (WebGL2, under a canvas 2D that holds the marks and the numbers). What to draw comes from the bridge (meta
 * "drawing", statistical_fundamentals/explorers/drawn.py), in parts sent only when they change: `scene` (texts, axes, the
 * colour scale), `slice` (the grids of the surfaces), `designs`, and `point`, what follows the hand. NOTHING of a method is
 * written here: no metamodel, no response and no weight is evaluated; what this file computes is geometry (the place of a
 * value on the screen, the level lines and the colours of a grid already computed, what the surface hides). Between two
 * points of the grid a value is the straight line between them, as the facets of the surface are.
 *
 * White is where the hand acts, cyan what follows it, a colour of the scale a value of the response. While something is
 * dragged its mark goes with the hand at once; the numbers, the cuts and the threads stay at the last point computed until
 * the next one comes.
 *
 * A phone shows one panel of the same drawing at a time (turn, style.css .bench.dense): the map, what stands under it, the 3D view,
 * what stands at its top (`top`, one node whatever the bench puts there), and `side`, the step's block and what goes with it. What
 * is behind a tab has no size and is not drawn. A finger reaches farther than a mouse, and two of them enlarge the 3D view.
 *
 * The page asks figures.available() first: without WebGL2 (or once a context is lost) it asks the bridge for the picture
 * matplotlib draws. window.Figures is one figure, kept from a bench to the next: a browser holds few WebGL contexts.
 */
"use strict";
window.Figures = (() => {
  const INK = { white: "#FFFFFF", cyan: "#63C7D2", bright: "#A9E3EA", negative: "#C9ADD8", quiet: "#8A98A8", muted: "#AAB8C8", text: "#EDF2F7",
                panel: "#19202A", frame: "#3B4959", tick: "#56667A", edge: "#10151C", levels: "rgba(232, 238, 245, 0.18)", truth: "#D5DDE6",
                cell: "#232D39", one: "#5F8C98", more: "#F0AC5F", none: "#E8837A", limit: "#E8837A", stem: "rgba(115, 132, 150, 0.5)" };
  const SIDE = 0.74;                     // the 3D box's height, its two other sides being 1
  const EYE = 2.7, NEAR = 1.2, FAR = 5;  // the eye's distance from the box's centre, and what is drawn between
  const HIT = 14, HOLD = 18, FINGER = 10;   // pixels: how near the mouse comes to a design, and to the mark it drags in 3D; a finger, more
  const LEVELS = 9;                      // the level lines: the scale cut in this many parts, closer where the response is low
  const FULL = Math.PI * 2, RAD = Math.PI / 180;
  const NEAREST = 0.7, CLOSEST = 2.6;    // the least and the most the 3D view is enlarged
  const still_ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  const make = (tag, props, ...children) => {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(props || {})) name === "style" ? (node.style.cssText = value) : node.setAttribute(name, value);   // no style attribute: the page's policy
    node.append(...children);
    return node;
  };
  function tipped(node, tip) {           // the page's own tooltip (app.js: data-tip), and the same words for a screen reader
    node.dataset.tip = tip || "";
    if (tip) node.setAttribute("aria-description", tip);
    return node;
  }
  const part = (name, ...children) => make("div", { class: name }, ...children);
  const plane = make("canvas", { class: "drawn-plane", tabindex: "0", role: "img" });
  const heads = { plane: make("h3", {}), space: make("h3", {}) };
  const equation = part("drawn-equation"), slot = part("drawn-slot"), strip = part("drawn-strip"), formulas = part("drawn-formulas");
  const legends = { plane: part("drawn-legend"), space: part("drawn-legend") };
  const readout = make("output", { class: "drawn-readout" }), cannot = make("p", { class: "drawn-cannot" });
  const views = [0, 1].map((k) => {
    const solid = make("canvas", { class: "drawn-solid", "aria-hidden": "true" });
    const over = make("canvas", { class: "drawn-space", tabindex: "0", role: "img" });
    const terms = part("drawn-terms");
    return { k, solid, over, terms, node: part("drawn-hold", solid, over, terms), painter: null, marks: [], handle: null, camera: null };
  });
  const above = make("button", { class: "drawn-button", type: "button", "aria-pressed": "false" });
  const centre = make("button", { class: "drawn-button", type: "button" });
  const chart = part("drawn-chart");     // a bench's own drawing over the 3D view, and in the step's column: its module's
  const top = part("drawn-top", formulas, chart);     // what stands at the top of the 3D card: on a phone a panel of its own
  const aside = part("card drawn-aside");
  const side = make("section", { class: "drawn-card drawn-side" });   // a phone's: the step's block, the objective space
  const owns = {};                       // the modules of the benches that draw more than the common figure (Figures.extend)
  const drawing = make("canvas", { class: "drawn-band", "aria-hidden": "true" });   // the drawing of the part, where the bench has one (band)
  const node = part("drawn", drawing,
    make("section", { class: "drawn-card" }, part("drawn-head", heads.plane, equation), legends.plane, part("drawn-hold", plane), strip),
    make("section", { class: "drawn-card raised" }, part("drawn-head", heads.space, slot), legends.space, top,
      part("drawn-views", ...views.map((view) => view.node), cannot), part("drawn-foot", readout, part("drawn-buttons", centre, above))), side);

  let sent = {};                         // the parts of the scene, as they came last
  let scene = null, point = null, hovered = null, on = {}, most = 2;
  let home = [30, -57], angle = home, zoom = 1, before = null;   // the 3D views' turn, and the one "From above" goes back to
  let hand = null;                       // where the hand holds the mark, before its values come
  let lit = null;                        // the term of the equation, or the measure, under the mouse or pressed
  let aimed = null;                      // the place under the mouse, away from a design: what the drawing of the part shows
  let told = null;                       // the last place told, [u, which of the step's own simulations or null]: taken back when the mouse goes
  let beneath = null;                    // the canvas the mouse was last over
  let cursor = null;                     // the place under the mouse, on a plane whose response is shown
  let still = null;                      // the plane without what follows the hand, drawn once per scene and size
  let waiting = 0, since = 0, moving = 0;
  let lost = false, watcher = null;      // who else shows the design under the mouse: the step's column (column.js)

  // ---------------------------------------------------------------- numbers and colours
  const clamp = (v, low, high) => Math.min(Math.max(v, low), high);
  const written = (v) => String(+v.toPrecision(6)).replace("-", "\u2212");
  const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  let gauge = null;                      // the scale of the view being drawn, where each response has its own (scene.scales)
  const share = (v) => { const [low, high] = (gauge || scene.scale).range; return high > low ? clamp((v - low) / (high - low), 0, 1) : 0.5; };
  function colour(v) {                   // a value on the scale: between two stops, the straight line
    const at = share(v) * (scene.stops.length - 1), k = Math.min(Math.floor(at), scene.stops.length - 2);
    return scene.stops[k].map((c, i) => Math.round(c + (scene.stops[k + 1][i] - c) * (at - k)));
  }
  const css = (v) => (scene.scale && v !== null && v !== undefined ? "rgb(" + colour(v).join() + ")" : INK.cyan);
  function between(grid, u, v) {         // a grid's value at a place between its points (bilinear, as its facets)
    const last = grid.length - 1, i = clamp(Math.floor(u * last), 0, last - 1), j = clamp(Math.floor(v * last), 0, last - 1);
    const s = u * last - i, t = v * last - j;
    return (grid[j][i] * (1 - s) + grid[j][i + 1] * s) * (1 - t) + (grid[j + 1][i] * (1 - s) + grid[j + 1][i + 1] * s) * t;
  }

  // The level line of a grid, by marching squares: segments [u, v, u', v'] of the unit square. A cell cut on its four sides (a
  // saddle) is joined as its middle says.
  function levelLine(grid, level) {
    const last = grid.length - 1, found = [];
    for (let j = 0; j < last; j++) {
      for (let i = 0; i < last; i++) {
        const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i], cut = [];
        if (a < level === b < level && b < level === c < level && c < level === d < level) continue;
        const cross = (p, q) => (level - p) / (q - p);
        if ((a < level) !== (b < level)) cut.push([i + cross(a, b), j]);
        if ((b < level) !== (c < level)) cut.push([i + 1, j + cross(b, c)]);
        if ((c < level) !== (d < level)) cut.push([i + cross(d, c), j + 1]);
        if ((d < level) !== (a < level)) cut.push([i, j + cross(a, d)]);
        if (cut.length === 4 && ((a + b + c + d) / 4 < level) === (a < level)) cut.push(cut.shift());   // corners b and d apart
        for (let k = 0; k + 1 < cut.length; k += 2) found.push([cut[k][0] / last, cut[k][1] / last, cut[k + 1][0] / last, cut[k + 1][1] / last]);
      }
    }
    return found;
  }
  // The segments of a level line joined end to end, as [x, y] points: a dash runs along the whole line, not along each cell's part
  function joined(segments) {
    const key = (u, v) => Math.round(u * 1e6) + "," + Math.round(v * 1e6), ends = new Map(), used = new Set(), found = [];
    segments.forEach(([a, b, c, d], k) => [key(a, b), key(c, d)].forEach((end) => ends.set(end, [...(ends.get(end) || []), k])));
    const follow = (way, from) => {
      for (;;) {
        const at = key(...way[way.length - 1]), k = (ends.get(at) || []).find((one) => !used.has(one));
        if (k === undefined) return way;
        used.add(k);
        const [a, b, c, d] = segments[k];
        way.push(key(a, b) === at ? [c, d] : [a, b]);
      }
    };
    segments.forEach(([a, b, c, d], k) => {
      if (used.has(k)) return;
      used.add(k);
      found.push([...follow([[a, b], [c, d]]).reverse(), ...follow([[a, b]]).slice(1)]);
    });
    return found;
  }
  const levelsOf = ([low, high]) => (high > low ? Array.from({ length: LEVELS - 1 }, (_, k) => low + (high - low) * (k + 1) * (k + 1) / LEVELS / LEVELS) : []);

  // ---------------------------------------------------------------- the canvases
  // A canvas whose room changed after it was drawn (the column's blocks come after the figure) is drawn again before it is seen:
  // stretched to the new room, its circles would be ellipses
  const watched = new WeakSet(), sized = (canvas) => [Math.round(canvas.clientWidth * ratioNow()), Math.round(canvas.clientHeight * ratioNow())];
  const ratioNow = () => Math.min(window.devicePixelRatio || 1, most);
  const resized = window.ResizeObserver && new ResizeObserver((found) => {
    if (found.some(({ target }) => target.isConnected && target.clientWidth && sized(target).join() !== target.width + "," + target.height)) drawNow();
  });
  function fitted(canvas) {              // as many device pixels as the screen shows (at most `most` per CSS pixel)
    const ratio = ratioNow(), wide = canvas.clientWidth, tall = canvas.clientHeight, pixels = sized(canvas);
    if (canvas.width !== pixels[0]) canvas.width = pixels[0];
    if (canvas.height !== pixels[1]) canvas.height = pixels[1];
    if (resized && !watched.has(canvas)) { watched.add(canvas); resized.observe(canvas); }
    return { wide, tall, ratio };
  }
  function cleared(canvas) {
    const size = fitted(canvas), ctx = canvas.getContext("2d");
    ctx.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
    ctx.clearRect(0, 0, size.wide, size.tall);
    ctx.lineJoin = "round";
    return [ctx, size];
  }
  let faces = null;
  const face = () => faces || (faces = [getComputedStyle(document.body).fontFamily,
                                        getComputedStyle(document.documentElement).getPropertyValue("--serif-face").trim() || "serif"]);
  function write(ctx, said, x, y, align, ink, size, weight) {
    ctx.font = (weight || 400) + " " + (size || 12) + "px " + face()[0];
    ctx.textAlign = align || "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = ink || INK.quiet;
    ctx.fillText(said, x, y);
  }
  // A symbol in the serif's italics, its index lower and its hat over it (["f", "1", true] is f̂₁), from its left end or, `align`
  // "right" or "center", to it or about it
  // A fourth part, "[mm]", is the unit an axis' name ends with
  function symbol(ctx, [name, index, hat, unit], x, y, align, ink, size) {
    size = size || 16;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = ink || INK.muted;
    ctx.font = "italic " + size + "px " + face()[1];
    const wide = ctx.measureText(name).width;
    const small = Math.round(size * 0.7);
    ctx.font = small + "px " + face()[1];
    const bare = wide + (index ? ctx.measureText(index).width + 1 : 0), apart = 0.75 * size + "px " + face()[0];
    ctx.font = apart;
    const whole = bare + (unit ? ctx.measureText(unit).width + 4 : 0);
    ctx.font = small + "px " + face()[1];
    const from = Math.max(3, align === "right" ? x - whole : align === "center" ? x - whole / 2 : x);      // whole on its canvas
    if (index) ctx.fillText(index, from + wide + 1, y + size * (index === "*" ? -0.2 : 0.3));
    ctx.font = "italic " + size + "px " + face()[1];
    ctx.fillText(name, from, y);
    if (unit) { ctx.font = apart; ctx.fillText(unit, from + bare + 4, y); }
    if (hat) {
      const top = y - size * (name === "f" ? 0.52 : 0.4), middle = from + wide * (name === "f" ? 0.72 : 0.58);
      stroke(ctx, [[middle - 3.2, top], [middle, top - 3], [middle + 3.2, top]], ctx.fillStyle, 1.1);
    }
    return whole;
  }
  function stacked(ctx, [name, index, hat, unit], x, y, align) {     // the unit under its symbol, where a line has no room for both
    symbol(ctx, [name, index, hat], x, unit ? y - 8 : y, align);
    if (unit) write(ctx, unit, x, y + 9, align, INK.muted, 11.5);
  }
  function stroke(ctx, points, ink, width, dash) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = width || 1;
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    points.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function disc(ctx, x, y, radius, fill, edge, width) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, FULL);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width || 1; ctx.stroke(); }
  }
  function reticle(ctx, x, y) {          // where the hand acts: white
    for (const [ink, width] of [["rgba(16, 21, 28, 0.63)", 3.4], [INK.white, 1.4]]) {
      disc(ctx, x, y, 7, null, ink, width);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) stroke(ctx, [[x + 7 * a, y + 7 * b], [x + 11 * a, y + 11 * b]], ink, width);
    }
    disc(ctx, x, y, 1.6, INK.white);
  }
  function goal(ctx, x, y) {             // the optimum, what answers: cyan
    disc(ctx, x, y, 6.5, null, "rgba(16, 21, 28, 0.7)", 3.6);
    disc(ctx, x, y, 6.5, null, INK.bright, 1.6);
    disc(ctx, x, y, 2.4, INK.bright);
  }
  function design(ctx, x, y, radius, value, failed, lifted) {   // a simulated design: its value's colour, hollow where a limit fails
    if (lifted) disc(ctx, x, y, radius + 1.5, failed ? INK.panel : css(value), INK.white, 1.6);
    else if (failed) disc(ctx, x, y, radius, INK.panel, INK.none, 1.4);
    else disc(ctx, x, y, radius, css(value), "rgba(243, 247, 251, 0.82)", 1);
  }
  const tone = (i) => ({ ink: scene && scene.values ? css(scene.values[i]) : "", failed: !!(scene && scene.failed && scene.failed[i]) });
  function shape(ctx, kind, x, y, r, ink, width, filled) {      // the marks a laboratory names by matplotlib's letters
    if (kind === "+" || kind === "x") {
      const [a, b] = kind === "+" ? [r, 0] : [r * 0.8, r * 0.8];
      stroke(ctx, [[x - a, y - b], [x + a, y + b]], ink, width);
      stroke(ctx, [[x - b, y + a], [x + b, y - a]], ink, width);
    } else if (kind === "D") {
      stroke(ctx, [[x, y - r], [x + r, y], [x, y + r], [x - r, y], [x, y - r], [x + r, y]], ink, width);
    } else disc(ctx, x, y, r, filled ? ink : null, filled ? null : ink, width);
  }
  function tag(ctx, said, x, y, box) {
    ctx.font = "600 13px " + face()[0];
    const wide = ctx.measureText(said).width + 14, left = clamp(x + 12, box.x + 2, box.x + box.w - wide - 2), top = Math.max(y - 34, box.y + 2);
    ctx.fillStyle = "rgba(14, 20, 24, 0.91)";
    ctx.fillRect(left, top, wide, 23);
    write(ctx, said, left + 7, top + 12, "left", INK.text, 13, 600);
  }

  // ---------------------------------------------------------------- the design space
  // The plane fills the room it is given, up to half as tall again as wide (or as wide again as tall); nothing is read on its
  // upper and right edges but the intervals of step 1 (the owner's 2026-12-26)
  function room(wide, tall) {
    const left = 38, foot = 38, edge = 14, most = wide - left - edge, high = tall - foot - edge;
    const w = Math.max(40, Math.min(most, high * 1.5)), h = Math.max(40, Math.min(high, w * 1.5));
    return { x: left + Math.max(0, (most - w) / 2), y: edge - 2, w, h };
  }
  const placed = (box, [u, v]) => [box.x + u * box.w, box.y + (1 - v) * box.h];
  const unit = (axis, value) => (value - scene.bounds[axis][0]) / (scene.bounds[axis][1] - scene.bounds[axis][0]);
  const inside = (ctx, box, draw) => { ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip(); draw(); ctx.restore(); };
  function trace(ctx, box, segments) {
    ctx.beginPath();
    for (const [a, b, c, d] of segments) {
      ctx.moveTo(box.x + a * box.w, box.y + (1 - b) * box.h);
      ctx.lineTo(box.x + c * box.w, box.y + (1 - d) * box.h);
    }
    ctx.stroke();
  }

  function drawStill(size, box) {
    const canvas = still ? still.canvas : document.createElement("canvas"), ctx = canvas.getContext("2d");
    canvas.width = plane.width;
    canvas.height = plane.height;
    ctx.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
    ctx.fillStyle = INK.panel;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    const field = scene.field;
    if (field) {
      inside(ctx, box, () => {
        if (field.toned) {
          const last = field.grid.length - 1, dx = box.w / last, dy = box.h / last;
          ctx.globalAlpha = 0.5;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(tile(field), box.x - dx / 2, box.y - dy / 2, box.w + dx, box.h + dy);
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = INK.levels;
        ctx.lineWidth = 0.9;
        if (!field.lines) field.lines = levelsOf(scene.scale.range).map((level) => levelLine(field.grid, level));
        field.lines.forEach((segments) => trace(ctx, box, segments));
      });
    } else {
      const cells = scene.cells || 0, across = cells || 3;
      for (let k = 1; k < across; k++) {
        const [x, y] = placed(box, [k / across, k / across]);
        stroke(ctx, [[x, box.y], [x, box.y + box.h]], INK.cell, cells > 40 ? 0.5 : 0.8);
        stroke(ctx, [[box.x, y], [box.x + box.w, y]], INK.cell, cells > 40 ? 0.5 : 0.8);
      }
    }
    if (scene.limits) {
      ctx.imageSmoothingEnabled = true;
      const closed = scene.limits.filter((limit) => !limit.open);           // an open one is a line alone, neither side darkened
      if (closed.length) ctx.drawImage(masked(closed.map((limit) => [limit.grid, limit.level, 1]), [16, 21, 28, 0.62], true), box.x, box.y, box.w, box.h);
      inside(ctx, box, () => scene.limits.forEach((limit) => {
        if (!limit.line) limit.line = levelLine(limit.grid, limit.level);
        joined(limit.line).forEach((way) => stroke(ctx, way.map((u) => placed(box, u)), limit.ink || INK.limit, 1.3, limit.dash));
      }));
      scene.limits.reduce((taken, limit) => named(ctx, box, limit, taken), []);
    }
    if (scene.counts) {                  // the intervals of each input, on its own edge: held by one design, by more, by none
      scene.counts.forEach((row, axis) => row.forEach((n, k) => {
        const a = k / row.length, b = (k + 1) / row.length, gap = Math.min(1, box.w / row.length / 6), thick = n > 1 ? 3 : 1.5;
        const [x, y] = placed(box, [a, b]);
        if (n === 0 && !scene.judged) return;
        if (n === 0) {                   // none: hollow, never told by its colour alone
          ctx.strokeStyle = INK.none;
          ctx.lineWidth = 1;
          if (axis) ctx.strokeRect(box.x + box.w + 3, y + gap, 3, box.h / row.length - 2 * gap);
          else ctx.strokeRect(x + gap, box.y - 6, box.w / row.length - 2 * gap, 3);
          return;
        }
        ctx.fillStyle = n === 1 ? INK.one : INK.more;
        if (axis) ctx.fillRect(box.x + box.w + 3, y + gap, thick, box.h / row.length - 2 * gap);
        else ctx.fillRect(x + gap, box.y - 3 - thick, box.w / row.length - 2 * gap, thick);
      }));
    }
    for (const mark of scene.marks || []) marked(ctx, mark, (u) => placed(box, u), box);      // the true Pareto set, while it is shown
    ctx.strokeStyle = INK.frame;
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
    for (const value of scene.ticks[0]) {
      const x = box.x + unit(0, value) * box.w;
      stroke(ctx, [[x, box.y + box.h], [x, box.y + box.h + 5]], INK.tick);
      write(ctx, written(value), x, box.y + box.h + 15);
    }
    for (const value of scene.ticks[1]) {
      const y = box.y + (1 - unit(1, value)) * box.h;
      stroke(ctx, [[box.x, y], [box.x - 5, y]], INK.tick);
      write(ctx, written(value), box.x - 9, y, "right");
    }
    const free = (axis) => {             // the name of an axis stands between two of its numbers, the nearest to the middle
      const at = [0, ...scene.ticks[axis].map((v) => unit(axis, v)), 1];
      return at.slice(1).map((v, k) => (v + at[k]) / 2).filter((v, k) => at[k + 1] - at[k] > 0.08)
        .sort((p, q) => Math.abs(p - 0.5) - Math.abs(q - 0.5))[0];
    };
    symbol(ctx, scene.names[0], box.x + free(0) * box.w, box.y + box.h + 17, "center");
    stacked(ctx, scene.names[1], box.x - 10, box.y + (1 - free(1)) * box.h, "right");
    still = { canvas, scene, width: plane.width, height: plane.height };
  }
  function tile(field) {                 // the field's colours, one pixel per point of its grid
    if (field.tile) return field.tile;
    const n = field.grid.length, canvas = document.createElement("canvas");
    canvas.width = canvas.height = n;
    const ctx = canvas.getContext("2d"), image = ctx.createImageData(n, n);
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) image.data.set([...colour(field.grid[n - 1 - j][i]), 255], k);
    ctx.putImageData(image, 0, 0);
    return (field.tile = canvas);
  }
  // A region of the plane, from grids and their levels: where one of the rules holds (`any`), or all of them; a rule [grid,
  // level, side] holds where the value is past the level on that side
  const mask = document.createElement("canvas");
  function masked(rules, [r, g, b, a], any) {
    const n = mask.width = mask.height = 121, ctx = mask.getContext("2d"), image = ctx.createImageData(n, n);
    const shares = rules.map(([grid, level, side]) => {     // how much of a pixel is past the level: its edge smooth, not in steps
      const past = new Float32Array(n * n), share_ = new Float32Array(n * n);
      for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) past[k] = (between(grid, i / (n - 1), 1 - j / (n - 1)) - level) * side;
      for (let j = 0, k = 0; j < n; j++) {
        for (let i = 0; i < n; i++, k++) {
          const across = past[k + (i < n - 1 ? 1 : 0)] - past[k - (i ? 1 : 0)], down = past[k + (j < n - 1 ? n : 0)] - past[k - (j ? n : 0)];
          share_[k] = past[k] <= 1e-6 ? 0 : clamp(past[k] / (Math.hypot(across, down) / 2 + 1e-12), 0, 1);
        }
      }
      return share_;
    });
    for (let k = 0; k < n * n; k++) {
      const one = shares.reduce((found, share_) => (any ? Math.max(found, share_[k]) : Math.min(found, share_[k])), any ? 0 : 1);
      if (one) image.data.set([r, g, b, a * 255 * one], 4 * k);
    }
    ctx.putImageData(image, 0, 0);
    return mask;
  }
  function named(ctx, box, limit, taken = []) {      // a limit's name on its line, where the line is farthest from the frame and the names
    if (!(limit.name || limit.said) || !limit.line.length) return taken;
    const clear = ([a, b, c, d]) => { const u = (a + c) / 2, v = (b + d) / 2; return Math.min(u, 1 - u, v, 1 - v, 0.12) + 0.02 * Math.sin(9 * u + 5 * limit.level) - (taken.some(([p, q]) => Math.abs(p - u) * box.w < 30 && Math.abs(q - v) * box.h < 24) ? 1 : 0); };
    const close = ([a, b]) => -Math.hypot(a - limit.near[0], b - limit.near[1]), rank = limit.near ? close : clear;     // or near a place asked
    const [a, b, c, d] = limit.line.reduce((best, one) => (rank(one) > rank(best) ? one : best));
    let [x, y] = placed(box, [(a + c) / 2, (b + d) / 2]);
    ctx.font = "12px " + face()[0];
    const wide = limit.said ? ctx.measureText(limit.said).width + 10 : 24;
    ctx.fillStyle = "rgba(21, 27, 36, 0.8)";
    x = clamp(x, box.x + wide / 2 + 2, box.x + box.w - wide / 2 - 2);
    y = clamp(y, box.y + 11, box.y + box.h - 11);
    ctx.fillRect(x - wide / 2, y - 9, wide, 18);
    if (limit.said) write(ctx, limit.said, x, y, "center", limit.ink || INK.limit);
    else symbol(ctx, limit.name, x, y, "center", INK.limit, 14);
    return [...taken, [(a + c) / 2, (b + d) / 2]];
  }

  // The name of a mark, beside it and inside the plane; away from the other mark where the two are close
  function beside(ctx, box, name, [x, y], other, [right, down], ink) {
    if (!name) return;
    if (other && Math.hypot(other[0] - x, other[1] - y) < 46) {
      right = x > other[0] || (x === other[0] && right > 0) ? 1 : -1;
      down = y > other[1] || (y === other[1] && down > 0) ? 1 : -1;
    }
    if (x > box.x + box.w - 34) right = -1;
    if (x < box.x + 34) right = 1;
    if (y < box.y + 22) down = 1;
    if (y > box.y + box.h - 22) down = -1;
    if (point.cloud) {                   // over the samples of a design: on a ground of its own
      ctx.fillStyle = "rgba(21, 27, 36, 0.8)";
      ctx.fillRect(x + (right > 0 ? 10 : -30), y + 14 * down - 9, 20, 18);
    }
    symbol(ctx, name, x + 13 * right, y + 14 * down, right > 0 ? "left" : "right", ink);
  }
  const ringed = (i) => !!scene.ringed && scene.ringed.includes(i);    // a design no other beats in both objectives
  function drawPlane() {
    const size = fitted(plane), box = room(size.wide, size.tall), ctx = plane.getContext("2d");
    plane.box = box;
    if (!still || still.scene !== scene || still.width !== plane.width || still.height !== plane.height) drawStill(size, box);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, plane.width, plane.height);
    ctx.drawImage(still.canvas, 0, 0);
    ctx.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
    ctx.lineJoin = "round";
    const at = (u) => placed(box, u), here = hand || point.u, cut = cursorCuts() || point.cuts;
    if (point.better) ctx.drawImage(masked(point.better.map(([k, level]) => [scene.views[k].grid, level, -1]), [190, 232, 238, 0.34], false), box.x, box.y, box.w, box.h);
    const cross = cursor && scene.cutgrid ? cursor : here;
    if (cross && cut) {                  // where the cut passes
      const [x, y] = at(cross);
      stroke(ctx, [[x, box.y], [x, box.y + box.h]], "rgba(255, 255, 255, 0.22)");
      stroke(ctx, [[box.x, y], [box.x + box.w, y]], "rgba(255, 255, 255, 0.22)");
    }
    if (aimed) {                         // the place the drawing of the part shows
      const [x, y] = at(aimed);
      stroke(ctx, [[x, box.y], [x, box.y + box.h]], "rgba(255, 255, 255, 0.3)", 1, [2, 4]);
      stroke(ctx, [[box.x, y], [box.x + box.w, y]], "rgba(255, 255, 255, 0.3)", 1, [2, 4]);
      if (told && told[1] !== null) disc(ctx, x, y, 7, null, INK.white, 1.4);           // on a simulation of this step
    }
    if (point.reach) reached(ctx, box, point.reach);
    if (point.flow) flowing(ctx, box, point.flow);
    if (point.weights) threads(ctx, box);
    if (lit === "correlation" && scene.means) {
      const [x, y] = at(scene.means);
      stroke(ctx, [[x, box.y], [x, box.y + box.h]], INK.muted, 1, [3, 4]);
      stroke(ctx, [[box.x, y], [box.x + box.w, y]], INK.muted, 1, [3, 4]);
    }
    if (lit === "distance" && scene.pair) stroke(ctx, scene.pair.map((i) => at(scene.unit[i])), INK.white, 1.4);
    if (lit === "value" && scene.field && point.at && point.at[front()] !== null) {      // the level line through the point: its value
      inside(ctx, box, () => {
        ctx.strokeStyle = INK.white;
        ctx.lineWidth = 1.6;
        trace(ctx, box, levelLine(scene.field.grid, point.at[front()]));
      });
    }
    for (const u of scene.minima || []) disc(ctx, ...at(u), 7, null, INK.truth, 1.2);
    if (point.cloud) {                   // the samples of a design: a cross where one is past the limit
      inside(ctx, box, () => point.cloud.forEach(([u, v, bad]) => (bad ? shape(ctx, "x", ...at([u, v]), 3, INK.limit, 1.2) : disc(ctx, ...at([u, v]), 1.8, INK.bright))));
      (scene.limits || []).reduce((taken, limit) => named(ctx, box, limit, taken), []);      // their names stay readable over the samples
    }
    const radius = scene.unit.length > 60 ? 3.2 : 4.2;
    scene.unit.forEach((u, i) => {
      ctx.globalAlpha = i === hovered ? 1 : scene.near ? scene.near[i] : scene.quiet ? 0.75 : 1;
      if (point.apart && point.apart.includes(i)) disc(ctx, ...at(u), radius + 3, null, INK.white, 1.2);   // left out of the metamodel shown
      if (ringed(i)) disc(ctx, ...at(u), radius + (lit === "front" ? 4.5 : 3), null, INK.bright, lit === "front" ? 2.2 : 1.3);
      design(ctx, ...at(u), radius * (scene.quiet ? 0.8 : 1) * (scene.grown ? scene.grown[i] : 1), scene.values && scene.values[i], scene.failed && scene.failed[i], i === hovered);
      if (lit === "values") write(ctx, scene.designs[i][1], at(u)[0] + radius + 5, at(u)[1], "left", INK.text);
    });
    ctx.globalAlpha = 1;
    if (point.marks) inside(ctx, { x: box.x - 8, y: box.y - 2, w: box.w + 10, h: box.h + 10 }, () => point.marks.forEach((mark) => marked(ctx, mark, at, box)));
    if (point.goal) {
      const [x, y] = at(point.goal.u);
      goal(ctx, x, y);
      beside(ctx, box, point.goal.name, [x, y], here && at(here), [1, 1], INK.bright);
    }
    if (here) {
      const [x, y] = at(here);
      reticle(ctx, x, y);
      beside(ctx, box, point.name, [x, y], point.goal && at(point.goal.u), [1, -1], INK.white);
    }
    if (point.refused) write(ctx, point.refused, box.x + box.w / 2, box.y + box.h - 14, "center", INK.more);
    if (point.said) write(ctx, point.said, box.x + 8, box.y + box.h - 14, "left", INK.text);
    if (point.cursor) reticle(ctx, ...at(point.cursor));
    if (hovered !== null && point.named && point.named[hovered]) tag(ctx, point.named[hovered], ...at(scene.unit[hovered]), box);
  }

  function reached(ctx, box, [radius, name]) {     // where a weight or a correlation is 1/e
    const u = point.u, [x, y] = placed(box, u);
    inside(ctx, box, () => {
      ctx.beginPath();
      ctx.ellipse(x, y, radius * box.w, radius * box.h, 0, 0, FULL);
      if (lit === "reach") { ctx.fillStyle = "rgba(169, 227, 234, 0.10)"; ctx.fill(); }
      ctx.strokeStyle = INK.bright;
      ctx.lineWidth = lit === "reach" ? 1.8 : 1.1;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      const turn = [45, 135, 315, 225].find((a) => [u[0] + radius * Math.cos(a * RAD), u[1] + radius * Math.sin(a * RAD)].every((v) => v > 0.06 && v < 0.94));
      if (turn === undefined) return;
      const right = Math.cos(turn * RAD) > 0, up = Math.sin(turn * RAD) > 0;
      const [a, b] = placed(box, [u[0] + radius * Math.cos(turn * RAD), u[1] + radius * Math.sin(turn * RAD)]);
      write(ctx, name, a + (right ? 6 : -6), b + (up ? -9 : 9), right ? "left" : "right", INK.bright);
    });
  }
  function threads(ctx, box) {           // a thread to each design, as strong as its weight, dashed where it is negative
    const largest = Math.max(...point.weights.map(Math.abs)) || 1, from = placed(box, point.u), dim = lit && lit !== "weights" ? 0.45 : 1;
    point.weights.forEach((a, i) => {
      const part = Math.abs(a) / largest;
      if (part < 0.02) return;
      ctx.globalAlpha = (0.2 + 0.8 * part) * dim;
      stroke(ctx, [from, placed(box, scene.unit[i])], a < 0 ? INK.negative : INK.bright, 0.6 + (lit === "weights" ? 3 : 2) * part, a < 0 ? [3, 4] : []);
    });
    ctx.globalAlpha = 1;
  }
  function flowing(ctx, box, flow) {     // the way each start sets off: bright where it ends at the optimum on screen
    const long = 0.36 * Math.min(box.w, box.h) / flow.side;
    for (const here of [false, true]) {
      ctx.strokeStyle = here ? INK.bright : "rgba(221, 230, 240, 0.22)";
      ctx.lineWidth = here ? 1.3 : 1;
      ctx.beginPath();
      for (const [u, v, du, dv, arrives] of flow.starts) {
        if (!!arrives !== here) continue;
        const [x, y] = placed(box, [u, v]), dx = du * box.w, dy = -dv * box.h, far = Math.hypot(dx, dy) || 1;
        ctx.moveTo(x - dx / far * long, y - dy / far * long);
        ctx.lineTo(x + dx / far * long, y + dy / far * long);
      }
      ctx.stroke();
    }
    for (const u of flow.ends) disc(ctx, ...placed(box, u), 5, null, "rgba(221, 230, 240, 0.7)", 1.2);
  }
  // A mark of a method's construction, as its laboratory drew it (explorers/recorder.py), its points in the unit square
  function marked(ctx, mark, at, box) {
    ctx.globalAlpha = mark.alpha === undefined ? 1 : mark.alpha;
    if (mark.kind === "line") {
      const points = mark.points.map(at), more = lit && mark.light === lit ? 1.6 : 0;
      if (mark.path) stroke(ctx, points, "rgba(16, 21, 28, 0.7)", mark.width + 2 + more);
      stroke(ctx, points, mark.path ? INK.bright : mark.ink, mark.width + more, mark.dash);
      if (mark.path) points.forEach(([x, y]) => disc(ctx, x, y, lit === "path" ? 4 : 2.6, INK.edge, INK.bright, 1.3));
    } else if (mark.kind === "area") {
      ctx.fillStyle = mark.ink;
      ctx.beginPath();
      mark.points.map(at).forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.fill();
    } else if (mark.kind === "dots") {
      mark.points.forEach((u, k) => {
        if (mark.alphas) ctx.globalAlpha = mark.alphas[k];
        const [x, y] = at(u);
        if (mark.shape === "node") { disc(ctx, x, y, mark.radius, INK.edge, mark.ink, 1.3); return; }
        shape(ctx, mark.shape, x, y, mark.radius, mark.ink, mark.width, mark.filled);
      });
    } else if (mark.kind === "arrow") {
      const [a, b] = mark.points.map(at), turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 4) return;
      stroke(ctx, [a, b], mark.ink, mark.width);
      ctx.fillStyle = mark.ink;
      ctx.beginPath();
      ctx.moveTo(...b);
      for (const side of [2.75, -2.75]) ctx.lineTo(b[0] + 8 * Math.cos(turn + side), b[1] + 8 * Math.sin(turn + side));
      ctx.fill();
    } else if (mark.kind === "levels") {
      if (!mark.lines) mark.lines = mark.levels.map((level) => levelLine(mark.grid, level));
      const [[a, b], [c, d]] = mark.box, [x, y] = at([a, d]), part = { x, y, w: (c - a) * box.w, h: (d - b) * box.h };
      ctx.strokeStyle = mark.ink;
      ctx.lineWidth = mark.width;
      ctx.setLineDash(mark.dash || []);
      mark.lines.forEach((segments) => trace(ctx, part, segments));
      ctx.setLineDash([]);
    } else if (mark.kind === "text") {
      const [x, y] = mark.corner ? [box.x + mark.corner[0] * box.w, box.y + (1 - mark.corner[1]) * box.h] : at(mark.at);
      const lines = mark.said.split("\n"), [dx, dy] = mark.shift || [0, 0];
      const first = y - dy + (mark.base === "top" ? 8 : mark.base === "middle" ? 8 - 8 * lines.length : 8 - 16 * lines.length);
      if (mark.boxed) {
        ctx.font = "12px " + face()[0];
        const wide = Math.max(...lines.map((line) => ctx.measureText(line).width)) + 10;
        ctx.fillStyle = "rgba(21, 27, 36, 0.82)";
        ctx.fillRect(x + dx - (mark.align === "right" ? wide - 5 : mark.align === "center" ? wide / 2 : 5), first - 10, wide, 16 * lines.length + 4);
      }
      lines.forEach((line, k) => write(ctx, line, x + dx, first + 16 * k, mark.align, mark.ink));
    }
    ctx.globalAlpha = 1;
  }

  const front = () => scene.mapped || 0;               // the view whose response the design space shows
  function cursorCuts(k) {
    const grid = cursor && scene.cutgrid ? scene.views[k === undefined ? front() : k].truth : null;
    if (!grid) return null;
    const axis = Array.from({ length: grid.length }, (_, k) => k / (grid.length - 1));
    return { axis, u: cursor, truth: [axis.map((a) => between(grid, a, cursor[1])), axis.map((a) => between(grid, cursor[0], a))],
             value: between(grid, ...cursor) };
  }

  // ---------------------------------------------------------------- the 3D views
  const rise = (view, value) => clamp((value - view.window[0]) / (view.window[1] - view.window[0]), 0, 1);   // in the vertical window
  // The eye looks at the box's centre from the elevation and the azimuth of the laboratories (matplotlib's: degrees, the
  // azimuth from x1 towards x2), in perspective.
  function eye(wide, tall) {
    const [elev, azim] = angle, ce = Math.cos(elev * RAD), se = Math.sin(elev * RAD), ca = Math.cos(azim * RAD), sa = Math.sin(azim * RAD);
    // a taller box in a tall view, whose heights are read better; a flat one seen from above, where a height has no length
    const stretch = clamp(0.85 * tall / wide, 1, 1.35) * clamp(2.4 * ce, 0.05, 1), side = SIDE * stretch;
    const project = (u, v, z) => {
      const a = u - 0.5, b = v - 0.5, c = z * stretch - side / 2, depth = EYE - (a * ce * ca + b * ce * sa + c * se);
      return [(b * ca - a * sa) / depth, -(c * ce - (a * ca + b * sa) * se) / depth, depth];
    };
    const corners = [0, 1].flatMap((a) => [0, 1].flatMap((b) => [0, SIDE].map((c) => project(a, b, c)[1])));
    const middle = (Math.min(...corners) + Math.max(...corners)) / 2;
    const large = Math.max(Math.min((wide / 2 - 30) / 0.285, (tall - 40) / (0.56 * Math.max(stretch, 0.9))), 40) * zoom, cx = wide / 2, cy = tall / 2 - middle * large;
    return { ce, se, ca, sa, large, cx, cy, stretch, from: [0.5 + EYE * ce * ca, 0.5 + EYE * ce * sa, (side / 2 + EYE * se) / stretch],
             at(u, v, z) { const p = project(u, v, z); return [cx + large * p[0], cy + large * p[1], p[2]]; } };
  }

  const VERTEX = `#version 300 es
    in vec3 place; in vec3 normal; in float value; in float open; uniform vec4 turn; uniform vec4 frame; uniform vec2 size; uniform float lowered; uniform float stretch;
    out vec3 facing; out float level; out float sky; out vec2 plan;
    void main() {
      vec3 p = vec3(place.xy - 0.5, ((lowered > 0.5 ? 0.0 : place.z) - ${(SIDE / 2).toFixed(4)}) * stretch);
      float ce = turn.x, se = turn.y, ca = turn.z, sa = turn.w, near = ${NEAR.toFixed(2)}, far = ${FAR.toFixed(2)};
      float depth = ${EYE.toFixed(2)} - (p.x * ce * ca + p.y * ce * sa + p.z * se);
      vec2 shown = vec2(p.y * ca - p.x * sa, p.z * ce - (p.x * ca + p.y * sa) * se) * frame.x;
      gl_Position = vec4((2.0 * frame.y / size.x - 1.0) * depth + 2.0 * shown.x / size.x,
                         (1.0 - 2.0 * frame.z / size.y) * depth + 2.0 * shown.y / size.y,
                         (far + near) / (far - near) * depth - 2.0 * far * near / (far - near) - frame.w * depth, depth);
      facing = vec3(normal.y * ca - normal.x * sa, -(normal.x * ca + normal.y * sa), normal.z); level = value; sky = open; plan = place.xy;
    }`;
  // The surface: the colour of its value, matte, lit from the reader's upper left, darker in a hollow; its level lines, those of
  // the plane; its fine mesh; nothing outside the vertical window. Its shadow on the floor carries the same colours, faint
  const FRAGMENT = `#version 300 es
    precision highp float;
    in vec3 facing; in float level; in float sky; in vec2 plan;
    uniform vec3 stops[9]; uniform vec2 range; uniform vec2 window_; uniform vec4 ink; uniform float lowered;
    out vec4 shown;
    void main() {
      if (ink.a > 0.0) { shown = vec4(ink.rgb * ink.a, ink.a); return; }
      if (level < window_.x || level > window_.y) discard;
      float part = range.y > range.x ? clamp((level - range.x) / (range.y - range.x), 0.0, 1.0) : 0.5, at = part * 8.0;
      int k = int(min(floor(at), 7.0));
      vec3 colour = mix(stops[k], stops[k + 1], at - float(k));
      float q = sqrt(part) * ${LEVELS}.0, off = abs(fract(q - 0.5) - 0.5) / max(fwidth(q), 1e-5);
      float line = (1.0 - smoothstep(0.05, 0.95, off)) * step(0.5, q) * step(q, ${LEVELS - 0.5});
      if (lowered > 0.5) { float a = 0.22 * (0.35 + 0.65 * line); shown = vec4(colour * a, a); return; }
      vec3 n = normalize(facing);
      if (!gl_FrontFacing) n = -n;
      float direct = max(0.0, dot(n, normalize(vec3(-0.62, -0.42, 0.66)))), around = 0.5 + 0.5 * n.z;
      vec3 body = colour * (0.30 * around + 0.86 * direct + 0.10) * sky;
      body += vec3(0.75, 0.85, 1.0) * 0.05 * pow(1.0 - max(0.0, dot(n, vec3(0.0, -0.86, 0.5))), 3.0);
      if (!gl_FrontFacing) body = colour * (0.26 + 0.18 * abs(n.y));      // seen from below: its colour in the shade, never black
      vec2 cell = plan * 15.0, near = abs(fract(cell - 0.5) - 0.5) / max(fwidth(cell), vec2(1e-5));
      body *= 1.0 - 0.07 * (1.0 - smoothstep(0.3, 1.1, min(near.x, near.y)));
      shown = vec4(mix(body, vec3(0.93, 0.96, 1.0), line * 0.26), 1.0);
    }`;

  function painterOf(canvas) {           // null where the browser has no WebGL2, or refuses the program
    const gl = canvas.getContext("webgl2", { antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("WebGL2: " + gl.getProgramInfoLog(program));
      return null;
    }
    gl.useProgram(program);
    const at = Object.fromEntries(["turn", "frame", "size", "lowered", "stops", "range", "window_", "ink", "stretch"]
      .map((name) => [name, gl.getUniformLocation(program, name)]));
    const attributes = [["place", 3, 0], ["normal", 3, 12], ["value", 1, 24], ["open", 1, 28]].map(([name, count, from]) => [gl.getAttribLocation(program, name), count, from]);
    const batch = () => {                // vertices of eight numbers: the place, the normal, the value, the sky seen from there
      const array = gl.createVertexArray(), buffer = gl.createBuffer(), order = gl.createBuffer();
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [where, count, from] of attributes) {
        if (where < 0) continue;
        gl.enableVertexAttribArray(where);
        gl.vertexAttribPointer(where, count, gl.FLOAT, false, 32, from);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
      return { count: 0, draw(mode) { gl.bindVertexArray(array); if (this.indexed) gl.drawElements(mode, this.count, gl.UNSIGNED_SHORT, 0); else gl.drawArrays(mode, 0, this.count); },
               load(numbers, indices) {
                 gl.bindVertexArray(array);
                 gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
                 gl.bufferData(gl.ARRAY_BUFFER, numbers instanceof Float32Array ? numbers : new Float32Array(numbers), gl.DYNAMIC_DRAW);
                 this.indexed = !!indices;
                 if (indices) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.DYNAMIC_DRAW);
                 this.count = indices ? indices.length : numbers.length / 8;
               } };
    };
    const surface = batch(), cage = batch(), wire = batch();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let loaded = null;

    function load(view, grid) {          // the facets and f's wire
      const z = (v) => (v - view.window[0]) / (view.window[1] - view.window[0]) * SIDE;
      loaded = { view, grid };
      if (!grid) surface.count = 0;
      else {
        const n = grid.length, last = n - 1, numbers = new Float32Array(n * n * 8), indices = new Uint16Array(last * last * 6);
        const heights = new Float32Array(n * n);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) heights[j * n + i] = z(grid[j][i]);
        const get = (i, j) => heights[clamp(j, 0, last) * n + clamp(i, 0, last)];
        const slope = (p, q, k) => (q - p) * last / (k > 0 && k < last ? 2 : 1);
        // how much of the sky the ground around hides: what shades a hollow
        const around = [0.04, 0.10, 0.18].flatMap((r) => Array.from({ length: 8 }, (_, k) => [Math.round(r * last * Math.cos(k * Math.PI / 4)), Math.round(r * last * Math.sin(k * Math.PI / 4)), r]));
        for (let j = 0, k = 0; j < n; j++) {
          for (let i = 0; i < n; i++, k += 8) {
            const a = -slope(get(i - 1, j), get(i + 1, j), i), b = -slope(get(i, j - 1), get(i, j + 1), j), long = Math.hypot(a, b, 1), here = heights[j * n + i];
            let hidden = 0;
            for (const [di, dj, r] of around) { const up = get(i + di, j + dj) - here; if (up > 0) hidden += Math.atan2(up, r); }
            numbers.set([i / last, j / last, here, a / long, b / long, 1 / long, grid[j][i], 1 - 0.62 * Math.min(1, hidden / 16)], k);
          }
        }
        for (let j = 0, k = 0; j < last; j++) {
          for (let i = 0; i < last; i++, k += 6) { const a = j * n + i; indices.set([a, a + 1, a + n + 1, a, a + n + 1, a + n], k); }
        }
        surface.load(numbers, indices);
      }
      const strings = [];
      if (view.truth) {
        const last = view.truth.length - 1, end = (i, j) => [i / last, j / last, z(view.truth[j][i]), 0, 0, 1, view.truth[j][i], 1], bound = (i, j) => { const v = view.truth[j][i]; return v >= view.window[0] && v <= view.window[1]; };
        for (let j = 0; j <= last; j += Math.max(1, Math.round(last / 20))) {
          for (let i = 0; i < last; i++) {
            if (bound(i, j) && bound(i + 1, j)) strings.push(...end(i, j), ...end(i + 1, j));
            if (bound(j, i) && bound(j, i + 1)) strings.push(...end(j, i), ...end(j, i + 1));
          }
        }
      }
      wire.load(strings);
    }
    function frameOf(view, shown) {      // the box's edges behind what it holds, and the lines of the heights on its two walls
      const bx = view.ca > 0 ? 0 : 1, by = view.sa > 0 ? 0 : 1, box = [], edge = (...p) => box.push(p[0], p[1], p[2], 0, 0, 1, 0, 1, p[3], p[4], p[5], 0, 0, 1, 0, 1);
      for (const value of shown.ticks) {
        const z = rise(shown, value) * SIDE;
        edge(0, by, z, 1, by, z);
        edge(bx, 0, z, bx, 1, z);
      }
      for (const [a, b, c, d] of [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]]) edge(a, b, 0, c, d, 0);
      for (const [a, b] of [[bx, by], [1 - bx, by], [bx, 1 - by]]) edge(a, b, 0, a, b, SIDE);
      cage.load(box);
    }

    return (view, wide, tall, shown, grid) => {
      if (!loaded || loaded.view !== shown || loaded.grid !== grid) load(shown, grid);
      frameOf(view, shown);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(at.turn, view.ce, view.se, view.ca, view.sa);
      gl.uniform2f(at.size, wide, tall);
      gl.uniform1f(at.stretch, view.stretch);
      gl.uniform2f(at.window_, ...shown.window);
      gl.uniform2f(at.range, ...(gauge || scene.scale || { range: [0, 0] }).range);
      gl.uniform3fv(at.stops, (scene.stops || Array(9).fill([0, 0, 0])).flat().map((c) => c / 255));
      const paint = (what, mode, ink, near, lowered) => {           // `near`: a little towards the eye, over the facet it lies on
        if (!what.count) return;
        gl.uniform4f(at.frame, view.large, view.cx, view.cy, near || 0);
        gl.uniform4f(at.ink, ...(ink || [0, 0, 0, 0]));
        gl.uniform1f(at.lowered, lowered ? 1 : 0);
        what.draw(mode);
      };
      gl.disable(gl.DEPTH_TEST);
      paint(cage, gl.LINES, [0.185, 0.23, 0.29, 1]);
      paint(surface, gl.TRIANGLES, null, 0, true);
      gl.enable(gl.DEPTH_TEST);
      paint(surface, gl.TRIANGLES);
      paint(wire, gl.LINES, [0.93, 0.95, 0.97, 0.5], 0.002);
    };
  }

  // Whether the surface stands between the eye and a place: a walk towards the eye, over the heights of the grid
  function hides(view, shown, grid, p) {
    if (!grid) return false;
    for (let k = 1; k <= 40; k++) {
      const t = k * 0.014, q = p.map((c, i) => c + (view.from[i] - c) * t);
      if (q[0] < 0 || q[0] > 1 || q[1] < 0 || q[1] > 1 || q[2] > SIDE) return false;
      if (rise(shown, between(grid, q[0], q[1])) * SIDE - q[2] > 0.012) return true;
    }
    return false;
  }

  function drawView(own) {
    gauge = scene.scales ? scene.scales[own.k] : null;
    const shown = scene.views[own.k], [ctx, size] = cleared(own.over), view = own.camera = eye(size.wide, size.tall);
    const grid = point.without ? point.without[own.k] || shown.grid : shown.grid;     // the surface fitted without a design's part
    fitted(own.solid);
    own.painter(view, size.wide, size.tall, shown, grid);
    axes(ctx, view, shown, size.wide < 220);
    const high = (v) => rise(shown, v) * SIDE, place = (u, v) => view.at(u[0], u[1], high(v)), hid = (u, v) => hides(view, shown, grid, [u[0], u[1], high(v)]);
    const bound = (v) => v >= shown.window[0] && v <= shown.window[1];
    const along = (points, ink, width) => {        // a line on the surface, faint where the surface hides it
      const way = points.map(([a, b, v]) => ({ shown: bound(v), hidden: hid([a, b], v), at: place([a, b], v) }));
      for (const hidden of [true, false]) {
        ctx.globalAlpha = hidden ? 0.22 : 1;
        ctx.strokeStyle = ink;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let k = 1; k < way.length; k++) {
          if (way[k].hidden !== hidden || !way[k].shown || !way[k - 1].shown) continue;
          ctx.moveTo(way[k - 1].at[0], way[k - 1].at[1]);
          ctx.lineTo(way[k].at[0], way[k].at[1]);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    const cut = cursorCuts(own.k) || (point.viewed ? point.viewed[own.k] : point.cuts);
    if (cut && !(point.without)) {
      const u = cut.u || point.u, values = cut.fitted || cut.truth;
      if (values) values.forEach((line, input) => along(line.map((v, k) => (input ? [u[0], cut.axis[k], v] : [cut.axis[k], u[1], v])), "rgba(255, 255, 255, 0.82)", 1.2));
    }
    const heights = scene.heights && scene.heights[own.k];
    if (heights) {
      const radius = scene.unit.length > 60 ? 2.8 : 3.6;
      own.marks = scene.unit.map((u, i) => ({ i, at: place(u, heights[i]) })).sort((a, b) => b.at[2] - a.at[2]);   // the far ones first
      for (const { i, at } of own.marks) {
        const u = scene.unit[i], here = i === hovered, near = scene.near ? scene.near[i] : 1;
        const met = grid && shown.stems !== "floor" ? between(grid, ...u) : null, foot = met === null ? view.at(...u, 0) : place(u, met);
        ctx.globalAlpha = here ? 1 : near * (hid(u, met === null ? heights[i] : Math.max(heights[i], met)) ? 0.3 : 1);
        if (met === null) {              // no surface to meet: to the floor
          disc(ctx, foot[0], foot[1], 1.4, "#5A6B7E");
          stroke(ctx, [foot, at], here ? INK.white : INK.stem, here ? 1.4 : 0.9);
        } else if (Math.abs(foot[1] - at[1]) > radius) {              // the distance from the simulated value to the surface
          stroke(ctx, [foot, at], INK.white, here ? 1.8 : 1);
          disc(ctx, foot[0], foot[1], 1.3, INK.white);
        }
        if (ringed(i)) disc(ctx, at[0], at[1], radius + 2.8, null, INK.bright, 1.2);
        design(ctx, at[0], at[1], radius, heights[i], scene.failed && scene.failed[i], here);
      }
      ctx.globalAlpha = 1;
    } else own.marks = [];
    for (const mark of (point.solid && point.solid[own.k]) || []) {
      if (mark.kind === "line") {
        if (mark.free) { ctx.globalAlpha = mark.alpha || 1; stroke(ctx, mark.points.map(([a, b, v]) => place([a, b], v)), mark.ink, mark.width, mark.dash); ctx.globalAlpha = 1; }
        else along(mark.points, mark.ink, mark.width);
      } else {
        mark.points.forEach(([a, b, v], k) => {
          const at = place([a, b], v), alpha = mark.alphas ? mark.alphas[k] : mark.alpha === undefined ? 1 : mark.alpha;
          ctx.globalAlpha = alpha * (hid([a, b], v) ? 0.35 : 1);
          if (mark.shape === "node") disc(ctx, at[0], at[1], mark.radius, INK.edge, mark.ink, 1.3);
          else shape(ctx, mark.shape, at[0], at[1], mark.radius, mark.ink, mark.width, mark.filled);
        });
        ctx.globalAlpha = 1;
      }
    }
    if (point.goal && point.goal.at && point.goal.at[own.k] !== null) {
      const at = place(point.goal.u, point.goal.at[own.k]), real = point.goal.real && point.goal.real[own.k];
      if (real !== null && real !== undefined) {   // the validation: from what the metamodel promised to what was simulated
        const met = place(point.goal.u, real);
        stroke(ctx, [at, met], INK.white, 1.6);
        design(ctx, met[0], met[1], 4, real, false, true);
      }
      goal(ctx, at[0], at[1]);
    }
    own.handle = null;
    const here = hand || point.u;
    if (here && point.at) {
      const value = hand && grid && !point.projected ? between(grid, ...hand) : point.at[own.k], real = point.truth ? point.truth[own.k] : null;
      if (real !== null && !hand) disc(ctx, ...place(point.u, real).slice(0, 2), 4.5, null, INK.truth, 1.4);
      if (value !== null) {
        const at = place(here, value);
        stroke(ctx, [view.at(...here, 0), at], "rgba(255, 255, 255, 0.44)", 1, [2, 3]);
        reticle(ctx, at[0], at[1]);
        if (point.hand) own.handle = at;
      }
    }
    if (scene.scale && (own.k === 0 || gauge)) scale(ctx, size, own.k);
    gauge = null;
  }

  function axes(ctx, view, shown, narrow) {      // the numbers along the two near edges of the floor and up the leftmost corner
    const fx = view.ca > 0 ? 1 : 0, fy = view.sa > 0 ? 1 : 0;        // the edges nearer the eye
    const out = (p, from, far) => { const long = Math.hypot(p[0] - from[0], p[1] - from[1]) || 1; return [p[0] + (p[0] - from[0]) / long * far, p[1] + (p[1] - from[1]) / long * far]; };
    for (const value of scene.ticks[0]) write(ctx, written(value), ...out(view.at(unit(0, value), fy, 0), view.at(unit(0, value), 1 - fy, 0), 15));
    for (const value of scene.ticks[1]) write(ctx, written(value), ...out(view.at(fx, unit(1, value), 0), view.at(1 - fx, unit(1, value), 0), 15));
    const said = (name) => (narrow ? name.slice(0, 3) : name);      // two views side by side on a phone: the unit is read on the map
    const named = (name, p, from) => { const [x, y] = out(p, from, 33); symbol(ctx, name, x + (name[3] ? 16 * Math.sign(p[0] - from[0]) : 0), y, "center"); };
    named(said(scene.names[0]), view.at(0.5, fy, 0), view.at(0.5, 1 - fy, 0));
    named(said(scene.names[1]), view.at(fx, 0.5, 0), view.at(1 - fx, 0.5, 0));      // a name with its unit is wider: farther from the numbers
    if (angle[0] > 75) return;                                      // seen from above, a height has no length
    const [a, b] = [[1 - fx, fy], [fx, 1 - fy]].sort((p, q) => view.at(...p, 0)[0] - view.at(...q, 0)[0])[0];
    const steps = shown.ticks.map((value) => [value, view.at(a, b, rise(shown, value) * SIDE)]);
    const apart = steps.length > 1 ? Math.abs(steps[1][1][1] - steps[0][1][1]) : 99, every = Math.max(1, Math.ceil(12 / Math.max(apart, 1)));
    steps.forEach(([value, p], k) => { if (k % every === 0) height(ctx, written(value), p); });      // one in two on a low box
    function height(ctx, said, p) {                                   // whole on its canvas, however narrow the view
      ctx.font = "12px " + face()[0];
      write(ctx, said, Math.max(p[0] - 8, ctx.measureText(said).width + 2), p[1], "right");
    }
    const top = view.at(a, b, SIDE);
    symbol(ctx, shown.name, top[0] - 8, top[1] - 12, "right");
  }

  function scale(ctx, size, k) {            // the scale of the colours, the value under the hand marked on it
    const narrow = size.wide < 220, tall = narrow ? 34 : Math.min(150, size.tall * 0.3), x = size.wide - 8, top = 10, shown = gauge || scene.scale, [low, high] = shown.range;
    const ramp = ctx.createLinearGradient(0, top + tall, 0, top);
    scene.stops.forEach((stop, k) => ramp.addColorStop(k / (scene.stops.length - 1), "rgb(" + stop.join() + ")"));
    ctx.fillStyle = ramp;
    ctx.fillRect(x, top, 4, tall);
    const place = (v) => top + tall * (1 - share(v));
    write(ctx, shown.said[1], x - 11, top, "right");
    if (high > low) {                    // two views side by side on a phone: its ends alone, clear of the surface
      if (!narrow) write(ctx, written(+((low + high) / 2).toPrecision(3)), x - 11, top + tall / 2, "right");
      write(ctx, shown.said[0], x - 11, top + tall, "right");
    }
    const values = gauge ? scene.heights && scene.heights[k] : scene.values;
    const now = hovered !== null && values ? values[hovered] : point.at ? point.at[gauge ? k : front()] : null;
    if (now === null || now === undefined) return;
    const y = place(now);
    ctx.fillStyle = INK.white;
    ctx.beginPath();
    ctx.moveTo(x - 1, y);
    ctx.lineTo(x - 7, y - 3.5);
    ctx.lineTo(x - 7, y + 3.5);
    ctx.fill();
  }

  // ---------------------------------------------------------------- what is on screen
  // A text of the catalogs: plain words, and its formulas as the outlines matplotlib set them in (explorers/drawing.py), `size` CSS
  // pixels per em; an equation of a bench says its own size, and its inputs are a path apart, in their own ink
  function said(pieces, size) {
    return pieces.map((piece) => {
      if (typeof piece === "string") return piece;
      const tall = piece.tall || size;
      const high = (piece.box[3] - piece.box[1]) * tall / 100;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      svg.setAttribute("viewBox", [piece.box[0], piece.box[1], piece.box[2] - piece.box[0], piece.box[3] - piece.box[1]].join(" "));
      svg.style.height = high.toFixed(1) + "px";
      svg.style.width = ((piece.box[2] - piece.box[0]) * tall / 100).toFixed(1) + "px";
      svg.setAttribute("aria-label", piece.said);
      svg.setAttribute("role", "img");
      svg.style.verticalAlign = (-piece.box[3] * tall / 100).toFixed(1) + "px";
      path.setAttribute("d", piece.path);
      svg.append(path);
      if (piece.inputs) {
        const inputs = path.cloneNode();
        inputs.setAttribute("d", piece.inputs);
        inputs.setAttribute("class", "inputs");
        svg.append(inputs);
        svg.setAttribute("preserveAspectRatio", "xMinYMid meet");   // in a panel narrower than it: whole, smaller, never broken
      }
      return svg;
    });
  }
  // The circumflex of a metamodel's symbol is drawn over its letter: the italic face sets the combining one beside an m or a \u03b4
  function hatted(name) {
    const at = name.indexOf("\u0302");
    if (at < 1) return [name];
    const letter = name[at - 1], low = "acegmnopqrsuvwxyz".includes(letter);
    return [name.slice(0, at - 1), make("span", { class: "hatted" + (low ? "" : " high") }, letter), name.slice(at + 1)];
  }
  function read() {                      // the readout: the point's texts, then those of the design under the mouse
    const rows = (hovered !== null && !(point.u && point.hand)) ? [] : (point.readings || []).map(([name, text]) => [name, text]);
    if (hovered !== null) scene.designs[hovered].forEach((text, k) => rows.push([scene.reads[k][0], text, scene.reads[k][1] ? String(hovered + 1) : ""]));
    readout.replaceChildren(...rows.map(([name, text, index]) =>
      make("span", {}, make("i", {}, ...hatted(name)), index ? make("sub", {}, index) : "", " ", make("b", {}, text))));
  }
  function light(name) {                 // a term, or a measure, under the mouse or the focus: its part of the figure
    if (name === lit) return;
    lit = name;
    for (const button of node.querySelectorAll("[data-light]")) button.classList.toggle("lit", button.dataset.light === name);
    drawSoon(performance.now());
  }
  function lights(button) {
    button.addEventListener("pointerenter", () => light(button.dataset.light));
    button.addEventListener("pointerleave", () => light(null));
    button.addEventListener("focus", () => light(button.dataset.light));
    button.addEventListener("blur", () => light(null));
    button.addEventListener("click", () => light(button.dataset.light));
    return button;
  }
  function picks({ said: label, options, chosen, called }) {   // the response the design space shows, where the step has no control for it
    equation.setAttribute("aria-label", label);
    equation.replaceChildren(...options.map((name, k) => {
      const button = make("button", { type: "button", "aria-pressed": String(k === chosen) }, ...said([name], 15));
      if (called) button.setAttribute("aria-label", called[k]);
      button.addEventListener("click", () => on.look && on.look("map", k, false));
      return button;
    }));
  }
  const drawStrip = {
    measures(items) {                    // step 1: what the sample is worth, on one line
      strip.replaceChildren(...items.map(({ light: name, title, value, tip }) =>
        lights(tipped(make("button", { class: "drawn-measure", type: "button", "data-light": name }, make("b", {}, value), " " + title), tip))));
    },
    canvas(paint) {
      let canvas = strip.querySelector("canvas");
      if (!canvas) { canvas = make("canvas", { class: "drawn-lane", "aria-hidden": "true" }); strip.append(canvas); }
      if (!canvas.clientWidth) return;     // behind another tab of a phone
      const [ctx, size] = cleared(canvas);
      paint(ctx, size);
    },
    sum(text) {                          // step 2: the terms a_i y_i added, from the largest to the smallest
      if (!strip.querySelector("p")) strip.replaceChildren(make("p", {}, text));
      const found = point.sum;
      drawStrip.canvas((ctx, size) => {
        if (!found) return;
        const totals = [0, ...found.totals], low = Math.min(...totals), high = Math.max(...totals), last = found.totals.length;
        const x = (k) => 34 + k * (size.wide - 34 - 80) / last, y = (v) => 5 + (1 - (high > low ? (v - low) / (high - low) : 0.5)) * (size.tall - 10);
        stroke(ctx, [[34, y(0)], [x(last), y(0)]], INK.cell);
        found.order.forEach((i, k) => {
          const a = y(totals[k]), b = y(totals[k + 1]), wide = Math.max((size.wide - 114) / last - 2, 1);
          ctx.globalAlpha = lit === "sum" || i === hovered ? 1 : 0.85;
          ctx.fillStyle = i === hovered ? INK.white : point.weights[i] < 0 ? INK.negative : INK.cyan;
          ctx.fillRect(x(k), Math.min(a, b), wide, Math.max(Math.abs(a - b), 1.2));
        });
        ctx.globalAlpha = 1;
        write(ctx, found.said, x(last) + 6, y(totals[last]), "left", lit === "sum" ? INK.white : INK.text, 12.5, 600);
      });
    },
    run(texts) {                         // step 3: the value of each point evaluated, in order, and from where one arrives here
      if (!strip.querySelector("p")) {
        const row = make("p", {}, make("span", {}, texts.said), make("output", {}));
        if (texts.ask) {
          const ask = tipped(make("button", { type: "button", class: "drawn-ask", "aria-pressed": "false" }, texts.ask[0]), texts.ask[1]);
          ask.addEventListener("click", () => on.basin && on.basin(ask.getAttribute("aria-pressed") !== "true"));
          row.append(ask);
        }
        strip.replaceChildren(row);
      }
      const flow = point.flow, ask = strip.querySelector(".drawn-ask"), found = point.run;
      if (ask) ask.setAttribute("aria-pressed", String(!!flow));
      strip.querySelector("output").textContent = flow ? flow.said : "";
      drawStrip.canvas((ctx, size) => {
        if (!found) return;
        const values = found.values, low = Math.min(...values), high = Math.max(...values), last = Math.max(values.length - 1, 1);
        const at = (k) => [38 + k * (size.wide - 38 - 92) / last, 6 + (1 - (high > low ? (values[k] - low) / (high - low) : 0)) * (size.tall - 12)];
        const made = values.slice(0, found.count);
        let best = 0;
        const way = made.map((v, k) => { if (v < values[best]) best = k; return best; });
        stroke(ctx, way.flatMap((b, k) => (k && way[k - 1] !== b ? [[at(k)[0], at(way[k - 1])[1]], [at(k)[0], at(b)[1]]] : [[at(k)[0], at(b)[1]]])), INK.bright, 1.4);
        made.forEach((v, k) => disc(ctx, ...at(k), made.length > 80 ? 1 : 1.8, k === best ? INK.white : INK.quiet));
        if (made.length) write(ctx, found.said, at(last)[0] + 8, at(best)[1], "left", INK.text, 12.5, 600);
      });
    },
  };

  function drawNow() {
    waiting = 0;
    if (!scene || !point || !node.isConnected || !node.clientWidth) return;
    const own = owns[scene.own];
    stripped();                          // the strip and the module's own first: the plane takes the height they leave
    if (own && own.draw) own.draw(scene, point, hovered);
    if (plane.clientWidth) drawPlane();  // a phone shows one panel: what stands behind another tab is drawn when it comes
    drawViews();
    if (watcher) watcher(hovered);
  }
  function drawViews() {
    scene.views.forEach((_view, k) => { if (views[k].over.clientWidth) drawView(views[k]); });
  }
  function stripped() {
    const kind = scene.strip && scene.strip.kind;
    if (kind && drawStrip[kind]) drawStrip[kind](scene.strip.content, point);
    else if (!kind) strip.replaceChildren();
  }
  function drawSoon(asked, op) {         // at most one drawing per frame of the screen
    if (!waiting) since = asked;
    else cancelAnimationFrame(waiting);
    waiting = requestAnimationFrame(() => {
      if (op === "turn") {               // the 3D views alone have turned
        waiting = 0;
        if (scene && point && node.isConnected) drawViews();
      } else drawNow();
      if (op && on.drawn) on.drawn(op, performance.now() - since);
    });
  }

  function glyph(mark) {                 // an entry of a laboratory's own legend (drawing.sign): its line, its mark
    const canvas = make("canvas", { class: "drawn-glyph", "aria-hidden": "true" }), ctx = canvas.getContext("2d");
    canvas.width = 36;
    canvas.height = 24;
    ctx.scale(2, 2);
    ctx.globalAlpha = mark.alpha;
    if (mark.line) stroke(ctx, [[0, 6], [18, 6]], mark.ink, 1.6, mark.dash ? [4, 3] : []);
    if (mark.shape === "target") { disc(ctx, 9, 6, 4.6, null, mark.ink, 1.3); disc(ctx, 9, 6, 1.8, mark.ink); }
    else if (mark.shape) shape(ctx, mark.shape, 9, 6, 4, mark.ink, 1.6, mark.filled);
    return canvas;
  }
  function legend(box, items) {
    box.replaceChildren(...items.map(([mark, text]) => make("span", { class: "drawn-key" },
      typeof mark === "string" ? make("i", { class: "mark-" + mark, "aria-hidden": "true" }) : glyph(mark), ...said(text, 13))));
    box.hidden = !items.length;
  }

  // The bridge's values: what changed of the scene, the point, the turn (`moved`: the mouse went over another design since)
  function show(drawing, moved) {
    const parts = drawing.parts || {};
    if (Object.keys(parts).length) {
      sent = Object.assign(drawing.whole ? {} : sent, parts);
      scene = Object.assign({}, ...Object.values(sent));
      if (scene.scale) scene.stops = scene.scale.ramp.map(rgb);
      if (scene.field && scene.field.view !== undefined && !scene.field.grid) scene.field.grid = scene.views[scene.field.view].grid;
      if (scene.field && (!scene.field.grid || !scene.scale)) scene.field = null;
    }
    if (parts.signs) legend(legends.plane, scene.signs);
    if (parts.scene) {
      const texts = scene.texts;
      home = scene.home;
      heads.plane.replaceChildren(...said(texts.plane, 17));
      heads.space.replaceChildren(make("span", {}, ...said(texts.space, 17)));      // one piece: style.css, "read whole"
      legend(legends.space, texts.legend);
      formulas.replaceChildren(...texts.formulas.map((row) => make("p", {}, ...said(row))));
      formulas.hidden = !texts.formulas.length;
      cannot.textContent = texts.cannot;
      cannot.hidden = !texts.cannot;
      above.textContent = texts.above[0];
      tipped(above, texts.above[1]);
      centre.textContent = texts.centre[0];
      tipped(centre, texts.centre[1]);
      strip.className = "drawn-strip" + (scene.strip ? " " + scene.strip.kind : "");
      strip.replaceChildren();
      const own = owns[scene.own], pieces = own && own.aside ? own.aside : [];
      if (aside.firstChild !== (pieces[0] || null)) aside.replaceChildren(...pieces);
      aside.hidden = !pieces.length;
      if (own && own.fresh) own.fresh(scene);
      equation.classList.toggle("picks", !!texts.pick);
      equation.setAttribute("role", texts.pick ? "group" : "presentation");
      if (texts.pick) picks(texts.pick);
      else equation.replaceChildren(...(texts.equation || []).map((piece) => (piece.light
        ? lights(tipped(make("button", { type: "button", "data-light": piece.light }, ...said([piece.said], 17)), piece.tip))
        : make("span", {}, ...said([piece.said], 17)))));
      node.dataset.views = String(scene.views.length);
      node.dataset.step = String(scene.step);
      node.dataset.own = scene.own || "";
      views.forEach((view) => {
        view.node.hidden = view.k >= scene.views.length;
        if (scene.views[view.k]) view.over.setAttribute("aria-label", texts.named[view.k]);
        const terms = texts.terms && texts.terms[view.k];             // two responses: each formula over its own view
        view.terms.replaceChildren(...(terms ? said([terms]) : []));
      });
      chart.hidden = !scene.chart;
      lit = null;
      cursor = null;
    }
    if (drawing.point) point = drawing.point;
    if (!holding) hand = null;
    if ("hovered" in drawing && !holding && !moved) hovered = drawing.hovered;
    if (told && told[1] !== null) {      // another run: the mouse is no longer on that simulation
      const now = (point.simulated || [])[told[1]];
      if (!now || now[0] !== told[0][0] || now[1] !== told[0][1]) told = [told[0], null];
    }
    if (drawing.angle && !turning && !moving) angle = drawing.angle;
    if (hovered !== null && hovered >= scene.unit.length) hovered = null;
    read();
    drawNow();
  }

  // ---------------------------------------------------------------- the hand
  let holding = null, turning = null;    // what the hand drags (the canvas, and the design placed), or how the views turn
  const local = (canvas, event) => { const box = canvas.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; };
  function capture(canvas, event) {
    canvas.classList.add("pointed");     // focused by the hand: no focus ring (the keyboard's has one)
    canvas.focus({ preventScroll: true });
    try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* a pointer gone already */ }
  }
  function lookAt(design, apart) {       // the design under the mouse (`apart`: on the prognosis, whose metamodel is then shown)
    if (design === hovered) return;
    hovered = design;
    read();
    drawSoon(performance.now());
    if (on.hover) on.hover(design, !!apart);
  }
  function aim(u, run = null) {          // the place under the mouse, told where the page has the drawing of the part (`run`: the step's own simulation there)
    if (!u && !told) return;
    if (u && run !== null && aimed && told && told[1] === run) return;
    aimed = u;
    told = u && [u, run];
    if (on.place) on.place(u, run);
    drawSoon(performance.now());
  }
  function away() {                      // the mouse off the canvas it was over
    beneath = null;
    if (cursor) { cursor = null; drawSoon(performance.now()); }
    aim(null);
    lookAt(null);
  }
  function band(shown, pixels) {         // the drawing of the part over the 3D view (`across`: over both cards, a narrow figure; `alone`: a phone's panel): Python's picture, one pixel on one
    const over = shown && !shown.alone ? shown.height : 0;
    drawing.hidden = !shown;
    node.style.setProperty("--band", over ? over + "px" : "");
    node.classList.toggle("banded", over > 0);
    node.classList.toggle("across", over > 0 && !!shown.across);
    if (node.parentElement) node.parentElement.style.setProperty("--over", over ? over + 10 + "px" : "0px");   // "Show f" stays on the 3D card
    if (!shown) { aimed = told = null; return; }
    drawing.style.width = shown.pixel_width / shown.ratio + "px";
    drawing.style.height = shown.pixel_height / shown.ratio + "px";
    if (!pixels) return;
    drawing.width = shown.pixel_width;
    drawing.height = shown.pixel_height;
    drawing.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(pixels), shown.pixel_width, shown.pixel_height), 0, 0);
  }
  function nearest(places, [x, y], more = 0) {     // the design under the pointer, or none (`more`: how much nearer a finger counts)
    let found = null, best = HIT + more;
    for (const { i, at } of places) {
      const far = Math.hypot(at[0] - x, at[1] - y);
      if (far < best) [found, best] = [i, far];
    }
    return found;
  }
  const spot = (event) => { const [x, y] = local(plane, event), box = plane.box; return [(x - box.x) / box.w, 1 - (y - box.y) / box.h]; };
  const within = (u) => u.every((v) => v >= -0.02 && v <= 1.02);
  const held = (u) => u.map((v) => clamp(v, 0, 1));
  const wider = (event) => (event.pointerType === "mouse" ? 0 : FINGER);
  const designAt = (event) => nearest(scene.unit.map((u, i) => ({ i, at: placed(plane.box, u) })), local(plane, event), wider(event));
  function moveTo(u, live) {
    hand = held(u);
    if (on.probe) on.probe(hand, live, holding ? holding.design : null);
    drawSoon(performance.now());
  }
  plane.addEventListener("pointerdown", (event) => {
    if (event.button > 0 || !scene || !point || !plane.box) return;
    const u = spot(event);
    if (!within(u) || !point.hand) return;
    if (event.pointerType !== "mouse") lookAt(designAt(event));     // a finger never passes over: it asks where it lands
    const near = point.hand === "design" ? designAt(event) : null;
    if (point.hand === "design" && near === null && scene.full) return;
    holding = { canvas: plane, design: point.hand === "design" ? (near === null ? scene.unit.length : near) : null };
    capture(plane, event);
    cursor = aimed = null;
    moveTo(u, true);
  });
  plane.addEventListener("pointermove", (event) => {
    if (holding && holding.canvas === plane) moveTo(spot(event), true);
    else if (scene && event.pointerType === "mouse" && plane.box) {
      beneath = plane;
      const u = spot(event), all = scene.unit.map((v, i) => ({ i, at: placed(plane.box, v) }));
      const made = point && point.simulated && !drawing.hidden ? point.simulated : [];             // the step's own simulations, after the designs
      made.forEach((v) => all.push({ i: all.length, at: placed(plane.box, v) }));
      const near = nearest(all, local(plane, event)), run = near !== null && near >= scene.unit.length ? near - scene.unit.length : null;
      const found = run === null ? near : null;
      if (!drawing.hidden) aim(run !== null ? made[run] : found === null && u.every((v) => v >= 0 && v <= 1) ? u : null, run);
      if (scene.cutgrid) {
        const was = cursor;
        cursor = found === null && u.every((v) => v >= 0 && v <= 1) ? u : null;
        if (cursor || was) drawSoon(performance.now());
      }
      lookAt(found);
    }
  });
  const dropped = (event) => {
    if (!holding) return;
    const { design: index } = holding, last = hand || point.u;
    holding = null;
    if (on.probe && last) on.probe(last, false, index);
    if (event && event.target && event.target.classList) event.target.classList.remove("held");
  };
  plane.addEventListener("pointerup", dropped);
  plane.addEventListener("pointercancel", dropped);
  // The arrows move a point that is a view, of which the laboratory knows no key (`arrows`, by the unit square)
  plane.addEventListener("keydown", (event) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    if (!way || !scene || !scene.arrows || !point || !point.u) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    plane.classList.remove("pointed");
    moveTo((hand || point.u).map((v, k) => v + scene.arrows * way[k]), false);
  });

  function turnTo(elev, azim, asked) {
    angle = [clamp(elev, 0, 90), azim];
    above.setAttribute("aria-pressed", String(angle[0] > 89));
    drawSoon(asked, "turn");
  }
  function carry(to, large) {            // the views to another turn: at once where the system asks for no motion
    cancelAnimationFrame(moving);
    const from = angle, near = zoom, began = performance.now(), time = still_.matches ? 0 : 320;
    const azim = to[1] + 360 * Math.round((from[1] - to[1]) / 360);
    const step = () => {
      const t = time ? clamp((performance.now() - began) / time, 0, 1) : 1, s = t * t * (3 - 2 * t);
      zoom = near + (large - near) * s;
      turnTo(from[0] + (to[0] - from[0]) * s, from[1] + (azim - from[1]) * s, performance.now());
      moving = t < 1 ? requestAnimationFrame(step) : 0;
      if (!moving && on.angle) on.angle(angle);
    };
    step();
  }
  above.addEventListener("click", () => {
    if (angle[0] > 89) carry(before || home, zoom);
    else { before = angle; carry([90, -90], 1); }
  });
  centre.addEventListener("click", () => carry(home, 1));

  // The place of the surface under the pointer, from the one the mark is on: Newton's method on the two screen coordinates
  function pick(own, u, [x, y]) {
    const shown = scene.views[own.k], view = own.camera, see = (q) => view.at(q[0], q[1], rise(shown, between(shown.grid, ...q)) * SIDE), e = 0.008;
    let q = [...u];
    for (let k = 0; k < 12; k++) {
      const a = see(q), s = q[0] > 0.5 ? -e : e, t = q[1] > 0.5 ? -e : e, b = see([q[0] + s, q[1]]), c = see([q[0], q[1] + t]);
      const J = [(b[0] - a[0]) / s, (c[0] - a[0]) / t, (b[1] - a[1]) / s, (c[1] - a[1]) / t], det = J[0] * J[3] - J[1] * J[2];
      if (Math.abs(det) < 2e3) break;
      const r = [x - a[0], y - a[1]], d = [(J[3] * r[0] - J[1] * r[1]) / det, (J[0] * r[1] - J[2] * r[0]) / det], long = Math.max(1, Math.hypot(...d) / 0.06);
      q = held(q.map((v, i) => v + d[i] / long));
    }
    return q;
  }
  for (const own of views) {
    const canvas = own.over;
    const fingers = new Map();             // the pointers down on the view, by their ids: two of them enlarge it
    let apart = null;                      // how far apart they were, and how large the view was
    const spread = () => { const [p, q] = [...fingers.values()]; return Math.max(Math.hypot(p[0] - q[0], p[1] - q[1]), 1); };
    const lifted = (event) => { fingers.delete(event.pointerId); if (fingers.size < 2) apart = null; };
    canvas.addEventListener("pointerdown", (event) => {
      if (event.button > 0 || !scene || !own.camera) return;
      const at = local(canvas, event), touch = event.pointerType !== "mouse";
      capture(canvas, event);
      canvas.classList.add("held");
      fingers.set(event.pointerId, at);
      if (fingers.size === 2 && !holding) {
        turning = null;
        apart = { far: spread(), zoom };
        return;
      }
      if (fingers.size > 1) return;
      if (touch) lookAt(nearest(own.marks, at, FINGER));
      if (own.handle && scene.views[own.k].grid && Math.hypot(own.handle[0] - at[0], own.handle[1] - at[1]) < HOLD + (touch ? FINGER : 0)) {
        holding = { canvas, design: null };
        return;
      }
      cancelAnimationFrame(moving);
      moving = 0;
      turning = { x: event.clientX, y: event.clientY, angle };
    });
    canvas.addEventListener("pointermove", (event) => {
      if (fingers.has(event.pointerId)) fingers.set(event.pointerId, local(canvas, event));
      if (apart) {
        zoom = clamp(apart.zoom * spread() / apart.far, NEAREST, CLOSEST);
        drawSoon(performance.now(), "turn");
      } else if (holding && holding.canvas === canvas) moveTo(pick(own, hand || point.u, local(canvas, event)), true);
      else if (turning) {                // half a turn across the view, as matplotlib's
        turnTo(turning.angle[0] + (event.clientY - turning.y) / canvas.clientHeight * 180,
               turning.angle[1] - (event.clientX - turning.x) / canvas.clientWidth * 180, performance.now());
      } else if (scene && event.pointerType === "mouse") {
        beneath = canvas;
        const at = local(canvas, event);
        canvas.classList.toggle("grips", !!own.handle && Math.hypot(own.handle[0] - at[0], own.handle[1] - at[1]) < HOLD);
        lookAt(nearest(own.marks, at));
      }
    });
    const settled = (event) => {
      lifted(event);
      canvas.classList.remove("held");
      if (holding && holding.canvas === canvas) { dropped(event); return; }
      if (!turning) return;
      turning = null;
      if (on.angle) on.angle(angle);
    };
    canvas.addEventListener("pointerup", settled);
    canvas.addEventListener("pointercancel", settled);
    canvas.addEventListener("wheel", (event) => {
      if (!scene) return;
      event.preventDefault();
      zoom = clamp(zoom * clamp(1 - event.deltaY * 0.0012, 0.7, 1.4), NEAREST, CLOSEST);
      drawSoon(performance.now(), "turn");
    }, { passive: false });
    canvas.addEventListener("dblclick", () => carry(home, 1));
    canvas.addEventListener("keydown", (event) => {
      const way = { ArrowLeft: [0, 5], ArrowRight: [0, -5], ArrowUp: [5, 0], ArrowDown: [-5, 0] }[event.key], large = { "+": 1.1, "=": 1.1, "-": 1 / 1.1 }[event.key];
      if (!way && !large && event.key !== "Home") return;
      event.preventDefault();
      canvas.classList.remove("pointed");
      if (event.key === "Home") { carry(home, 1); return; }
      if (large) zoom = clamp(zoom * large, NEAREST, CLOSEST);
      turnTo(angle[0] + (way ? way[0] : 0), angle[1] + (way ? way[1] : 0), performance.now());
      if (on.angle) on.angle(angle);
    });
    own.solid.addEventListener("webglcontextlost", () => { lost = true; if (on.lost) on.lost(); });
  }
  for (const canvas of [plane, ...views.map((view) => view.over)]) {
    canvas.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse" && !holding && !turning) away();
    });
  }
  for (const name of ["pointermove", "pointerdown"]) {     // the mouse seen elsewhere: gone, even where no leave was heard
    document.addEventListener(name, (event) => {
      if (beneath && event.pointerType === "mouse" && event.target !== beneath && !holding && !turning) away();
    }, true);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { faces = still = null; drawSoon(performance.now()); });

  // What the module of a bench needs of this file: the pens, the hand, what the page is told. A module is {aside: its nodes in
  // the step's column, fresh(scene): its texts, draw(scene, point, hovered)}; a strip of its own joins drawStrip, by its name.
  const pen = { INK, clamp, written, write, symbol, stroke, disc, reticle, goal, design, tone, shape, marked, css, share, fitted, cleared, between, levelLine, local,
                capture, make, part, said, tipped, lights, nearest, chart, strip, redraw: () => drawSoon(performance.now()), hand: () => hand,
                hover: lookAt, finger: wider,
                look: (key, value, live) => on.look && on.look(key, value, live), probe: (u, live) => moveTo(u, live), drop: () => dropped() };

  return {
    node, plane, slot, aside, side, show, band, pen, drawStrip,
    // The panel a phone shows of the drawing (drawn.panels), "" on a computer: all of it. A canvas has no size while its panel is
    // behind another tab: what is on screen is drawn at once
    turn(panel, wide) {
      const now = [panel || "", wide ? "wide" : ""];
      if (node.dataset.panel === now[0] && node.dataset.room === now[1]) return;
      [node.dataset.panel, node.dataset.room] = now;
      node.dataset.over = String(["scatter", "formulas", "limits"].includes(panel));
      drawNow();
    },
    extend(kind, module) { owns[kind] = module; },
    watch(teller) { watcher = teller; },
    under: () => (drawing.hidden || holding ? undefined : told),     // where the mouse is on the map, for the drawing of the part
    listen(handlers, ratio) { on = handlers; most = ratio; },
    available() {
      for (const own of views) if (own.painter === null) own.painter = typeof WebGL2RenderingContext === "undefined" ? false : painterOf(own.solid) || false;
      return views.every((own) => own.painter) && !lost;
    },
  };
})();
