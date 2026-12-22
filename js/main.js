/* Doc Allen Dental Clinic – site behaviour (no dependencies) */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var CLINIC = {
    sms: "+639173899734",
    email: "munchkin_022701@yahoo.com",
    facebook: "https://www.facebook.com/p/Doc-Allen-Dental-Clinic-100064234380478/"
  };

  /* Header shadow + mobile menu */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  function onScroll() { header.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function closeMenu() {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.querySelector(".sr-only").textContent = "Open menu";
  }
  toggle.addEventListener("click", function () {
    var open = !nav.classList.contains("open");
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector(".sr-only").textContent = open ? "Close menu" : "Open menu";
    if (open) { var first = nav.querySelector("a"); if (first) first.focus(); }
  });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("open")) { closeMenu(); toggle.focus(); }
  });
  document.addEventListener("click", function (e) {
    if (nav.classList.contains("open") && !e.target.closest(".site-header")) closeMenu();
  });

  /* Active nav link */
  var links = Array.prototype.slice.call(document.querySelectorAll(".site-nav ul a"));
  var sections = links.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) {
          var on = a.getAttribute("href") === "#" + en.target.id;
          a.classList.toggle("active", on);
          if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { spy.observe(s); });

    /* Reveal on scroll */
    var rev = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); rev.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    document.querySelectorAll(".reveal").forEach(function (el) { rev.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* Service links pre-select the treatment in the form */
  var serviceSelect = document.getElementById("f-service");
  document.querySelectorAll("[data-service]").forEach(function (a) {
    a.addEventListener("click", function () {
      var v = a.getAttribute("data-service");
      Array.prototype.forEach.call(serviceSelect.options, function (o) { if (o.text === v) serviceSelect.value = o.value; });
      setTimeout(function () { document.getElementById("f-name").focus({ preventScroll: true }); }, 500);
    });
  });

  /* Appointment form */
  var form = document.getElementById("book-form");
  var status = document.getElementById("form-status");
  var dateInput = document.getElementById("f-date");
  var today = new Date();
  var iso = function (d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  dateInput.min = iso(today);

  var via = "sms";
  form.querySelectorAll("[data-via]").forEach(function (b) {
    b.addEventListener("click", function () { via = b.getAttribute("data-via"); });
  });

  function setError(id, msg) {
    var input = document.getElementById("f-" + id);
    var err = document.getElementById("e-" + id);
    err.textContent = msg || "";
    input.classList.toggle("invalid", !!msg);
    if (msg) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    input.setAttribute("aria-describedby", "e-" + id);
    return !msg;
  }

  function validate() {
    var ok = true, firstBad = null;
    var name = form.name.value.trim();
    var phone = form.phone.value.replace(/[\s\-().]/g, "");
    var branch = form.branch.value;
    var date = form.date.value;

    if (!setError("name", name.length < 2 ? "Please enter your name." : "")) { ok = false; firstBad = firstBad || "f-name"; }
    var phoneOk = /^(\+?63|0)9\d{9}$/.test(phone);
    if (!setError("phone", phoneOk ? "" : "Please enter a valid PH mobile number, e.g. 0917 123 4567.")) { ok = false; firstBad = firstBad || "f-phone"; }
    if (!setError("branch", branch ? "" : "Please choose a branch.")) { ok = false; firstBad = firstBad || "f-branch"; }
    var dateMsg = "";
    if (date && date < iso(new Date())) dateMsg = "Please choose today or a later date.";
    if (!setError("date", dateMsg)) { ok = false; firstBad = firstBad || "f-date"; }

    if (firstBad) document.getElementById(firstBad).focus();
    return ok;
  }

  function buildMessage() {
    var d = form.date.value;
    var dateText = d ? new Date(d + "T00:00:00").toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) : "Any available date";
    var lines = [
      "Hello Doc Allen Dental Clinic! I'd like to request an appointment.",
      "Name: " + form.name.value.trim(),
      "Mobile: " + form.phone.value.trim(),
      "Branch: " + form.branch.value,
      "Preferred date: " + dateText,
      "Concern: " + form.service.value
    ];
    var msg = form.message.value.trim();
    if (msg) lines.push("Message: " + msg);
    return lines.join("\n");
  }

  function showStatus(text, kind) {
    status.textContent = text;
    status.className = "form-status " + (kind || "");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (e.submitter && e.submitter.dataset.via) via = e.submitter.dataset.via;
    if (!validate()) { showStatus("Please fix the highlighted fields.", "err"); return; }
    var text = buildMessage();

    if (via === "sms") {
      var sep = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? "&" : "?";
      window.location.href = "sms:" + CLINIC.sms + sep + "body=" + encodeURIComponent(text);
      showStatus("Your messaging app should open with the request filled in. Press send to deliver it to 0917 389 9734.", "ok");
    } else if (via === "email") {
      window.location.href = "mailto:" + CLINIC.email + "?subject=" + encodeURIComponent("Appointment request – " + form.name.value.trim()) + "&body=" + encodeURIComponent(text);
      showStatus("Your email app should open with the request filled in. Press send to deliver it to the clinic.", "ok");
    } else {
      var open = function () { window.open(CLINIC.facebook, "_blank", "noopener"); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () {
          showStatus("Your request has been copied. On the clinic’s Facebook page, tap Message and paste it.", "ok");
          open();
        }, function () {
          showStatus("The clinic’s Facebook page is opening. Tap Message and type your request there.", "ok");
          open();
        });
      } else {
        showStatus("The clinic’s Facebook page is opening. Tap Message and type your request there.", "ok");
        open();
      }
    }
  });

  ["name", "phone", "branch", "date"].forEach(function (id) {
    var el = document.getElementById("f-" + id);
    el.addEventListener("input", function () { if (el.classList.contains("invalid")) setError(id, ""); });
    el.addEventListener("change", function () { if (el.classList.contains("invalid")) setError(id, ""); });
  });

  /* Gallery lightbox */
  var items = Array.prototype.slice.call(document.querySelectorAll(".g-item"));
  var lb = document.getElementById("lightbox");
  var lbImg = lb.querySelector("img");
  var lbCap = lb.querySelector("figcaption");
  var current = 0, lastFocus = null;

  function show(i) {
    current = (i + items.length) % items.length;
    var img = items[current].querySelector("img");
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = img.alt + " (" + (current + 1) + " of " + items.length + ")";
  }
  function openLb(i) {
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    lb.querySelector(".lb-close").focus();
  }
  function closeLb() {
    lb.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  items.forEach(function (b, i) { b.addEventListener("click", function () { openLb(i); }); });
  lb.querySelector(".lb-close").addEventListener("click", closeLb);
  lb.querySelector(".lb-prev").addEventListener("click", function () { show(current - 1); });
  lb.querySelector(".lb-next").addEventListener("click", function () { show(current + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    else if (e.key === "ArrowRight") show(current + 1);
    else if (e.key === "ArrowLeft") show(current - 1);
    else if (e.key === "Tab") {
      var f = Array.prototype.slice.call(lb.querySelectorAll("button"));
      var idx = f.indexOf(document.activeElement);
      if (e.shiftKey && idx <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && idx === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  var tx = null;
  lb.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    tx = null;
  });

  /* Footer year */
  var y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());
})();
