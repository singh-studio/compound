/*
 * Page behaviour: brand text, menu, scroll fade-ins, the planner and the enquiry form.
 * Settings come from js/config.js. You should not need to edit this file.
 */
(function () {
  "use strict";
  var cfg = window.TEMPLATE_CONFIG;
  var Core = window.PlannerCore;
  if (!cfg || !Core) return;

  var planner = cfg.planner || { items: [], terms: [] };
  var money = function (cents) { return Core.formatMoney(cents, cfg.locale, cfg.currency); };

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "class") node.className = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { node.appendChild(c); });
    return node;
  }
  function $(sel) { return document.querySelector(sel); }

  /* ---------- brand text and sample prices ---------- */
  document.querySelectorAll("[data-brand]").forEach(function (n) {
    var v = cfg.brand && cfg.brand[n.getAttribute("data-brand")];
    if (v) n.textContent = v;
  });
  if (cfg.brand && cfg.brand.name) {
    document.title = cfg.brand.name + (cfg.brand.tagline ? ": " + cfg.brand.tagline : "");
    var markLink = $(".mark");
    if (markLink) markLink.setAttribute("aria-label", cfg.brand.name + ", back to top");
  }
  var byId = {};
  planner.items.forEach(function (i) { byId[i.id] = i; });
  document.querySelectorAll("[data-price]").forEach(function (n) {
    var item = byId[n.getAttribute("data-price")];
    if (item) n.textContent = money(Core.toCents(item.price));
  });

  /* ---------- menu (small screens) ---------- */
  var menuBtn = $(".menu-btn");
  var nav = $("#site-nav");
  function setMenu(open) {
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    nav.classList.toggle("open", open);
    menuBtn.querySelector(".menu-label").textContent = open ? "Close" : "Menu";
  }
  menuBtn.addEventListener("click", function () { setMenu(menuBtn.getAttribute("aria-expanded") !== "true"); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") { setMenu(false); menuBtn.focus(); }
  });

  /* ---------- scroll fade-in (content is visible unless this works) ---------- */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduce) {
    document.documentElement.classList.add("js-motion");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".rv").forEach(function (n) { io.observe(n); });
  }

  /* ---------- planner ---------- */
  var state = { selected: {}, qty: {}, termIndex: 0 };
  var d = planner.defaults || {};
  (d.selected || []).forEach(function (id) { state.selected[id] = true; });
  Object.keys(d.qty || {}).forEach(function (id) { state.qty[id] = d.qty[id]; });
  state.termIndex = Number.isInteger(d.termIndex) ? d.termIndex : 0;

  var plannerBox = $("#planner");
  var controls = {};

  function buildPlanner() {
    var list = $("#planner-list");
    planner.items.forEach(function (item) {
      var id = "pl-" + item.id;
      var card = el("div", { "class": "item item-" + item.type, "data-item": item.id });
      var priceText = money(Core.toCents(item.price)) + (item.billing === "once" ? " one-off" : " per week" + (item.type === "quantity" ? " each" : ""));
      var note = el("span", { "class": "item-note", id: id + "-note", text: item.note || "" });
      var price = el("span", { "class": "item-price", text: priceText });
      var flag = el("span", { "class": "item-flag", id: id + "-flag" });
      if (item.type === "quantity") {
        var input = el("input", { type: "number", id: id, inputmode: "numeric", min: item.min || 0, max: item.max || 10, step: 1, value: Core.clampQty(item, state.qty[item.id]), "aria-describedby": id + "-note" });
        var label = el("label", { "class": "item-name", "for": id, text: item.name });
        var minus = el("button", { type: "button", "class": "step", "aria-label": "One fewer " + item.name.toLowerCase(), text: "\u2212" });
        var plus = el("button", { type: "button", "class": "step", "aria-label": "One more " + item.name.toLowerCase(), text: "+" });
        var set = function (v) { state.qty[item.id] = Core.clampQty(item, v); input.value = state.qty[item.id]; update(); };
        minus.addEventListener("click", function () { set(Number(input.value) - 1); });
        plus.addEventListener("click", function () { set(Number(input.value) + 1); });
        input.addEventListener("input", function () { if (input.value !== "") set(input.value); });
        input.addEventListener("blur", function () { set(input.value === "" ? 0 : input.value); });
        card.appendChild(label);
        card.appendChild(el("div", { "class": "qty" }, [minus, input, plus]));
        card.appendChild(note);
        card.appendChild(price);
        controls[item.id] = { card: card, input: input };
      } else {
        var cb = el("input", { type: "checkbox", id: id, "aria-describedby": id + "-note " + id + "-flag" });
        cb.checked = !!state.selected[item.id];
        cb.addEventListener("change", function () { state.selected[item.id] = cb.checked; update(); });
        var lab = el("label", { "for": id, "class": "item-name" }, [el("span", { "class": "tick", "aria-hidden": "true" }), document.createTextNode(item.name)]);
        card.appendChild(cb);
        card.appendChild(lab);
        card.appendChild(price);
        card.appendChild(note);
        card.appendChild(flag);
        controls[item.id] = { card: card, input: cb, flag: flag };
      }
      list.appendChild(card);
    });

    var terms = $("#planner-terms");
    planner.terms.forEach(function (t, i) {
      var id = "term-" + i;
      var r = el("input", { type: "radio", name: "term", id: id, value: i });
      r.checked = i === state.termIndex;
      r.addEventListener("change", function () { if (r.checked) { state.termIndex = i; update(); } });
      var text = t.label || t.weeks + " weeks";
      var sub = t.discountPercent > 0 ? t.discountPercent + "% off weekly" : "Standard rate";
      terms.appendChild(el("div", { "class": "term" }, [
        r, el("label", { "for": id }, [el("span", { "class": "term-name", text: text }), el("span", { "class": "term-sub", text: sub })])
      ]));
    });
    plannerBox.hidden = false;
  }

  function planText(t) {
    var parts = t.lines.map(function (l) {
      var qty = l.count > 1 ? l.count + " x " : "";
      var cost = l.included ? "included" : money(l.costCents) + (l.billing === "once" ? " one-off" : " per week");
      return "- " + qty + l.name + " (" + cost + ")";
    });
    return "My plan (" + t.weeks + " weeks):\n" + (parts.join("\n") || "- nothing selected yet") +
      "\nOne-off: " + money(t.onceCents) + ". Each week: " + money(t.weeklyCents) + ". Over " + t.weeks + " weeks: " + money(t.termTotalCents) + ".";
  }

  var lastTotals = null;
  function update() {
    var t = Core.computeTotals(planner, state);
    lastTotals = t;
    // included items show as covered and cannot be toggled separately
    var covered = {};
    t.lines.forEach(function (l) { if (l.included) covered[l.id] = l.includedBy; });
    planner.items.forEach(function (item) {
      var c = controls[item.id];
      if (!c || item.type !== "toggle") return;
      var isCovered = Object.prototype.hasOwnProperty.call(covered, item.id);
      c.input.checked = isCovered || !!state.selected[item.id];
      c.input.disabled = isCovered;
      c.card.classList.toggle("on", c.input.checked);
      c.card.classList.toggle("covered", isCovered);
      c.flag.textContent = isCovered ? "Included with " + byId[covered[item.id]].name : "";
    });
    planner.items.forEach(function (item) {
      if (item.type === "quantity") controls[item.id].card.classList.toggle("on", Core.clampQty(item, state.qty[item.id]) > 0);
    });

    var ul = $("#summary-lines");
    ul.textContent = "";
    if (!t.lines.length) ul.appendChild(el("li", { "class": "empty", text: "Nothing selected yet." }));
    t.lines.forEach(function (l) {
      var left = (l.count > 1 ? l.count + " × " : "") + l.name;
      var right = l.included ? "Included" : money(l.costCents) + (l.billing === "once" ? "" : "/wk");
      ul.appendChild(el("li", {}, [el("span", { text: left }), el("span", { "class": "amt", text: right })]));
    });
    $("#t-once").textContent = money(t.onceCents);
    $("#t-week").textContent = money(t.weeklyCents);
    $("#t-term-label").textContent = "Over " + t.weeks + " weeks";
    $("#t-term").textContent = money(t.termTotalCents);
    $("#summary-save").textContent = t.savedCents > 0 ? "You save " + money(t.savedCents) + " with the " + t.weeks + "-week rate." : "";
    $("#plan-to-enquiry").disabled = !t.lines.length;
  }

  if (planner.items && planner.items.length) { buildPlanner(); update(); }

  $("#plan-to-enquiry").addEventListener("click", function () {
    if (!lastTotals) return;
    var msg = $("#f-msg");
    var base = msg.value.replace(/\n*My plan \([\s\S]*$/, "").trim();
    msg.value = (base ? base + "\n\n" : "") + planText(lastTotals);
    $("#enquire").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    msg.focus({ preventScroll: true });
  });

  /* ---------- enquiry form ---------- */
  var form = $("#enquiry-form");
  var status = $("#form-status");
  var enq = cfg.enquiry || { mode: "off" };
  var mode = enq.mode === "mailto" || enq.mode === "endpoint" ? enq.mode : "off";
  $("#form-mode-note").textContent = mode === "off"
    ? "Preview mode: this form does not send anything. Your buyer switches sending on in js/config.js."
    : "";

  function setError(input, errId, bad) {
    $(errId).hidden = !bad;
    input.setAttribute("aria-invalid", bad ? "true" : "false");
    if (bad) input.setAttribute("aria-describedby", errId.slice(1)); else input.removeAttribute("aria-describedby");
  }
  function validate() {
    var name = $("#f-name"), email = $("#f-email");
    var badName = !name.value.trim();
    var badEmail = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim());
    setError(name, "#e-name", badName);
    setError(email, "#e-email", badEmail);
    var first = badName ? name : badEmail ? email : null;
    if (first) first.focus();
    return !first;
  }
  function payload() {
    return {
      name: $("#f-name").value.trim(), email: $("#f-email").value.trim(),
      interest: $("#f-goal").value, message: $("#f-msg").value.trim()
    };
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    status.className = "form-status";
    if (!validate()) { status.textContent = "Please fix the highlighted fields."; status.classList.add("bad"); return; }
    if ($("#f-site").value) return; // spam trap filled: pretend success, send nothing
    var p = payload();
    if (mode === "off") {
      status.textContent = "Preview only: nothing was sent. Your details stayed in this browser window.";
      status.classList.add("ok");
    } else if (mode === "mailto" && enq.email) {
      var body = "Name: " + p.name + "\nEmail: " + p.email + "\nInterested in: " + p.interest + "\n\n" + p.message;
      window.location.href = "mailto:" + encodeURIComponent(enq.email) + "?subject=" + encodeURIComponent("Enquiry from " + p.name) + "&body=" + encodeURIComponent(body);
      status.textContent = "Opening your email app. Press send there to finish.";
      status.classList.add("ok");
    } else if (mode === "endpoint" && /^https:\/\//.test(enq.endpoint || "")) {
      status.textContent = "Sending…";
      fetch(enq.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) })
        .then(function (r) { if (!r.ok) throw new Error("bad status"); status.textContent = enq.successMessage || "Sent."; status.classList.add("ok"); form.reset(); })
        .catch(function () { status.textContent = "Sorry, that did not send. Please try again or email me directly."; status.classList.add("bad"); });
    } else {
      status.textContent = "Sending is switched on but not finished setting up (check enquiry settings in js/config.js). Nothing was sent.";
      status.classList.add("bad");
    }
  });
  ["#f-name", "#f-email"].forEach(function (s) {
    $(s).addEventListener("input", function () { if ($(s).getAttribute("aria-invalid") === "true") validate(); });
  });
})();
