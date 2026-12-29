/*
 * Statistical Fundamentals, the web version: the page. It shows what the laboratory in Python computes (worker.js runs
 * web/bridge.py in Pyodide) and sends it what the reader does; it computes nothing of the study itself. "The window"
 * and every name under gui/ point to the desktop window of the tag v4.0.0, where a behaviour came from (it left in 5.0.0).
 *
 *   the cover     (the owner's 2026-12-24) no bar: the way back to the portal of the Fundamentals (a true link, portalLink),
 *                 the site's name in two weights, one sentence, and at the right the sound, the site's QR code (a
 *                 computer's alone), the language and About; one line of choices: at the left the two main ways, the track
 *                 Mathematics and the command of a track of one bench (cover.direct, "CAE software": it opens at once), and,
 *                 apart and quieter, the tracks still beta in a group whose name says beta once (op "track", remembered by
 *                 the bridge's persist); at the right Student | Teacher; one panel per bench of the track, its concept and one line, the whole
 *                 panel opening it: with the bench's own drawing where it has a formula, or, on a track of one part (FEA,
 *                 CFD, EMAG), under a wide panel that opens nothing, with the part drawn once, its name and what "beta"
 *                 warns of; the panel of the next step wears a filled arrow, a bench passed its check, a locked one a
 *                 padlock (a press says why in its line); at the foot the rights and, once a student passed a bench, the
 *                 count and "Start again". The version is in About
 *   a bench       the bar (the site's symbol and name, one button to the cover, a phone's an arrow back; the bench's name
 *                 and its check once passed; the pills of its steps; sound, language and About), the column of the
 *                 step's controls and its blocks, the figure (drawn by the lab in Python, as RGBA pixels)
 *
 * The requests go one at a time to the worker, in order; a request that only refreshes (the pointer moving, the page
 * resized) replaces the one of its kind still waiting: the latest wins, so dragging on a phone stays usable. Each
 * answer is the whole view, which the page draws: the column is built once per step and language and then updated in
 * place (a slider being dragged, a field being typed in are never rebuilt under the hand).
 *
 * The browser's Back and Forward: a bench is ONE entry of the browser's history over the cover's (sameEntry), whatever
 * the steps and the benches gone through in it, so that Back in a bench is Home, never the way out of the site with the
 * study (the studies live in the worker, which dies with the page), and Forward opens the bench again as it was left.
 *
 * Three arrangements: the desktop's workbench, columned as the window (gui/lab_views.LabView: the column at the left, its
 * title, the card's slot sized per bench, the rule, the controls, the step's BLOCKS between the controls and the foot
 * (each a small figure the lab draws, shown pixel for pixel), the foot with its chips (Action.foot: step 3's "Hide the
 * validation"), the status line, the filled command ("Next bench →" in its place once the bench is passed) and
 * Restore; the figure on all the room left, with no strip, the view's band of a bench of more than two
 * inputs over it and "Show f" on it: the figure asked at the stage's whole size, its box reserved before it comes, shown
 * one pixel drawn to one pixel of the screen and moved onto the screen's pixel grid; the busy note in the bar, never over
 * the figure); and a phone, one screen that never scrolls as a page, in portrait (phoneBench: the bar on one row, the
 * panel switch with the card's "i", the figure, the measures on one line, the dock, the foot) or in
 * landscape and any short or narrow window (landscapeBench: the column at the left, the switch in the bar, the figure
 * fitted to the stage's height with the measures at its side or under it). On a phone the figure is one panel at a time
 * in a box of one size: the page gives the box's room (`fit`) and the bridge draws each panel as wide as IT fits; the
 * box of a figure the page draws itself holds them all, and a tab is the page's alone (drawTabs, turnTo). The
 * controls are a dense dock, the only scroller, the card a sheet over it; the foot is one row (the filled button,
 * Restore) and its line says something over the dock's edge only when there is something to say. On a touch screen a
 * long press shows the tooltip of what is pressed (never a slider's or a field's; the figure has none), a tap that of a
 * measure or of the foot's line.
 * A step's small window (gui/popover.py; step 3's sensitivity): a button under the received card in the place of the
 * rule (a phone's among the dock's chips), opens it (the bridge draws its content once asked, op "popover"; a ring turns
 * meanwhile), at the button's right over the figure on the desktop, centred on a phone; a press outside (taken),
 * Escape, the button, the focus leaving it, a step or a language change close it.
 * The help animations ("How it works", gui/clip_view.py): a button per thing explained (a slim chip on the label line of
 * the method's control, F1 too; over step 2's block of the CoP; in the heading of step 3's small window; a phone's among
 * the dock's chips) opens the small window of ONE clip, the one its place offers (Step.clips_view): the clip fetched as
 * the build wrote it (clips/<language>/<key>.json) and played on a canvas by the same
 * evaluator and painter as the window's, playing at once (paused where the reader turned motion off), resting on its
 * last frame, then again; at the button's right over the figure on the desktop, a sheet over the whole bench on a phone.
 * Escape, a press outside (taken; on the other small window's button it goes through), the button or its close mark
 * close it; one small window at a time.
 * Why the filled command cannot be pressed is its tooltip, what a verdict lacks the status line's; where the bench is judged by
 * gain what to correct stands in words under that line (lab.note). Every text comes from the catalogs (texts.json); what is kept between visits (the language, the mode, the
 * track, the benches a student passed, the sound) is in localStorage; the studies of the visit, in sessionStorage, so that
 * the page loaded again loses none.
 */
