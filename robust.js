/*
 * Statistical Fundamentals, the web version: what a robustness bench draws besides the common figure (figures.js), from the
 * values Python computed (statistical_fundamentals/explorers/drawn_robust.py).
 *
 * Over the 3D view, a card of its own: in step 1 the scatter of each input of a design (its density), in steps 2 and 3 the
 * histogram of the constraint over the samples of the design on show, its fitted normal, its mean, the limit and, between the
 * two, the distance in standard deviations; their numbers in words. Values PREDICTED by the metamodels are drawn hollow, a
 * sampling SIMULATED filled; a sample past the limit is red and hatched. Under the design space, the step's sum or measures and
 * the button that draws where the margin is held, there only when Python hands it.
 *
 * Geometry alone, as figures.js: no law, no mean and no margin is computed here.
 */
"use strict";
(() => {
  const { pen } = Figures, { INK, make, part, stroke, write, clamp } = pen;
  const title = make("h3", {}), row = part("robust-row"), canvas = make("canvas", { role: "img" });
  let scene = null, asked = null, strip = null;

  function fresh(now) {
    scene = now;
    pen.chart.replaceChildren(title, row, canvas);
    title.replaceChildren(make("span", {}, ...pen.said((now.charted || now.scatter).title, 17)));   // one piece: style.css, "read whole"
  }
  const text = (name, said) => make("span", name ? { class: name } : {}, said);

  // ---------------------------------------------------------------- step 1: what the inputs of a design scatter to
  function densities(ctx, size, at) {
    const { laws, half, count } = scene.scatter, gap = 26, wide = (size.wide - 8 - gap * (count - 1)) / count, floor = size.tall - 22, top = 26;
    laws.forEach((law, j) => {
      const left = 4 + j * (wide + gap), middle = left + wide / 2, last = law.curve.length - 1;
      const way = law.curve.map((v, k) => [left + wide * k / last, floor - v * (floor - top)]);
      ctx.fillStyle = "rgba(99, 199, 210, 0.20)";
      ctx.beginPath();
      ctx.moveTo(left, floor);
      way.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(left + wide, floor);
      ctx.fill();
      stroke(ctx, way, INK.cyan, 1.3);
      stroke(ctx, [[left, floor], [left + wide, floor]], INK.tick);
      stroke(ctx, [[middle, floor], [middle, top]], INK.text, 1, [4, 3]);
      write(ctx, law.name, left, 9, "left", INK.text, 13, 600);
      write(ctx, law.said, left + wide, 9, "right", INK.quiet);
      at[j].forEach((said, k) => {
        const x = middle + (k - 1) * half * wide / 2;
        stroke(ctx, [[x, floor], [x, floor + 4]], INK.tick);
        write(ctx, said, x, floor + 14);
      });
    });
  }

  // ---------------------------------------------------------------- steps 2 and 3: the constraint over the samples
  function histogram(ctx, size, found) {
    const [low, high] = found.window, left = 34, right = 10, top = 30, floor = size.tall - 24, wide = size.wide - left - right;
    const x = (v) => left + (v - low) / (high - low) * wide, y = (count) => floor - count / found.top * (floor - top), limit = x(found.limit);
    ctx.fillStyle = INK.panel;
    ctx.fillRect(left, top, wide, floor - top);
    if (limit < left + wide) {
      ctx.fillStyle = "rgba(232, 131, 122, 0.10)";
      ctx.fillRect(limit, top, left + wide - limit, floor - top);
    }
    for (const count of found.levels) {
      if (count) stroke(ctx, [[left, y(count)], [left + wide, y(count)]], INK.cell);
      write(ctx, pen.written(count), left - 7, y(count), "right");
    }
    found.counts.forEach((count, k) => {
      const a = x(low + k * found.width) + 0.5, b = x(low + (k + 1) * found.width) - 0.5, past = found.past[k];
      if (count > past) bar(ctx, a, b, y(count), y(past), INK.cyan, found.hat);
      if (past) { bar(ctx, a, b, y(past), floor, INK.limit, found.hat); hatched(ctx, a, b, y(past), floor); }
    });
    const last = found.curve.length - 1;
    if (last > 0) stroke(ctx, found.curve.map((v, k) => [left + wide * k / last, y(v)]), INK.text, 1.2);
    stroke(ctx, [[left, floor], [left + wide, floor]], INK.tick);
    for (const value of found.ticks) {
      stroke(ctx, [[x(value), floor], [x(value), floor + 4]], INK.tick);
      write(ctx, pen.written(value), x(value), floor + 14);
    }
    const ends = [low, ...found.ticks, high], middle = ends.slice(1).map((v, k) => (v + ends[k]) / 2);     // between two numbers
    pen.symbol(ctx, scene.charted.name, x(middle.reduce((a, b) => (Math.abs(b - (low + high) / 2) < Math.abs(a - (low + high) / 2) ? b : a))),
               floor + 14, "center", INK.muted, 15);
    write(ctx, scene.charted.count, left + 6, top + 10, "left");
    write(ctx, found.said.measures.join("   "), 0, 9, "left", INK.muted, 12.5);
    const mean = x(found.mean), high_ = top - 9;
    stroke(ctx, [[limit, top - 14], [limit, floor]], INK.limit, 1.5);
    stroke(ctx, [[mean, top - 14], [mean, floor]], INK.white, 1.2, [4, 3]);
    if (!found.said.far) return;         // the distance from the mean to the limit, in standard deviations
    stroke(ctx, [[mean, high_], [limit, high_]], INK.muted, 1.1);
    const way = Math.sign(limit - mean);
    if (Math.abs(limit - mean) > 12) for (const [end, turn] of [[mean, way], [limit, -way]]) stroke(ctx, [[end + 5 * turn, high_ - 3], [end, high_], [end + 5 * turn, high_ + 3]], INK.muted, 1.1);
    write(ctx, found.said.far, clamp((mean + limit) / 2, left + 170, left + wide - 26), 9, "center", INK.text, 13, 600);
  }
  function bar(ctx, a, b, high, floor, ink, hollow) {      // predicted: its outline, faintly filled; simulated: filled
    ctx.fillStyle = ink;
    ctx.globalAlpha = hollow ? 0.28 : 0.92;
    ctx.fillRect(a, high, b - a, floor - high);
    ctx.globalAlpha = 1;
    if (hollow) stroke(ctx, [[a + 0.5, floor], [a + 0.5, high + 0.5], [b - 0.5, high + 0.5], [b - 0.5, floor]], ink, 1);
  }
  function hatched(ctx, a, b, high, floor) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(a, high, b - a, floor - high);
    ctx.clip();
    for (let v = a - (floor - high); v < b; v += 6) stroke(ctx, [[v, floor], [v + floor - high, high]], "rgba(16, 21, 28, 0.75)", 1);
    ctx.restore();
  }

  function draw(now, at, hovered) {
    scene = now;
    if (at.waits && at !== asked) {      // the margin over the design space is still being computed: a few rows more
      asked = at;
      pen.look("more", true, true);
    }
    if (!canvas.clientWidth) return;     // behind another tab of a phone
    const [ctx, size] = pen.cleared(canvas), found = at.histogram;
    if (now.scatter && now.step === 1) {
      const i = hovered === null || hovered === undefined ? now.scatter.focus : hovered;
      row.className = "robust-row";
      row.replaceChildren(text("", i === null ? now.scatter.place : now.scatter.places[i]));
      densities(ctx, size, i === null ? now.scatter.middle : now.scatter.at[i]);
      return;
    }
    row.className = "robust-row" + (found && !found.held ? " short" : "");
    if (found) {
      row.replaceChildren(make("b", {}, found.held ? "\u2713 " : "\u2717 ", ...pen.said(found.said.beta, 17)), text("", found.said.needs),
                          text(found.past.some((n) => n) ? "past" : "", found.said.past));
      canvas.setAttribute("aria-label", found.said.measures.join(", "));
      histogram(ctx, size, found);
    } else {
      row.replaceChildren();
      write(ctx, now.charted.cannot, size.wide / 2, size.tall / 2, "center", INK.more, 13);
    }
  }

  // ---------------------------------------------------------------- under the design space
  Figures.drawStrip.margin = (content) => {
    if (strip !== content || !pen.strip.firstChild) {
      strip = content;
      const line = make("p", {}, content.sum ? text("", content.sum) : part("robust-measures", ...content.measures.map(({ title: named, value, tip }) =>
        pen.tipped(make("span", { class: "drawn-measure", tabindex: "0" }, make("b", {}, value), " " + named), tip))));
      if (content.ask) {
        const button = pen.tipped(make("button", { type: "button", class: "drawn-ask", "aria-pressed": String(!!content.ask.on) }, content.ask.said), content.ask.tip);
        button.addEventListener("click", () => pen.look("line", !content.ask.on, false));
        line.append(button);
      }
      pen.strip.replaceChildren(line);
    }
    if (content.sum) Figures.drawStrip.sum(content.sum);
  };

  Figures.extend("robust", { aside: [], fresh, draw });
})();
