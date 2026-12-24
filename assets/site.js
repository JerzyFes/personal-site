// Three interactions: the light/dark toggle and the two demos ("request -> task" on the home page,
// "follow one task" on the Exocortex page). This file holds no words: every label and announcement
// comes from the page (text or data-* attributes), so one script serves every language.
// Without JS both demos show in full, the questions as plain text. The career list uses <details> and needs no script.
(function () {
  var root = document.documentElement;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  var modeBtn = document.querySelector(".mode");
  if (modeBtn) {
    var syncMode = function () { modeBtn.setAttribute("aria-pressed", String(root.dataset.mode === "day")); };
    syncMode();
    modeBtn.addEventListener("click", function () {
      var mode = root.dataset.mode === "day" ? "night" : "day";
      root.dataset.mode = mode;
      root.dataset.theme = "umbra-" + root.dataset.variant + (mode === "day" ? "-day" : "");
      try { localStorage.setItem("mode", mode); } catch (e) {}
      syncMode();
    });
  }

  // The overview and the native role summaries control the same disclosures.
  each(document.querySelectorAll(".periods button"), function (button) {
    var role = document.getElementById(button.getAttribute("aria-controls"));
    var sync = function () { button.setAttribute("aria-expanded", String(role.open)); };
    role.addEventListener("toggle", sync);
    sync();
    button.addEventListener("click", function () {
      role.open = !role.open;
      sync();
      role.querySelector("summary").focus();
    });
  });

  // Demo 1: each question fills one line of the task and settles one vague word.
  var sd = document.querySelector(".spec-demo");
  if (sd) {
    var signal = document.querySelector(".signal");
    var sdStatus = sd.querySelector(".status");
    var questions = sd.querySelectorAll(".questions > li");
    var lineFor = function (id) { return sd.querySelector('.line[data-line="' + id + '"]'); };
    var setAsked = function (li, on) {
      li.classList.toggle("asked", on);
      li.querySelector(".qbtn").setAttribute("aria-pressed", String(on));
      lineFor(li.dataset.q).classList.toggle("on", on);
      sd.querySelector('.vague[data-v="' + li.dataset.q + '"]').classList.toggle("ok", on);
    };
    var clearFresh = function () { each(sd.querySelectorAll(".line.fresh"), function (l) { l.classList.remove("fresh"); }); };
    var drawReady = function () { // returns true when the task has just become ready
      var count = sd.querySelectorAll(".questions > li.asked").length;
      var all = count === questions.length;
      signal.setAttribute("aria-valuenow", String(count));
      each(signal.querySelectorAll("[data-part]"), function (part) {
        part.classList.toggle("known", lineFor(part.dataset.part).classList.contains("on"));
      });
      var was = sd.classList.contains("done");
      sd.classList.toggle("done", all);
      return all && !was;
    };
    var toButton = function (li) { // a button that does nothing is worse than text, so it exists only with JS
      var text = li.querySelector(".qbtn"), btn = document.createElement("button");
      btn.className = "qbtn";
      btn.type = "button";
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-controls", "line-" + li.dataset.q);
      btn.dataset.say = text.dataset.say;
      btn.dataset.unsay = text.dataset.unsay;
      while (text.firstChild) btn.appendChild(text.firstChild);
      text.parentNode.replaceChild(btn, text);
      return btn;
    };
    each(questions, function (li) {
      var btn = toButton(li);
      btn.addEventListener("click", function () {
        var on = !li.classList.contains("asked");
        setAsked(li, on);
        clearFresh();
        if (on) lineFor(li.dataset.q).classList.add("fresh");
        var ready = drawReady();
        sdStatus.textContent = on ? btn.dataset.say + (ready ? " " + sd.dataset.sayReady : "") : btn.dataset.unsay;
      });
    });
    // The first question starts open, so a reader who clicks nothing still sees a real answer and its line.
    setAsked(questions[0], true);
    drawReady();
    sd.querySelector("[data-act=reset]").addEventListener("click", function () {
      each(questions, function (li) { setAsked(li, li === questions[0]); });
      clearFresh();
      drawReady();
      sdStatus.textContent = sd.dataset.sayReset;
    });
  }

  // Demo 2: one task, step by step, in the scenario the reader picks. Outcome: proceed, ask or stop.
  var pk = document.querySelector(".packet");
  if (pk) {
    var steps = pk.querySelectorAll(".flow > li"), at = -1;
    var scenarios = pk.querySelectorAll("button[data-scn]"), scn = scenarios[0];
    var go = pk.querySelector("[data-act=next]"), reset = pk.querySelector("[data-act=reset]");
    var pkStatus = pk.querySelector(".status");
    var stateLabel = { done: pk.dataset.stateDone, here: pk.dataset.stateHere, end: pk.dataset.stateEnd, later: pk.dataset.stateLater };
    var fill = function (tpl, n, title) {
      return tpl.replace("%{n}", n).replace("%{total}", steps.length).replace("%{title}", title);
    };
    var drawFlow = function (announce) {
      var key = scn.dataset.scn, last = +scn.dataset.stop, finished = at >= last;
      each(steps, function (li, i) {
        var state = at < 0 ? "" : i < at ? "done" : i === at ? (finished ? "end" : "here") : "later";
        li.className = state + (state === "end" ? " " + scn.dataset.mark : "");
        li.querySelector(".state").textContent = state ? stateLabel[state] : "";
        each(li.querySelectorAll(".say"), function (s) { s.classList.toggle("on", s.dataset.scn === key); });
      });
      var outcome = null;
      each(pk.querySelectorAll(".outcome"), function (o) {
        var on = finished && o.dataset.scn === key;
        o.classList.toggle("on", on);
        if (on) outcome = o;
      });
      go.textContent = at < 0 ? pk.dataset.send : pk.dataset.next;
      if (finished && document.activeElement === go) reset.focus();
      go.hidden = finished;
      if (!announce || at < 0) return;
      var text = fill(pk.dataset.sayStep, at + 1, steps[at].querySelector("b").textContent);
      var say = steps[at].querySelector('.say[data-scn="' + key + '"] .body');
      if (say) text += " " + say.textContent;
      if (outcome) text += " " + outcome.querySelector(".body").textContent;
      pkStatus.textContent = text;
    };
    go.addEventListener("click", function () { at++; drawFlow(true); });
    reset.addEventListener("click", function () { at = -1; pkStatus.textContent = pk.dataset.sayReset; drawFlow(false); go.focus(); });
    each(scenarios, function (b) {
      b.addEventListener("click", function () {
        scn = b; at = -1;
        each(scenarios, function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        pkStatus.textContent = pk.dataset.sayScenario.replace("%{label}", b.textContent);
        drawFlow(false);
      });
    });
    drawFlow(false);
  }
})();