"use strict";
(() => {
  const BUILD = document.body.dataset.build;
  const STORE = "statistical-fundamentals";
  const STUDIES = STORE + "-studies";
  const SOUNDS = {                       // gui/sounds.SOUNDS: cue -> [its length in seconds, its priority]
    navigate: [0.14, 1], advance: [0.26, 2], apply: [0.08, 1], place: [0.07, 1], remove: [0.08, 1], sample: [0.20, 1],
    complete: [0.36, 2], discard: [0.16, 2], reveal: [0.30, 2], unlock: [0.40, 2],
    passed: [0.38, 3], missed: [0.34, 3], achieved: [0.50, 3],
  };
  const THROTTLE = 0.25;                 // seconds: gui/sounds.THROTTLE
  const TYPING_MS = 350;                 // gui/widgets.NumberField.TYPING_MS: a pause in the typing commits a number in range
  const BUSY_AFTER = 300;                // milliseconds a request may take before the page says it is computing
  const TIP_DELAY = 600;                 // milliseconds the pointer rests before a tooltip shows
  const TIP_WIDTH = 260;                 // pixels: the widest a tooltip grows (one short sentence, a short box)
  const TIP_AGAIN = 400;                 // milliseconds: a tooltip closed this recently, the next one shows at once (a toolbar)
  const TIP_GRACE = 300;                 // milliseconds the tooltip shown waits for the pointer crossing towards it
  const PICTURED = "cost";               // drawn.COST: the one panel of a phone's drawing that is the bridge's picture
  const MOST_RATIO = 2;                  // bridge.MOST_RATIO: a denser screen is drawn at 2 and scaled by the browser
  const COLUMN = 312, STAGE_INSETS = [20, 10, 20, 0], STAGE_GAP = 4;   // gui/lab_views
  // a phone (style.css's heights): the bar, the switch's row, the strip, the foot's row (its line, when it says
  // something, is the dock's room), as they come; the stage's padding
  const PHONE_BAR = 45, PHONE_ROW = 44, PHONE_STRIP = 40, PHONE_FOOT = 53, PHONE_GUTTER = 12, LANDSCAPE_PAD = [6, 12];
  // portrait: the dock at rest, its handle and its first group of controls whole (DOCK_REST; a tablet's, TABLET wide and
  // high, two groups: DOCK_TALL), and the figure's box all the rest; on a very short screen the dock gives way down to
  // DOCK_FLOOR while the box would keep under BOX_LEAST
  const DOCK_REST = 106, DOCK_TALL = 172, TABLET = [600, 800], DOCK_FLOOR = 90, BOX_LEAST = 240;
  const DOCK_MOST = 0.62; const CLICK_AFTER = 400;               // the dock expanded by its handle: what its controls need, at most this share of the bench
  const SHEET_MOST = 0.70;               // the card's sheet: what its card needs, at most this share of the bench
  const SWIPE = 24;                      // pixels a finger travels on the handle for a swipe (up opens, down closes)
  const PEEK_LEAST = 16;                 // pixels: the least fade at an edge beyond which more lies (a scroller's peek)
  const ASIDE = 158;                     // landscape: the measures' column at the figure's side (150) and the gap to it
  const STRIP_GAP = 8, STRIP_MOST = 230;  // landscape: between the figure and its measures; the widest the measures' column gets
  const BELOW = PHONE_STRIP + STRIP_GAP;  // landscape: the measures' line under the figure and the gap over it
  const FIT_TOLERANCE = 40;              // a room this much larger or smaller (the browser's bars) asks for no new figure,
                                         // while the dock keeps DOCK_FLOOR (portrait) or the figure still fits (landscape)
  const SETTLE_MS = 220;                 // a phone's screen resized: the figure is asked for once it settles
  const LONG_PRESS = 500;                // milliseconds a touch rests before the tooltip of what it presses shows
  const LIMIT_STROKE = 1.8;              // pixels: style.css's stroke of a limit on the cover, which its dash is counted in
  const BAND_BELOW = 2;                  // gui/lab_views.BAND_BELOW: from the view's band to the figure
  const BAND_MARKS = { across: "axis_across", up: "axis_up" };     // gui/lab_views.BAND_MARKS: the mark before an axis's options
  const BAND_CHIP = "recenter";          // gui/lab_views.BAND_CHIP: the chip that puts the slice back
  const REVEAL_MARK = "eye";             // gui/lab_views.REVEAL_MARK: "Show f"
  const FRONT_MARK = "front";            // gui/lab_views.FRONT_MARK: "Pareto front"
  const CARD_MARGIN = 12;                // gui/blocks.CARD_MARGINS' left and right: a block's scroll bar stands in the right one's room, right of its figure
  const SCROLL_WIDTH = 6;                // gui/blocks.SCROLL_WIDTH: the slim scroll bar of a table longer than its block
  const WHEEL_ROW = 33;                  // pixels of the wheel for one row of a block's table (a notch of 100: three rows, as Qt's)

  // ---------------------------------------------------------------- the contract with the bridge
  // The names the page reads from the view and the meta, and the operations it sends, in ONE place (the contract:
  // web/bridge.py's): a name changed over there is changed here alone.
  const WIRE = {
    statusTip: (lab) => lab.status_tip || "",                       // the verdict's reason (Lab.hint), the status line's tooltip
    next: (lab) => lab.next || null,                                // {label, tip}: "Next bench →" or "Back to the cover"
    foot: (action) => !!action.foot,                                // a chip of the column's foot (Action.foot), over the status line
    reveal: (lab) => lab.reveal || null,                            // {offered, checked, label, tip, mark, box: [x, top, w, h] | null}
    front: (lab) => lab.front || null,                              // "Pareto front": the same shape (Plan.toggle's box)
    blocks: (lab) => lab.blocks || [],                              // [{key, title, note, tip, least, most, live, rows, scroll, drawn}]
    slot: (bench) => bench.slot || null,                            // {rows, problem}: the card's slot, the bench's
    onLine: (control) => control.on_line || [],                     // the slim commands on a control's label line
    placed: (action) => action.placed || "",                        // the control whose line holds this chip's copy
    tracking: (control) => control.tracking !== false,              // a slider read at every step (false: on release)
    texts: (control) => control.texts || null,                      // a slider's text at each position (followed in a drag)
    band: (item) => !!item.band,                                    // a control or a chip of the view's band
    blockMeta: (meta) => (meta && meta.blocks) || {},               // {key: {width, height, ratio, same, pixel_width?, pixel_height?}}
    blockPixels: (message) => message.blockPixels || {},            // {key: ArrayBuffer}: the worker's extra transferables
    cursor: (lab) => (lab && lab.cursor) || "",                     // the pointer's shape (a hand, a pointing hand), the view's
    passed: (item) => !!item.passed,                                // a bench's and a cover card's
    passedText: (item) => item.passed_text || "",
    sizeBlocks: "blocks",                                           // the request's size.blocks = {key: [width, height]}
    // a step's small window: {key, label, tip, mark, enabled, why, ready, width, height, said}
    popover: (lab) => lab.popover || null,
    popoverMeta: (meta) => (meta && meta.popover) || null,          // {key, width, height, ratio, pixel_width, pixel_height}
    popoverPixels: (pixels, key) => pixels["popover:" + key] || null,   // among the blocks' (bridge.POPOVER_PIXELS)
    // the help animations, a button "How it works" per place (Step.clips_view): {row: the control whose label line holds
    // the method's, block: the block that holds the block's, line: its line in that block's figure (CSS pixels from its
    // top; null: no button), places: {method | block | popover: {key, title}}}
    clips: (lab) => lab.clips || { row: "", block: "", help_line: null, places: {} },
    clipAddress: (language, key, build) => "clips/" + language + "/" + key + ".json?v=" + encodeURIComponent(build),
    op: { onward: "onward", reveal: "reveal", front: "front", blockPointer: "block_pointer", blockPress: "block_press",
          blockScroll: "block_scroll", popover: "popover", probe: "probe", hover: "hover", angle: "angle", basin: "basin", look: "look", place: "place" },
    // a figure the page draws itself (figures.js; explorers/drawn.py): the size says it can, the meta carries the values
    sizeDraws: "draws",
    drawing: (meta) => (meta && meta.drawing) || null,              // {whole, parts, point, hovered, angle} (explorers/drawn.py)
    // the drawing of the part over the 3D view (Bridge.band_of): {width, height, ratio, alone, across, pixel_width, pixel_height}, null
    // for none, and its pixels, among the blocks', where it was painted anew (bridge.BAND_PIXELS)
    part: (meta) => (meta && meta.band) || null,
    partPixels: (pixels) => pixels["band:"] || null,
    live: (view) => !!view.live,                                    // the answer of a query point still held: no view in it
  };
  const POPOVER_BESIDE = 10, POPOVER_UNDER = 6, POPOVER_EDGE = 8;   // gui/popover.BESIDE, UNDER, EDGE
  const UNDER_CARD = 8;                  // gui/popover.UNDER_CARD: from the received card's foot to the button
  const QR_LIBRARY = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
  const QR_INTEGRITY = "sha512-CNgIRecGo7nphbeZ04Sc13ka07paqdeTu0WR1IM4kNcpmBAUSHSQX0FslNhTDadL4O5SAGapGt4FodqL8My0mA==";
  const PORTAL = "https://cassiomura.github.io/";                    // the site of the Fundamentals, the cover's one way out (portalLink)
  const STAGES = ["python", "numpy", "matplotlib", "app", "cover"];

  // ---------------------------------------------------------------- texts
  // Until texts.json comes, and where it never does, the few texts of a failure that the build wrote into the page itself
  // (build.FAILURE_TEXTS, from the same catalogs): a laboratory that cannot load always says so in words.
  let catalogs = JSON.parse(document.body.dataset.texts);
  let language = "en";

  function text(key, params) {
    let found = (catalogs[language] || {})[key];
    if (found === undefined) found = catalogs.en[key];
    if (found === undefined) found = "[" + key + "]";
    if (params) found = found.replace(/\{(\w*)\}/g, (whole, name) => (name in params ? String(params[name]) : whole));
    return found;
  }

  // The languages of the catalogs (i18n.LANGUAGES), in the bar's order: Portuguese first (the owner's), then English,
  // then Spanish; a language's tag for <html lang> and an option's lang; a code the page knows, or not.
  const LANGUAGES = ["pt_BR", "en", "es"];
  const HTML_LANG = { pt_BR: "pt-BR", en: "en", es: "es" };
  const known = (code) => LANGUAGES.includes(code);
  const htmlLang = (code) => HTML_LANG[code] || "en";

  function browserLanguage() {
    const asked = new URLSearchParams(location.search).get("lang");
    if (known(asked)) return asked;
    const languages = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
    const speaks = (prefix) => languages.some((each) => String(each).toLowerCase().startsWith(prefix));
    return speaks("pt") ? "pt_BR" : speaks("es") ? "es" : "en";     // Portuguese, else Spanish, else English
  }

  // ---------------------------------------------------------------- what is kept between visits
  function load() {                                                // only a plain object: anything else kept reads as nothing
    try {
      const kept = JSON.parse(localStorage.getItem(STORE) || "{}");
      return kept && typeof kept === "object" && !Array.isArray(kept) ? kept : {};
    } catch (error) {
      return {};
    }
  }

  function save(values) {
    try {
      localStorage.setItem(STORE, JSON.stringify(Object.assign(load(), values)));
    } catch (error) {
      /* a private window: nothing kept, everything works */
    }
  }

  // The studies of this visit (the bridge's `studies`: a text per mode and bench), for the page loaded again: of this tab
  // alone, gone with it, and read only by the build that wrote them.
  function loadStudies() {
    try {
      const kept = JSON.parse(sessionStorage.getItem(STUDIES));
      return kept && kept.build === BUILD ? kept.studies : null;
    } catch (error) {
      return null;
    }
  }

  function saveStudies(studies) {
    try {
      sessionStorage.setItem(STUDIES, JSON.stringify({ build: BUILD, studies }));
    } catch (error) {                                              // blocked or full: nothing kept, never an older study
      try {
        sessionStorage.removeItem(STUDIES);
      } catch (blocked) {
        /* nothing was kept */
      }
    }
  }

  // ---------------------------------------------------------------- DOM
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key === "html") node.innerHTML = value;              // rich text of the bridge's own (catalogs, labs): <sup>
      else if (key === "style") node.style.cssText = value;         // through the CSSOM: the CSP allows no style attribute
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else if (key === "dataset") Object.assign(node.dataset, value);
      else node.setAttribute(key, value === true ? "" : value);
    }
    for (const child of children.flat()) {
      if (child === null || child === undefined || child === false) continue;
      node.append(child.nodeType ? child : document.createTextNode(String(child)));
    }
    return node;
  }

  function icon(name, extra) {
    return el("span", { class: "icon " + (extra || ""), style: `--icon: url("icons/${name}.svg")`, "aria-hidden": "true" });
  }

  // A tooltip, and the same words as the element's accessible description (aria-description), so that a screen reader
  // hears what a pointer reads (a measure is not announced as a bare number); not when they are already its name or text.
  function setTip(node, tip) {
    if (tip) node.dataset.tip = tip;
    else delete node.dataset.tip;
    const said = tip && tip !== node.getAttribute("aria-label") && tip !== node.textContent.trim();
    if (said) node.setAttribute("aria-description", tip);
    else node.removeAttribute("aria-description");
  }

  // ---------------------------------------------------------------- groups of options (the ARIA radio group and tabs)
  // A group of options (the mode, the language, a control's options, a phone's panels) is ONE stop of Tab: its chosen
  // option holds it (tabindex 0, the others -1; the first shown while none is chosen). The arrow keys move along the
  // group and choose what they reach (the pattern's "selection follows focus"); a locked option is reached, not chosen,
  // and says why (its tooltip on the keyboard's focus, its aria-description); Home and End go to the group's ends.
  const OPTION = '[role="radio"], [role="tab"]';
  const GROUP = '[role="radiogroup"], [role="tablist"]';

  function optionsOf(group) {
    return [...group.querySelectorAll(OPTION)].filter((option) => !option.hidden && option.closest(GROUP) === group);
  }

  function rove(group) {
    const options = optionsOf(group);
    const chosen = options.find((option) => option.getAttribute("aria-checked") === "true" || option.getAttribute("aria-selected") === "true");
    for (const option of options) option.tabIndex = option === (chosen || options[0]) ? 0 : -1;
  }

  function refocus(group) {                                          // a group drawn again: the focus back on its chosen option
    const option = group && optionsOf(group).find((each) => each.tabIndex === 0);
    if (option) option.focus({ preventScroll: true });
  }

  document.addEventListener("keydown", (event) => {
    const option = event.target.closest && event.target.closest(OPTION);
    const group = option && option.closest(GROUP);
    if (!group || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const options = optionsOf(group);
    const at = options.indexOf(option);
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: options.length - 1 }[event.key];
    if (to === undefined || at < 0) return;
    event.preventDefault();
    event.stopPropagation();
    const next = options[(to + options.length) % options.length];
    if (next === option) return;
    next.focus({ preventScroll: true });
    if (next.getAttribute("aria-disabled") !== "true") next.click();   // chosen as it is reached; a locked one only says why
  }, true);

  // ---------------------------------------------------------------- sound (gui/sounds.SoundController)
  const sound = {
    enabled: load().sound === true,                                 // off until the reader turns it on (standard 1.0, V8)
    last: -Infinity, lastCue: null, until: 0, priority: 0, playing: null, cache: {},
    play(cue) {
      if (!this.enabled || !(cue in SOUNDS)) return;
      const now = performance.now() / 1000;
      const [length, priority] = SOUNDS[cue];
      if (now - this.last < THROTTLE && (priority === 1 || cue === this.lastCue)) return;
      if (now < this.until && priority < this.priority) return;
      try {
        if (this.playing) this.playing.pause();
        const audio = this.cache[cue] || (this.cache[cue] = new Audio("sounds/" + cue + ".wav"));
        audio.currentTime = 0;
        const promise = audio.play();
        if (promise && promise.catch) promise.catch(() => {});
        this.playing = audio;
      } catch (error) {
        return;                                                     // sound never prevents anything
      }
      this.last = now; this.lastCue = cue; this.until = now + length; this.priority = priority;
    },
    toggle() {
      this.enabled = !this.enabled;
      if (!this.enabled && this.playing) this.playing.pause();
      save({ sound: this.enabled });
    },
  };

  // ---------------------------------------------------------------- the worker and its queue
  let worker = null;
  let ready = false;
  let pending = [];
  let flight = null;
  let nextId = 1;
  let busyTimer = 0;
  let frameTimer = 0;
  const timings = window.sfTimings = [];

  function ask(op, args, options) {
    if (!ready) return askEarly(op, args || {});
    const item = { op, args: args || {}, transient: !!(options && options.transient), group: (options && options.group) || op };
    if (item.transient && pending.length) {
      const last = pending[pending.length - 1];
      if (last.transient && last.group === item.group) {
        pending[pending.length - 1] = item;                         // the latest wins
        pump();
        return;
      }
    }
    if (!item.transient && op !== "frame") clearTimeout(frameTimer);
    pending.push(item);
    pump();
  }

  function pump() {
    if (flight || !ready || !pending.length) return;
    const item = pending.shift();
    const request = Object.assign({ op: item.op }, item.args, { size: figureSize(), force: page.needImage || page.needBlocks });
    const box = page.screen === "bench" && page.nodes.figureBox;
    const under = box && box.classList.contains("drawing") ? Figures.under() : undefined;     // where the mouse is on the map as the request leaves
    if (under !== undefined) request.under = under;
    flight = { id: nextId++, item, size: request.size, at: performance.now() };
    clearTimeout(busyTimer);
    busyTimer = setTimeout(() => document.body.classList.add("busy"), BUSY_AFTER);
    worker.postMessage({ type: "ask", id: flight.id, request });
  }

  function received(message) {
    clearTimeout(busyTimer);
    document.body.classList.remove("busy");
    counted(0);
    const done = flight;
    flight = null;
    if (message.pixels) page.needImage = false;
    const answered = performance.now();
    let drawn = false;                                              // the page drew the figure itself: its time counts too
    if (message.text) {
      try {
        const view = JSON.parse(message.text), meta = JSON.parse(message.meta || "{}");
        drawn = !!WIRE.drawing(meta);
        if (WIRE.live(view)) follow(view, meta, WIRE.blockPixels(message));
        else apply(view, meta, message.pixels, done, WIRE.blockPixels(message));
      } catch (error) {
        broke(String(error && error.stack ? error.stack : error));
      }
    } else if (message.error) {
      broke(message.error);
    }
    if (done) timed(done.item.op, (drawn ? performance.now() : answered) - done.at, drawn || !!message.pixels);
    pump();
  }

  // The simulations of a costly bench as they are solved ("Simulating 13 of 20"): said in the busy note, at once, for a request
  // still in flight; on the cover, which has no such note, in one of its own. 0: over, the note says what it always did.
  function counted(done, total) {
    let note = document.querySelector(".busy-note");
    if (!done) {
      if (note && note.classList.contains("alone")) note.remove();
      else if (note && note.classList.contains("counting")) Object.assign(note, { textContent: text("web.busy") }).style.marginLeft = "";
      if (note) note.classList.remove("counting");
      return;
    }
    if (!flight) return;
    if (!note) document.body.append(note = el("div", { class: "busy-note alone", "aria-hidden": "true" }));
    const bar = note.parentNode.id === "bar", rest = note.offsetWidth + (parseFloat(note.style.marginLeft) || 0);
    note.classList.add("counting");
    note.textContent = total ? text("web.counting", { done, total }) : text("web.counting.open", { done });
    if (bar) note.style.marginLeft = Math.min(0, rest - note.offsetWidth) + "px";        // wider to its left: the steps never move
    clearTimeout(busyTimer);
    document.body.classList.add("busy");
  }

  function timed(op, ms, image) {                                   // how long each answer took: window.sfTimings
    timings.push({ op, ms: Math.round(ms), image });
    if (timings.length > 200) timings.shift();
  }

  const passedOn = () => pending.some((item) => item.op === WIRE.op.hover);     // another design is under the mouse since this answer was asked for

  // The query point still held on a figure the page draws: what follows it, nothing else of the view.
  function follow(view, meta, pixels) {
    if (view.error) showError(view.error);
    const drawing = WIRE.drawing(meta);
    if (!page.nodes.figureBox || !page.nodes.figureBox.classList.contains("drawing")) return;
    if (WIRE.part(meta)) Figures.band(WIRE.part(meta), WIRE.partPixels(pixels));     // the place under the mouse, on the drawing of the part
    if (!drawing) return;
    Figures.show(drawing, passedOn());
    if (Column.show(drawing, cardsOf(drawing)) && page.layout === "desktop") fitSober();
    startsOn(drawing);
  }

  // From where the search arrives at the optimum on screen: its runs come a few at a time, asked for while some are left
  function startsOn(drawing) {
    if (drawing.point && drawing.point.flow && drawing.point.flow.waits) ask(WIRE.op.basin, { on: true, live: true }, { transient: true, group: "basin" });
  }

  // ---------------------------------------------------------------- the browser's Back and Forward
  // The history follows the screen drawn (apply): the first bench opened from the cover pushes an entry that names it,
  // the next bench takes that entry's place, and the cover come by Home (or by a page loaded again in a bench: a new
  // worker, on the cover) goes back over it. An answer drawn while the way to another screen still waits in the queue
  // says nothing of where the reader is going: the last of them settles it.
  const GOING = ["home", "open", "onward"];
  const entry = () => (history.state && history.state.bench) || "";
  function sameEntry(view) {
    if (pending.some((item) => GOING.includes(item.op))) return;
    const shown = view.screen === "bench" ? view.bench.key : "";
    if (shown === entry()) return;
    if (shown && !entry()) history.pushState({ bench: shown }, "");
    else if (shown || history.length === 1) history.replaceState(shown ? { bench: shown } : null, "");
    else history.back();                                            // its popstate finds the cover already shown
  }

  window.addEventListener("popstate", () => {
    if (!page.view) return;                                         // still loading: the first answer settles it
    const asked = entry(), shown = page.view.screen === "bench" ? page.view.bench.key : "";
    if (asked === shown && !pending.length && !flight) return;
    const dialog = document.getElementById("dialog");
    if (dialog.open) dialog.close();
    const field = document.activeElement;
    if (field && field.matches("input")) field.blur();              // a number half typed is committed, as a press on Home does
    if (asked) ask("open", { bench: asked });                       // one locked by now is refused: the cover's answer goes back
    else if (shown) ask("home");
  });

  // ---------------------------------------------------------------- the loading screen
  // The five stages as a list (those done ticked, the current one marked) over the bar of the whole, its share written
  // beside it: the same fraction the worker sends sets the bar and the number. The stage is also said (a hidden live line).
  function loadingTexts() {
    document.getElementById("loading-title").textContent = text("web.loading.title");
    document.getElementById("loading-note").textContent = text("web.loading.note");
    document.getElementById("loading-steps").replaceChildren(...STAGES.map((stage) => el("li", { class: "loading-step", dataset: { stage } },
      el("span", { class: "loading-dot" }), el("span", { class: "loading-name" }, text("web.loading." + stage)))));
  }

  let stage = [STAGES[0], 0];
  function progress(name, fraction) {
    stage = [name, fraction];
    const at = STAGES.indexOf(name);
    for (const [index, item] of [...document.querySelectorAll(".loading-step")].entries()) {
      const done = index < at;
      item.classList.toggle("done", done);
      item.classList.toggle("now", index === at);
      const dot = item.firstElementChild;
      if (done && !dot.childElementCount) dot.append(icon("check"));
      else if (!done && dot.childElementCount) dot.replaceChildren();
    }
    const percent = Math.round(100 * fraction);
    document.getElementById("loading-fill").style.width = percent + "%";
    document.getElementById("loading-percent").textContent = text("web.loading.percent", { percent });
    document.getElementById("loading-stage").textContent = text("web.loading." + name) + " " + text("web.loading.percent", { percent });
  }

  // The laboratory did not load: what happened and what to do, in the place of the stages (style.css: .failed), "Try again"
  // under it, and the technical text folded under "Details". A reason already known (a browser without support) has its
  // own `message`, and nothing to fold.
  function failed(details, message) {
    showLoading(true);
    document.getElementById("loading-card").classList.add("failed");
    const box = document.getElementById("loading-error");
    box.textContent = message || text("web.loading.failed");
    box.hidden = false;
    const retry = document.getElementById("loading-retry");
    retry.textContent = text("web.loading.retry");
    retry.hidden = false;
    retry.onclick = () => location.reload();
    const fold = document.getElementById("loading-details");
    fold.hidden = !details;
    if (!details) return;
    fold.querySelector("summary").textContent = text("web.error.details");
    fold.querySelector("pre").textContent = details;
    console.error(details);
  }

  // An error nothing handled: while the loading screen still stands, or behind a cover shown before Python, the laboratory
  // did not load; after that, the page goes on.
  function broke(details) {
    if (ready && document.getElementById("loading").hidden) showError(details);
    else failed(details);
  }

  // The loading screen over the page: at the start, and again once a bench is asked for while Python still comes.
  function showLoading(shown) {
    document.getElementById("loading").hidden = !shown;
    document.getElementById("app").inert = shown;
  }

  // The worker starts at once; what it says before the texts are here waits for them.
  let heard = [];
  function startWorker() {
    if (typeof Worker === "undefined" || typeof WebAssembly === "undefined") return;
    worker = new Worker("worker.js?v=" + BUILD);
    worker.onmessage = (event) => (heard ? heard.push(event.data) : hear(event.data));
    worker.onerror = (event) => { const said = event.message || "worker.js"; if (heard) heard.push({ type: "broke", error: said }); else broke(said); };
    worker.postMessage({ type: "start", build: BUILD });
  }

  function hear(message) {
    if (message.type === "progress") progress(message.stage, message.fraction);
    else if (message.type === "failed") failed(message.error);
    else if (message.type === "broke") broke(message.error);
    else if (message.type === "reply") received(message);
    else if (message.type === "count") counted(message.done, message.total);
    else if (message.type === "ready") {
      progress("cover", 0.97);
      ready = true;
      const motion = !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
      const asked = pending;
      pending = [];
      ask("boot", { saved: Object.assign(load(), early.mode ? { mode: early.mode } : {}, early.language ? { language: early.language } : {}),
                    language: browserLanguage(), motion, track: early.track, studies: loadStudies() });
      pending.push(...asked);                                       // a bench asked for on the cover, after the boot
    }
  }

  function start() {
    loadingTexts();
    if (!worker) {
      failed("", text("web.unsupported"));
      return;
    }
    progress(STAGES[0], 0.02);
    if (covers) apply(earlyView(), {}, null, null);
    const said = heard;
    heard = null;
    said.forEach(hear);
  }

  // ---------------------------------------------------------------- the cover before Python
  // cover.json holds every cover the bridge can answer before a bench is opened (web/build.py: covers, the bridge asked at
  // the build), so the cover stands as soon as the page does. What is chosen on it until Python is ready is kept as the
  // bridge would keep it, and goes with the boot; a bench asked for waits, the loading screen saying how far it is.
  // The address's mode, language and track come over the kept ones; without cover.json the page waits for the boot.
  let covers = null;
  const early = { mode: "", language: "", track: null };
  function startEarly() {
    const query = new URLSearchParams(location.search);
    const mode = query.get("mode");
    if (mode === "teacher" || mode === "student") early.mode = mode;
    if (known(query.get("lang"))) early.language = query.get("lang");
    early.track = query.get("track");                               // one no track has is ignored, here and by the bridge
  }

  function earlyView() {
    const kept = load(), words = covers.languages[early.language || language], known = (each) => typeof each === "string" && each in words.tracks;
    const track = [early.track, kept.track].find(known) || Object.keys(words.tracks)[0];
    const mode = [early.mode, kept.mode].find((each) => each === "teacher" || each === "student") || "student";
    const passed = (key) => mode === "student" && !!kept.passed && kept.passed[key] === true;
    const cards = words.cards[mode][track][covers.tracks[track].filter(passed).join(" ")];
    const about = words.tracks[track];
    return Object.assign({}, words.view, { mode, cover: Object.assign({}, words.cover, words.modes[mode], about, {
      part: about.part && Object.assign({}, about.part, { picture: covers.pictures[track] }),
      cards: cards.map((card) => Object.assign({}, card, { picture: covers.pictures[card.key] })),
      direct: words.cover.direct.map((each) => Object.assign({}, each, { passed: passed(each.key) })),
      progress: words.progress[Object.values(covers.tracks).flat().filter(passed).length],
    }) });
  }

  function askEarly(op, args) {
    if (!covers) return;
    if (op === "open") {
      pending = [{ op, args, transient: false, group: op }];
      showLoading(true);
      return;
    }
    if (op === "mode") save({ mode: early.mode = args.mode });
    else if (op === "track") save({ track: early.track = args.track });
    else if (op === "language") save({ language: early.language = args.language });
    else if (op === "restart") {
      save({ passed: {}, stars: undefined });
      const studies = loadStudies();
      if (studies) saveStudies(Object.fromEntries(Object.entries(studies).filter(([key]) => !key.startsWith("student/"))));
    } else return;
    apply(earlyView(), {}, null, null);
    if (op !== "language") return;
    loadingTexts();                                                 // behind the cover, in its language now
    progress(...stage);
  }

  // Whether two values of JSON say the same, whatever the order of their keys.
  function alike(one, other) {
    if (one === other) return true;
    if (!one || !other || typeof one !== "object" || typeof other !== "object") return false;
    const keys = Object.keys(one);
    return keys.length === Object.keys(other).length && keys.every((key) => Object.hasOwn(other, key) && alike(one[key], other[key]));
  }
  const coverOf = (view) => [view.language, view.languages, view.mode, view.bar, view.about, view.cover];

  // ---------------------------------------------------------------- the arrangement
  const page = {
    view: null, screen: null, layout: null, signature: null, panel: "plane", meta: null, barSignature: null,
    nodes: {}, needImage: true, needBlocks: false,
    coverShown: false, entered: null, snapped: false,
    popover: null,                       // the small window open: {key, drawn}, or null
    help: null,                          // the help animations' window open: its clips, the one on screen, its time
  };

  // A screen or a step that comes enters (style.css: .enter; the motion the reader allows): the class is put on
  // that change only, never on a redraw, and taken off when its animation ends; the figure is put on the screen's pixel
  // grid again then (snap measured it while it moved).
  function enter(node, kind) {
    node.classList.add(kind);
    node.addEventListener("animationend", function ended(event) {
      if (event.target !== node) return;
      node.classList.remove(kind);
      node.removeEventListener("animationend", ended);
      const canvas = page.nodes.canvas;
      if (canvas && node.contains(canvas)) snap(canvas, page.snapped);
      for (const card of Object.values(page.nodes.blockCards || {})) {    // the blocks' figures, put on the grid again too
        if (node.contains(card.canvas) && card.canvas.width) align(card.canvas, true);
      }
    });
  }

  // A bench enters by its parts (the column, the stage, a phone's rows), never as a whole.
  function enterBench(nodes) {
    for (const part of nodes.bench.children) enter(part, "enter");
  }

  function arrangementOf() {
    const width = window.innerWidth, height = window.innerHeight;
    if (width < 900 && height > width) return "portrait";
    if (width < 1000 || height < 560) return "compact";
    return "desktop";
  }

  function figureSize() {
    const ratio = Math.min(window.devicePixelRatio || 1, MOST_RATIO);
    const nodes = page.nodes;
    const now = arrangementOf();
    if (now !== "desktop") return phoneSize(ratio, now);
    if (page.screen !== "bench" || !nodes.stage || !nodes.stage.isConnected || page.layout !== now) {
      return estimateSize(ratio);
    }
    const room = Object.assign(stageRoom(), { ratio, [WIRE.sizeDraws]: Figures.available() });
    const blocks = blockRoom();
    if (blocks) room[WIRE.sizeBlocks] = blocks;
    return room;
  }

  // The desktop's figure takes all the stage's room: its width inside the padding, its height from under the view's band
  // (a bench of more than two inputs) down to the stage's foot: no strip (the step's measures are its blocks'), no cap,
  // no aspect kept (the labs' own plan, explorers/panels.arrangement, composes the panels in whatever room it is given).
  function stageRoom() {
    const nodes = page.nodes;
    const style = getComputedStyle(nodes.stage);
    const width = nodes.stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const band = nodes.band && !nodes.band.hidden                   // its line, BAND_BELOW under it and the stage's gap
      ? nodes.band.offsetHeight + (parseFloat(getComputedStyle(nodes.band).marginBottom) || 0) + STAGE_GAP : 0;
    const height = nodes.stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - band;
    return { width: Math.max(width, 120), height: Math.max(height, 200) };
  }

  function estimateSize(ratio) {
    const bar = 48;                                                 // the bar (style.css: --bar); a band's line where the lab has one
    const lab = page.view && page.view.bench && page.view.bench.lab;
    const band = lab && lab.controls.some(WIRE.band) && !(page.view.bench.viewed && Figures.available()) ? 30 + BAND_BELOW + STAGE_GAP : 0;
    return { width: Math.max(window.innerWidth - COLUMN - 40, 120), height: Math.max(window.innerHeight - bar - STAGE_INSETS[1] - band, 200), ratio,
             [WIRE.sizeDraws]: Figures.available() };
  }

  // The room of each block's figure on show, in CSS pixels as laid out (gui/blocks.BlockCard: the column's content less
  // the card's margins wide, least to most high); null where there is none.
  function blockRoom() {
    const cards = page.nodes.blockCards;
    if (!cards) return null;
    const room = {};
    for (const [key, card] of Object.entries(cards)) {
      if (card.node.hidden || card.holder.hidden || card.block.drawn) continue;      // set by the page (column.js): no picture
      room[key] = [Math.round(card.holder.clientWidth), Math.round(card.holder.clientHeight)];
    }
    return Object.keys(room).length ? room : null;
  }

  function landscapeColumn() {                                       // style.css: .bench.compact's --column
    return Math.min(Math.max(244, 0.36 * window.innerWidth), 300);
  }

  // A phone: the room of the figure's box (fit), measured on the bench when it is on screen, from style.css's heights
  // before. In portrait, the stage's width, and what the bench's height leaves under the switch's row, the strip and the
  // foot's row, less the dock at rest (dockRest); in landscape, the stage beside the column, the measures at the figure's
  // side (aside) or under it (below), as the bridge finds larger. The bridge draws each panel as large as the box (or,
  // before it fitted the panels to the box, as wide as each fits). The size asked last is kept while the room stays within
  // FIT_TOLERANCE of it (the browser's bars), and only while the dock keeps its floor or the figure still fits the stage.
  function phoneSize(ratio, layout) {
    const nodes = page.nodes;
    const built = page.screen === "bench" && page.layout === layout && nodes.bench && nodes.bench.isConnected;
    const bar = PHONE_BAR;                                          // the bar inside a bench (the cover's is taller)
    const held = page.asked, box = page.meta && page.meta.box ? page.meta.box[1] : 0;
    let fresh, keep;
    if (layout === "portrait") {
      let width, room;
      if (built) {
        const style = getComputedStyle(nodes.stage);
        width = nodes.stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        room = nodes.bench.clientHeight - nodes.phoneRow.offsetHeight - nodes.strip.offsetHeight   // the foot's line, said
               - (nodes.note.hidden ? nodes.foot.offsetHeight - nodes.footLine.offsetHeight : PHONE_FOOT);     // or not, is the dock's
      } else {
        width = window.innerWidth - 2 * PHONE_GUTTER;
        room = window.innerHeight - bar - PHONE_ROW - PHONE_STRIP - PHONE_FOOT;
      }
      const dock = dockRest(room);
      fresh = { width: Math.max(Math.round(width), 120), height: null, fit: Math.max(Math.round(room - dock), 120), ratio, panel: page.panel };
      keep = held && Math.abs(held.fit - fresh.fit) <= FIT_TOLERANCE && room - Math.min(box || held.fit, held.fit) >= DOCK_FLOOR;
    } else {
      let width, height;
      if (built) {
        const style = getComputedStyle(nodes.stage);
        width = nodes.stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        height = nodes.stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      } else {
        width = window.innerWidth - landscapeColumn() - 2 * LANDSCAPE_PAD[1];
        height = window.innerHeight - bar - 2 * LANDSCAPE_PAD[0];
      }
      fresh = { width: Math.max(Math.round(width), 120), height: null, fit: Math.max(Math.round(height), 120), ratio, panel: page.panel,
                aside: ASIDE, below: BELOW };
      keep = held && fresh.fit >= held.fit && fresh.fit - held.fit <= FIT_TOLERANCE;
    }
    fresh[WIRE.sizeDraws] = Figures.available();
    if (keep && held.fit && held.ratio === ratio && Math.abs(held.width - fresh.width) <= 1 && !held.aside === !fresh.aside) {
      return Object.assign({}, held, { panel: page.panel, [WIRE.sizeDraws]: fresh[WIRE.sizeDraws] });
    }
    return fresh;
  }

  // The dock at rest in portrait (the handle and the first group of controls whole; on a tablet two groups), given the
  // room the box and the dock share: less on a very short screen, never under DOCK_FLOOR.
  function dockRest(room) {
    const tablet = window.innerWidth >= TABLET[0] && window.innerHeight >= TABLET[1];
    const wanted = tablet ? DOCK_TALL : DOCK_REST;
    return Math.round(Math.max(DOCK_FLOOR, Math.min(wanted, room - BOX_LEAST)));
  }

  // ---------------------------------------------------------------- an answer drawn
  function apply(view, meta, pixels, done, blockPixels) {
    if (view.error) showError(view.error);
    const before = page.view, loading = document.getElementById("loading");
    page.view = view;
    sameEntry(view);
    if (view.persist) save(view.persist);
    if (view.studies) saveStudies(view.studies);
    if (language !== view.language) {
      language = view.language;
      document.documentElement.lang = htmlLang(language);
      page.signature = null;
    }
    document.title = text("cover.title");
    if (done && done.item.op === "boot" && before) {                // the bridge's own cover, after the one of cover.json
      if (!loading.hidden && pending.some((item) => item.op === "open")) return;       // a bench is on its way: no cover before it
      if (alike(coverOf(before), coverOf(view))) return;            // already on screen
    }
    for (const cue of view.cues || []) sound.play(cue);
    drawBar(view);
    if (view.screen === "cover") drawCover(view);
    else drawBench(view, meta, pixels, done, blockPixels || {});
    if (!loading.hidden) {
      document.getElementById("app").hidden = false;
      showLoading(false);
    }
  }

  // ---------------------------------------------------------------- the bar (a bench's; the cover has none, its header holds the same buttons)
  // The language: a segmented switch of three options (PT | EN | ES, the catalogs' short names: Portuguese first, the
  // owner's order, LANGUAGES, whatever order the bridge lists them in), a radio group named by "language", each option named by what it
  // shows, then the language's full name in that language ("PT, Português (Brasil)": WCAG 2.5.3), the full name its tooltip.
  function languageBox(view) {
    const box = el("div", { class: "segmented language", role: "radiogroup", "aria-label": view.bar.language });
    const rank = (code) => (known(code) ? LANGUAGES.indexOf(code) : LANGUAGES.length);
    const languages = view.languages.slice().sort((a, b) => rank(a[0]) - rank(b[0]));
    for (const [code, name] of languages) {
      const chosen = code === view.language;
      const short = text("web.language.short." + code);
      const option = el("button", { class: "segment" + (chosen ? " checked" : ""), type: "button", role: "radio", "aria-checked": String(chosen),
                                    "aria-label": short + ", " + name, lang: htmlLang(code),
                                    onclick: () => { if (code !== page.view.language) ask("language", { language: code }); } },
                        segmentName(short));
      setTip(option, name);
      box.append(option);
    }
    rove(box);
    return box;
  }

  // The QR code of the site (openShare): a small icon button in the cover's header alone (a computer's; standard 1.0, V2).
  function shareButton() {
    const share = el("button", { class: "bar-icon share", type: "button", "aria-label": text("web.share"), "aria-haspopup": "dialog",
                                 onclick: openShare }, icon("qr"));
    setTip(share, text("web.share_tip"));
    return share;
  }

  function soundButton(view) {
    const label = sound.enabled ? view.bar.sound_off : view.bar.sound_on;
    const button = el("button", { class: "bar-icon sound", type: "button", "aria-label": label, "aria-pressed": String(sound.enabled),
                                  onclick: () => { sound.toggle(); redrawSound(); } },
                      icon(sound.enabled ? "sound_on" : "sound_off"));
    setTip(button, label);
    return button;
  }

  // About (openAbout): the last button of the cover's header and of a bench's bar on a computer.
  function aboutButton() {
    const about = el("button", { class: "bar-icon about", type: "button", "aria-label": text("web.about"), "aria-haspopup": "dialog",
                                 onclick: openAbout }, icon("about"));
    setTip(about, text("web.about"));
    return about;
  }

  function redrawSound() {                                           // in its place, the bar's or the cover's: the focus stays on it
    const old = document.querySelector(".sound");
    const fresh = soundButton(page.view), focused = document.activeElement === old;
    old.replaceWith(fresh);
    if (focused) fresh.focus();
  }

  // The bar, drawn again only when what it shows changed (a slider dragged leaves it, and the panel switch a phone in
  // landscape keeps in it, alone).
  function drawBar(view) {
    const bar = document.getElementById("bar");
    bar.hidden = view.screen === "cover";
    if (bar.hidden) {
      bar.replaceChildren();
      return;
    }
    const phone = arrangementOf() !== "desktop";
    const bench = view.bench;
    const signature = JSON.stringify([view.language, view.languages, view.bar, bench.name, WIRE.passed(bench), WIRE.passedText(bench), bench.pills,
                                      phone]);
    if (signature === page.barSignature && bar.childElementCount) return;
    page.barSignature = signature;
    const focused = document.activeElement;                          // an option of the language chosen by the arrows: the
    const inLanguage = focused && bar.contains(focused) && !!focused.closest(".language");   // focus stays in the switch
    bar.replaceChildren();
    bar.classList.add("in-bench");
    bar.classList.toggle("phone", phone);                           // a phone: one row, no language box
    // the way to the cover: the site's symbol and name, one button named by what it shows (WCAG 2.5.3); on a phone an arrow back
    const home = el("button", { class: "home", type: "button", "aria-label": phone ? view.bar.home : view.bar.app, onclick: () => ask("home") },
                    phone ? icon("back") : [el("img", { src: "icons/app.svg", alt: "", width: 20, height: 20 }),
                                            el("span", { class: "home-word" }, view.bar.app)]);
    setTip(home, view.bar.home_tip);
    bar.append(home);
    // on a phone the bench's number gives way (the cover numbers the benches; style.css hides it), its name stays whole
    const [, number, called] = phone ? /^(\d+)\s+(.*)$/.exec(bench.name) || [null, "", bench.name] : [null, "", bench.name];
    const name = el("span", { class: "bar-name bench-name", "aria-label": bench.name },
                    number ? el("span", { class: "bench-number", "aria-hidden": "true" }, number + " ") : null,
                    el("span", { class: "bench-title" }, called));
    bar.append(name);
    if (WIRE.passed(bench)) bar.append(passMark(WIRE.passedText(bench)));   // step_bar.PassMark: beside the bench's name
    bar.append(el("div", { class: "bar-spring" }));
    const pills = el("nav", { class: "pills", "aria-label": view.bar.steps });
    bench.pills.forEach((pill, index) => {
      if (index) pills.append(el("span", { class: "connector" + (bench.pills[index - 1].state === "done" ? " lit" : ""), "aria-hidden": "true" }));
      const locked = pill.state === "locked";
      const button = el("button", { class: "pill " + pill.state, type: "button", "aria-current": pill.state === "current" ? "step" : null,
                                    "aria-disabled": locked ? "true" : null, "aria-label": pill.tip.split("\n")[0],
                                    onclick: () => { if (!locked) ask("step", { index }); else showTipOf(button); } },
                        el("span", { class: "pill-mark" }, pill.state === "done" ? icon("check") : locked ? icon("padlock", "small") : String(index + 1)),
                        el("span", { class: "pill-name" }, pill.name), el("span", { class: "pill-short" }, pill.short));
      setTip(button, pill.tip);
      pills.append(button);
    });
    bar.append(pills);
    bar.append(el("div", { class: "bar-spring" }));
    bar.append(soundButton(view));
    if (!phone) bar.append(languageBox(view), aboutButton());     // a phone's one row: these two stay on the cover
    if (inLanguage) refocus(bar.querySelector(".language"));
    fitBar();
  }

  // The bar inside a bench holds its one row, giving way in this order (style.css). A computer's: the site's name first,
  // its symbol left alone (standard 1.0, V2), and only then the steps' names, for their short ones. A phone's: it is tight
  // (the bench's name a size smaller, the current pill without its mark, the step still named), then tighter,
  // and on the narrowest (320 px) tightest; the bench's name is never cut.
  const BAR_GIVES = { desktop: ["mark-only", "steps-short"], phone: ["tight", "tighter", "tightest"] };
  function fitBar() {
    const bar = document.getElementById("bar");
    bar.classList.remove(...BAR_GIVES.desktop, ...BAR_GIVES.phone);
    if (bar.hidden) return;
    for (const step of BAR_GIVES[bar.classList.contains("phone") ? "phone" : "desktop"]) {
      if (bar.scrollWidth <= bar.clientWidth) return;
      bar.classList.add(step);
    }
  }

  // The check of a bench passed (gui/step_bar.PassMark, paint_badge): the check of a step done in its green disc, an
  // image named and explained by "Bench complete" (no focus: not a command).
  function passMark(said) {
    const mark = el("span", { class: "pass-mark", role: "img", "aria-label": said }, icon("check"));
    setTip(mark, said);
    return mark;
  }

  // The way back to the portal of the Fundamentals (standard 1.1, V16): a true link, opened in this tab, on the cover alone. Its
  // name is the portal's, never translated; a phone too narrow for the whole name shows the arrow alone (style.css).
  function portalLink() {
    return el("a", { class: "portal", href: PORTAL, "aria-label": text("web.portal.back") }, icon("go"), el("span", { class: "portal-name" }, text("web.portal")));
  }

  // ---------------------------------------------------------------- the cover
  // What stands on it is said at the top of this file; every text, order, lock and drawing is the bridge's (cover_view).
  function drawCover(view) {
    const screen = document.getElementById("screen");
    page.screen = "cover";
    page.entered = null;
    page.signature = null;
    page.nodes = {};
    page.popover = null;                                             // a small window is the bench's: gone with it
    stopHelp();                                                      // the help animations' too, their frames stopped
    const cover = view.cover;
    const focused = document.activeElement;                          // an option chosen by the arrows: the focus stays on its switch
    const held = [".track-switch", ".beta-switch", ".mode-switch", ".language"].find((name) => focused && focused.closest && focused.closest(name));
    const [first, ...rest] = cover.title.split(" ");
    const head = el("header", { class: "cover-head" }, portalLink(), el("h1", { class: "cover-title" }, first, " ", el("span", {}, rest.join(" "))),
                    el("div", { class: "cover-tools" }, soundButton(view), shareButton(), languageBox(view), aboutButton()),
                    el("p", { class: "lead" }, cover.lead));
    // the choices: the tracks and the command at the left (trackChoices), Student | Teacher at the right
    const tracks = trackChoices(cover);
    const modes = coverSwitch("mode-switch", cover.mode_label, cover.modes, view.mode, (key) => ask("mode", { mode: key }));
    setTip(modes, cover.mode_line);                                  // what the mode means
    const panels = el("ul", { class: "panels" + (cover.part ? " short" : "") }, cover.part ? partPanel(cover.part) : null,
                      cover.cards.map(coverPanel));
    const foot = el("footer", { class: "cover-foot" }, el("span", {}, cover.rights));
    if (cover.progress) {                                            // once a student passed a bench: the count and the way to start again
      const restart = el("button", { class: "quiet-button restart", type: "button", onclick: confirmRestart }, cover.restart_texts.command);
      setTip(restart, cover.restart_texts.tip);
      foot.append(el("span", { class: "cover-count" }, cover.progress, restart));
    }
    // its one motion: the answers drawn once, the first time the page shows them (style.css: .first)
    const body = el("div", { class: "cover" + (page.coverShown ? "" : " first") },
                    el("div", { class: "cover-inner" }, head, el("div", { class: "cover-choices" }, tracks, modes), panels, foot));
    page.coverShown = true;
    screen.replaceChildren(body);
    page.nodes = { cover: body };
    const last = body.querySelector(`[data-bench="${cover.last}"]`);
    if (held) refocus(body.querySelector(held));
    else if (last && document.activeElement === document.body) last.focus({ preventScroll: true });
  }

  // The choices at the left: the tracks of the benches in panels, the command of each track of one bench (cover.direct: it
  // opens at once) and, apart and quieter, the tracks still beta, the word said once, in the name of their group.
  function trackChoices(cover) {
    const pick = (name, label, options) => coverSwitch(name, label, options, cover.track, (key) => ask("track", { track: key }));
    const named = el("span", { class: "beta-name", "aria-hidden": "true" }, cover.beta);
    return el("div", { class: "cover-tracks" }, pick("track-switch", cover.track_label, cover.tracks.filter((each) => !each.beta)),
              cover.direct.map((each) => {
                const command = el("button", { class: "direct" + (WIRE.passed(each) ? " passed" : ""), type: "button", "data-bench": each.key,
                                               onclick: () => ask("open", { bench: each.key }) },
                                   el("span", {}, each.name), icon(WIRE.passed(each) ? "check" : "go"),
                                   WIRE.passed(each) ? el("span", { class: "visually-hidden" }, WIRE.passedText(each)) : null);
                setTip(command, each.tip);
                return command;
              }),
              el("div", { class: "beta-tracks" }, named, pick("beta-switch", cover.beta, cover.tracks.filter((each) => each.beta))));
  }

  function coverSwitch(name, label, options, chosen, choose) {
    const box = el("div", { class: "segmented " + name, role: "radiogroup", "aria-label": label });
    for (const item of options) {
      const option = el("button", { class: "segment" + (item.key === chosen ? " checked" : ""), type: "button", role: "radio",
                                    "aria-checked": String(item.key === chosen), "data-key": item.key, onclick: () => { if (item.key !== chosen) choose(item.key); } },
                        segmentName(item.name));
      if (item.tip) setTip(option, item.tip);
      box.append(option);
    }
    rove(box);
    return box;
  }

  // A bench's panel: its name and its line, and over them one button, the whole panel, named by the name and described by
  // the line and by its state. A locked one says in its line, once pressed, what opens it.
  function coverPanel(card) {
    const passed = WIRE.passed(card), kind = card.locked ? "locked" : passed ? "passed" : card.next ? "next" : "";
    const id = "panel-" + card.key;
    const line = el("p", { id: id + "-line", role: card.locked ? "status" : null }, card.idea);
    const mark = el("span", { class: "panel-mark", "aria-hidden": "true" }, icon(card.locked ? "padlock" : passed ? "check" : "go"));
    const panel = el("li", { class: "panel " + kind });
    const open = () => {
      if (!card.locked) return ask("open", { bench: card.key });
      panel.classList.add("told");
      line.textContent = card.lock_line;
    };
    const button = el("button", { class: "panel-open", type: "button", "data-bench": card.key, "aria-labelledby": id,
                                  "aria-describedby": id + "-line" + (passed ? " " + id + "-state" : ""),
                                  "aria-disabled": card.locked ? "true" : null, onclick: open });
    panel.append(el("div", { class: "panel-words" }, el("h2", { id }, card.title), line,
                    passed ? el("span", { id: id + "-state", class: "visually-hidden" }, WIRE.passedText(card)) : null));
    if (card.picture) panel.append(coverPicture(card.picture, "map"));
    panel.append(mark, button);
    return panel;
  }

  // The wide panel of a track of one part: it opens nothing. Its text is the page's own, always there (the owner's
  // 2026-12-24: what "beta" warns of never goes away while such a track is chosen).
  function partPanel(part) {
    return el("li", { class: "panel part" }, el("div", { class: "panel-words" }, el("h2", {}, part.name),
                                                el("p", { class: "beta-note" }, part.note)), coverPicture(part.picture, "thing"));
  }

  // A drawing of the bridge's (cover.py) as SVG: a "map" fills its panel's side and is cut at it, a "thing" stands whole.
  // Each mark is painted by its role alone (style.css), its strokes in pixels of the screen.
  function coverPicture(picture, kind) {
    const [x0, x1, y0, y1] = picture.window;
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const tall = 100 * (y1 - y0) / (x1 - x0);
    svg.setAttribute("viewBox", `0 0 100 ${tall.toFixed(3)}`);
    svg.setAttribute("preserveAspectRatio", kind === "map" ? "xMidYMid slice" : "xMidYMid meet");
    const sx = (x) => ((x - x0) / (x1 - x0)) * 100, sy = (y) => tall - ((y - y0) / (y1 - y0)) * tall;
    for (const mark of picture.marks) {
      const path = document.createElementNS(ns, mark.kind === "area" ? "polygon" : "polyline");
      path.setAttribute("class", `role-${mark.role} ${mark.kind}`);
      path.setAttribute("points", mark.points.map(([x, y]) => sx(x).toFixed(2) + "," + sy(y).toFixed(2)).join(" "));
      path.setAttribute("vector-effect", "non-scaling-stroke");
      if (mark.dash) path.setAttribute("stroke-dasharray", mark.dash.map((v) => (v * LIMIT_STROKE).toFixed(2)).join(" "));
      svg.append(path);
    }
    return el("div", { class: "drawing " + kind, "aria-hidden": "true" }, svg);
  }

  // About: what the site is, who made it, its version and what "beta" warns of; no way to any other site (the portal's link is on the cover).
  function openAbout() {
    const about = page.view.about;
    const dialog = document.getElementById("dialog");
    const close = el("button", { class: "primary-small", type: "button", onclick: () => dialog.close() }, text("web.about.close"));
    const said = [[text("web.about.author"), text("web.about.name")], [text("web.about.version"), document.body.dataset.version],
                  [about.beta, about.beta_note]];
    dialog.replaceChildren(el("h2", {}, page.view.bar.app), el("p", {}, text("web.about.what")),
                           el("dl", { class: "about-list" }, said.flatMap(([term, value]) => [el("dt", {}, term), el("dd", {}, value)])),
                           el("div", { class: "dialog-row" }, close));
    dialog.showModal();
    close.focus();
  }

  function confirmRestart() {
    const words = page.view.cover.restart_texts;
    const dialog = document.getElementById("dialog");
    const cancel = el("button", { class: "quiet-button", type: "button", onclick: () => dialog.close() }, words.cancel);
    const confirm = el("button", { class: "danger-button", type: "button", onclick: () => { dialog.close(); ask("restart"); } }, words.confirm);
    dialog.replaceChildren(el("h2", {}, words.title), el("p", {}, words.text),
                           el("div", { class: "dialog-row" }, cancel, confirm));    // the main command last, as share's
    dialog.showModal();
    cancel.focus();
  }

  // ---------------------------------------------------------------- share: a QR code of this page
  let qrLoading = null;
  function qrLibrary() {
    if (window.QRCode) return Promise.resolve();
    if (!qrLoading) {
      qrLoading = new Promise((resolve, reject) => {
        const script = el("script", { src: QR_LIBRARY, integrity: QR_INTEGRITY, crossorigin: "anonymous", referrerpolicy: "no-referrer" });
        script.onload = resolve;
        script.onerror = () => { qrLoading = null; reject(new Error(QR_LIBRARY)); };
        document.head.append(script);
      });
    }
    return qrLoading;
  }

  function siteAddress() {
    return new URL(".", location.href).href;
  }

  function openShare() {
    const dialog = document.getElementById("dialog");
    const address = siteAddress();
    const code = el("div", { class: "qr" });
    const copy = el("button", { class: "quiet-button", type: "button" }, text("web.qr.copy"));
    copy.onclick = () => {
      if (navigator.clipboard) navigator.clipboard.writeText(address).then(() => { copy.textContent = text("web.qr.copied"); }, () => {});
    };
    const full = el("a", { class: "quiet-button", href: "qr.html", target: "_blank", rel: "noopener noreferrer" }, text("web.qr.full"));
    const close = el("button", { class: "primary-small", type: "button", onclick: () => dialog.close() }, text("web.qr.close"));
    dialog.replaceChildren(el("h2", {}, text("web.qr.title")), el("p", {}, text("web.qr.lead")), code,
                           el("p", { class: "address" }, address), el("div", { class: "dialog-row" }, copy, full, close));
    dialog.showModal();
    close.focus();
    qrLibrary().then(() => {
      new window.QRCode(code, { text: address, width: 232, height: 232, colorDark: "#10151C", colorLight: "#EDF2F7",
                                correctLevel: window.QRCode.CorrectLevel.M });
    }, (error) => { code.textContent = text("web.qr.failed", { error: error.message }); });
  }

  // ---------------------------------------------------------------- a bench
  function drawBench(view, meta, pixels, done, blockPixels) {
    const bench = view.bench;
    const layout = arrangementOf();
    const signature = [bench.key, bench.step_key, view.language, view.mode, layout,
                       bench.lab.controls.map((c) => c.key + ":" + c.kind).join(",")].join("|");
    let built = false, windowFocused = false, reopen = null;
    const step = bench.key + "|" + bench.step_key;
    if (page.screen !== "bench" || signature !== page.signature) {
      const entering = page.screen !== "bench" || page.entered !== step;   // a screen or a step that comes: not a language, a turn
      const old = page.nodes, active = document.activeElement;      // the small window open held the focus (the review's 4)
      windowFocused = !!(page.popover && old.popover && (old.popover.contains(active) || active === old.popButton));
      // the clips open on the same step (a language, a turn): open again at the same clip and time once built
      const help = page.help;
      reopen = help && help.open && !entering ? { place: help.place, key: help.key, t: help.t, playing: help.playing,
                                                  keepFocus: !(old.help && old.help.contains(active)) } : null;
      page.layout = layout;
      buildBench(view);
      page.signature = signature;
      page.screen = "bench";
      page.entered = step;
      if (entering) enterBench(page.nodes);
      built = true;
    }
    updateBench(view);
    if (windowFocused) {                                            // built again without it: the focus on its button, or
      const button = page.nodes.popButton;                          // the step's pill where the step has none
      const pill = document.querySelector("#bar .pill.current");
      if (button && !button.hidden) button.focus({ preventScroll: true });
      else if (pill) pill.focus({ preventScroll: true });
    }
    if (reopen) {                                                   // the same place's clip still offered: open again on it
      const item = WIRE.clips(bench.lab).places[reopen.place];
      if (item && item.key === reopen.key) openHelp(reopen.place, item, reopen);
    }
    if (built && page.layout === "desktop" && !(meta && meta.width)) {   // the figure's box reserved at once: nothing moves
      const room = stageRoom();                                     // when the picture comes
      page.nodes.figureBox.style.width = room.width + "px";
      page.nodes.figureBox.style.height = room.height + "px";
    }
    const bar = document.getElementById("bar");                     // a phone in landscape: the switch and "i" in the bar
    for (const old of bar.querySelectorAll(".bar-tools")) if (old !== page.nodes.barTools) old.remove();   // turned: no longer
    const tail = bar.querySelector(".sound");                       // the bar's right end: sound, language, About
    if (page.nodes.barTools && page.nodes.barTools.parentNode !== bar) bar.insertBefore(page.nodes.barTools, tail);
    for (const old of bar.querySelectorAll(".busy-note")) if (old !== page.nodes.busy) old.remove();
    if (page.layout === "desktop" && page.nodes.busy.parentNode !== bar) {
      bar.insertBefore(page.nodes.busy, tail);
      fitBar();                                                     // its room is kept, seen or not
    }
    if (meta && meta.width) {
      if (done && done.size) page.asked = done.size;
      drawFigure(meta, pixels, blockPixels);
    }
    if (meta && meta.blocks) {
      if (done && done.size) page.blocksAsked = done.size[WIRE.sizeBlocks] || null;
      drawBlocks(WIRE.blockMeta(meta), blockPixels);
    }
    drawPopover(WIRE.popoverMeta(meta), blockPixels, done);
    if (page.nodes.blockCards) {                                    // a block on show with no picture yet: the next asks for all
      page.needBlocks = Object.values(page.nodes.blockCards).some((card) => !card.node.hidden && !card.holder.hidden && !card.block.drawn && !card.canvas.width);
    }
    placeReveal(bench.lab);
    placeFront(bench.lab);
    scheduleFrame(bench.lab.playing);
    if ((built && !pixels && !WIRE.drawing(meta)) || stale()) {
      ask("render", {}, { transient: true, group: "render" });       // a new canvas, or the page settled at another size
    }
  }

  function stale() {
    const meta = page.meta, asked = page.asked;
    if (!meta || !meta.width || !asked) return true;
    const now = figureSize();
    const turned = WIRE.drawing(meta) ? now.panel === PICTURED : (now.panel || null) !== (asked.panel || null);     // drawn, the page has them all
    if (now.ratio !== asked.ratio || turned) return true;
    if (blocksMoved(now[WIRE.sizeBlocks])) return true;
    if (now.fit) return now.width !== asked.width || now.fit !== asked.fit || !now.aside !== !asked.aside;   // a phone: the bridge fits
    if (Math.abs(now.width - meta.width) > 1) return true;
    if (now.height === null) return false;
    if (meta.height > (asked.height || 0) + 1) return now.height > meta.height + 1;     // held at the lab's least height
    return Math.abs(now.height - meta.height) > 1;
  }

  // The blocks' room changed since the last answer asked for it (a block shown or hidden, the column taller): the size a
  // request last sent is the reference, never what the bridge answered, so that a room it cannot fill asks only once.
  function blocksMoved(now) {
    const asked = page.blocksAsked || null;
    if (!now || !asked) return !!now && !asked && !!page.nodes.blockCards && page.meta && "blocks" in page.meta;
    const keys = new Set([...Object.keys(now), ...Object.keys(asked)]);
    for (const key of keys) {
      const a = now[key], b = asked[key];
      if (!a || !b || Math.abs(a[0] - b[0]) > 1 || Math.abs(a[1] - b[1]) > 1) return true;
    }
    return false;
  }

  function scheduleFrame(playing) {
    clearTimeout(frameTimer);
    if (playing) frameTimer = setTimeout(() => ask("frame", { token: playing.token }), playing.ms);
  }

  function buildBench(view) {
    const lab = view.bench.lab;
    const nodes = page.nodes = { controls: {}, commands: {} };
    const desktop = page.layout === "desktop";
    nodes.sober = desktop && !!view.bench.sober;                    // the sober look's column (style.css .bench.sober; explorers/looks.py)
    page.needImage = true;
    page.blocksAsked = null;
    const title = el("h2", { class: "lab-title" }, lab.title);
    setTip(title, lab.purpose);
    nodes.cardHeading = el("div", { class: "card-heading" });
    nodes.cardRows = el("div", { class: "card-rows" });
    nodes.card = el("div", { class: "card" }, nodes.cardHeading, nodes.cardRows);
    buildPopover();                                                 // a step's small window: its chip on the card, the window
    buildHelp(lab, desktop);                                        // "How it works": its button and its small window
    const body = el("div", { class: "column-body" });
    // the view's band of a bench of more than two inputs stands over the figure on the desktop (ViewBand), its controls
    // and its chip out of the column; on a phone they stay in the dock, where they fit
    // and come after the study's own, apart by a rule (the study's first control first under the handle)
    const banded = (item) => desktop && WIRE.band(item);
    const viewed = (item) => !desktop && WIRE.band(item);
    for (const action of lab.featured) body.append(featuredButton(action));
    for (const control of lab.controls) if (!banded(control) && !viewed(control)) body.append(controlGroup(control));
    if (lab.transport.length) {
      const icons = el("div", { class: "transport-icons" });
      for (const action of lab.transport) {
        const button = el("button", { class: "transport-button", type: "button", onclick: () => ask("action", { key: action.key }) }, icon(action.icon));
        nodes.commands[action.key] = { button, kind: "icon" };
        icons.append(button);
      }
      nodes.stageName = el("div", { class: "stage-name" });
      nodes.transport = el("div", { class: "transport" }, icons, nodes.stageName);
      if (nodes.sober && lab.transport.length === 1) nodes.transport.classList.add("alone");   // one command: what it acts on first
      body.append(nodes.transport);
    }
    const chips = el("div", { class: "chips" });
    const lined = nodes.sober && nodes.transport && nodes.transport.classList.contains("alone");   // and the step's chips on its line
    // a chip of the foot (Action.foot: step 3's "Hide the validation") stands over the status line on the desktop, as
    // small as "Show f" (gui/lab_views.LabView.foot_actions); a phone's dock keeps it among its chips
    nodes.footChips = [];
    for (const action of lab.chips) {
      if (banded(action) || viewed(action)) continue;
      if (desktop && WIRE.foot(action)) nodes.footChips.push(chipButton(action, "foot-chip"));
      else chips.append(chipButton(action));
    }
    (lined ? nodes.transport : body).append(chips);
    if (!desktop && (lab.controls.some(viewed) || lab.chips.some(viewed))) {   // the view's controls, after a rule
      const view = el("div", { class: "dock-view", role: "group", "aria-label": text("web.band") }, el("div", { class: "dock-rule", "aria-hidden": "true" }));
      for (const control of lab.controls) if (viewed(control)) view.append(controlGroup(control));
      const viewChips = el("div", { class: "chips" });
      for (const action of lab.chips) if (viewed(action)) viewChips.append(chipButton(action));
      view.append(viewChips);
      body.append(view);
    }
    nodes.band = desktop ? viewBand(lab) : null;
    if (nodes.band && view.bench.viewed && Figures.available()) nodes.band.hidden = true;     // the figure's own drawing holds them
    if (desktop) {                                                  // the step's blocks: after the chips, over the room left
      nodes.blocks = el("div", { class: "blocks", hidden: true });
      nodes.blockCards = {};
      body.append(nodes.blocks);
    }
    nodes.note = el("p", { class: "note", role: "status", hidden: true });      // under it, what to correct, in words (lab.note)
    nodes.status = el("p", { class: "status", role: "status" });   // the verdict; what it lacks, its tooltip (no grey line)
    nodes.filled = null;
    if (lab.filled) {
      nodes.filled = el("button", { class: "filled", type: "button", onclick: () => {
        const filled = page.view.bench.lab.filled;
        const typed = flushTyped();                                 // a number still being typed counts (NumberField.flush)
        if (filled && (filled.enabled || (typed && filled.forward))) ask("action", { key: filled.key });
        else showTipOf(nodes.filled);
      } });
    }
    // the bench passed: "Next bench →" (or "Back to the cover") is the foot's filled command, in the place of the lab's
    // own, hidden meanwhile (gui/lab_views.LabView.set_next, fit_filled): one filled command
    nodes.next = el("button", { class: "filled next", type: "button", hidden: true, onclick: () => ask(WIRE.op.onward) });
    nodes.restore = el("button", { class: "restore", type: "button", onclick: () => ask("restore") }, icon("reset", "small"), el("span", {}, lab.restore.label));
    setTip(nodes.restore, lab.restore.tip);
    if (!lab.restore.shown) nodes.restore.hidden = true;

    nodes.panels = el("div", { class: "segmented panel-switch", role: "tablist", "aria-label": text("web.panels"), hidden: true });
    // the figure: named by the lab's lead, described (for assistive technology only, never on screen) by the keys that
    // act on it in this step (Lab.keyboard)
    nodes.keys = el("p", { class: "visually-hidden", id: "figure-keys" });
    nodes.canvas = el("canvas", { class: "figure", tabindex: "0", role: "img" });
    nodes.alert = el("div", { class: "alert", hidden: true });
    // "Show f" (gui/lab_views.reveal_chip): a checkable chip, its eye before its name, in the box the figure's plan keeps
    // for it at the right end of the 3D card's head (Plan.reveal); a view, never the study
    nodes.revealLabel = el("span", { class: "chip-label" });
    nodes.reveal = el("button", { class: "chip reveal-chip", type: "button", "aria-pressed": "false", hidden: true, onclick: () => {
      const reveal = WIRE.reveal(page.view.bench.lab);
      if (reveal) ask(WIRE.op.reveal, { on: !reveal.checked });
    } }, icon((WIRE.reveal(lab) && WIRE.reveal(lab).mark) || REVEAL_MARK, "mark"), nodes.revealLabel);
    if (!desktop) chips.append(nodes.reveal);                       // a phone's plan keeps no box for it: among the chips
    // "Pareto front" (gui/lab_views.front_chip, explorers/twin.py): on a bench of two objectives drawn as their two 3D
    // views, a checkable chip under "Show the true front" in the box the plan keeps for it (Plan.toggle) puts the
    // objective space back; a view, never the study. The desktop's alone: a phone's figure is never twinned
    nodes.frontLabel = el("span", { class: "chip-label" });
    nodes.front = el("button", { class: "chip reveal-chip front-chip", type: "button", "aria-pressed": "false", hidden: true, onclick: () => {
      const front = WIRE.front(page.view.bench.lab);
      if (front) ask(WIRE.op.front, { on: !front.checked });
    } }, icon((WIRE.front(lab) && WIRE.front(lab).mark) || FRONT_MARK, "mark"), nodes.frontLabel);
    if (!desktop) chips.append(nodes.popButton);                    // a phone's card is behind "i": the small window's button too
    if (!nodes.helpButton.parentNode) chips.append(nodes.helpButton);   // no label line to stand on (a phone): a chip
    if (!desktop) chips.append(nodes.helpButtons.block, nodes.helpButtons.popover);   // a phone: the second help a chip too
    // the busy note: on the desktop in the bar (drawBench puts it there), never over the figure; on a phone over its box
    nodes.busy = el("div", { class: "busy-note", "aria-hidden": "true" }, text("web.busy"));
    nodes.figureBox = el("div", { class: "figure-box" }, desktop ? nodes.reveal : null, desktop ? nodes.front : null, nodes.canvas, nodes.keys, nodes.alert);   // Show f: before the figure for the keyboard
    if (!desktop) nodes.figureBox.append(nodes.busy);
    if (desktop && window.ResizeObserver) {                          // "Show f" and its width, for the 3D card's title to keep clear of it (style.css, --chip)
      new ResizeObserver(() => nodes.figureBox.style.setProperty("--chip", nodes.reveal.offsetWidth + "px")).observe(nodes.reveal);
    }
    nodes.figureBox.addEventListener("scroll", () => fold(nodes.figureBox, false), { passive: true });
    nodes.metrics = el("div", { class: "metrics" });
    nodes.table = el("div", { class: "lab-table", hidden: true });
    const benchNode = page.layout === "portrait" ? phoneBench(lab, title, body)
                    : page.layout === "compact" ? landscapeBench(lab, title, body) : workbench(lab, title, body);
    document.getElementById("screen").replaceChildren(benchNode, nodes.helpScrim, nodes.help, nodes.popScrim, nodes.popover);   // over the bench
    nodes.bench = benchNode;
    wireFigure(nodes.canvas);
    if (observer) observer.disconnect();                            // the nodes of the bench built before are gone
    if (!desktop) {
      const size = figureSize();                                    // the box before the figure comes: the one known, or the room
      const known = page.meta && page.meta.box && page.asked && page.asked.fit === size.fit && page.asked.width === size.width
                    && !page.asked.aside === !size.aside;
      const box = known ? page.meta.box : [size.width, size.fit];
      nodes.figureBox.style.height = box[1] + "px";
      if (page.layout === "compact") {
        nodes.figureBox.style.width = box[0] + "px";
        nodes.stage.classList.toggle("beside", known ? !!page.meta.beside : true);
      }
      observe(nodes.bench);
    } else {
      observe(nodes.stage);
      observe(nodes.body);
      observe(nodes.blocks);
      if (nodes.band) observe(nodes.band);
      sizeSlot(view.bench);
      if (document.fonts && document.fonts.ready) {                 // measured again in the faces that came (the serif)
        const built = nodes;
        document.fonts.ready.then(() => { if (page.nodes === built && page.view && page.view.bench) sizeSlot(page.view.bench); });
      }
    }
  }

  // The desktop's workbench (gui/lab_views.LabView.build_column): the column (title, the card's slot, the rule; the
  // controls and the step's blocks, which scroll; the foot: the status line, the filled command, "Next bench" once the
  // bench is passed, Restore on its row) beside the stage (the view's band, the figure; no strip: the
  // step's measures are its blocks').
  function workbench(lab, title, body) {
    const nodes = page.nodes;
    nodes.slot = el("div", { class: "card-slot" }, nodes.card);
    nodes.rule = el("div", { class: "rule" });
    const head = el("div", { class: "column-head" }, title, nodes.slot, nodes.rule);
    const foot = el("div", { class: "column-foot" }, ...nodes.footChips, nodes.status, nodes.note);   // the foot's chips over the verdict
    if (nodes.filled) foot.append(nodes.filled);
    foot.append(nodes.next);
    foot.append(el("div", { class: "foot-links" }, nodes.restore));   // Restore, alone on its row
    const column = el("aside", { class: "column" }, head, nodes.popButton, body, foot);   // step 3's button: the rule's place
    nodes.column = column;
    nodes.body = body;
    body.addEventListener("scroll", () => fold(body, false), { passive: true });   // more under its edge: the edge fades
    nodes.stage = el("section", { class: "stage" }, nodes.panels, nodes.band, nodes.figureBox, nodes.table);
    return el("div", { class: "bench desktop" + (page.view.bench.sober ? " sober" : "") }, column, nodes.stage);
  }

  // The pieces the two phone arrangements share (dense, style.css): the card's "i" as an icon; the dock (the
  // column's controls in groups that snap, the only thing that scrolls at rest, its lower edge fading over the group that
  // peeks under it); the card's sheet behind "i" (over the dock and the figure, its head fixed while its card scrolls); the
  // foot (the status line on a line of its own while it says something, never a grey line; then one row: the filled
  // button, "Next bench" in its place once the bench is passed, Restore as an icon); the measures' strip, whose measures
  // snap and whose edges fade where more lies beyond. In portrait the dock has a handle at its top edge that expands it
  // over the figure (expandDock).
  function phoneTools() {
    const nodes = page.nodes;
    nodes.info = el("button", { class: "phone-icon info", type: "button", "aria-expanded": "false", "aria-controls": "card-sheet",
                                onclick: () => openSheet(nodes.sheet.hidden) },
                    el("span", { class: "info-glyph", "aria-hidden": "true" }, "i"));
    setTip(nodes.info, text("web.card.tip"));
    return el("div", { class: "phone-tools" }, nodes.info);
  }

  function dockSlot(title, body, handled) {
    const nodes = page.nodes;
    body.classList.add("dock");
    body.id = "phone-dock";
    body.append(nodes.table);
    body.addEventListener("scroll", () => peekSoon(body), { passive: true });
    nodes.dock = body;
    const close = el("button", { class: "phone-icon sheet-close", type: "button", "aria-label": text("web.card.close"),
                                 onclick: () => openSheet(false) }, icon("close"));
    setTip(close, text("web.card.close"));
    nodes.sheetBody = el("div", { class: "sheet-body" }, nodes.card);
    nodes.sheet = el("div", { class: "sheet", id: "card-sheet", role: "dialog", tabindex: "-1", hidden: true },
                     el("div", { class: "sheet-head" }, title, close), nodes.sheetBody);
    nodes.sheetClose = close;
    nodes.handle = handled ? dockHandle() : null;
    nodes.dockPanel = el("div", { class: "dock-panel" }, nodes.handle, body);
    nodes.dockSlot = el("div", { class: "dock-slot" }, nodes.dockPanel, nodes.sheet);
    return nodes.dockSlot;
  }

  // The dock's handle (portrait): a short grabber bar on a 44 px target at the dock's top edge, a button named from the
  // catalogs, aria-expanded saying whether the dock stands expanded over the figure. A tap (or Enter, Space) toggles it,
  // a swipe up opens it and a swipe down closes it.
  function dockHandle() {
    const handle = el("button", { class: "dock-handle", type: "button", "aria-expanded": "false", "aria-controls": "phone-dock",
                                  "aria-label": text("web.dock.handle") }, el("span", { class: "dock-grabber", "aria-hidden": "true" }));
    setTip(handle, text("web.dock.expand_tip"));
    let from = null, swiped = -Infinity;
    handle.addEventListener("pointerdown", (event) => {
      if (event.button > 0) return;
      from = { y: event.clientY, id: event.pointerId };
      try { handle.setPointerCapture(event.pointerId); } catch (error) { /* a pointer gone already */ }
    });
    const lifted = (event) => {
      if (!from || event.pointerId !== from.id) return;
      const travel = event.clientY - from.y;
      from = null;
      if (Math.abs(travel) >= SWIPE) {                              // a swipe: up opens, down closes; its click does nothing
        swiped = performance.now();
        expandDock(travel < 0);
      }
    };
    handle.addEventListener("pointerup", lifted);
    handle.addEventListener("pointercancel", () => { from = null; });
    handle.addEventListener("click", () => {
      if (performance.now() - swiped < 500) return;
      expandDock(!page.nodes.bench.classList.contains("expanded"));
    });
    return handle;
  }

  // The dock expanded over the figure (its handle, a swipe) or back at rest (the handle, a tap on the figure above it,
  // Escape; a step, a bench or the cover build it anew, at rest): no new figure, the dock's panel only grows upward, as
  // tall as its controls need, at most DOCK_MOST of the bench. The focus stays where it is: on a control of the dock,
  // which is scrolled into the dock at rest, or on the handle.
  function expandDock(open) {
    const nodes = page.nodes;
    if (!nodes.handle || !nodes.bench) return;
    const was = nodes.bench.classList.contains("expanded");
    if (open === was) return;
    if (open) {
      const rest = nodes.dockSlot.clientHeight;
      const need = nodes.handle.offsetHeight + nodes.dock.scrollHeight;
      nodes.dockPanel.style.height = Math.round(Math.max(rest, Math.min(need, DOCK_MOST * nodes.bench.clientHeight))) + "px";
    } else {
      nodes.dockPanel.style.height = "";
    }
    nodes.bench.classList.toggle("expanded", open);
    nodes.handle.setAttribute("aria-expanded", String(open));
    setTip(nodes.handle, text(open ? "web.dock.collapse_tip" : "web.dock.expand_tip"));
    hideTip();
    layer();
    const settled = () => {                                         // at rest again: the group that holds the focus in view
      const active = document.activeElement;
      const group = !open && nodes.dock.contains(active) && active.closest(".dock > *, .dock-view > *");
      if (group) nodes.dock.scrollTop = Math.max(0, group.offsetTop - (parseFloat(getComputedStyle(nodes.dock).scrollPaddingTop) || 0));
      peek(nodes.dock, false);
    };
    clearTimeout(nodes.dockTimer);
    nodes.dockTimer = setTimeout(settled, moving() ? 260 : 0);
  }

  function moving() {
    return !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  // The layer that takes a tap outside the card's sheet or the expanded dock (over the figure, the strip and the switch's
  // row; under the dock, the sheet and the foot): the tap closes them and does nothing else (the press captured, so its
  // click lands on the layer), the layer gone once the press is lifted.
  function benchScrim() {
    const scrim = el("div", { class: "bench-scrim", "aria-hidden": "true", hidden: true });
    scrim.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      scrim.classList.add("pressed");                               // kept until the press is lifted (layer)
      try { scrim.setPointerCapture(event.pointerId); } catch (error) { /* a pointer gone already */ }
      openSheet(false);
      expandDock(false);
    });
    // kept a moment after the press is lifted: a touch's click comes after it, hit where the tap was (on "i" it would open
    // the sheet again, on the figure place a point), and the layer swallows it
    let timer = 0;
    const lift = () => {
      if (!scrim.classList.contains("pressed")) return;
      clearTimeout(timer);
      timer = setTimeout(() => { scrim.classList.remove("pressed"); layer(); }, CLICK_AFTER);
    };
    scrim.addEventListener("pointerup", lift);
    scrim.addEventListener("pointercancel", lift);
    scrim.addEventListener("lostpointercapture", lift);
    scrim.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); });
    return scrim;
  }

  function layer() {                                                // the scrim shown while the sheet or the dock is open
    const nodes = page.nodes;
    if (!nodes.scrim) return;
    const open = (nodes.sheet && !nodes.sheet.hidden) || (nodes.bench && nodes.bench.classList.contains("expanded"));
    if (open) nodes.scrim.hidden = false;
    else if (!nodes.scrim.classList.contains("pressed")) nodes.scrim.hidden = true;
  }

  function phoneFoot(lab) {
    const nodes = page.nodes;
    nodes.footLine = el("div", { class: "foot-line", dataset: { tap: "tip" } }, nodes.status, " ", nodes.note);
    nodes.restore.setAttribute("aria-label", lab.restore.label);   // its icon alone (style.css): the filled button keeps the room
    nodes.footRow = el("div", { class: "foot-row" }, nodes.filled, nodes.next, nodes.restore);   // "Next bench" in the lab's own place
    return el("div", { class: "column-foot" }, nodes.footLine, nodes.footRow);
  }

  function phoneStrip() {
    const nodes = page.nodes;
    nodes.strip = el("div", { class: "strip" }, nodes.metrics);
    nodes.metrics.addEventListener("scroll", () => peekSoon(nodes.metrics), { passive: true });
    return nodes.strip;
  }

  // A phone in portrait: one screen. The switch's row (the panels, "i"), the figure's box, the strip on one
  // line, the dock under its handle, the foot.
  function phoneBench(lab, title, body) {
    const nodes = page.nodes;
    nodes.phoneRow = el("div", { class: "phone-row" }, nodes.panels, phoneTools());
    nodes.panels.addEventListener("scroll", () => peekSoon(nodes.panels), { passive: true });
    nodes.stage = el("section", { class: "stage" }, nodes.figureBox);
    const strip = phoneStrip();
    const slot = dockSlot(title, body, true);
    nodes.foot = phoneFoot(lab);
    nodes.scrim = benchScrim();
    return el("div", { class: "bench portrait dense" + (page.view.bench.sober ? " matte" : "") }, nodes.phoneRow, nodes.stage, strip, nodes.scrim, slot, nodes.foot);
  }

  // A phone in landscape (and any short or narrow window): the desktop's places, nothing that scrolls but the dock. The
  // column at the left (the dock and the foot, no title, the card behind "i"); the panel switch and "i" in the
  // bar (barTools); the stage: the figure fitted to its height, the measures in a column at its side (beside) or in a line
  // under it, as the bridge finds the panels larger.
  function landscapeBench(lab, title, body) {
    const nodes = page.nodes;
    nodes.barTools = el("div", { class: "bar-tools" }, nodes.panels, phoneTools());
    nodes.panels.addEventListener("scroll", () => peekSoon(nodes.panels), { passive: true });
    const slot = dockSlot(title, body, false);
    nodes.foot = phoneFoot(lab);
    nodes.column = el("aside", { class: "column" }, slot, nodes.foot);
    nodes.stage = el("section", { class: "stage" }, nodes.figureBox);
    nodes.stage.append(phoneStrip());
    nodes.scrim = benchScrim();
    return el("div", { class: "bench compact dense" + (page.view.bench.sober ? " matte" : "") }, nodes.scrim, nodes.column, nodes.stage);
  }

  // The card's sheet, opened over the dock and the figure (focus goes into it) or closed (focus back to its "i"): as tall
  // as its card needs, at most SHEET_MOST of the bench (in landscape the column's whole dock), its head (the step's title,
  // the close button) fixed while the card scrolls under it.
  function openSheet(open) {
    const nodes = page.nodes;
    if (!nodes.sheet) return;
    const was = !nodes.sheet.hidden;
    if (open && nodes.handle) expandDock(false);
    nodes.sheet.hidden = !open;
    nodes.info.setAttribute("aria-expanded", String(open));
    if (open) {
      sizeSheet();
      nodes.sheetBody.scrollTop = 0;
      nodes.sheetClose.focus({ preventScroll: true });
    } else if (was && nodes.sheet.contains(document.activeElement) || was && document.activeElement === document.body) {
      nodes.info.focus({ preventScroll: true });
    }
    layer();
  }

  function sizeSheet() {
    const nodes = page.nodes, sheet = nodes.sheet;
    if (!sheet || sheet.hidden || !nodes.bench) return;
    sheet.style.height = "";
    const style = getComputedStyle(sheet);
    const chrome = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + sheet.firstElementChild.offsetHeight;
    const need = chrome + nodes.sheetBody.scrollHeight;
    const most = SHEET_MOST * nodes.bench.clientHeight;
    const slot = nodes.dockSlot.clientHeight;                       // landscape: the column's dock whole
    const height = page.layout === "compact" ? Math.max(slot, Math.min(need, most)) : Math.max(Math.min(need, most), Math.min(slot, need));
    sheet.style.height = Math.round(height) + "px";
  }

  // A scroller with more beyond its edge says so: the class "more" fades that edge (style.css).
  function fold(node, across) {
    if (!node || !node.isConnected) return;
    const more = across ? node.scrollLeft + node.clientWidth < node.scrollWidth - 2
                        : node.scrollTop + node.clientHeight < node.scrollHeight - 2;
    node.classList.toggle("more", more);
  }

  // A phone's scroller of items that snap (the dock's groups, the measures, the panels' tabs) says where more lies
  // beyond an edge: that edge fades over exactly what is not whole there (the item that peeks), at least PEEK_LEAST, and
  // only where more lies beyond it; whole items are never faded. `across`: a row; else a column (the dock).
  function peek(node, across) {
    if (!node || !node.isConnected || !node.clientWidth) return;
    const box = node.getBoundingClientRect();
    const [start, end] = across ? [box.left, box.left + node.clientWidth] : [box.top, box.top + node.clientHeight];
    const at = across ? node.scrollLeft : node.scrollTop;
    const extent = across ? node.scrollWidth - node.clientWidth : node.scrollHeight - node.clientHeight;
    const items = [...node.children].flatMap((child) => (child.classList.contains("dock-view") ? [...child.children] : [child]))
      .filter((item) => item.getClientRects().length).map((item) => {
        const r = item.getBoundingClientRect();
        return across ? [r.left, r.right] : [r.top, r.bottom];
      }).filter(([a, b]) => b - a > 2);
    const whole = items.filter(([a, b]) => a >= start - 0.5 && b <= end + 0.5);
    let before = 0, after = 0;
    if (extent > 2 && at < extent - 2) {
      const last = whole.length ? Math.max(...whole.map(([, b]) => b)) : start;
      after = Math.max(PEEK_LEAST, end - last);
    }
    if (at > 2) {
      const first = whole.length ? Math.min(...whole.map(([a]) => a)) : end;
      before = Math.max(PEEK_LEAST, first - start);
    }
    const size = end - start;
    before = Math.min(before, size / 2);
    after = Math.min(after, size / 2);
    node.style.setProperty("--peek-start", Math.round(before) + "px");
    node.style.setProperty("--peek-end", Math.round(after) + "px");
    node.classList.toggle("peeked", before > 0 || after > 0);
  }

  const peeking = new Map();
  function peekSoon(node) {                                         // once a frame while a scroller moves
    if (peeking.has(node)) return;
    peeking.set(node, requestAnimationFrame(() => {
      peeking.delete(node);
      peek(node, node !== page.nodes.dock && !(node === page.nodes.metrics && page.nodes.stage && page.nodes.stage.classList.contains("beside")));
    }));
  }

  // Every scroller of a phone's bench peeked again (an answer drawn, the screen settled, the foot's line come or gone).
  function peekAll() {
    const nodes = page.nodes;
    if (!nodes.dock) return;
    peek(nodes.dock, false);
    peek(nodes.metrics, !(nodes.stage && nodes.stage.classList.contains("beside")));
    peek(nodes.panels, true);
  }

  // Every command of the column the page updates: the featured ones, the transport's, the chips and those that stand in
  // the row of a typed control (Action.beside).
  function commandsOf(lab) {
    return [...lab.featured, ...lab.transport, ...lab.chips, ...lab.controls.flatMap((control) => control.beside || [])];
  }

  // A chip: a quiet rectangle, its icon before its text when the lab gives it one (Action.mark: never the icon alone).
  function chipButton(action, extra) {
    const label = el("span", { class: "chip-label" });
    const button = el("button", { class: "chip" + (extra ? " " + extra : ""), type: "button", onclick: () => ask("action", { key: action.key }) },
                      action.mark ? icon(action.mark, "mark") : null, label);
    page.nodes.commands[action.key] = { button, kind: "chip", label };
    return button;
  }

  function featuredButton(action) {
    const label = el("span", { class: "featured-name" });
    const detail = el("span", { class: "featured-detail" });
    const title = el("span", { class: "featured-title" }, action.mark ? icon(action.mark, "mark") : null, label);
    const button = el("button", { class: "featured", type: "button", onclick: () => ask("action", { key: action.key }) }, title, detail);
    page.nodes.commands[action.key] = { button, kind: "featured", label, detail };
    return button;
  }

  // The options of a segmented control with their icons (Control.icons), as gui/lab_views.ColumnSegmented places them,
  // in ONE arrangement, each icon beside its name: on one line with the usual padding, else with the tight one (.tight),
  // else on two lines with the usual padding (style.css: flex-wrap fills them in their order, the room left shared alike
  // in each line). Measured on the page as laid out.
  function fitSegments() {
    if (page.nodes.sober) {
      fitSober();
      return;
    }
    for (const parts of Object.values(page.nodes.controls || {})) {
      const row = parts.segments;
      if (!row || !row.classList.contains("marked") || !row.isConnected || !row.offsetParent) continue;
      const shown = parts.buttons.filter((button) => !button.hidden);
      const oneLine = () => { const tops = shown.map((button) => button.offsetTop); return Math.max(...tops) - Math.min(...tops) < 2; };
      row.classList.remove("tight");
      if (oneLine()) continue;
      row.classList.add("tight");
      if (!oneLine()) row.classList.remove("tight");                // two lines, the usual padding
    }
  }

  // The sober look's options, on ONE line whatever their names: the icon over a name in words, beside one that is a symbol (f₁,
  // μ = 10). A column that would scroll is set closer (.close), its options in words with their icons beside them where the
  // line holds them so.
  function fitSober() {
    const bench = page.nodes.bench, rows = Object.values(page.nodes.controls || {}).map((parts) => parts.segments)
      .filter((row) => row && row.classList.contains("marked") && row.isConnected);
    if (!bench) return;
    bench.classList.remove("close");
    for (const row of rows) {
      row.classList.toggle("over", [...row.querySelectorAll(".segment-name")].some((name) => /\p{L}{3}/u.test(name.textContent)));
    }
    const body = page.nodes.body;
    if (body.scrollHeight <= body.clientHeight + 1) return;
    bench.classList.add("close");
    for (const row of rows) {
      if (!row.classList.contains("over") || !row.offsetParent) continue;
      row.classList.remove("over");
      if (row.scrollWidth > row.clientWidth + 1) row.classList.add("over");
    }
    fold(body, false);
  }

  // An option's name, held at its width in semibold (style.css .segment-name: gui/widgets.Segmented.hold_widths).
  function segmentName(name) {
    return el("span", { class: "segment-name", "data-name": name }, name);
  }

  function controlGroup(control) {
    const group = el("div", { class: "control" + (control.alone ? " alone" : "") });
    setTip(group, control.tip);
    const parts = { group, control };
    if (control.kind === "check") {
      parts.input = el("input", { type: "checkbox", onchange: (event) => ask("control", { key: control.key, value: event.target.checked }) });
      group.append(el("label", { class: "check" }, parts.input, control.label));
    } else if (control.kind === "buttons") {
      if (control.label) group.append(labelLine(control, parts));
      parts.segments = el("div", { class: "segmented column-segmented", role: "radiogroup", "aria-label": control.label });
      const icons = control.icons || [];
      if (icons.length && icons.every(Boolean)) parts.segments.classList.add("marked");
      parts.buttons = control.names.map((name, index) => {
        const button = el("button", { class: "segment", type: "button", role: "radio", onclick: () => {
          const now = page.nodes.controls[control.key].last;
          if (now && now.locked[index]) showTipOf(button);
          else ask("control", { key: control.key, value: index });
        } }, icons[index] ? icon(icons[index], "mark") : null,
             el("span", { class: "segment-text" }, segmentName(name), el("span", { class: "segment-lock" })));
        parts.segments.append(button);
        return button;
      });
      group.append(parts.segments);
    } else if (control.kind === "typed") {
      const label = el("div", { class: "control-label" }, control.label);
      const sober = !!page.nodes.sober;                             // the commands of its row on its label's line, its picks in its track
      if (sober && !control.inline) {
        const beside = (control.beside || []).map((action) => chipButton(action, "slim"));
        group.append(el("div", { class: "label-line" }, label, el("div", { class: "foot-spring" }), ...beside));
      } else if (!control.inline) group.append(label);              // inline (Control.inline): on its field's line
      const places = control.decimals || 0;                         // a field of decimals (Control.decimals): "7.52"
      parts.input = el("input", { class: "number" + (places ? " decimal" : ""), type: "text", inputmode: places ? "decimal" : "numeric",
                                  pattern: places ? "[0-9]*[.]?[0-9]*" : "[0-9]*", autocomplete: "off",
                                  "aria-label": control.label, placeholder: control.placeholder });
      setTip(parts.input, control.field_tip);
      const commit = () => commitTyped(control.key, parts.input);
      parts.input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") { event.preventDefault(); commit(); }
        else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          const now = page.nodes.controls[control.key].last;
          const base = typedNumber(parts.input.value, places);
          const start = base !== null ? base : (now.value ?? now.least);
          const unit = places ? 10 ** -places : 1;                  // one unit of its last place (NumberField.keyPressEvent)
          const stepped = roundTo(start + (event.key === "ArrowUp" ? unit : -unit), places);
          parts.input.value = fieldText(Math.min(Math.max(stepped, now.least), now.most), places);
          commit();
        } else if (event.key === "Escape") {
          parts.input.value = fieldText(page.nodes.controls[control.key].last.value, places);
          parts.input.blur();
        }
      });
      parts.input.addEventListener("blur", commit);
      parts.input.addEventListener("input", () => {                 // a number in range counts once the typing pauses
        clearTimeout(parts.typing);
        parts.typing = setTimeout(() => flushOne(control.key), TYPING_MS);
      });
      const line = el("div", { class: "typed-line" + (control.inline ? " inline" : "") },
                      ...(control.inline ? [label, el("div", { class: "foot-spring" })] : []),
                      ...(sober ? [el("label", { class: "field" }, el("span", { class: "symbol" }, control.symbol), parts.input)]
                                : [el("span", { class: "symbol" }, control.symbol), parts.input]));
      if (!sober) for (const action of control.beside || []) line.append(chipButton(action, "beside"));   // Action.beside: at the field's right
      group.append(line);
      if (control.shortcuts) {
        parts.picks = el("div", { class: "segmented picks" });
        parts.pickButtons = control.shortcuts.map((pick, index) => {
          const button = el("button", { class: "segment", type: "button", onclick: () => ask("pick", { key: control.key, index }) }, pick.text);
          parts.picks.append(button);
          return button;
        });
        if (!sober && control.beside && control.beside.length) group.append(el("div", { class: "picks-line" }, parts.picks));   // the line under
        else line.append(parts.picks);
      }
    } else {
      // a held slider of the view (a phone's dock: the desktop's are the band's) says its name once, in its text ("x₃ =
      // 0.506"): no label over it (its input keeps the name for assistive technology)
      if (!WIRE.band(control)) group.append(labelLine(control, parts));
      sliderParts(control, parts);
      group.append(el("div", { class: "slider-line" }, ...(page.nodes.sober ? [parts.input, parts.value] : [parts.value, parts.input])));
    }
    page.nodes.controls[control.key] = parts;                       // no line under a control (the owner's: no grey line)
    return group;
  }

  // A control's name over its widget, with the slim copies of the commands placed on its line at its right (gui/lab_views
  // line_commands: step 2's Best basis, D or theta on the line of the control shown last among their places).
  function labelLine(control, parts) {
    const label = el("div", { class: "control-label" }, control.label);
    const copies = WIRE.onLine(control);
    const helped = page.layout === "desktop" && !!page.nodes.helpButton && control.key === page.nodes.helpRow;
    if (helped) {                                                   // "How it works" at the line's end, in no more height
      return el("div", { class: "label-line helped" + (copies.length ? " copied" : "") }, label, el("div", { class: "foot-spring" }),
                ...lineCopies(copies, parts).map((copy) => copy.button), page.nodes.helpButton);
    }
    if (!copies.length) return label;
    return el("div", { class: "label-line" }, label, el("div", { class: "foot-spring" }), ...lineCopies(copies, parts).map((copy) => copy.button));
  }

  function lineCopies(copies, parts) {
    parts.copies = copies.map((action) => {
      const name = el("span", { class: "chip-label" });
      const button = el("button", { class: "chip slim", type: "button", onclick: () => ask("action", { key: action.key }) },
                        action.mark ? icon(action.mark, "mark") : null, name);
      return { key: action.key, button, label: name };
    });
    return parts.copies;
  }

  // A slider and the text beside it. A slider read at every step it is dragged through sends each (the latest wins); one
  // read on release (a bench of more than two inputs: a slice takes seconds, gui/lab_views.slider's tracking off) sends
  // its value once it is let go, its text following the drag meanwhile (the control's texts).
  function sliderParts(control, parts) {
    parts.value = el("span", { class: "slider-value" });
    parts.input = el("input", { class: "slider", type: "range", min: "0", step: "1", "aria-label": control.label });
    setTip(parts.input, control.shortcuts ? control.fine_tip : "");
    const send = (transient) => ask("control", { key: control.key, value: Number(parts.input.value) },
                                    transient ? { transient: true, group: "slider:" + control.key } : undefined);
    parts.input.addEventListener("input", () => {
      sliderFill(parts.input);
      const now = parts.last || control;
      const texts = WIRE.texts(now);
      if (WIRE.tracking(now)) send(true);
      else if (texts && texts[Number(parts.input.value)] !== undefined) parts.value.textContent = sliderText(texts[Number(parts.input.value)]);
    });
    parts.input.addEventListener("pointerdown", () => { parts.dragging = true; });
    const release = () => { parts.dragging = false; };
    parts.input.addEventListener("pointerup", release);
    parts.input.addEventListener("pointercancel", release);
    parts.input.addEventListener("change", () => {
      release();
      const now = parts.last || control;
      if (!WIRE.tracking(now) && Number(parts.input.value) !== now.index) send(false);
    });
  }

  // A slider's text: in the sober look's column the value alone ("θ = 7.4" under "Correlation θ" is 7.4), its label names it.
  function sliderText(said) {
    return page.nodes.sober ? said.replace(/^\S+ = /, "") : said;
  }

  // The view's band of a bench of more than two inputs, over the figure (gui/lab_views.ViewBand): ONE line of 32 px, its
  // axes (a direction mark before the options of the horizontal axis, then of the vertical one, each option its input's
  // icon beside its name) and its sliders (each after its text, "x3 = 5.68 m", BAND_SLIDER wide), the chip that puts the
  // slice back at its right end: named while the line holds it (the room of its widest name kept, shown or not), else its
  // icon alone; two lines only where even that does not fit (fitBand). Its controls are the view's, never the study's.
  function viewBand(lab) {
    const controls = lab.controls.filter(WIRE.band);
    if (!controls.length) return null;
    const nodes = page.nodes;
    const axes = el("div", { class: "band-line band-axes" });
    const sliders = el("div", { class: "band-line band-sliders" });
    for (const control of controls) {
      const group = el("div", { class: "band-control" });
      setTip(group, control.tip);
      const parts = { group, control };
      if (control.kind === "buttons") {
        group.append(icon(BAND_MARKS[control.key] || "axis_across", "mark band-mark"));
        parts.segments = el("div", { class: "segmented band-segmented", role: "radiogroup", "aria-label": control.label });
        const icons = control.icons || [];
        parts.buttons = control.names.map((name, index) => {
          const button = el("button", { class: "segment", type: "button", role: "radio", onclick: () => {
            const now = page.nodes.controls[control.key].last;
            if (now && now.locked[index]) showTipOf(button);
            else ask("control", { key: control.key, value: index });
          } }, icons[index] ? icon(icons[index], "mark") : null,
               el("span", { class: "segment-text" }, segmentName(name), el("span", { class: "segment-lock" })));
          parts.segments.append(button);
          return button;
        });
        group.append(parts.segments);
        axes.append(group);
      } else if (control.kind === "slider") {
        sliderParts(control, parts);
        parts.value.classList.add("band-value");
        group.append(parts.value, parts.input);
        sliders.append(group);
      } else {
        continue;                                                   // a band has axes and sliders only
      }
      nodes.controls[control.key] = parts;
    }
    for (const action of lab.chips.filter(WIRE.band)) {             // the chip, named, and its icon alone for a short line
      const name = el("span", { class: "chip-label" });
      const chip = el("button", { class: "chip band-chip", type: "button", onclick: () => ask("action", { key: action.key }) },
                      icon(action.mark || BAND_CHIP, "mark"), name);
      const short = el("button", { class: "transport-button band-short", type: "button", hidden: true,
                                   onclick: () => ask("action", { key: action.key }) }, icon(BAND_CHIP));
      nodes.commands[action.key] = { button: chip, kind: "band", label: name, short };
      sliders.append(chip, short);
    }
    return el("div", { class: "view-band", role: "group", "aria-label": text("web.band") }, axes, sliders);
  }

  // The band on one line with the chip named, or with its icon alone, or on two lines (the axes over the sliders), as its
  // width asks (gui/lab_views.ViewBand.fit); the chip keeps the room of its widest name, shown or not (reserve).
  function fitBand() {
    const band = page.nodes.band;
    if (!band || !band.isConnected || !band.offsetParent) return;
    const found = Object.values(page.nodes.commands).find((command) => command.kind === "band");
    const offered = !!(found && found.offered);
    const oneLine = () => {
      const items = [...band.querySelectorAll(".band-control, .band-chip, .band-short")].filter((node) => !node.hidden);
      const tops = items.map((node) => node.offsetTop + node.offsetHeight / 2);
      return !tops.length || Math.max(...tops) - Math.min(...tops) < 6;
    };
    const sliders = band.querySelector(".band-sliders");
    const holds = () => sliders.scrollWidth <= band.clientWidth - parseFloat(getComputedStyle(band).paddingLeft) + 1;
    for (const way of ["named", "short", "wrapped", "wrapped short"]) {
      band.classList.toggle("two", way.startsWith("wrapped"));
      const short = way.endsWith("short");
      if (found) {
        found.button.hidden = short;
        found.button.classList.toggle("reserve", !offered);        // its room kept while the slice is its own: not shown
        found.short.hidden = !offered || !short;
      }
      if (way === "named" || way === "short" ? oneLine() : way === "wrapped short" || holds()) break;   // two lines: the
    }                                                                                                    // chip named if it fits
  }

  // The part of a slider's track travelled (style.css's --fill: WebKit draws it from there; Mozilla has its own progress).
  function sliderFill(input) {
    const top = Number(input.max) || 0;
    input.style.setProperty("--fill", top > 0 ? (100 * Number(input.value) / top).toFixed(2) + "%" : "0%");
  }

  // A typed field of `places` decimals (gui/widgets.NumberField, typed_number, shown_number): the value held may have more
  // places than it shows; a number typed counts only where it differs from it at those places. Whole fields as before.
  function roundTo(value, places) {
    return places ? Math.round(value * 10 ** places) / 10 ** places : value;
  }

  function fieldText(value, places) {
    return value === null || value === undefined ? "" : places ? Number(value).toFixed(places) : String(value);
  }

  function typedNumber(typed, places) {                             // the number typed, or null (a decimal point only)
    typed = typed.trim();
    if (!places) return /^\d+$/.test(typed) ? parseInt(typed, 10) : null;
    return /^(\d+\.?\d*|\.\d+)$/.test(typed) ? roundTo(parseFloat(typed), places) : null;
  }

  function sameNumber(number, value, places) {
    return places ? value !== null && value !== undefined && fieldText(number, places) === fieldText(value, places) : number === value;
  }

  function pendingNumber(key) {
    const parts = page.nodes.controls[key];
    const now = parts && parts.last;
    if (!now || !parts.input) return null;
    const number = typedNumber(parts.input.value, now.decimals || 0);
    if (number === null) return null;
    return number >= now.least && number <= now.most && !sameNumber(number, now.value, now.decimals || 0) ? number : null;
  }

  function flushOne(key) {
    const parts = page.nodes.controls[key];
    if (parts) clearTimeout(parts.typing);
    const number = pendingNumber(key);
    if (number === null) return false;
    parts.last = Object.assign({}, parts.last, { value: number });
    ask("control", { key, value: number });
    return true;
  }

  function flushTyped() {
    let any = false;
    for (const [key, parts] of Object.entries(page.nodes.controls || {})) {
      if (parts.control.kind === "typed") any = flushOne(key) || any;
    }
    return any;
  }

  function commitTyped(key, input) {
    clearTimeout(page.nodes.controls[key] && page.nodes.controls[key].typing);
    const parts = page.nodes.controls[key];
    const now = parts && parts.last;
    if (!now) return;
    const typed = input.value.trim();
    const places = now.decimals || 0;
    if (typed === "") {
      if (now.empty) { if (now.value !== null) ask("control", { key, value: null }); }
      else input.value = fieldText(now.value, places);
      return;
    }
    const number = typedNumber(typed, places);
    if (number === null) {
      input.value = fieldText(now.value, places);                   // any other text gives the last value back
      return;
    }
    const clamped = Math.min(Math.max(number, now.least), now.most);
    input.value = fieldText(clamped, places);
    if (!sameNumber(clamped, now.value, places)) ask("control", { key, value: clamped });
  }

  function updateBench(view) {
    const lab = view.bench.lab;
    const nodes = page.nodes;
    fillCard(nodes.cardHeading, nodes.cardRows, lab.card);
    nodes.card.hidden = !(lab.card.heading || lab.card.rows.length);
    updatePopover(lab);
    updateHelp(lab);
    for (const control of lab.controls) updateControl(control, lab);
    for (const action of commandsOf(lab)) updateCommand(action);
    if (nodes.stageName) {
      nodes.stageName.textContent = lab.stage;
      setTip(nodes.stageName, lab.stage);
    }
    // the status line: the verdict ("✓ Bench complete", "✗ Bench not complete") or a result discarded; what the study
    // lacks (Lab.hint) is its tooltip; on a bench that says it in words (lab.note), the line under it
    nodes.status.textContent = lab.status;
    nodes.status.classList.toggle("ok", lab.status_kind === "ok");
    nodes.status.hidden = !lab.status;
    nodes.note.textContent = lab.note;
    nodes.note.hidden = !lab.note;
    nodes.bench.classList.toggle("noted", !!lab.note);
    nodes.bench.classList.toggle("worded", lab.worded);             // a low window makes room for the words (style.css)
    setTip(nodes.status, WIRE.statusTip(lab));
    const next = WIRE.next(lab);
    if (nodes.filled && lab.filled) {
      const filled = lab.filled;
      nodes.filled.textContent = filled.label;
      nodes.filled.setAttribute("aria-disabled", filled.enabled ? "false" : "true");
      nodes.filled.classList.toggle("disabled", !filled.enabled);
      nodes.filled.hidden = !!next;                                 // "Next bench" in its place: one filled command
      setTip(nodes.filled, filled.tip);                             // why it cannot be pressed, when it cannot (Lab.missing)
    }
    nodes.next.hidden = !next;
    if (next) {
      nodes.next.textContent = next.label;
      setTip(nodes.next, next.tip);
    }
    nodes.metrics.replaceChildren(...lab.metrics.map(metric));
    if (lab.alert) {
      nodes.alert.textContent = lab.alert.text;
      nodes.alert.className = "alert" + (lab.alert.warning ? " warning" : "");
      nodes.alert.hidden = false;
    } else {
      nodes.alert.hidden = true;
    }
    nodes.canvas.setAttribute("aria-label", lab.lead || lab.title);  // its name; the figure has no tooltip
    nodes.keys.textContent = lab.keys || "";
    if (lab.keys) nodes.canvas.setAttribute("aria-describedby", "figure-keys");
    else nodes.canvas.removeAttribute("aria-describedby");
    for (const name of ["aria-label", "aria-describedby"]) {         // and the same of the plane the page draws itself
      Figures.plane.toggleAttribute(name, nodes.canvas.hasAttribute(name));
      if (nodes.canvas.hasAttribute(name)) Figures.plane.setAttribute(name, nodes.canvas.getAttribute(name));
    }
    nodes.canvas.style.cursor = WIRE.cursor(lab);
    updateReveal(lab);
    if (lab.table) {
      nodes.table.hidden = false;
      nodes.table.replaceChildren(tableNode(lab.table));
    } else {
      nodes.table.hidden = true;
    }
    if (nodes.transport) {                                          // a row with no icon offered and no name to say
      const shown = lab.transport.some((action) => action.visible) || !!lab.stage;     // leaves: what stands under it
      nodes.transport.hidden = !shown;                              // (the table) takes its room
    }
    if (nodes.blocks) updateBlocks(WIRE.blocks(lab));
    placeBlockHelp();                                               // over its block, once the block is laid out
    if (nodes.footLine) {                                           // a phone: the card behind its "i", the foot's line when it says
      nodes.info.hidden = nodes.card.hidden;                        // something, an empty transport row folded away
      nodes.info.setAttribute("aria-label", lab.card.heading || lab.title);
      nodes.sheet.setAttribute("aria-label", lab.card.heading || lab.title);
      if (nodes.card.hidden) openSheet(false);
      setTip(nodes.footLine, [lab.status, lab.note, WIRE.statusTip(lab)].filter(Boolean).join("\n"));
      nodes.bench.classList.toggle("said", !!lab.status);        // its own line in the foot: the dock gives the room
    }
    fitSegments();
    fitBand();
    if (nodes.footLine) {
      sizeSheet();
      peekAll();
    }
    if (nodes.body) fold(nodes.body, false);                       // the desktop's column: more under its edge, a fade
  }

  // The card of what the step works on (gui/lab_views.LabView.show_received): its heading, with what the response is
  // quietly at its right end (a row of the kind "aside"); then either the problem in its standard form (rows of the
  // kinds "goal" and "bound": its words in a muted column as wide as the widest, what they govern in the serif, the goal
  // larger and semibold, each variable in italics) or one row a label and its value, the value in its kind's ink. A row
  // of four has a tooltip of its own, its fourth.
  function fillCard(heading, rowsNode, card) {
    const rows = card.rows.filter((row) => row[2] !== "aside");
    const aside = card.rows.filter((row) => row[2] === "aside").map((row) => row[1]).join(" · ");
    heading.replaceChildren(el("span", { class: "card-heading-name" }, card.heading));
    if (aside) heading.append(el("span", { class: "card-aside", html: aside }));
    const posed = rows.some((row) => row[2] === "goal" || row[2] === "bound");
    rowsNode.classList.toggle("problem", posed);
    if (posed && page.nodes.sober) {                                // the goal, then what bounds it: the bounds of one word side by side
      const groups = [];
      for (const [label, value, kind, tip] of rows) {
        const one = el("span", { class: "problem-value " + (kind === "goal" ? "goal" : "bound"), html: mathematics(value) });
        if (tip) setTip(one, tip);
        if (label || !groups.length) groups.push([label, one]);
        else groups[groups.length - 1].push(one);
      }
      rowsNode.classList.toggle("many", groups.length > 3 || rows.length > 4);
      rowsNode.classList.toggle("units", rows.some((row) => /\] \S/.test(row[1])));      // bounds with their units are wider
      rowsNode.replaceChildren(...groups.flatMap(([label, ...values]) => [el("span", { class: "problem-word", html: label }), el("div", { class: "problem-group" }, ...values)]));
      return;
    }
    rowsNode.replaceChildren(...rows.map(([label, value, kind, tip]) => {
      const row = posed
        ? el("div", { class: "problem-row" }, el("span", { class: "problem-word", html: label }),
             el("span", { class: "problem-value " + (kind === "goal" ? "goal" : "bound"), html: mathematics(value) }))
        : el("div", { class: "card-row" }, el("span", { class: "card-label", html: label }), el("span", { class: "card-value kind-" + kind, html: value }));
      if (tip) setTip(row, tip);
      return row;
    }));
  }

  // A bound or a goal of the problem as a paper sets it (gui/lab_views.mathematics): each variable, a letter standing
  // alone (x, y, f, m, δ, σ, A), in italics, up to the last "]" (what follows it, a unit, stays upright). Only the text
  // between tags is touched.
  function mathematics(value) {
    const cut = value.lastIndexOf("]") + 1;
    const head = cut ? value.slice(0, cut) : value, tail = cut ? value.slice(cut) : "";
    const lone = (part) => part.replace(/[A-Za-zͰ-Ͽ]+/g, (word) => (word.length === 1 ? "<i>" + word + "</i>" : word));
    return head.split(/(<[^>]*>|&[#\w]+;)/).map((part, index) => (index % 2 ? part : lone(part))).join("") + tail;
  }

  // The card's slot, the bench's (gui/lab_views.CardSlot.room): the taller of the bench's problem as laid out (heading and
  // aside included) and of a card of the most rows a later step's received card holds, measured in the page's faces at
  // the column's width, so the same in the bench's three steps (a card of fewer rows top-aligned in it).
  function sizeSlot(bench) {
    const nodes = page.nodes, slot = WIRE.slot(bench);
    if (!nodes.slot || !slot || !nodes.slot.isConnected) return;
    const probe = (card) => {
      const heading = el("div", { class: "card-heading" }), rows = el("div", { class: "card-rows" });
      const node = el("div", { class: "card probe", "aria-hidden": "true" }, heading, rows);
      nodes.slot.append(node);
      fillCard(heading, rows, card);
      const tall = node.getBoundingClientRect().height;
      node.remove();
      return tall;
    };
    const posed = slot.problem && slot.problem.length ? probe({ heading: text("lab.lhs.problem"), rows: slot.problem }) : 0;
    const plain = probe({ heading: "x", rows: Array.from({ length: slot.rows || 0 }, () => ["x", "0", "plain"]) });
    nodes.slot.style.height = Math.ceil(Math.max(posed, plain)) + "px";
  }

  function updateControl(control, lab) {
    const parts = page.nodes.controls[control.key];
    if (!parts) return;
    parts.last = control;
    parts.group.hidden = !control.visible;
    if (control.kind === "check") {
      parts.input.checked = control.checked;
    } else if (control.kind === "buttons") {
      parts.buttons.forEach((button, index) => {
        const checked = index === control.index;
        const locked = control.locked[index];
        button.classList.toggle("checked", checked);
        button.setAttribute("aria-checked", String(checked));
        button.classList.toggle("locked", !!locked);
        button.setAttribute("aria-disabled", locked ? "true" : "false");   // a locked option stays reachable: its tooltip says why
        button.querySelector(".segment-lock").replaceChildren(locked ? icon("padlock", "small") : "");
        setTip(button, locked || "");
      });
      rove(parts.segments);                                         // one Tab stop: the chosen option
    } else if (control.kind === "typed") {
      if (document.activeElement !== parts.input) parts.input.value = fieldText(control.value, control.decimals || 0);
      (parts.pickButtons || []).forEach((button, index) => {        // a quick pick says whether it is the N chosen
        button.classList.toggle("checked", control.shortcuts[index].checked);
        button.setAttribute("aria-pressed", String(!!control.shortcuts[index].checked));
      });
    } else {
      parts.value.textContent = sliderText(control.text);
      const texts = WIRE.texts(control);                            // a band's slider: as wide as its widest text, so that
      if (texts && parts.value.classList.contains("band-value")) {  // nothing moves as it is dragged
        const key = language + "|" + texts.length + "|" + texts[0] + "|" + texts[texts.length - 1];
        if (parts.reserved !== key && parts.value.isConnected) {
          parts.reserved = key;
          reserveName(parts.value, texts);
        }
      }
      parts.input.max = String(Math.max(control.top, 0));
      parts.input.disabled = control.top <= 0;
      if (!parts.dragging) parts.input.value = String(control.index);
      sliderFill(parts.input);
    }
    for (const copy of parts.copies || []) {                        // the slim copies on its label's line
      const action = WIRE.onLine(control).find((each) => each.key === copy.key) || {};
      const chip = lab && lab.chips.find((each) => each.key === copy.key);
      const here = chip && WIRE.placed(chip) ? WIRE.placed(chip) === control.key : action.visible !== false;
      copy.button.hidden = !(here && (action.visible !== false));
      copy.button.disabled = action.enabled === false;
      copy.label.textContent = action.label || (chip && chip.label) || "";
      setTip(copy.button, action.tip || (chip && chip.tip) || "");
    }
  }

  function updateCommand(action) {
    const found = page.nodes.commands[action.key];
    if (!found) return;
    const button = found.button;
    if (found.kind === "band") {                                    // the band's chip (fitBand shows it, named or as its icon)
      found.offered = !!action.visible;
      button.disabled = found.short.disabled = !action.enabled;
      found.label.textContent = action.label;
      reserveName(found.label, null);
      setTip(button, action.tip);
      found.short.setAttribute("aria-label", action.label);
      setTip(found.short, action.label);
      return;
    }
    const kept = found.kind === "icon" && !page.nodes.sober;      // a transport's icon keeps its room; a chip placed: its copy
    button.hidden = (!action.visible || (found.kind === "chip" && !!WIRE.placed(action))) && !kept;
    button.style.visibility = !action.visible && kept ? "hidden" : "";
    button.disabled = !action.enabled;
    if (found.kind === "featured") {
      found.label.textContent = action.label;
      found.detail.textContent = action.detail.replace(/ = /g, "\u00a0=\u00a0");   // a value never parts from its name
      setTip(button, action.tip);
    } else if (found.kind === "icon") {
      button.replaceChildren(icon(action.icon));
      button.setAttribute("aria-label", action.label);
      setTip(button, action.label);
    } else {
      found.label.textContent = action.label;
      setTip(button, action.tip);
    }
  }

  // The room of a text's widest among those it may take (a band slider's texts; with none given, the band's chip: every
  // "lab.view.slice.*" of the catalogs, section.places' names), kept as its label's least width so that the band breaks the same way in a
  // bench's three steps and as the slice is pinned and released.
  const measure = document.createElement("canvas").getContext("2d");
  function reserveName(label, places) {
    const names = places || Object.keys(catalogs[language] || {}).filter((key) => /^lab\.view\.slice\.[a-z]+$/.test(key)).map((key) => text(key));
    if (!label.isConnected || !names.length) return;
    measure.font = getComputedStyle(label).font;
    const widest = Math.max(...names.map((name) => measure.measureText(name).width));
    label.style.minWidth = Math.ceil(widest) + "px";
  }

  function metric(item) {
    const title = el("div", { class: "metric-title" });
    if (item.color) title.append(el("span", { class: "metric-dot", style: "color:" + item.color }, "●"));
    title.append(el("span", { html: item.title }));
    const line = el("div", { class: "metric-line" }, el("span", { class: "metric-value kind-" + item.kind, html: item.value }));
    if (item.detail) line.append(el("span", { class: "metric-detail kind-" + item.detail_kind, html: item.detail }));
    const node = el("div", { class: "metric" + (item.strong ? " strong" : ""), tabindex: "0", dataset: { tap: "tip" } }, title, line);
    setTip(node, item.tip);
    return node;
  }

  // ---------------------------------------------------------------- "Show f" (gui/lab_views.show_reveal, place_reveal)
  function updateReveal(lab) {
    const nodes = page.nodes, reveal = WIRE.reveal(lab);
    if (!nodes.reveal) return;
    if (reveal) {
      nodes.revealLabel.textContent = reveal.label;
      nodes.reveal.setAttribute("aria-pressed", String(!!reveal.checked));
      setTip(nodes.reveal, reveal.tip);
    }
    placeReveal(lab);
    updateFront(lab);
  }

  // "Pareto front" (gui/lab_views.place_front): as "Show f", at the right end and the top of its own box (Plan.toggle)
  function updateFront(lab) {
    const nodes = page.nodes, front = WIRE.front(lab);
    if (!nodes.front) return;
    if (front) {
      nodes.frontLabel.textContent = front.label;
      nodes.front.setAttribute("aria-pressed", String(!!front.checked));
      setTip(nodes.front, front.tip);
    }
    placeFront(lab);
  }

  function placeFront(lab) {
    const nodes = page.nodes, front = WIRE.front(lab);
    if (!nodes.front) return;
    const box = page.layout === "desktop" && front && front.offered && !WIRE.drawing(page.meta) && front.box;   // the page's own figure shows both
    nodes.front.hidden = !box || !page.meta || !page.meta.width;
    if (nodes.front.hidden) return;
    const [x, top, wide, tall] = box;
    nodes.front.style.height = tall + "px";
    nodes.front.style.maxWidth = "";
    nodes.front.style.left = Math.max(0, Math.round(x + wide - nodes.front.getBoundingClientRect().width)) + "px";
    nodes.front.style.top = Math.max(0, Math.round(top - (page.meta.top || 0))) + "px";
    if (window.ResizeObserver && !nodes.frontWatched) {
      nodes.frontWatched = new ResizeObserver(() => { if (page.view && page.view.bench) placeFront(page.view.bench.lab); });
      nodes.frontWatched.observe(nodes.front);
    }
  }

  // At the right end and the top of the box the figure's plan keeps for it (CSS pixels from the figure's top left), as
  // tall as that box; hidden where it is not offered or the plan keeps no box (never over a head or a legend).
  function placeReveal(lab) {
    const nodes = page.nodes, reveal = WIRE.reveal(lab);
    if (!nodes.reveal) return;
    if (page.layout !== "desktop") {                                // a phone: a chip of the dock, while it is offered
      nodes.reveal.hidden = !(reveal && reveal.offered);
      return;
    }
    if (nodes.figureBox.classList.contains("drawing")) {            // the page draws the figure: the style sheet places it
      nodes.reveal.hidden = !(reveal && reveal.offered);
      nodes.reveal.style.left = nodes.reveal.style.top = nodes.reveal.style.height = "";
      return;
    }
    const box = reveal && reveal.offered && reveal.box;
    nodes.reveal.hidden = !box || !page.meta || !page.meta.width;
    if (nodes.reveal.hidden) return;
    const [x, top, wide, tall] = box;
    nodes.reveal.style.height = tall + "px";
    // its whole text, always (the owner's 2026-12-02: "Vlostrar a frente verdadeira", the start of the label cut): the
    // chip takes the width its icon and text need (style.css: no shrink, no clip), right-aligned in its box, and is
    // placed again whenever that width changes (a face that comes late, a language) by its ResizeObserver
    nodes.reveal.style.maxWidth = "";
    nodes.reveal.style.left = Math.max(0, Math.round(x + wide - nodes.reveal.getBoundingClientRect().width)) + "px";
    nodes.reveal.style.top = Math.max(0, Math.round(top - (page.meta.top || 0))) + "px";
    if (window.ResizeObserver && !nodes.revealWatched) {
      nodes.revealWatched = new ResizeObserver(() => { if (page.view && page.view.bench) placeReveal(page.view.bench.lab); });
      nodes.revealWatched.observe(nodes.reveal);
    }
  }

  // ---------------------------------------------------------------- a step's small window (gui/popover.py)
  // Its button (PopoverButton) stands under the received card in the place of the rule, in step 3 (the owner's
  // 2026-11-28; on a phone, whose card is behind "i", among the dock's chips, as "Show f"): as wide as the card, as tall
  // as step 1's sampling options (segmentHeight), UNDER_CARD under the card; the rule is not drawn in step 3 and the
  // controls stand under the button by the column's spacing between groups (placeButton), never higher than in steps 1, 2; the
  // title, the slot and the foot do not move. A quiet command, its icon before its name, its tooltip the window's or,
  // disabled, why it cannot open (aria-disabled: still reached, and it says why). Pressed, the window (PopoverCard) opens: a card one tone lighter than the cards (--hover:
  // panels.POPOVER_TONE), the lab's figure drawn by the bridge once asked (op "popover"; a ring turns until it comes),
  // at the button's right over the figure on the desktop, its top at the button's (clear of the
  // column; under the card where it has no room at the right), centred on a phone and never wider than the screen (its
  // figure scaled down to fit). A press outside lands on a clear layer over the page and is taken (it does nothing
  // else, even released outside the browser); Escape, the button and the focus leaving it close it too, and a step, a
  // language or the cover builds the bench again without it (the focus then on the new button, or the step's pill).
  // The focus goes to the window as it opens, back to the button as it closes.
  function buildPopover() {
    const nodes = page.nodes;
    page.popover = null;
    nodes.popMark = null;
    nodes.popLabel = el("span", { class: "chip-label" });
    nodes.popButton = el("button", { class: "card-command", type: "button", hidden: true, "aria-haspopup": "dialog", "aria-expanded": "false",
                                     "aria-controls": "lab-popover", onclick: togglePopover }, nodes.popLabel);
    const keyed = () => nodes.popButton.classList.remove("pointed");  // the keyboard's again: its ring where it lands
    nodes.popButton.addEventListener("keydown", keyed);
    nodes.popButton.addEventListener("blur", keyed);
    nodes.popCanvas = el("canvas", { class: "popover-figure", "aria-hidden": "true", hidden: true });
    nodes.popWait = el("span", { class: "popover-wait", "aria-hidden": "true" });
    nodes.popPlot = el("div", { class: "popover-plot" }, nodes.popCanvas, nodes.popWait);
    nodes.popSaid = el("p", { class: "visually-hidden", id: "lab-popover-said" });   // what it shows, as names and numbers
    nodes.popover = el("div", { class: "popover", id: "lab-popover", role: "dialog", tabindex: "-1", "aria-describedby": "lab-popover-said",
                                hidden: true }, nodes.popPlot, nodes.popSaid);
    // the focus leaving it (Tab or Shift+Tab out of it, another window): closed, as the desktop's popup
    nodes.popover.addEventListener("focusout", (event) => {
      const to = event.relatedTarget;
      if (page.popover && !(to && (nodes.popover.contains(to) || to === nodes.popButton))) closePopover(false);
    });
    // the layer that takes a press outside the window: closed on the press, the layer gone once the press is lifted,
    // wherever it is lifted (the press captured: a release outside the browser still reaches it)
    nodes.popScrim = el("div", { class: "popover-scrim", "aria-hidden": "true", hidden: true });
    let held = false;                                               // lifted only by the press it took (not one that passed)
    const lift = () => { if (held) { held = false; nodes.popScrim.hidden = true; } };
    nodes.popScrim.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      held = true;
      try { nodes.popScrim.setPointerCapture(event.pointerId); } catch (error) { /* a pointer gone already */ }
      // a press on a button "How it works" of the column (the method's, the block's) goes through: one press
      const passes = ["method", "block"].find((place) => pressedOn(page.nodes.helpButtons && page.nodes.helpButtons[place], event));
      closePopover(!passes, true, true);
      if (passes) openHelpAt(passes, { detail: 1 });
    });
    nodes.popScrim.addEventListener("pointerup", lift);
    nodes.popScrim.addEventListener("pointercancel", lift);
    nodes.popScrim.addEventListener("lostpointercapture", lift);
    nodes.popScrim.addEventListener("wheel", () => closePopover(false), { passive: true });   // the wheel outside: closed
  }

  function updatePopover(lab) {
    const nodes = page.nodes, button = nodes.popButton, popover = WIRE.popover(lab);
    if (!button) return;
    const shown = !!popover && !nodes.card.hidden;
    button.hidden = !shown;
    if (nodes.rule) nodes.rule.hidden = shown && !nodes.sober;      // the button in the rule's place, in step 3 (sober: under it)
    placeButton();
    if (!shown) {
      closePopover(false);
      return;
    }
    if (nodes.popMark !== popover.mark) {                           // its icon before its name, never alone
      const old = button.querySelector(".icon");
      if (old) old.remove();
      if (popover.mark) button.prepend(icon(popover.mark, "mark"));
      nodes.popMark = popover.mark;
    }
    nodes.popLabel.textContent = popover.label;
    button.classList.toggle("disabled", !popover.enabled);
    button.setAttribute("aria-disabled", popover.enabled ? "false" : "true");
    setTip(button, popover.enabled ? popover.tip : popover.why);   // disabled: why, as its tooltip and description
    if (!popover.enabled || (page.popover && page.popover.key !== popover.key)) closePopover(false);
  }

  // The height of a line of step 1's sampling options on this page (a probe of that control: an option, every option of
  // the column as tall, and the track's inset over and under it: gui/lab_views.segment_height), kept by language: the
  // button is as tall.
  function segmentHeight() {
    const nodes = page.nodes;
    const key = language + "|" + window.innerHeight;
    if (page.segmentHeight && page.segmentHeight.key === key) return page.segmentHeight.height;
    const names = ["free", "mc", "lhs"];
    const row = el("div", { class: "segmented column-segmented marked", "aria-hidden": "true" });
    const buttons = names.map((name) => el("button", { class: "segment", type: "button", tabindex: "-1" }, icon(name, "mark"),
      el("span", { class: "segment-text" }, segmentName(text("lab.lhs.method." + name)), el("span", { class: "segment-lock" }))));
    row.append(...buttons);
    const probe = el("div", { class: "control probe-control", "aria-hidden": "true" }, row);
    nodes.body.append(probe);
    const track = getComputedStyle(row);
    const height = Math.round(buttons[0].getBoundingClientRect().height + parseFloat(track.paddingTop) + parseFloat(track.paddingBottom));
    probe.remove();
    page.segmentHeight = { key, height };
    return height;
  }

  // On the desktop, in step 3: the button UNDER_CARD under the card (into the slot's room under step 3's card, a row
  // shorter than the slot: the sampling and N on one row), as tall as the sampling's options, the controls under it by
  // the column's own spacing between groups (the body's gap: the body's top padding and the rest), never higher than in
  // steps 1 and 2.
  function placeButton() {
    const nodes = page.nodes, button = nodes.popButton;
    if (!button || page.layout !== "desktop" || nodes.sober || button.hidden || !nodes.slot || !nodes.slot.isConnected) {
      if (button) button.style.cssText = "";
      return;
    }
    const tall = segmentHeight();
    const card = nodes.card.getBoundingClientRect(), slot = nodes.slot.getBoundingClientRect();
    const style = getComputedStyle(nodes.body);
    const air = parseFloat(style.paddingTop) || 0, gap = parseFloat(style.rowGap) || 0;   // the body's top and its spacing
    const over = parseFloat(getComputedStyle(nodes.rule).marginTop) || 0;          // the rule's air over it (steps 1 and 2)
    const under = gap - air;                                         // the column's spacing over the first control
    const top = Math.max(Math.round(card.bottom + UNDER_CARD - slot.bottom), over + 1 - tall - under);   // never higher
    button.style.height = tall + "px";                               // than the rule's band: the slack over the button
    button.style.marginTop = top + "px";
    button.style.marginBottom = under + "px";
  }

  function togglePopover(event) {
    const lab = page.view && page.view.bench && page.view.bench.lab;
    const popover = lab ? WIRE.popover(lab) : null;
    if (page.popover) {
      closePopover(true, false, !!(event && event.detail));
      return;
    }
    if (!popover) return;
    if (!popover.enabled) {                                         // it cannot open: it says why
      showTipOf(page.nodes.popButton, true);
      return;
    }
    openPopover(popover);
  }

  function openPopover(popover) {
    const nodes = page.nodes;
    hideTip();
    closeHelp(false);                                               // one small window at a time
    page.popover = { key: popover.key, size: [popover.width, popover.height], drawn: false };
    nodes.popButton.setAttribute("aria-expanded", "true");
    nodes.popover.setAttribute("aria-label", popover.label);
    nodes.popover.setAttribute("aria-busy", "true");
    nodes.popSaid.textContent = "";
    nodes.popCanvas.hidden = true;                                  // the ring turns until the lab's figure comes
    nodes.popWait.hidden = false;
    sizePopover();
    nodes.popScrim.classList.toggle("dim", page.layout !== "desktop");
    nodes.popScrim.hidden = false;
    nodes.popover.hidden = false;
    placePopoverHelp();                                             // its "How it works" hidden until its figure comes
    placePopover();
    nodes.popover.focus({ preventScroll: true });
    ask(WIRE.op.popover, { key: popover.key });
  }

  // Closed: hidden, the button says so and, `refocus`, takes the focus back where the window or the button held it,
  // ringed only when the keyboard closed it (`pointer`: a press did, PopoverCard.close_popover's keyboard False).
  // `keepLayer`: a press outside is under way, its layer stays until the press is lifted (it takes the press whole).
  function closePopover(refocus, keepLayer, pointer) {
    const nodes = page.nodes;
    if (!nodes.popover) return;
    if (!keepLayer) nodes.popScrim.hidden = true;
    if (!page.popover) return;
    const active = document.activeElement;
    const held = nodes.popover.contains(active) || active === nodes.popButton || active === document.body || !active;
    page.popover = null;
    nodes.popover.hidden = true;
    placePopoverHelp();                                             // its "How it works" gone with it
    nodes.popover.removeAttribute("aria-busy");
    nodes.popButton.setAttribute("aria-expanded", "false");
    if (refocus && held && !nodes.popButton.hidden && nodes.popButton.isConnected) {
      nodes.popButton.classList.toggle("pointed", !!pointer);
      nodes.popButton.focus({ preventScroll: true });
    }
  }

  // The figure's box at its content's size in CSS pixels; on a phone scaled down to the screen's width (never wider).
  function sizePopover() {
    const nodes = page.nodes, [width, height] = page.popover.size;
    const style = getComputedStyle(nodes.popover);
    const insets = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
    const room = window.innerWidth - 2 * POPOVER_EDGE - insets;
    page.popover.scale = page.layout === "desktop" ? 1 : Math.min(1, room / width);
    nodes.popPlot.style.width = Math.floor(width * page.popover.scale) + "px";
    nodes.popPlot.style.height = Math.floor(height * page.popover.scale) + "px";
  }

  // The lab's figure come (meta popover, its pixels among the blocks'): shown one drawn pixel to one pixel of the screen
  // (a phone's scaled down to fit), its accessible description what it drew. A request for it that came back without it
  // (its draw failed: the page shows the error) closes the window.
  function drawPopover(meta, pixels, done) {
    const nodes = page.nodes;
    if (!page.popover || !nodes.popover) return;
    const buffer = meta && meta.key === page.popover.key ? WIRE.popoverPixels(pixels, meta.key) : null;
    if (!buffer) {
      if (done && done.item.op === WIRE.op.popover && !page.popover.drawn) closePopover(true);
      return;
    }
    const canvas = nodes.popCanvas;
    if (canvas.width !== meta.pixel_width) canvas.width = meta.pixel_width;
    if (canvas.height !== meta.pixel_height) canvas.height = meta.pixel_height;
    canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(buffer), meta.pixel_width, meta.pixel_height), 0, 0);
    page.popover.size = [meta.width, meta.height];
    page.popover.ratio = meta.ratio || 1;
    page.popover.drawn = true;
    sizePopover();
    canvas.hidden = false;
    fitPopoverCanvas();
    nodes.popWait.hidden = true;
    nodes.popover.removeAttribute("aria-busy");
    const lab = page.view && page.view.bench && page.view.bench.lab;
    const popover = lab ? WIRE.popover(lab) : null;
    nodes.popSaid.textContent = (popover && popover.said) || "";
    placePopoverHelp();
    placePopover();
  }

  // The figure drawn shown at its own density (one pixel drawn on one of the screen), or scaled to its box on a phone.
  function fitPopoverCanvas() {
    const nodes = page.nodes, canvas = nodes.popCanvas;
    if (!page.popover || canvas.hidden || !canvas.width) return;
    const whole = page.popover.scale === 1;
    canvas.style.width = (whole ? canvas.width / page.popover.ratio : parseFloat(nodes.popPlot.style.width)) + "px";
    canvas.style.height = (whole ? canvas.height / page.popover.ratio : parseFloat(nodes.popPlot.style.height)) + "px";
  }

  // Beside the button, to its right and over the figure, clear of the column, its top at the button's where it fits,
  // else as high as it fits (PopoverCard.place); under the received card where it has no room at the right; centred on
  // a phone; always inside the screen (EDGE in). Its figure then put on the screen's pixel grid (align).
  function placePopover() {
    const nodes = page.nodes;
    if (!page.popover || !nodes.popover || nodes.popover.hidden) return;
    const box = nodes.popover, width = box.offsetWidth, height = box.offsetHeight;
    const right = window.innerWidth - POPOVER_EDGE, bottom = window.innerHeight - POPOVER_EDGE;
    let left, top;
    if (page.layout === "desktop" && !nodes.popButton.hidden) {
      const anchor = nodes.popButton.getBoundingClientRect();
      left = anchor.right + POPOVER_BESIDE;
      if (nodes.column) left = Math.max(left, nodes.column.getBoundingClientRect().right + POPOVER_BESIDE);
      top = anchor.top;
      if (left + width > right) {                                   // no room at its right: under the button's card
        const card = nodes.card.getBoundingClientRect();
        left = card.left;
        top = card.bottom + POPOVER_UNDER;
      }
    } else {
      left = (window.innerWidth - width) / 2;
      top = (window.innerHeight - height) / 2;
    }
    box.style.left = Math.round(Math.max(POPOVER_EDGE, Math.min(left, right - width))) + "px";
    box.style.top = Math.round(Math.max(POPOVER_EDGE, Math.min(top, bottom - height))) + "px";
    const canvas = nodes.popCanvas;
    if (!canvas.hidden) align(canvas, page.popover.scale === 1 && page.popover.ratio === Math.min(window.devicePixelRatio || 1, MOST_RATIO));
  }

  // ---------------------------------------------------------------- the help animations (gui/clip_view.py)
  // A button "How it works" per place of the step (Lab.helps, the owner's 2026-12-04: one for the method, one for the CoP
  // in step 2, one for the sensitivity in step 3): on the desktop slim chips, the method's at the end of the label line of
  // the control the lab names (Lab.clip_row; in no more height than the label: nothing in the column moves) and F1, the
  // block's over the block Lab.clip_block names at the right end of the line Lab.help_line says, the small window's at the
  // right end of that window's heading (pressed, it closes that window and opens the help beside its button in the
  // column); on a phone chips of the dock, each named by its clip. Pressed, the small window opens at once (a ring turns
  // until its clip comes) and plays ONE clip, "How it works · <its title>", fetched once as the build wrote it, only when
  // it is first shown. Its player is the
  // window's: clipFrame is clips.frame (the same tracks, linear, smooth or step, the same items alive), clipPaint its
  // Painter (the same pens, marks, hatches, halos and text baselines), on a canvas as many device pixels as the screen
  // has; it plays at once (paused at the end of the first stage where the reader turned motion off), rests on the last
  // frame, then plays again; a stage pressed while paused rests on that stage's end, Right on the last stage at the clip's
  // end, paused. Tab walks the card's own chain (play, the stage bar, the close mark, round); F1 in a typed field opens
  // it without taking the focus; a press on the other small window's button, or on another place's "How it works",
  // closes one and opens the other (one press: `passes`). It draws only while it is open, on
  // screen and playing (requestAnimationFrame; a hidden page or a step that leaves stops it). What does not change over
  // the clip, or changes only in its opacity, is drawn once into a layer and laid on the canvas at each frame.
  // Desktop: at the button's right over the figure, clear of the column, and as far right as the stage lets it
  // (CLIP_STAGE_AIR from its right edge: the design space in sight; under the button where it has no room at the right),
  // the clip scaled down only where the screen cannot hold it, no text of it under 10 px. Phone: a sheet over
  // the whole bench, the two regions side by side where they fit at a size whose smallest text keeps CLIP_TEXT_LEAST,
  // otherwise one under the other, each scaled on its own to the width (never enlarged), the drawing scrolling inside
  // the sheet, the caption and the transport fixed under it.
  const CLIP_SIZE = [680, 400];          // clips.DESKTOP: the clip's two regions side by side, before its data comes
  const CLIP_BESIDE = 10, CLIP_UNDER = 6, CLIP_EDGE = 8;   // gui/clip_view.BESIDE, UNDER, EDGE
  const CLIP_DESK_TEXT_LEAST = 10, CLIP_STEP_MOST = 0.1;  // gui/clip_view.TEXT_LEAST (so SCALE_LEAST: 10 / the least role), STEP_MOST
  const CLIP_STAGE_AIR = 16;             // gui/clip_view.STAGE_AIR: from the stage's right edge to the card, where it stands there
  const CLIP_HATCH = 5, CLIP_HALO = 4, CLIP_RADIUS = 8;   // gui/clip_view.HATCH, HALO, CANVAS_RADIUS
  const CLIP_OPACITY_LEAST = 0.004;      // clips.OPACITY_LEAST: an item at or below it is not painted
  const CLIP_TEXT_LEAST = 11;            // CSS pixels: a phone's least text of a clip (its regions scaled on their own)
  const CLIP_STACK_GAP = 8;              // a phone: between the two regions one under the other
  const CLIP_LAYER_WEIGHT = 40;          // what a run of constant items costs before it is drawn once into a layer
  const CLIP_LAYER_MARGIN = 24;          // layout pixels a layer reaches beyond its region (a halo, a mark on the edge)
  const CLIP_REST_END = 0.001;           // seconds before a stage's end where a paused seek rests (still that stage)
  const CLIP_STATS = 4000;               // frames kept for the walk's measure
  const HELP_PLACES = ["method", "block", "popover"];     // explorers/lab.HELP_PLACES: where a button "How it works" stands
  const HELP_TIPS = { method: "clip.button_tip", block: "clip.block_tip", popover: "clip.popover_tip" };   // gui/clip_view.TIPS
  const HELP_HEAD_LINE = 9;              // gui/popover.HEAD_LINE: the small window's heading line under its figure's top
  const HELP_HEADING = -1;               // explorers/lab.HELP_HEADING: Lab.help_line's answer for the block's heading line
  const clipFiles = new Map();           // "language|key" -> the promise of its data (fetched once, on demand)
  const clipStats = { paints: [], intervals: [] };

  function pressedOn(node, event) {                                 // a press at a button shown (under a press-outside layer)
    if (!node || node.hidden || !node.isConnected) return false;
    const box = node.getBoundingClientRect();
    return box.width > 0 && event.clientX >= box.left && event.clientX < box.right && event.clientY >= box.top && event.clientY < box.bottom;
  }

  function motionAllowed() {
    return !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  // A button "How it works" for a place of the step (gui/clip_view.HelpButton): a chip with its icon before its name, its
  // tooltip what it explains (HELP_TIPS), checked while its window is open; a slim one on the desktop (the method's on
  // its control's label line, the block's over its block, the small window's in its heading), a chip of the dock on a
  // phone, there named by its clip too ("How it works · CoP"), since two stand side by side.
  // What a button explains (gui/clip_view.tip): the clip's own text "clip.<key>.tip" where the catalogs have one (the
  // CoP's, the sensitivity's, the robustness sampling's, the constraints'), else its place's (HELP_TIPS)
  function helpTip(place, key) {
    const own = key ? "clip." + key + ".tip" : null;
    return own && ((catalogs[language] || {})[own] !== undefined || catalogs.en[own] !== undefined) ? text(own) : text(HELP_TIPS[place]);
  }

  function helpButton(place, desktop) {
    const label = el("span", { class: "chip-label" }, text("clip.button"));
    const button = el("button", { class: "chip help-chip help-" + place + (desktop ? " slim" : ""), type: "button", hidden: true,
                                  "aria-haspopup": "dialog", "aria-expanded": "false", "aria-controls": "lab-clip", "data-place": place,
                                  onclick: (event) => openHelpAt(place, event) }, icon("play", "mark"), label);
    setTip(button, text(HELP_TIPS[place]));
    const keyed = () => button.classList.remove("pointed");
    button.addEventListener("keydown", keyed);
    button.addEventListener("blur", keyed);
    page.nodes.helpLabels[place] = label;
    return button;
  }

  function buildHelp(lab, desktop) {
    stopHelp();
    const nodes = page.nodes;
    nodes.helpRow = WIRE.clips(lab).row;                            // its label line holds the method's on the desktop only
    nodes.helpLabels = {};
    nodes.helpButtons = {};
    for (const place of HELP_PLACES) nodes.helpButtons[place] = helpButton(place, desktop);
    nodes.helpButton = nodes.helpButtons.method;                    // the method's: its control's label line, F1
    if (desktop && nodes.popover) nodes.popover.append(nodes.helpButtons.popover);   // in the small window's heading
    nodes.helpHeading = el("span", { class: "clip-heading" });       // "How it works · Kriging": the catalog's ONE text
    nodes.helpTitle = el("span", { class: "clip-title" });           // (clip.heading_of), its words around the title muted
    nodes.helpAfter = el("span", { class: "clip-heading" });         // and small, the title large, on one line's baseline
    nodes.helpNamed = el("span", { class: "clip-named" }, nodes.helpHeading, nodes.helpTitle, nodes.helpAfter);
    nodes.helpClose = el("button", { class: "transport-button clip-close", type: "button", "aria-label": text("clip.close"),
                                     onclick: (event) => closeHelp(true, false, !!event.detail) }, icon("close"));
    setTip(nodes.helpClose, text("clip.close_tip"));
    const head = el("div", { class: "clip-head" }, nodes.helpNamed, el("div", { class: "foot-spring" }), nodes.helpClose);
    nodes.helpCanvas = el("canvas", { class: "clip-canvas", role: "img" });
    nodes.helpWait = el("span", { class: "popover-wait clip-wait", "aria-hidden": "true" });
    nodes.helpStage = el("div", { class: "clip-stage" }, nodes.helpCanvas, nodes.helpWait);
    nodes.helpNumber = el("span", { class: "clip-number", "aria-hidden": "true" });
    nodes.helpWords = el("span", {});
    nodes.helpSaid = el("span", { class: "clip-said" }, nodes.helpNumber, nodes.helpWords);   // one line: in the middle of the box
    nodes.helpCaption = el("p", { class: "clip-caption", "aria-live": "polite" }, nodes.helpSaid);
    nodes.helpPlay = el("button", { class: "transport-button clip-play", type: "button", onclick: () => togglePlay() });
    nodes.helpBar = el("div", { class: "clip-bar", role: "group", tabindex: "0", "aria-label": text("clip.progress") });   // a stop, ringed
    setTip(nodes.helpBar, text("clip.progress_tip"));
    nodes.helpClock = el("span", { class: "clip-clock" });
    setTip(nodes.helpClock, text("clip.clock_tip"));
    const transport = el("div", { class: "clip-transport" }, nodes.helpPlay, nodes.helpBar, nodes.helpClock);
    const sheet = desktop ? "" : page.layout === "compact" ? " clip-sheet wide" : " clip-sheet";   // landscape: the transport beside the head
    nodes.help = el("div", { class: "clip-card" + sheet, id: "lab-clip", role: "dialog", tabindex: "-1", hidden: true },
                    head, nodes.helpStage, nodes.helpCaption, transport);
    nodes.help.addEventListener("keydown", helpKey);
    // the layer that takes a press outside the window (gui/clip_view.ClipCard.eventFilter): closed on the press, taken; a
    // press on the sensitivity's button or on another place's "How it works" goes through (ClipCard.passes: one press)
    nodes.helpScrim = el("div", { class: "popover-scrim", "aria-hidden": "true", hidden: true });
    let held = false;                                               // lifted only by the press it took (not one that passed)
    const lift = () => { if (held) { held = false; nodes.helpScrim.hidden = true; } };
    nodes.helpScrim.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      held = true;
      try { nodes.helpScrim.setPointerCapture(event.pointerId); } catch (error) { /* a pointer gone already */ }
      const open = page.help && page.help.place;
      const passes = pressedOn(page.nodes.popButton, event);        // the other small window's button: one press goes through
      const other = HELP_PLACES.find((place) => place !== open && pressedOn(page.nodes.helpButtons[place], event));
      closeHelp(!passes && !other, true, true);
      if (passes) togglePopover({ detail: 1 });
      else if (other) openHelpAt(other, { detail: 1 });
    });
    nodes.helpScrim.addEventListener("pointerup", lift);
    nodes.helpScrim.addEventListener("pointercancel", lift);
    nodes.helpScrim.addEventListener("lostpointercapture", lift);
    nodes.helpScrim.addEventListener("wheel", () => closeHelp(false), { passive: true });
  }

  // The buttons shown where the step offers a clip (the block's where its block shows what it explains, placeBlockHelp;
  // the small window's while it is open, placePopoverHelp); on a phone each named by its clip; the window open closes
  // when the clip of the place that opened it changed (another method) or that place offers none.
  function updateHelp(lab) {
    const nodes = page.nodes;
    if (!nodes.helpButtons) return;
    const places = WIRE.clips(lab).places;
    for (const place of HELP_PLACES) {
      const button = nodes.helpButtons[place], item = places[place];
      const named = item ? text("clip.heading_of", { method: item.title }) : text("clip.button");
      button.setAttribute("aria-label", named);                     // two in a step told apart (HelpButton.name)
      setTip(button, helpTip(place, item && item.key));             // what the clip it plays explains (clip_view.tip)
      if (page.layout !== "desktop") {                              // a phone: a chip of the dock each, named by its clip
        button.hidden = !item;
        nodes.helpLabels[place].textContent = named;
      } else if (place === "method") button.hidden = !item;
    }
    placeBlockHelp();
    placePopoverHelp();
    // closed where the clip of its place changed, its place offers none, or its button left the screen (the competition
    // takes the CoP's line: the block's button hidden; the sensitivity's: the small window's button gone), the focus
    // where it was in the window to the method's button (helpAnchor)
    const help = page.help;
    if (help && help.open) {
      const changed = !places[help.place] || places[help.place].key !== help.key;
      const line = WIRE.clips(lab).help_line;                       // the block's: none while the competition stands there
      const shown = { method: !nodes.helpButtons.method.hidden, block: page.layout !== "desktop" || (line !== null && line !== undefined),
                      popover: !!(nodes.popButton && !nodes.popButton.hidden) };
      if (changed) closeHelp(false);
      else if (!shown[help.place]) closeHelp(true);
    }
  }

  // On the desktop: the block's button over the block Lab.clip_block names, its right edge on the figure's right, centred
  // on the line Lab.help_line says (CSS pixels from the figure's top: gui/blocks.BlockCard.hold), or on the block's
  // heading where it says HELP_HEADING (the figure keeps no line's end free: the robustness bench's step 3); hidden where
  // the block shows nothing it explains (line null), is not on show, or its figure is not drawn yet.
  function textWidth(node) {                                        // how wide a line's text is, whatever its box
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect().width;
  }

  function placeBlockHelp() {
    const nodes = page.nodes, button = nodes.helpButtons && nodes.helpButtons.block;
    if (!button || page.layout !== "desktop") return;
    const lab = page.view && page.view.bench && page.view.bench.lab;
    const helps = lab ? WIRE.clips(lab) : null;
    const card = helps && helps.places.block && helps.help_line !== null && helps.help_line !== undefined && nodes.blockCards
      ? nodes.blockCards[helps.block] : null;
    const drawn = !!card && !!card.block.drawn;
    if (!card || card.node.hidden || (drawn ? !card.set.firstChild : card.holder.hidden || !card.canvas.width)) {
      button.hidden = true;
      return;
    }
    if (button.parentNode !== card.node) card.node.append(button);
    button.hidden = false;
    if (drawn) {                                                    // on the number's line, or at the end of the heading's
      const line = card.set.querySelector(".set-number") || card.heading;
      button.classList.toggle("bare", line === card.heading && card.heading.firstChild && textWidth(card.heading) + button.scrollWidth + 12 > card.node.clientWidth);
      button.style.left = card.node.clientWidth - button.offsetWidth + "px";
      button.style.top = Math.round(line.offsetTop + (line.offsetHeight - button.offsetHeight) / 2) + "px";
      return;
    }
    const right = card.holder.offsetLeft + (parseFloat(card.canvas.style.width) || card.holder.offsetWidth);
    button.style.left = Math.round(right - button.offsetWidth) + "px";
    const middle = helps.help_line === HELP_HEADING ? card.heading.offsetTop + card.heading.offsetHeight / 2
      : card.holder.offsetTop + helps.help_line;
    button.style.top = Math.round(middle - button.offsetHeight / 2) + "px";
  }

  // On the desktop: the small window's button at the right end of its heading's line (HELP_HEAD_LINE under its figure's
  // top, at the figure's right: gui/popover.PopoverCard.place_help), while the window is open with its figure drawn (the
  // heading is in that figure: no button over the ring of a figure still computed) and the step offers it.
  function placePopoverHelp() {
    const nodes = page.nodes, button = nodes.helpButtons && nodes.helpButtons.popover;
    if (!button || page.layout !== "desktop") return;
    const lab = page.view && page.view.bench && page.view.bench.lab;
    const offered = !!(lab && WIRE.clips(lab).places.popover);
    button.hidden = !(offered && page.popover && page.popover.drawn && nodes.popover && !nodes.popover.hidden);
    if (button.hidden) return;
    const plot = nodes.popPlot;
    button.style.left = Math.round(plot.offsetLeft + plot.offsetWidth - button.offsetWidth) + "px";
    button.style.top = Math.round(plot.offsetTop + HELP_HEAD_LINE - button.offsetHeight / 2) + "px";
  }

  // F1 (`keep`: the focus stays where it is, F1 in a typed field): the method's window opened, or, open on it, closed;
  // open on another place's clip, the method's in its place (gui/lab_views.LabView.toggle_help).
  function toggleHelp(event, keep) {
    if (page.help && page.help.open && page.help.place === "method") {
      closeHelp(true, false, !!(event && event.detail));
      return;
    }
    openHelpAt("method", event, keep);
  }

  // A button "How it works" pressed: the window of the clip its place offers, beside it, playing; or, open on that place's
  // clip, closed. The sensitivity's (in its small window) closes that window and opens beside its button in the column
  // (gui/lab_views.LabView.open_help).
  function openHelpAt(place, event, keep) {
    const pointer = !!(event && event.detail);
    if (page.help && page.help.open && page.help.place === place) {
      closeHelp(true, false, pointer);
      return;
    }
    const lab = page.view && page.view.bench && page.view.bench.lab;
    const item = lab ? WIRE.clips(lab).places[place] : null;
    if (item) openHelp(place, item, { pointer, keepFocus: !!keep });
  }

  // Opened on the clip `item` of `place`, at the time `t` (a bench built again under it: the same place), playing unless
  // the reader turned motion off (then paused at the end of the first stage) or `playing` says.
  function openHelp(place, item, state) {
    const nodes = page.nodes;
    state = state || {};
    hideTip();
    closePopover(false);                                            // one small window at a time
    stopHelp();
    const playing = state.playing === undefined ? motionAllowed() : state.playing;
    const help = page.help = { open: true, place, key: item.key, title: item.title, t: state.t || 0, rest: 0, playing,
                               data: null, scale: 1, raf: 0, last: 0, painted: null, layers: null, fonts: null, stage: -1,
                               restAtEnd: !playing && state.t === undefined };
    const button = nodes.helpButtons[place];
    button.setAttribute("aria-expanded", "true");
    button.classList.add("open");
    const [before, after] = text("clip.heading_of", { method: "\u0000" }).split("\u0000");
    nodes.helpHeading.textContent = before;
    nodes.helpTitle.textContent = item.title;
    nodes.helpAfter.textContent = after || "";
    const name = text("clip.player", { method: item.title });
    nodes.help.setAttribute("aria-label", name);
    nodes.helpCanvas.setAttribute("aria-label", name);
    nodes.help.setAttribute("aria-busy", "true");
    nodes.helpWait.hidden = false;
    nodes.helpBar.replaceChildren();
    nodes.helpNumber.textContent = "";
    nodes.helpWords.textContent = "";
    nodes.helpClock.textContent = "";
    nodes.help.hidden = false;
    if (page.layout === "desktop") nodes.helpScrim.hidden = false;
    else {                                                          // a sheet over the whole screen: nothing behind it reached
      if (nodes.bench) nodes.bench.inert = true;
      const bar = document.getElementById("bar");
      if (bar) bar.inert = true;
    }
    runHelp();
    placeHelp();
    if (!state.keepFocus) nodes.helpPlay.focus({ preventScroll: true });
    clipFile(item.key).then((data) => {
      if (page.help !== help) return;
      help.data = data;
      if (help.restAtEnd) help.t = stageEnd(data, 0);              // paused: the first stage drawn whole
      help.restAtEnd = false;
      nodes.helpWait.hidden = true;
      nodes.help.removeAttribute("aria-busy");
      buildStageBar(data);
      fitCaption();
      placeHelp();
      showHelpTime(true);
      runHelp();
      if (document.fonts && document.fonts.load) {                  // a canvas loads no face: asked for the clip's glyphs,
        const fonts = clipFonts(data), glyphs = clipGlyphs(data);   // then the texts measured and drawn again
        Promise.all(Object.values(fonts).map((font) => document.fonts.load(font.css, glyphs).catch(() => null))).then(() => {
          if (page.help !== help || !help.data) return;
          help.fonts = null;
          help.layers = null;
          clipWidths.clear();
          fitCaption();
          showHelpTime(true);
        });
      }
    }, (error) => {
      if (page.help !== help) return;
      closeHelp(true);
      showError(String(error));
    });
  }

  function clipGlyphs(data) {                                       // every character the clip's texts draw, once each
    const seen = new Set();
    const add = (value) => {
      if (isTrack(value)) value.values.forEach(add);
      else if (typeof value === "string") for (const glyph of value) seen.add(glyph);
    };
    for (const region of data.regions) for (const item of region.items) if (item.kind === "text") add(item.string);
    return [...seen].join("") || "x";
  }

  function clipFile(key) {
    const name = language + "|" + key;
    if (!clipFiles.has(name)) {
      const asked = fetch(WIRE.clipAddress(language, key, BUILD)).then((response) => {
        if (!response.ok) throw new Error(response.status + " " + response.url);
        return response.json();
      });
      asked.catch(() => clipFiles.delete(name));
      clipFiles.set(name, asked);
    }
    return clipFiles.get(name);
  }

  // What the window stands beside and gives the focus back to: the button of the place that opened it while it is on
  // screen, else where it stood (the sensitivity's: the small window's button in the column, gui/clip_view.ClipCard's
  // anchor), else the method's button (ClipCard.fallback: never the focus lost).
  function helpAnchor(help) {
    const nodes = page.nodes, button = help && nodes.helpButtons ? nodes.helpButtons[help.place] : null;
    const shown = (node) => !!(node && !node.hidden && node.isConnected && node.offsetParent);
    if (shown(button)) return button;
    if (help && help.place === "popover" && shown(nodes.popButton)) return nodes.popButton;
    return nodes.helpButtons && shown(nodes.helpButtons.method) ? nodes.helpButtons.method : null;
  }

  // Closed: hidden, its frames stopped, the button says so and, `refocus`, takes the focus back where the window or the
  // button held it (ringed only when the keyboard closed it: `pointer`, a press did). `keepLayer`: a press outside is
  // under way, its layer stays until the press is lifted.
  function closeHelp(refocus, keepLayer, pointer) {
    const nodes = page.nodes;
    if (!nodes.help) return;
    if (!keepLayer && nodes.helpScrim) nodes.helpScrim.hidden = true;
    const help = page.help;
    if (!help || !help.open) return;
    const active = document.activeElement;
    const anchor = helpAnchor(help);
    const ours = Object.values(nodes.helpButtons || {}).includes(active) || active === nodes.popButton;
    const held = nodes.help.contains(active) || ours || active === document.body || !active;
    stopHelp();
    if (refocus && held && anchor) {
      anchor.classList.toggle("pointed", !!pointer);
      anchor.focus({ preventScroll: true });
    }
  }

  // The window gone without a word (a step, the cover, a language built again): no frame asked any more.
  function stopHelp() {
    const help = page.help, nodes = page.nodes || {};
    if (help) {
      help.open = false;
      if (help.raf) cancelAnimationFrame(help.raf);
      help.raf = 0;
    }
    page.help = null;
    if (nodes.help) nodes.help.hidden = true;
    if (nodes.bench) nodes.bench.inert = false;
    const bar = document.getElementById("bar");
    if (bar) bar.inert = false;
    for (const button of Object.values(nodes.helpButtons || {})) {
      button.setAttribute("aria-expanded", "false");
      button.classList.remove("open");
    }
  }

  // The card's own Tab chain: play, the stage bar, the close mark (ClipCard.chain: Tab walks it round, never out).
  function helpChain() {
    const nodes = page.nodes;
    return [nodes.helpPlay, nodes.helpBar, nodes.helpClose];
  }

  // Tab and Shift+Tab walk the card's chain; Space plays or pauses (the play button's own press does it there; never on
  // the close mark), Left and Right go to the stage before or after: gui/clip_view.ClipCard.eventFilter.
  function helpKey(event) {
    const help = page.help, nodes = page.nodes;
    if (!help || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (event.key === "Tab") {
      event.preventDefault();
      const chain = helpChain(), at = chain.indexOf(document.activeElement);
      const from = at >= 0 ? at : event.shiftKey ? 0 : -1;
      chain[(from + (event.shiftKey ? -1 : 1) + chain.length) % chain.length].focus({ preventScroll: true });
    } else if (event.key === " " && target !== nodes.helpPlay && target !== nodes.helpClose) {
      event.preventDefault();
      if (!event.repeat) togglePlay();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      stepClip(event.key === "ArrowLeft" ? -1 : 1);
    }
  }

  // ---- the model: explorers/clips.py's Track.at, frame
  function isTrack(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value) && "track" in value;
  }

  function clipBlend(a, b, s) {
    if (Array.isArray(a)) return a.map((x, at) => clipBlend(x, b[at], s));
    return a + (b - a) * s;
  }

  function clipAt(track, t) {
    const times = track.track, values = track.values, last = times.length - 1;
    if (t <= times[0]) return values[0];
    if (t >= times[last]) return values[last];
    let low = 0, high = times.length;                               // bisect_right(times, t)
    while (low < high) {
      const middle = (low + high) >> 1;
      if (t < times[middle]) high = middle;
      else low = middle + 1;
    }
    const i = low - 1;
    if (track.mode === "step") return values[i];
    let s = (t - times[i]) / (times[i + 1] - times[i]);
    if (track.mode === "smooth") s = s * s * (3 - 2 * s);
    return clipBlend(values[i], values[i + 1], s);
  }

  function clipAlive(item, t) {
    const during = item.during;
    return !during || (during[0] <= t && (during[1] === null || t < during[1]));
  }

  function clipResolve(item, t) {
    if (!clipAlive(item, t)) return null;
    const shape = {};
    for (const name in item) if (name !== "during") shape[name] = isTrack(item[name]) ? clipAt(item[name], t) : item[name];
    return shape.opacity <= CLIP_OPACITY_LEAST ? null : shape;
  }

  function stageAt(data, t) {                                       // Clip.stage_at
    let found = 0;
    data.stages.forEach((stage, at) => { if (stage[0] <= t) found = at; });
    return found;
  }

  function stageEnd(data, index) {                                  // the last instant still of stage `index`
    return index + 1 < data.stages.length ? Math.max(data.stages[index][0], data.stages[index + 1][0] - CLIP_REST_END) : data.duration;
  }

  function clipFrame(data, t) {                                     // clips.frame
    t = Math.min(Math.max(Number(t), 0), data.duration);
    const stage = stageAt(data, t), regions = {};
    for (const region of data.regions) {
      regions[region.name] = [];
      for (const item of region.items) {
        const shape = clipResolve(item, t);
        if (shape) regions[region.name].push(shape);
      }
    }
    return { t, stage, number: String(stage + 1), caption: data.stages[stage][1], regions };
  }

  // ---- the painter: gui/clip_view.Painter
  let clipInks = null;
  function clipInk(name) {
    if (!clipInks) clipInks = {};
    if (!(name in clipInks)) {
      clipInks[name] = getComputedStyle(document.documentElement).getPropertyValue("--clip-" + name.toLowerCase().replace(/_/g, "-")).trim();
    }
    return clipInks[name];
  }

  function clipRgba(name, alpha) {
    const hex = clipInk(name);
    const a = alpha === undefined || alpha === null ? 1 : Math.max(0, Math.min(1, alpha));
    if (a >= 1) return hex;
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }

  function clipPen(ctx, name, width, dash) {
    ctx.strokeStyle = clipRgba(name, 1);
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    if (dash && dash.length) {
      ctx.lineCap = "butt";
      ctx.setLineDash(dash.map((length) => Math.max(length, 0.01 * Math.max(width, 1e-6))));
    } else {
      ctx.lineCap = "round";
      ctx.setLineDash([]);
    }
  }

  function clipRounded(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    if (!r) { ctx.rect(x, y, w, h); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function clipPoints(ctx, points) {
    points.forEach((p, at) => (at ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  }

  function clipFill(ctx, shape, rule) {
    if (shape.fill) {
      ctx.fillStyle = clipRgba(shape.fill, shape.fill_opacity);
      ctx.fill(rule);
    }
    if (shape.stroke) {
      clipPen(ctx, shape.stroke, shape.width, shape.dash || []);
      ctx.stroke();
    }
  }

  // The fonts of the roles (clips.ROLES: a face, a size in layout pixels, a weight): the page's faces (--clip-sans,
  // --clip-mono: Selawik and the symbols it lacks; Consolas or the system's monospace and the same symbols), measured once.
  function clipFonts(data) {
    const style = getComputedStyle(document.documentElement);
    const families = { sans: style.getPropertyValue("--clip-sans").trim(), mono: style.getPropertyValue("--clip-mono").trim() };
    const ctx = document.createElement("canvas").getContext("2d");
    const fonts = {};
    for (const [role, made] of Object.entries(data.roles)) {
      const css = `${made.weight} ${made.size}px ${families[made.face]}`;
      ctx.font = css;
      const metrics = ctx.measureText("Hg");
      fonts[role] = { css, ascent: metrics.fontBoundingBoxAscent, descent: metrics.fontBoundingBoxDescent };
    }
    return fonts;
  }

  // A hatch's diagonals as one path, made once per box and kept (a box that moves makes a new one; the oldest go first):
  // the same lines as drawing them each frame, without rebuilding them.
  const clipHatches = new Map();
  const CLIP_HATCHES_MOST = 256;
  const clipWidths = new Map();                                     // a text's width by its font and string, measured once
  const CLIP_WIDTHS_MOST = 4096;
  function clipHatch(x, y, w, h) {
    const key = `${x},${y},${w},${h}`;
    let path = clipHatches.get(key);
    if (!path) {
      path = new Path2D();
      for (let d = -h; d < w; d += CLIP_HATCH) {
        path.moveTo(x + d, y + h);
        path.lineTo(x + d + h, y);
      }
      if (clipHatches.size >= CLIP_HATCHES_MOST) clipHatches.delete(clipHatches.keys().next().value);
      clipHatches.set(key, path);
    }
    return path;
  }

  const CLIP_KINDS = {
    line(ctx, shape) {
      clipPen(ctx, shape.colour, shape.width, shape.dash);
      ctx.beginPath();
      ctx.moveTo(shape.a[0], shape.a[1]);
      ctx.lineTo(shape.b[0], shape.b[1]);
      ctx.stroke();
    },
    polyline(ctx, shape) {
      clipPen(ctx, shape.colour, shape.width, shape.dash);
      ctx.beginPath();
      clipPoints(ctx, shape.points);
      if (shape.closed) ctx.closePath();
      ctx.stroke();
    },
    path(ctx, shape) {
      ctx.beginPath();
      for (const line of shape.lines) if (line.length) clipPoints(ctx, line);
      clipPen(ctx, shape.colour, shape.width, shape.dash);
      ctx.stroke();
    },
    polygon(ctx, shape) {
      ctx.beginPath();
      clipPoints(ctx, shape.points);
      ctx.closePath();
      clipFill(ctx, shape, "evenodd");                              // QPainter.drawPolygon's odd-even rule
    },
    circle(ctx, shape) {
      ctx.beginPath();
      ctx.arc(shape.centre[0], shape.centre[1], Number(shape.radius), 0, 2 * Math.PI);
      clipFill(ctx, shape, "nonzero");
    },
    rect(ctx, shape) {
      const [x, y] = shape.corner, [w, h] = shape.size, radius = Number(shape.radius);
      if (shape.fill) {
        ctx.beginPath();
        clipRounded(ctx, x, y, w, h, radius);
        ctx.fillStyle = clipRgba(shape.fill, shape.fill_opacity);
        ctx.fill();
      }
      if (shape.hatch) {                                            // thin diagonals: an empty interval, never colour alone
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        clipPen(ctx, shape.hatch, 1, []);
        ctx.stroke(clipHatch(x, y, w, h));
        ctx.restore();
      }
      if (shape.stroke) {
        const inset = shape.width / 2;
        clipPen(ctx, shape.stroke, shape.width, []);
        ctx.beginPath();
        clipRounded(ctx, x + inset, y + inset, w - 2 * inset, h - 2 * inset, radius);
        ctx.stroke();
      }
    },
    mark(ctx, shape) {
      const [x, y] = shape.centre, size = Number(shape.size), angle = Number(shape.angle);
      ctx.beginPath();
      if (shape.shape === "diamond") {
        clipPoints(ctx, [[x, y - size], [x + size, y], [x, y + size], [x - size, y]]);
        ctx.closePath();
      } else if (shape.shape === "square") {
        ctx.rect(x - size, y - size, 2 * size, 2 * size);
      } else if (shape.shape === "cross") {
        ctx.moveTo(x - size, y - size);
        ctx.lineTo(x + size, y + size);
        ctx.moveTo(x - size, y + size);
        ctx.lineTo(x + size, y - size);
        clipPen(ctx, shape.stroke || shape.fill || "WHITE", shape.width, []);
        ctx.stroke();
        return;
      } else {                                                      // a triangle pointing along `angle`
        const back = angle + Math.PI;
        clipPoints(ctx, [[x + size * Math.cos(angle), y + size * Math.sin(angle)],
                         [x + size * Math.cos(back + 0.6), y + size * Math.sin(back + 0.6)],
                         [x + size * Math.cos(back - 0.6), y + size * Math.sin(back - 0.6)]]);
        ctx.closePath();
      }
      if (shape.fill) {
        ctx.fillStyle = clipRgba(shape.fill, 1);
        ctx.fill();
      }
      if (shape.stroke) {
        clipPen(ctx, shape.stroke, shape.width, []);
        ctx.stroke();
      }
    },
    text(ctx, shape, fonts) {
      const font = fonts[shape.role], string = String(shape.string);
      ctx.font = font.css;
      let [x, y] = shape.at;
      const known = font.css + "|" + string;
      let wide = clipWidths.get(known);
      if (wide === undefined) {
        wide = ctx.measureText(string).width;
        if (clipWidths.size >= CLIP_WIDTHS_MOST) clipWidths.clear();
        clipWidths.set(known, wide);
      }
      if (shape.align === "center") x -= wide / 2;
      else if (shape.align === "right") x -= wide;
      const baseline = y + (font.ascent - font.descent) / 2;       // y is the middle of the line
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      if (shape.halo) {
        ctx.lineWidth = CLIP_HALO;
        ctx.lineJoin = "round";
        ctx.setLineDash([]);
        ctx.strokeStyle = clipInk("BACKGROUND");
        ctx.strokeText(string, x, baseline);
      }
      ctx.fillStyle = clipRgba(shape.colour, 1);
      ctx.fillText(string, x, baseline);
    },
  };

  function clipPaint(ctx, shape, fonts, alpha) {
    ctx.save();
    if (shape.clip) {
      ctx.beginPath();
      ctx.rect(shape.clip[0], shape.clip[1], shape.clip[2], shape.clip[3]);
      ctx.clip();
    }
    ctx.globalAlpha = Math.max(0, Math.min(1, shape.opacity)) * (alpha === undefined ? 1 : alpha);
    CLIP_KINDS[shape.kind](ctx, shape, fonts);
    ctx.restore();
  }

  // ---- layers: what costs and does not change drawn once. A region's items in their order are cut into runs: a run of
  // items with no track (drawn into one layer per set of them alive), an item whose opacity alone changes (its own layer,
  // laid with that opacity), the rest drawn at every frame; so the order of the drawing is the model's.
  function clipWeight(item) {
    const kind = item.kind;
    if (kind === "path") return item.lines.reduce((sum, line) => sum + line.length, 0);
    if (kind === "polyline" || kind === "polygon") return isTrack(item.points) ? 0 : item.points.length;
    if (kind === "text") return item.halo ? 24 : 8;
    if (kind === "rect") return item.hatch ? 40 : 3;
    return 3;
  }

  function clipRuns(region) {
    const runs = [];
    let run = null;
    for (const item of region.items) {
      const moving = Object.keys(item).filter((name) => name !== "during" && isTrack(item[name]));
      if (!moving.length) {
        if (!run) runs.push(run = { kind: "still", items: [], weight: 0 });
        run.items.push(item);
        run.weight += clipWeight(item);
        continue;
      }
      run = null;
      const fading = moving.length === 1 && moving[0] === "opacity";
      runs.push({ kind: fading && clipWeight(item) >= CLIP_LAYER_WEIGHT ? "faded" : "live", items: [item] });
    }
    for (const each of runs) if (each.kind === "still" && each.weight < CLIP_LAYER_WEIGHT) each.kind = "live";
    return runs;
  }

  // ---- the layout of the canvas: where each region stands and at what scale, in CSS pixels
  function clipLayout(help) {
    const data = help.data, [width, height] = data ? data.size : CLIP_SIZE;
    const regions = data ? data.regions : [];
    const whole = (scale) => ({
      width: width * scale, height: height * scale, grounds: [[0, 0, width * scale, height * scale, scale]],
      places: regions.map((region) => ({ name: region.name, x: data.places[region.name][0] * scale, y: data.places[region.name][1] * scale, scale })),
    });
    if (page.layout === "desktop") return whole(help.scale);
    const stage = page.nodes.helpStage, room = Math.max(1, stage.clientWidth), tall = Math.max(1, stage.clientHeight);
    const least = CLIP_TEXT_LEAST / clipSmallest(data);
    const row = Math.min(1, room / width);
    if (row >= least) return whole(Math.max(least, Math.min(row, tall / height)));   // side by side
    const made = { width: room, height: 0, grounds: [], places: [] };
    for (const region of regions) {                                 // one under the other, each to the width
      const scale = Math.min(1, room / region.width), x = (room - region.width * scale) / 2, y = made.height;
      made.places.push({ name: region.name, x, y, scale });
      made.grounds.push([x, y, region.width * scale, region.height * scale, scale]);
      made.height = y + region.height * scale + CLIP_STACK_GAP;
    }
    made.height = Math.max(made.height - CLIP_STACK_GAP, 0);
    return made;
  }

  function clipSmallest(data) {                                     // the least size of the clip's roles, in layout pixels
    return data ? Math.min(...Object.values(data.roles).map((role) => role.size)) : 12;
  }

  function sizeClipCanvas(help) {
    const canvas = page.nodes.helpCanvas, layout = help.layout = clipLayout(help);
    const ratio = help.ratio = window.devicePixelRatio || 1;
    const backing = [Math.max(1, Math.round(layout.width * ratio)), Math.max(1, Math.round(layout.height * ratio))];
    if (canvas.width !== backing[0]) canvas.width = backing[0];
    if (canvas.height !== backing[1]) canvas.height = backing[1];
    canvas.style.width = backing[0] / ratio + "px";
    canvas.style.height = backing[1] / ratio + "px";
    const key = [help.key, ratio, ...layout.places.map((place) => [place.x, place.y, place.scale].join(","))].join("|");
    if (help.layoutKey !== key) {
      help.layoutKey = key;
      help.layers = null;
      help.painted = null;
    }
  }

  // A layer: `items` (constant but for a faded one's opacity, drawn at 1 and laid with it) drawn on a canvas of the
  // device's pixels that reaches CLIP_LAYER_MARGIN beyond the region, at the region's place on the pixel grid.
  function clipLayer(help, region, place, items, faded) {
    const ratio = help.ratio, scale = place.scale * ratio, margin = CLIP_LAYER_MARGIN * scale;
    const left = Math.floor(place.x * ratio - margin), top = Math.floor(place.y * ratio - margin);
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(region.width * scale + 2 * margin) + 2;
    canvas.height = Math.ceil(region.height * scale + 2 * margin) + 2;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(scale, 0, 0, scale, place.x * ratio - left, place.y * ratio - top);
    for (const item of items) {
      const shape = {};
      for (const name in item) if (name !== "during") shape[name] = item[name];
      if (faded) shape.opacity = 1;
      clipPaint(ctx, shape, help.fonts);
    }
    return { canvas, left, top };
  }

  // The clip at help.t on its canvas: its grounds, then each region's runs in their order.
  function paintHelp(help) {
    const canvas = page.nodes.helpCanvas, ctx = canvas.getContext("2d"), data = help.data, ratio = help.ratio;
    const started = performance.now();
    if (!help.fonts) help.fonts = clipFonts(data);
    if (!help.layers) help.layers = { runs: {}, cache: new Map() };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = clipInk("BACKGROUND");
    for (const [x, y, w, h, scale] of help.layout.grounds) {
      ctx.beginPath();
      clipRounded(ctx, x, y, w, h, CLIP_RADIUS * scale);
      ctx.fill();
    }
    const t = help.t;
    for (const place of help.layout.places) {
      const region = data.regions.find((each) => each.name === place.name);
      const runs = help.layers.runs[place.name] || (help.layers.runs[place.name] = clipRuns(region));
      runs.forEach((run, at) => {
        if (run.kind === "live") {
          ctx.setTransform(ratio * place.scale, 0, 0, ratio * place.scale, ratio * place.x, ratio * place.y);
          for (const item of run.items) {
            const shape = clipResolve(item, t);
            if (shape) clipPaint(ctx, shape, help.fonts);
          }
          return;
        }
        let alive, alpha = 1;
        if (run.kind === "faded") {
          const item = run.items[0];
          if (!clipAlive(item, t)) return;
          alpha = clipAt(item.opacity, t);
          if (alpha <= CLIP_OPACITY_LEAST) return;
          alive = run.items;
        } else {
          alive = run.items.filter((item) => clipAlive(item, t) && item.opacity > CLIP_OPACITY_LEAST);
          if (!alive.length) return;
        }
        const key = place.name + "|" + at + "|" + (run.kind === "faded" ? "" : alive.map((item) => run.items.indexOf(item)).join(","));
        let layer = help.layers.cache.get(key);
        if (!layer) {
          layer = clipLayer(help, region, place, alive, run.kind === "faded");
          help.layers.cache.set(key, layer);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.drawImage(layer.canvas, layer.left, layer.top);
        ctx.globalAlpha = 1;
      });
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    clipStats.paints.push(performance.now() - started);
    if (clipStats.paints.length > CLIP_STATS) clipStats.paints.shift();
  }

  // ---- playing: gui/clip_view.ClipCard.run_timer, tick, toggle_play, go_stage
  function runHelp() {
    const help = page.help;
    if (!help) return;
    const go = help.open && help.playing && !!help.data && !document.hidden;
    if (go && !help.raf) {
      help.last = performance.now();
      help.raf = requestAnimationFrame(helpFrame);
    } else if (!go && help.raf) {
      cancelAnimationFrame(help.raf);
      help.raf = 0;
    }
    showPlay();
  }

  function helpFrame(now) {
    const help = page.help;
    if (!help || !help.raf) return;
    help.raf = 0;
    const passed = Math.max(now - help.last, 0);
    clipStats.intervals.push(passed);
    if (clipStats.intervals.length > CLIP_STATS) clipStats.intervals.shift();
    const dt = Math.min(passed / 1000, CLIP_STEP_MOST);
    help.last = now;
    const data = help.data;
    if (help.t >= data.duration) {                                  // resting on the last frame, then again from the start
      help.rest += dt;
      if (help.rest >= data.rest) { help.t = 0; help.rest = 0; }
    } else {
      help.t = Math.min(data.duration, help.t + dt);
    }
    showHelpTime(false);
    if (help.open && help.playing && !document.hidden) help.raf = requestAnimationFrame(helpFrame);
  }

  function togglePlay() {
    const help = page.help;
    if (!help) return;
    if (help.data && !help.playing && help.t >= help.data.duration) { help.t = 0; help.rest = 0; }   // played out: again
    help.playing = !help.playing;
    runHelp();
    showHelpTime(false);
  }

  // The stage `index`: from its start while playing, resting on its end while paused (drawn whole).
  function goStage(index) {
    const help = page.help, data = help && help.data;
    if (!data) return;
    index = Math.max(0, Math.min(index, data.stages.length - 1));
    help.t = help.playing ? data.stages[index][0] : stageEnd(data, index);
    help.rest = 0;
    help.last = performance.now();
    showHelpTime(false);
  }

  // Left or Right: the stage before or after; Right on the last stage goes to the clip's end, paused (ClipCard.step).
  function stepClip(by) {
    const help = page.help, data = help && help.data;
    if (!data) return;
    const index = stageAt(data, help.t);
    if (by > 0 && index === data.stages.length - 1) {
      help.t = data.duration;
      help.rest = 0;
      help.playing = false;
      runHelp();
      showHelpTime(false);
      return;
    }
    goStage(index + by);
  }

  function showPlay() {
    const help = page.help, nodes = page.nodes;
    if (!help || !nodes.helpPlay) return;
    const playing = help.playing;
    if (nodes.helpPlay.dataset.playing !== String(playing)) {
      nodes.helpPlay.dataset.playing = String(playing);
      nodes.helpPlay.replaceChildren(icon(playing ? "pause" : "play"));
      nodes.helpPlay.setAttribute("aria-label", text(playing ? "clip.pause" : "clip.play"));
      setTip(nodes.helpPlay, text(playing ? "clip.pause_tip" : "clip.play_tip"));
    }
  }

  // The stage bar: a segment per stage as long as its stage (a press goes to it), filled to the time on screen, the
  // current one taller (aria-current) as well as filled: never colour alone.
  function buildStageBar(data) {
    const nodes = page.nodes, count = data.stages.length;
    const ends = data.stages.slice(1).map((stage) => stage[0]).concat([data.duration]);
    nodes.helpSegments = data.stages.map((stage, at) => {
      const fill = el("span", { class: "clip-fill" });
      const segment = el("button", { class: "clip-segment", type: "button", tabindex: "-1",
                                     "aria-label": text("clip.stage", { number: at + 1, count }), onclick: () => goStage(at) },
                         el("span", { class: "clip-track" }, fill));
      segment.style.flexGrow = String(ends[at] - stage[0]);
      return { segment, fill, start: stage[0], end: ends[at] };
    });
    nodes.helpBar.replaceChildren(...nodes.helpSegments.map((each) => each.segment));
  }

  // The caption as tall as the longest caption of the clip needs at its width, so that nothing under it moves.
  function fitCaption() {
    const help = page.help, nodes = page.nodes, caption = nodes.helpCaption;
    if (!help || !help.data) return;
    caption.style.width = page.layout === "desktop" ? nodes.helpCanvas.style.width : "";
    caption.style.minHeight = "";
    const kept = [nodes.helpNumber.textContent, nodes.helpWords.textContent];
    let most = 0;
    help.data.stages.forEach((stage, at) => {
      nodes.helpNumber.textContent = String(at + 1);
      nodes.helpWords.textContent = stage[1];
      most = Math.max(most, caption.offsetHeight);
    });
    [nodes.helpNumber.textContent, nodes.helpWords.textContent] = kept;
    caption.style.minHeight = most + "px";
  }

  // What the time on screen shows: the drawing (only when the time moved, or `again`), the bar, the caption, the clock.
  function showHelpTime(again) {
    const help = page.help, nodes = page.nodes, data = help && help.data;
    if (!data) return;
    if (again || help.painted !== help.t) {
      paintHelp(help);
      help.painted = help.t;
    }
    const stage = stageAt(data, help.t);
    for (const [at, each] of nodes.helpSegments.entries()) {
      const share = Math.max(0, Math.min(1, (help.t - each.start) / (each.end - each.start)));
      each.fill.style.width = share * 100 + "%";
      if (at === stage) each.segment.setAttribute("aria-current", "step");
      else each.segment.removeAttribute("aria-current");
      each.segment.classList.toggle("current", at === stage);
    }
    if (help.stage !== stage) {
      help.stage = stage;
      nodes.helpNumber.textContent = String(stage + 1);
      nodes.helpWords.textContent = data.stages[stage][1];
      nodes.helpBar.setAttribute("aria-description", text("clip.stage", { number: stage + 1, count: data.stages.length }));
    }
    const clock = clipSeconds(help.t) + " / " + clipSeconds(data.duration);
    if (nodes.helpClock.textContent !== clock) nodes.helpClock.textContent = clock;
  }

  function clipSeconds(t) {                                         // clips.seconds: "0:07"
    const whole = Math.floor(t + 1e-9);
    return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
  }

  // Its place (gui/clip_view.ClipCard.place) and the canvas's size; a phone's sheet covers the bench (style.css).
  function placeHelp() {
    const help = page.help, nodes = page.nodes, card = nodes.help;
    if (!help || !card || card.hidden) return;
    if (page.layout !== "desktop") {
      sizeClipCanvas(help);
      if (help.data) showHelpTime(true);
      return;
    }
    const beside = helpAnchor(help), shown = !!beside;              // the button that opened it, or where it stood
    const anchor = shown ? beside.getBoundingClientRect() : { left: CLIP_EDGE, right: CLIP_EDGE, top: CLIP_EDGE, bottom: CLIP_EDGE };
    let left = shown ? anchor.right + CLIP_BESIDE : CLIP_EDGE;
    if (nodes.column) left = Math.max(left, nodes.column.getBoundingClientRect().right + CLIP_BESIDE);
    const [width, height] = help.data ? help.data.size : CLIP_SIZE;
    sizeClipCanvas(help);
    const canvas = nodes.helpCanvas;
    const chromeWidth = card.offsetWidth - canvas.offsetWidth, chromeHeight = card.offsetHeight - canvas.offsetHeight;
    const roomWidth = window.innerWidth - CLIP_EDGE - left - chromeWidth, roomHeight = window.innerHeight - 2 * CLIP_EDGE - chromeHeight;
    const least = CLIP_DESK_TEXT_LEAST / clipSmallest(help.data);   // no text of the clip under 10 px
    const scale = Math.max(least, Math.min(1, roomWidth / width, roomHeight / height));
    if (Math.abs(scale - help.scale) > 1e-3) {
      help.scale = scale;
      sizeClipCanvas(help);
      fitCaption();
    }
    const w = card.offsetWidth, h = card.offsetHeight, right = window.innerWidth - CLIP_EDGE, bottom = window.innerHeight - CLIP_EDGE;
    let x = left, y = anchor.top;
    if (x + w > right) {                                            // no room at its right: under the button
      x = Math.min(anchor.left, right - w);
      y = anchor.bottom + CLIP_UNDER;
    } else {                                                        // room: as far right as the stage lets it (the design space in sight)
      const stage = nodes.stage && nodes.stage.isConnected ? nodes.stage.getBoundingClientRect().right : window.innerWidth;
      x = Math.max(x, stage - CLIP_STAGE_AIR - w);
    }
    card.style.left = Math.round(Math.max(CLIP_EDGE, Math.min(x, right - w))) + "px";
    card.style.top = Math.round(Math.max(CLIP_EDGE, Math.min(y, bottom - h))) + "px";
    align(canvas, true);
    if (help.data) showHelpTime(true);
  }

  document.addEventListener("visibilitychange", () => { if (page.help) runHelp(); });   // a hidden page draws nothing

  // The walk's probe (an address with ?probe): the model's frames and the player's state and costs, read only.
  if (new URLSearchParams(location.search).has("probe")) {
    window.__clip = {
      frames: (key, times) => clipFile(key).then((data) => times.map((t) => clipFrame(data, t))),
      state: () => {
        const help = page.help;
        if (!help) return null;
        const canvas = page.nodes.helpCanvas;
        return { open: help.open, key: help.key, place: help.place, title: help.title, t: help.t, playing: help.playing,
                 ready: !!help.data, stage: help.stage, scale: help.scale, ratio: help.ratio, running: !!help.raf,
                 places: help.layout ? help.layout.places : [], smallest: help.data ? clipSmallest(help.data) : null,
                 duration: help.data ? help.data.duration : null,
                 backing: [canvas.width, canvas.height],
                 css: [canvas.getBoundingClientRect().width, canvas.getBoundingClientRect().height],
                 layers: help.layers ? help.layers.cache.size : 0 };
      },
      options: () => {                                              // the options of the method's control, marked for the walk
        const parts = page.nodes.controls && page.nodes.controls[page.nodes.helpRow];
        const buttons = parts && parts.buttons ? parts.buttons : [];
        buttons.forEach((button, at) => { button.dataset.probeOption = String(at); });
        return buttons.map((button) => ({ name: button.textContent.trim(), checked: button.getAttribute("aria-checked") === "true",
                                          locked: button.getAttribute("aria-disabled") === "true", shown: !!button.getClientRects().length }));
      },
      stats: () => ({ paints: clipStats.paints.slice(), intervals: clipStats.intervals.slice() }),
      // what a frame costs at each time of `times` (by default each stage's middle and end): painted `repeat` times, each
      // read back (the raster finished), in ms
      cost: (times, repeat) => {
        const help = page.help;
        if (!help || !help.data) return null;
        if (!times) {
          const starts = help.data.stages.map((stage) => stage[0]);
          times = [];
          starts.forEach((start, at) => {
            const end = at + 1 < starts.length ? starts[at + 1] : help.data.duration;
            times.push((start + end) / 2, Math.max(start, end - CLIP_REST_END));
          });
        }
        const kept = help.t, ctx = page.nodes.helpCanvas.getContext("2d");
        const made = times.map((t) => {
          const spent = [];
          for (let r = 0; r < repeat; r += 1) {
            help.t = t;
            const started = performance.now();
            paintHelp(help);
            ctx.getImageData(0, 0, 1, 1);
            spent.push(performance.now() - started);
          }
          return spent;
        });
        help.t = kept;
        showHelpTime(true);
        return made;
      },
      reset: () => { clipStats.paints.length = 0; clipStats.intervals.length = 0; },
    };
  }

  // ---------------------------------------------------------------- the step's blocks (gui/blocks.py), the desktop's
  // Each block a card of the received card's look in the column, between the controls and the foot: its heading (its
  // tooltip the block's), its muted note, and the figure the lab draws, shown pixel for pixel at the device's density. A
  // block of no most takes the column's room left (the table), one whose most is above its least that room up to its most;
  // a block of a fixed height keeps it, never stretched; a most of 0 is its heading alone. A card is kept by its block's
  // key; the pointer over its figure, a press and the wheel or the slim bar of a table longer than its block go to the
  // lab (block_pointer, block_press, block_scroll).
  function updateBlocks(blocks) {
    const nodes = page.nodes, cards = nodes.blockCards;
    const order = blocks.map((block) => block.key);
    for (const block of blocks) {
      let card = cards[block.key];
      if (!card) card = cards[block.key] = blockCard(block.key);   // a new canvas: drawBench asks for its pixels (needBlocks)
      card.block = block;
      card.heading.textContent = block.title;
      setTip(card.heading, block.tip || "");
      card.note.textContent = block.note || "";
      card.note.hidden = !block.note;
      const bare = block.most === 0;
      card.node.classList.toggle("page-set", !!block.drawn);
      card.set.hidden = !block.drawn || bare;
      if (block.drawn) {                                            // the page sets it (column.js): as tall as its content, or the
        card.holder.hidden = card.bar.hidden = true;                // room left (style.css)
        card.node.classList.remove("grows");
        card.node.style.maxHeight = "";
        continue;
      }
      const grows = block.most === null || block.most === undefined || block.most > block.least;
      card.holder.hidden = bare;
      card.node.classList.toggle("grows", grows && !bare);
      card.holder.style.minHeight = bare ? "" : block.least + "px";
      card.holder.style.height = grows || bare ? "" : Math.max(block.least, block.most || 0) + "px";
      card.holder.style.maxHeight = grows && block.most ? block.most + "px" : "";
    }
    const shown = [...nodes.blocks.children];
    if (shown.length !== order.length || shown.some((node, index) => node.dataset.key !== order[index])) {
      for (const card of Object.values(cards)) card.node.hidden = true;
      nodes.blocks.replaceChildren(...order.map((key) => { cards[key].node.hidden = false; return cards[key].node; }));
    }
    for (const [key, card] of Object.entries(cards)) card.node.hidden = !order.includes(key);
    nodes.blocks.hidden = !order.length;
    if (nodes.body) nodes.body.classList.toggle("blocked", !!order.length);
    nodes.blocks.classList.toggle("grows", blocks.some((block) => block.drawn || block.most === null || block.most === undefined || block.most > block.least));
    for (const key of order) {                                      // a card of a most never taller than its content: its
      const card = cards[key], most = card.block.most;              // margins, heading, note and the figure's most
      if (card.block.drawn) continue;
      card.node.style.maxHeight = "";
      if (card.node.classList.contains("grows") && most) {
        const style = getComputedStyle(card.node), gap = parseFloat(style.rowGap) || 0;
        const chrome = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + card.heading.offsetHeight + gap
                       + (card.note.hidden ? 0 : card.note.offsetHeight + gap);
        card.node.style.maxHeight = Math.ceil(chrome + most) + "px";
      }
      drawScroll(card);
    }
  }

  function blockCard(key) {
    const heading = el("div", { class: "card-heading block-heading" });
    const note = el("div", { class: "block-note", hidden: true });
    const canvas = el("canvas", { class: "block-figure" });
    const thumb = el("div", { class: "block-thumb" });
    const bar = el("div", { class: "block-scroll", role: "scrollbar", "aria-orientation": "vertical", hidden: true }, thumb);
    const holder = el("div", { class: "block-plot" }, canvas);
    const set = el("div", { class: "block-set", hidden: true });    // what the page sets itself (column.js), in the figure's place
    const node = el("section", { class: "card block", dataset: { key } }, heading, note, holder, set, bar);
    const card = { key, node, heading, note, holder, set, canvas, bar, thumb, block: null, first: 0, wheel: 0 };
    const point = (event) => {
      const box = canvas.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    canvas.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      const at = point(event);
      ask(WIRE.op.blockPointer, { key, kind: "move", x: at.x, y: at.y }, { transient: true, group: "block-move:" + key });
    });
    canvas.addEventListener("pointerleave", (event) => {            // its own block's group: never replaced by another's move
      if (event.pointerType === "mouse") ask(WIRE.op.blockPointer, { key, kind: "leave", x: 0, y: 0 }, { transient: true, group: "block-move:" + key });
    });
    canvas.addEventListener("pointerdown", (event) => {
      if (event.button > 0) return;
      const at = point(event);
      ask(WIRE.op.blockPress, { key, x: at.x, y: at.y });
    });
    const wheel = (event) => {                                      // the wheel over a table that scrolls: its rows, never the column
      const scroll = card.block && card.block.scroll;
      if (!scroll || scroll.count <= scroll.rows) return;
      event.preventDefault();
      card.wheel += event.deltaMode === 1 ? event.deltaY * WHEEL_ROW : event.deltaMode === 2 ? event.deltaY * scroll.rows * WHEEL_ROW : event.deltaY;
      const rows = Math.trunc(card.wheel / WHEEL_ROW);              // a notch of the wheel: three rows
      if (!rows) return;
      card.wheel -= rows * WHEEL_ROW;
      scrollTo(card, card.first + rows);
    };
    canvas.addEventListener("wheel", wheel, { passive: false });
    bar.addEventListener("wheel", wheel, { passive: false });
    bar.addEventListener("pointerdown", (event) => {                // the thumb dragged, or a page above or under it
      const scroll = card.block && card.block.scroll;
      if (!scroll || event.button > 0) return;
      event.preventDefault();
      const track = bar.getBoundingClientRect(), thumbBox = thumb.getBoundingClientRect();
      if (event.target !== thumb) {
        scrollTo(card, card.first + (event.clientY < thumbBox.top ? -scroll.rows : scroll.rows));
        return;
      }
      const from = event.clientY, start = card.first, travel = Math.max(track.height - thumbBox.height, 1);
      try { bar.setPointerCapture(event.pointerId); } catch (error) { /* a pointer gone already */ }
      const move = (moved) => scrollTo(card, Math.round(start + (moved.clientY - from) / travel * (scroll.count - scroll.rows)));
      const up = () => { bar.removeEventListener("pointermove", move); bar.removeEventListener("pointerup", up); bar.removeEventListener("pointercancel", up); };
      bar.addEventListener("pointermove", move);
      bar.addEventListener("pointerup", up);
      bar.addEventListener("pointercancel", up);
    });
    return card;
  }

  // The table's first row asked of the lab (Lab.scroll_to), the bar moved at once (the lab's drawing follows).
  function scrollTo(card, first) {
    const scroll = card.block && card.block.scroll;
    if (!scroll) return;
    const to = Math.min(Math.max(first, 0), Math.max(scroll.count - scroll.rows, 0));
    if (to === card.first) return;
    card.first = to;
    placeThumb(card);
    ask(WIRE.op.blockScroll, { key: card.key, first: to }, { transient: true, group: "block-scroll:" + card.key });
  }

  // The slim bar of a table longer than its block (gui/blocks.BlockCard.show_scroll, place_scroll): in the card's right
  // margin, centred in it, from the top of the rows to their foot (the rows' band in the block's figure, Lab.scrolled);
  // hidden where every row is on show or the block names no scroll.
  function drawScroll(card) {
    const scroll = card.block && card.block.scroll;
    card.bar.hidden = !scroll || scroll.count <= scroll.rows || card.holder.hidden;
    if (card.bar.hidden) return;
    card.first = scroll.first;
    card.bar.setAttribute("aria-label", card.block.title);
    card.bar.setAttribute("aria-valuemin", "0");
    card.bar.setAttribute("aria-valuemax", String(scroll.count - scroll.rows));
    const top = card.holder.offsetTop + scroll.top;
    const high = Math.max(Math.min(scroll.height, card.holder.offsetHeight - scroll.top), 1);
    const margin = parseFloat(getComputedStyle(card.node).paddingRight) || 0;          // a card with none (.sober): the column's
    card.bar.style.left = (card.node.clientWidth - margin + (CARD_MARGIN - SCROLL_WIDTH) / 2) + "px";
    card.bar.style.top = top + "px";
    card.bar.style.height = high + "px";
    placeThumb(card);
  }

  function placeThumb(card) {
    const scroll = card.block.scroll, high = parseFloat(card.bar.style.height) || 0;
    const tall = Math.max(high * scroll.rows / scroll.count, Math.min(16, high));
    const span = Math.max(scroll.count - scroll.rows, 1);
    card.thumb.style.height = tall + "px";
    card.thumb.style.top = ((high - tall) * card.first / span) + "px";
    card.bar.setAttribute("aria-valuenow", String(card.first));
  }

  // The blocks' pixels as the lab drew them (meta blocks, the worker's blockPixels), one drawn pixel to one pixel of the
  // screen; a block the lab did not draw again keeps its picture.
  function drawBlocks(meta, pixels) {
    const cards = page.nodes.blockCards || {};
    for (const [key, drawn] of Object.entries(meta)) {
      const card = cards[key];
      if (!card || !drawn) continue;
      const ratio = drawn.ratio || 1;
      const buffer = pixels[key];
      if (buffer) {
        const width = drawn.pixel_width || Math.round(drawn.width * ratio);
        const height = drawn.pixel_height || Math.round(buffer.byteLength / 4 / width);
        if (card.canvas.width !== width) card.canvas.width = width;
        if (card.canvas.height !== height) card.canvas.height = height;
        card.canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(buffer), width, height), 0, 0);
      }
      if (card.canvas.width) {
        card.canvas.style.width = card.canvas.width / ratio + "px";
        card.canvas.style.height = card.canvas.height / ratio + "px";
        align(card.canvas, ratio === Math.min(window.devicePixelRatio || 1, MOST_RATIO));
      }
      drawScroll(card);
    }
    placeBlockHelp();                                               // its block's figure drawn (or drawn at another size)
  }

  function tableNode(table) {
    const rows = [el("tr", {}, ...table.columns.map((c) => el("th", { html: c })))];
    table.rows.forEach((row, index) => rows.push(el("tr", { class: index === table.chosen ? "chosen" : "" }, ...row.map((c) => el("td", { html: c })))));
    if (table.total.length) rows.push(el("tr", { class: "total" }, ...table.total.map((c) => el("td", { html: c }))));
    return el("table", {}, ...rows);
  }

  // ---------------------------------------------------------------- the figure
  function drawFigure(meta, pixels, others) {
    const nodes = page.nodes, drawing = WIRE.drawing(meta);
    page.meta = meta;
    nodes.figureBox.classList.toggle("drawing", !!drawing);        // the page's own canvases, or the bridge's picture
    nodes.canvas.hidden = !!drawing;
    if (!drawing) { Figures.node.remove(); Figures.aside.remove(); }
    if (nodes.band) nodes.band.hidden = !!drawing && page.view.bench.viewed;      // the picture asked for instead: the band again
    let height = (meta.bottom ?? meta.height) - (meta.top ?? 0);
    let width = meta.width;
    if (page.layout === "desktop" || !meta.box) {
      nodes.figureBox.style.height = height + "px";
      nodes.figureBox.style.width = meta.width + "px";
    } else {                                                        // a phone: one box for the three panels, the panel centred in it
      const [boxWidth, boxHeight] = meta.box;
      nodes.figureBox.style.height = boxHeight + "px";
      nodes.figureBox.style.width = page.layout === "portrait" ? "" : boxWidth + "px";
      const shown = (meta.panels || []).includes(page.panel) ? page.panel : "plane";
      const scrolls = (meta.scrolls || []).includes(shown) && height > boxHeight;
      if (nodes.figureBox.dataset.shown !== shown) nodes.figureBox.scrollTop = 0;   // another panel: from its top
      nodes.figureBox.dataset.shown = shown;
      nodes.figureBox.classList.toggle("scrolls", scrolls);        // the 3D view or the third panel, as wide as the box:
      if (height > boxHeight && !scrolls) {                         // scrolled in it; the plane drawn at the bridge's least
        width = width * boxHeight / height;                         // width (FIT_LEAST) and still too tall: shown whole,
        height = boxHeight;                                         // scaled down to the box
      }
      if (page.layout === "compact") {
        nodes.stage.classList.toggle("beside", !!meta.beside);      // the measures' column as wide as the room left, within
        const style = getComputedStyle(nodes.stage);                // bounds: its width never follows its values (no jump)
        const room = nodes.stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - boxWidth - STRIP_GAP;
        nodes.strip.style.width = meta.beside ? Math.round(Math.min(Math.max(room, ASIDE - STRIP_GAP), STRIP_MOST)) + "px" : "";
        peek(nodes.metrics, !meta.beside);
      }
    }
    if (drawing) {
      if (drawing.whole) page.needImage = false;
      if (Figures.node.parentNode !== nodes.figureBox) nodes.figureBox.append(Figures.node);
      if (nodes.blocks && Figures.aside.parentNode !== nodes.body) nodes.blocks.after(Figures.aside);
      if (!nodes.blocks && Figures.aside.parentNode !== Figures.side) Figures.side.append(Figures.aside);
      const tabbed = drawTabs(meta, true);
      Figures.turn(tabbed ? page.panel : "", meta.wide);
      Figures.band(WIRE.part(meta), WIRE.partPixels(others || {}));
      Figures.show(drawing, passedOn());
      const made = Column.show(drawing, cardsOf(drawing));
      if (page.layout === "desktop" && (made || drawing.whole)) fitSober();     // what the figure puts in the column came
      startsOn(drawing);
      return;
    }
    const canvas = nodes.canvas;
    const whole = width === meta.width && meta.pixel_width && meta.ratio;   // shown at its own density: one pixel drawn on one
    canvas.style.width = (whole ? meta.pixel_width / meta.ratio : width) + "px";      // pixel of the screen, never resampled
    canvas.style.height = (whole ? meta.pixel_height / meta.ratio : height) + "px";
    if (pixels && meta.pixel_width && meta.pixel_height) {               // a panel of no height (never drawn): nothing to put
      if (canvas.width !== meta.pixel_width) canvas.width = meta.pixel_width;
      if (canvas.height !== meta.pixel_height) canvas.height = meta.pixel_height;
      const context = canvas.getContext("2d");
      context.putImageData(new ImageData(new Uint8ClampedArray(pixels), meta.pixel_width, meta.pixel_height), 0, 0);
    }
    snap(canvas, whole && meta.ratio === Math.min(window.devicePixelRatio || 1, MOST_RATIO));
    const switching = drawTabs(meta, false);
    canvas.dataset.panel = switching ? page.panel : "";
    if (nodes.figureBox.classList.contains("scrolls")) fold(nodes.figureBox, false);   // more below: its edge fades
  }

  // The tabs of a phone's panels, each its name and a short one; whether there are any. `drawn`: the panels are of the drawing the page
  // holds (figures.js), so that going from one to another is the page's alone; the scoreboard (PICTURED) is asked for, a picture.
  function drawTabs(meta, drawn) {
    const nodes = page.nodes, panels = meta.panels || [];
    const switching = panels.length > 0 && page.layout !== "desktop" && !!meta.box;
    nodes.panels.hidden = !switching;
    if (!switching) return false;
    if (!panels.includes(page.panel)) page.panel = panels[0];
    // each tab its name and a short one (fitTabs shows the short ones where the full ones do not hold the row): a bench
    // of several responses has its objective space in the place of the 3D view, a simulation drawn its own panel
    // a bench of robustness (functions.robust): its right card the constraint's scatter at the design in focus, its step 3's
    // third panel the RDO's steps
    const robust = !!page.view.bench.robust;
    const step = page.view.bench.step_key, own = drawn || panels.includes(PICTURED);
    const third = text("web.panel.third." + (step !== "optimization" ? step : robust ? "rdo" : own ? "optimum" : step));
    const said = (key) => [text(key), text(key)], objectives = [text("lab.pareto.doe.space_title"), text("web.panel.short.objectives")];
    // a simulation drawn names its panel by its drawing (Response.drawing), its short name where the catalog has one
    const sketch = text("web.panel.sketch." + page.view.bench.drawing);
    const brief = "web.panel.short.sketch." + page.view.bench.drawing;
    const sketchShort = (catalogs[language] || {})[brief] !== undefined || catalogs.en[brief] !== undefined ? text(brief) : sketch;
    const names = { plane: [text("web.panel.plane"), text("web.panel.short.plane")],
                    space: own ? [text("web.panel.space"), text("web.panel.short.space")]
                      : robust ? said("web.panel.space.robust") : page.view.bench.many ? objectives
                      : [text("web.panel.space"), text("web.panel.short.space")],
                    sketch: [sketch, sketchShort],
                    formulas: said("web.panel.formulas"), limits: said("web.panel.limits"), third: [third, third],
                    profiles: said("web.panel.profiles"), scatter: said("web.panel.space.robust"), objectives,
                    [PICTURED]: said("web.panel.third.optimization") };
    const focused = nodes.panels.contains(document.activeElement);   // a tab chosen by the arrows keeps the focus
    nodes.panels.replaceChildren(...panels.map((panel) => {
      const [full, short] = names[panel] || [panel, panel];
      return el("button", {
        class: "segment" + (panel === page.panel ? " checked" : ""), type: "button", role: "tab", "aria-selected": String(panel === page.panel),
        onclick: () => turnTo(panel) },
        el("span", { class: "tab-full" }, full), el("span", { class: "tab-short" }, short));
    }));
    rove(nodes.panels);
    if (focused) refocus(nodes.panels);
    fitTabs();
    return true;
  }

  function turnTo(panel) {                                          // a tab pressed
    const nodes = page.nodes, was = page.panel;
    if (panel === was) return;
    page.panel = panel;
    if (!nodes.figureBox.classList.contains("drawing") || panel === PICTURED) {
      ask("render", {}, { transient: true, group: "render" });
      return;
    }
    drawTabs(page.meta, true);
    Figures.turn(page.panel, page.meta.wide);
    Column.show({}, cardsOf());                                     // its block measured now that it is on screen
  }

  // Where the page sets the step's block (column.js): the column's cards on a computer; on a phone the panel "third" of the
  // drawing, made as the values name them.
  function cardsOf(drawing) {
    const nodes = page.nodes;
    if (nodes.blockCards) return nodes.blockCards;
    const keys = Column.keys(drawing), cards = nodes.sideCards || {};
    if (!nodes.sideCards || keys.join() !== Object.keys(cards).join()) {
      nodes.sideCards = Object.fromEntries(keys.map((key) => [key, cards[key] || { set: el("div", { class: "block-set" }) }]));
      Figures.side.querySelectorAll(":scope > .block-set").forEach((node) => node.remove());
      Figures.side.prepend(...Object.values(nodes.sideCards).map((card) => card.set));
    }
    return nodes.sideCards;
  }

  // A phone's panel tabs, each on one line: their full names while the row holds them, else their short names, else the
  // row scrolls sideways (its edges fading where more tabs lie beyond, the tabs snapping), the chosen tab brought into
  // view; "i" stays fixed at its right.
  function fitTabs() {
    const tabs = page.nodes.panels;
    if (!tabs || tabs.hidden || !tabs.isConnected || !tabs.clientWidth || page.layout === "desktop") return;
    tabs.classList.remove("short");
    if (tabs.scrollWidth > tabs.clientWidth + 1) tabs.classList.add("short");
    const chosen = tabs.querySelector('[aria-selected="true"]');
    if (chosen && tabs.scrollWidth > tabs.clientWidth + 1) {
      const box = tabs.getBoundingClientRect(), at = chosen.getBoundingClientRect();
      if (at.left < box.left) tabs.scrollLeft += at.left - box.left - PEEK_LEAST;
      else if (at.right > box.left + tabs.clientWidth) tabs.scrollLeft += at.right - box.left - tabs.clientWidth + PEEK_LEAST;
    }
    peek(tabs, true);
  }

  // On a screen of 1.25 or 1.5 device pixels per CSS pixel, a box's edge may fall between two device pixels (the bar is
  // 49 CSS pixels high): the canvas is moved by that fraction, so that its pixels lie on the screen's and stay crisp.
  function snap(canvas, exact) {
    page.snapped = exact;
    align(canvas, exact);
  }

  function align(canvas, exact) {                                   // the figure's, and a block's
    canvas.style.transform = "";
    if (!exact) return;
    const ratio = window.devicePixelRatio || 1;
    const box = canvas.getBoundingClientRect();
    const dx = (Math.round(box.left * ratio) - box.left * ratio) / ratio, dy = (Math.round(box.top * ratio) - box.top * ratio) / ratio;
    if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) canvas.style.transform = `translate(${dx.toFixed(3)}px, ${dy.toFixed(3)}px)`;
  }

  function figurePoint(event) {
    const meta = page.meta;
    const canvas = page.nodes.canvas;
    if (!meta || !canvas.clientWidth) return null;
    const box = canvas.getBoundingClientRect();
    const height = (meta.bottom ?? meta.height) - (meta.top ?? 0);
    return { x: (event.clientX - box.left) * (meta.width / box.width), y: (meta.top || 0) + (event.clientY - box.top) * (height / box.height) };
  }

  function wireFigure(canvas) {
    let down = false;
    canvas.addEventListener("pointerdown", (event) => {
      const point = figurePoint(event);
      if (!point || event.button > 0) return;
      down = true;
      canvas.classList.add("pointed");                              // focused by the hand: no focus ring (the keyboard's has one)
      canvas.focus({ preventScroll: true });
      try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* a pointer gone already */ }
      ask("pointer", { kind: "down", x: point.x, y: point.y, touch: event.pointerType !== "mouse" });
    });
    canvas.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" && !down) return;
      const point = figurePoint(event);
      if (point) ask("pointer", { kind: "move", x: point.x, y: point.y, touch: event.pointerType !== "mouse" }, { transient: true, group: "move" });
    });
    const up = (event) => {
      if (!down) return;
      down = false;
      const point = figurePoint(event) || { x: 0, y: 0 };
      ask("pointer", { kind: "up", x: point.x, y: point.y, touch: event.pointerType !== "mouse" });
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse" && !down) ask("pointer", { kind: "leave", touch: false }, { transient: true, group: "move" });
    });
    wireKeys(canvas);
  }

  function wireKeys(canvas) {
    canvas.addEventListener("keydown", (event) => {
      canvas.classList.remove("pointed");
      const keys = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", Enter: "enter", " ": "space" };
      if (keys[event.key]) {
        event.preventDefault();
        ask("key", { key: keys[event.key] });
      }
    });
  }

  // The figure the page draws itself (figures.js) says what the hand did in its own terms: the query point's place, the design
  // under the mouse, the angle once the 3D view is let go. Its WebGL context lost, the bridge's picture is asked for.
  wireKeys(Figures.plane);
  Figures.listen({
    probe: (u, live, design) => ask(WIRE.op.probe, { u, live, design }, live ? { transient: true, group: "probe" } : {}),
    basin: (on) => ask(WIRE.op.basin, { on, live: true }),
    hover: (design, apart) => ask(WIRE.op.hover, { design, apart }, { transient: true, group: "hover" }),
    place: (u, run) => ask(WIRE.op.place, { u, run, live: true }, { transient: true, group: "place" }),
    look: (key, value, live) => ask(WIRE.op.look, { key, value, live }, live ? { transient: true, group: "look:" + key } : {}),
    angle: ([elev, azim]) => ask(WIRE.op.angle, { elev, azim }),
    drawn: (op, ms) => timed(op, ms, true),
    lost: () => { page.needImage = true; ask("render", {}, { transient: true, group: "render" }); },
  }, MOST_RATIO);

  // The step's block the page sets itself (column.js): the response of a CoP pressed, a step of the RDO, the competition closed
  Column.listen((what, value) => (what === "response" ? ask("control", { key: what, value }) : ask(WIRE.op.look, { key: what, value })));

  let observer = null, settleTimer = 0;
  function observe(node) {
    if (!window.ResizeObserver) return;
    if (!observer) {
      observer = new ResizeObserver(() => {
        if (page.screen === "bench" && arrangementOf() !== page.layout) {   // turned, and no event said so: built again
          turned();
          return;
        }
        if (page.layout !== "desktop" && page.screen === "bench") {    // a phone: once the screen settles (its bars move)
          fitBar();
          fitTabs();
          sizeSheet();
          peekAll();
          clearTimeout(settleTimer);
          settleTimer = setTimeout(() => {
            const settled = page.screen === "bench" && page.layout !== "desktop" && page.meta;
            if (settled && stale()) ask("render", {}, { transient: true, group: "render" });
          }, SETTLE_MS);
          return;
        }
        if (page.screen === "bench") fold(page.nodes.body, false);  // the column taller or shorter: its fade follows
        if (page.screen === "bench") fitBand();                     // the band one line or two, as its width asks
        if (page.screen === "bench" && page.meta && stale()) ask("render", {}, { transient: true, group: "render" });
      });
    }
    observer.observe(node);
  }

  // The phone turned (or the window resized into another arrangement): the bench is built again. A phone's browser may
  // say so by orientationchange or by the media query alone, without a resize (the emulator does).
  function turned() {
    hideTip();                                                      // its owner has moved: a tooltip never stays where it was
    if (page.screen === "bench") fitSegments();                    // the column's or the dock's width may have changed
    if (page.screen === "bench") fitBand();
    if (page.screen === "bench") placeButton();                    // a short window's column: the button's room again
    if (page.screen === "bench") fitBar();
    if (page.screen === "bench" && page.layout !== "desktop") {     // a phone's tabs, sheet and scrollers' edges again
      fitTabs();
      sizeSheet();
      peekAll();
    }
    if (page.screen === "bench" && page.popover) {                  // the small window kept inside the screen
      sizePopover();
      fitPopoverCanvas();
      placePopover();
    }
    if (page.screen === "bench" && page.help && page.help.open) {   // the clips' window too, at its scale for the room
      placeHelp();
      fitCaption();
    }
    if (page.view) drawBar(page.view);                              // drawn again only if the arrangement changed it
    if (page.screen === "bench" && arrangementOf() !== page.layout) {
      page.signature = null;
      ask("render", {}, { transient: true, group: "render" });
    }
  }
  window.addEventListener("resize", turned);
  window.addEventListener("orientationchange", turned);
  if (window.matchMedia) {
    const held = matchMedia("(orientation: portrait)");
    if (held.addEventListener) held.addEventListener("change", turned);
    else if (held.addListener) held.addListener(turned);
  }

  // ---------------------------------------------------------------- tooltips (tap to show on a touch screen)
  const tip = document.getElementById("tip");
  let tipTimer = 0, tipOwner = null, pointerAt = null, touchedAt = -Infinity, leaveTimer = 0, tipClosedAt = -Infinity;
  let press = null;                      // a touch resting on what has a tooltip: {node, x, y, timer, shown}
  let tap = null;                        // a touch on a measure or the foot's line: {node, x, y, owned}, its tip on release
  const NO_PRESS = "canvas, input, select, textarea";               // their own gestures: the figure's, a slider's, a field's paste
  const moved = (at, event) => Math.hypot(event.clientX - at.x, event.clientY - at.y) > 10;
  // The tooltip takes no press (pointer-events: none, style.css): whether the pointer is on it is read from its box
  const overTip = (at) => {
    if (tip.hidden || !at) return false;
    const box = tip.getBoundingClientRect();
    return at.x >= box.left && at.x <= box.right && at.y >= box.top && at.y <= box.bottom;
  };
  let onTip = false;                     // the mouse was over the tooltip shown: leaving it starts the grace, as leaving its owner
  document.addEventListener("pointermove", (event) => {
    pointerAt = { x: event.clientX, y: event.clientY };
    if (event.pointerType === "mouse" && !tip.hidden) {
      const over = overTip(pointerAt);
      if (onTip && !over) {
        const node = event.target.closest && event.target.closest("[data-tip]");
        if (node !== tipOwner) { clearTimeout(leaveTimer); leaveTimer = setTimeout(leftTip, TIP_GRACE); }
      }
      onTip = over;
    }
    if (press && moved(press, event)) {                             // a drag: no tooltip, and the one shown goes
      const shown = press.shown;
      endPress();
      if (shown) hideTip();
    }
    if (tap && moved(tap, event)) tap = null;                       // a swipe along the measures is not a tap
  }, { passive: true, capture: true });

  function endPress() {
    if (press) clearTimeout(press.timer);
    press = null;
  }

  function startPress(event) {                                      // a long press shows the tooltip (touch has no hover)
    endPress();
    if (event.pointerType === "mouse" || !event.target.closest || event.target.closest(NO_PRESS)) return;
    const node = event.target.closest("[data-tip]");
    if (!node) return;
    const at = { node, x: event.clientX, y: event.clientY, shown: false };
    at.timer = setTimeout(() => {
      if (press !== at || !node.isConnected) return;
      pointerAt = { x: at.x, y: at.y };
      showTipOf(node);
      at.shown = true;
    }, LONG_PRESS);
    press = at;
  }

  function released(event) {                                        // the finger lifted: a long press's tip goes, and the
    const at = press;                                               // click that ends it does nothing; a tap shows a
    endPress();                                                     // measure's tip, or hides it if it was shown
    const touched = tap;
    tap = null;
    if (at && at.shown) {
      hideTip();
      const swallow = (click) => { click.preventDefault(); click.stopPropagation(); };
      document.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => document.removeEventListener("click", swallow, { capture: true }), 400);
      return;
    }
    if (touched && event.type === "pointerup" && touched.node.isConnected) {
      if (touched.owned) hideTip();
      else { pointerAt = { x: touched.x, y: touched.y }; showTipOf(touched.node); }
    }
  }
  document.addEventListener("pointerup", released, true);
  document.addEventListener("pointercancel", released, true);
  document.addEventListener("contextmenu", (event) => { if (press) event.preventDefault(); }, true);

  // The tooltip of `node`, under it (over it where the screen ends); a tall element (a cover card, a control's group) has
  // it at the pointer, unless the keyboard brought it (`keyboard`): then at the element's own box, whatever the mouse
  // did before. `instant`: shown at once along a toolbar, without its fade.
  function showTipOf(node, keyboard, instant) {
    const words = node && node.dataset.tip;
    if (!words) return;
    clearTimeout(leaveTimer);
    tipOwner = node;
    tip.textContent = words;
    tip.classList.toggle("instant", !!instant);
    tip.hidden = false;
    let box = node.getBoundingClientRect();
    if (box.height > 120 && pointerAt && !keyboard) box = { left: pointerAt.x - 1, right: pointerAt.x + 1, top: pointerAt.y - 12, bottom: pointerAt.y + 14, width: 2, height: 26 };
    const width = Math.min(TIP_WIDTH, window.innerWidth - 16);
    tip.style.maxWidth = width + "px";
    const room = tip.getBoundingClientRect();
    let left = Math.min(Math.max(8, box.left + box.width / 2 - room.width / 2), window.innerWidth - room.width - 8);
    let top = box.bottom + 8;
    if (top + room.height > window.innerHeight - 8) top = Math.max(8, box.top - room.height - 8);
    tip.style.left = left + "px";
    tip.style.top = top + "px";
  }

  function leftTip() {                    // the grace ended: the tooltip goes unless the pointer came back onto it
    if (overTip(pointerAt)) return;
    hideTip();
    const node = document.elementFromPoint && pointerAt && document.elementFromPoint(pointerAt.x, pointerAt.y);
    const owner = node && node.closest && node.closest("[data-tip]");
    if (owner && owner.isConnected) showTipOf(owner, false, true);
  }

  function hideTip() {
    clearTimeout(tipTimer);
    clearTimeout(leaveTimer);
    if (!tip.hidden) tipClosedAt = performance.now();
    tip.hidden = true;
    tipOwner = null;
    onTip = false;
  }

  // The mouse: a tooltip waits TIP_DELAY, or none when one was shown less than TIP_AGAIN ago (along a toolbar: at once,
  // without its fade). WCAG 1.4.13: the tooltip shown stays while the pointer is on it, and while the pointer crosses
  // what lies between its owner and it (TIP_GRACE: nothing with a tip, or the owner's group around it).
  document.addEventListener("pointerover", (event) => {
    if (event.pointerType !== "mouse") return;                      // a touch never shows a tooltip by hover
    clearTimeout(tipTimer);
    pointerAt = { x: event.clientX, y: event.clientY };
    if (overTip(pointerAt)) { clearTimeout(leaveTimer); onTip = true; return; }      // on the tooltip (by its box): it stays
    const node = event.target.closest && event.target.closest("[data-tip]");
    if (node && node === tipOwner) { clearTimeout(leaveTimer); return; }
    const shown = !tip.hidden;
    if (shown && (!node || node.contains(tipOwner))) {                // leaving towards the tooltip, maybe: a moment first
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(leftTip, TIP_GRACE);
      return;
    }
    if (!node) return;
    if (shown || performance.now() - tipClosedAt < TIP_AGAIN) { showTipOf(node, false, true); return; }
    tipTimer = setTimeout(() => showTipOf(node), TIP_DELAY);
  });
  document.addEventListener("pointerdown", (event) => {
    const node = event.target.closest && event.target.closest("[data-tap='tip']");
    if (event.pointerType !== "mouse") touchedAt = performance.now();
    const owned = !tip.hidden && tipOwner === node;
    hideTip();                                                      // any pointer down: the tooltip shown goes (it never stays
    if (event.pointerType !== "mouse" && node) {                    // after a touch, and never takes the press)
      endPress();
      tap = { node, x: event.clientX, y: event.clientY, owned };   // a measure's tap: its tip shown on release, or left hidden
      return;
    }
    tap = null;
    startPress(event);
  }, true);
  document.addEventListener("focusin", (event) => {                 // a field focused by a finger says nothing over the keyboard
    const node = event.target.closest && event.target.closest("[data-tip]");
    const keyboard = event.target.matches && event.target.matches(":focus-visible");   // the element focused, not its group
    if (node && keyboard && performance.now() - touchedAt > 800) showTipOf(node, true);
    else hideTip();
  });
  document.addEventListener("scroll", () => { hideTip(); endPress(); }, true);

  // ---------------------------------------------------------------- the keys of the window
  document.addEventListener("keydown", (event) => {                 // Escape with the clips open is theirs, wherever the focus is:
    if (event.key === "Escape" && page.help && page.help.open) {    // a field it was left in keeps what was typed (ClipCard)
      event.preventDefault();
      event.stopPropagation();
      hideTip();
      closeHelp(true);
    }
  }, true);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideTip();
    const method = page.nodes.helpButton;                         // the method's "How it works"
    if (event.key === "F1" && page.view && page.view.screen === "bench" && method && !method.hidden) {
      event.preventDefault();                                       // "How it works", as the window's F1 (not the browser's help)
      const field = document.activeElement;                         // a typed field keeps the focus: a number half typed is
      const typed = !!(field && field.matches &&                    // not committed (ClipCard: F1 in a QLineEdit)
                       field.matches("input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]), textarea"));
      toggleHelp(null, typed);
      return;
    }
    if (event.key === "Escape" && page.popover) { event.preventDefault(); closePopover(true); return; }   // before the sheet
    if (event.key === "Escape" && page.nodes.sheet && !page.nodes.sheet.hidden) { openSheet(false); page.nodes.info.focus(); return; }
    if (event.key === "Escape" && page.nodes.bench && page.nodes.bench.classList.contains("expanded")) { expandDock(false); return; }
    const typing = event.target.closest && event.target.closest("input, select, textarea");
    if (!page.view || typing) return;
    if (event.altKey && event.key === "Home") { event.preventDefault(); ask("home"); return; }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (page.view.screen === "bench" && /^[1-9]$/.test(event.key)) {
      const index = Number(event.key) - 1;
      const pill = page.view.bench.pills[index];
      if (pill && pill.state !== "locked" && pill.state !== "current") ask("step", { index });
    } else if (page.view.screen === "cover") {
      const cards = [...document.querySelectorAll(".panel-open")];
      if (/^[1-9]$/.test(event.key) && cards[Number(event.key) - 1]) cards[Number(event.key) - 1].click();
      const at = cards.indexOf(document.activeElement);
      if (at >= 0 && (event.key === "ArrowDown" || event.key === "ArrowRight")) { event.preventDefault(); cards[Math.min(at + 1, cards.length - 1)].focus(); }
      if (at >= 0 && (event.key === "ArrowUp" || event.key === "ArrowLeft")) { event.preventDefault(); cards[Math.max(at - 1, 0)].focus(); }
    }
  });

  // ---------------------------------------------------------------- errors
  // The page goes on: one plain sentence, and the technical text folded under "Details", as the loading screen's.
  function showError(details) {
    const toast = document.getElementById("toast");
    const close = el("button", { class: "quiet-button", type: "button", onclick: () => { toast.hidden = true; } }, text("web.error.close"));
    toast.replaceChildren(el("div", { class: "toast-line" }, el("strong", {}, text("web.error.title")), close),
                          el("details", { class: "details" }, el("summary", {}, text("web.error.details")), el("pre", {}, details)));
    toast.hidden = false;
    console.error(details);
  }

  // ---------------------------------------------------------------- the start
  {
    const kept = load();                                            // the address's language first, as boot does, then the one kept
    const asked = new URLSearchParams(location.search).get("lang");
    language = known(asked) ? asked : known(kept.language) ? kept.language : browserLanguage();
  }
  document.documentElement.lang = htmlLang(language);
  startEarly();
  startWorker();
  const data = (name) => fetch(name + "?v=" + BUILD).then((response) => {
    if (!response.ok) throw new Error(response.status + " " + response.statusText);
    return response.json();
  });
  Promise.all([data("texts.json"), data("cover.json").catch(() => null)]).then(([texts, held]) => {
    catalogs = texts;
    covers = held;
    start();
  }, (error) => failed("texts.json: " + String(error)));            // said with the page's own few texts
})();
