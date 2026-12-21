(function () {
  "use strict";

  var cfg = window.VATEL_CONFIG || {};
  var waNumber = String(cfg.whatsappNumber || "").replace(/\D/g, "");
  var formKey = String(cfg.web3formsKey || "").trim();
  var isLocal = location.protocol === "file:" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(s, root) { return (root || document).querySelector(s); }
  function $$(s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // Boot screen: a short "power on" before the page shows. Runs first so that nothing
  // further down can leave it stuck on screen (the CSS also clears it after 3 s).
  var boot = $("#boot"), bootLine = $("#bootLine");
  if (boot) {
    if (reduceMotion) { boot.classList.add("done"); }
    else {
      var msgs = ["Initialising diagnostics", "Checking joints 12/12", "Link up · Singapore"], mi = 0;
      var tick = setInterval(function () { mi++; if (mi < msgs.length) bootLine.textContent = msgs[mi]; }, 380);
      setTimeout(function () { clearInterval(tick); boot.classList.add("done"); }, 1200);
    }
  }

  if (isLocal && (!waNumber || !formKey)) $("#setupBanner").hidden = false;
  $("#year").textContent = new Date().getFullYear();

  // ---------------------------------------------------------------------------
  // WhatsApp links
  // ---------------------------------------------------------------------------
  $$(".js-whatsapp").forEach(function (a) {
    if (waNumber) {
      var t = a.getAttribute("data-wa-text") || "";
      a.href = "https://wa.me/" + waNumber + (t ? "?text=" + encodeURIComponent(t) : "");
      a.target = "_blank";
      a.rel = "noopener";
    } else {
      a.href = "#enquire";
    }
  });
  // WhatsApp buttons stay hidden until a business number is set in config.js.
  if (waNumber) {
    var shown = $("#waNumber"); shown.textContent = "+" + waNumber; shown.hidden = false;
    $$(".wa-line, .fab").forEach(function (el) { el.hidden = false; });
  }

  // ---------------------------------------------------------------------------
  // Scroll scenes
  // ---------------------------------------------------------------------------
  var bar = $(".bar"), progress = $("#progressBar");
  var hero = $("#hero"), heroTitle = $("#heroTitle"), heroArt = $("#heroArt"), heroFoot = $("#heroFoot");
  var story = $("#story"), meter = $("#storyMeter"), legParts = $$("#legArt .ex");
  var timeline = $("#timeline");
  var chapters = $$("[data-chapter]"), chName = $("#chName"), chBar = $("#chBar");
  var navLinks = $$(".nav a, .mobile-menu a");

  // Phone menu: opens under the header; closes on a link, a tap outside, Escape, or a wider screen.
  var menuBtn = $(".menu-btn"), mobileMenu = $("#mobileMenu");
  if (menuBtn && mobileMenu) {
    var setMenu = function (open) {
      document.body.classList.toggle("menu-open", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    var menuOpen = function () { return document.body.classList.contains("menu-open"); };
    menuBtn.addEventListener("click", function () { setMenu(!menuOpen()); });
    $$("a", mobileMenu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("click", function (ev) {
      if (menuOpen() && !ev.target.closest(".mobile-menu, .menu-btn")) setMenu(false);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && menuOpen()) { setMenu(false); menuBtn.focus(); }
    });
    window.addEventListener("resize", function () { if (menuOpen() && window.innerWidth > 900) setMenu(false); });
  }

  function sceneProgress(el) {
    var top = el.getBoundingClientRect().top;
    var span = el.offsetHeight - window.innerHeight;
    return span > 0 ? clamp(-top / span, 0, 1) : 0;
  }
  function jumpTo(el, p) {
    var top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * p, behavior: reduceMotion ? "auto" : "smooth" });
  }

  var storyStep = -1;
  function setStoryStep(step) {
    if (step === storyStep) return;
    storyStep = step;
    story.setAttribute("data-step", step);
    $$(".pane", story).forEach(function (p) { p.classList.toggle("on", +p.getAttribute("data-pane") === step); });
    $$("[data-tab]", story).forEach(function (t) { t.classList.toggle("on", +t.getAttribute("data-tab") === step); });
    legParts.forEach(function (g) { g.classList.toggle("on", +g.getAttribute("data-part") === step); });
  }
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight;
    var max = document.documentElement.scrollHeight - vh;
    bar.classList.toggle("scrolled", y > 8);
    progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";

    // 1. Hero: the title lifts away and the camera pushes into the rear leg.
    var hp = sceneProgress(hero);
    var e = ease(hp);
    heroTitle.style.opacity = clamp(1 - hp * 2.2, 0, 1);
    heroTitle.style.transform = "translateY(" + (-hp * 90) + "px)";
    heroFoot.style.opacity = clamp(1 - hp * 3, 0, 1);
    heroArt.style.transform = "translateY(" + (-e * 18) + "vh) scale(" + (1 + e * 1.9) + ")";
    heroArt.style.opacity = clamp(1.6 - hp * 1.6, 0, 1);

    // 2. Story: the leg comes apart, then each part is examined in turn.
    var sp = sceneProgress(story);
    var ex = ease(clamp(sp / 0.2, 0, 1));
    story.style.setProperty("--ex", ex.toFixed(3));
    legParts.forEach(function (g) {
      g.setAttribute("transform", "translate(" + (+g.getAttribute("data-dx") * ex).toFixed(1) + " " + (+g.getAttribute("data-dy") * ex).toFixed(1) + ")");
    });
    setStoryStep(sp < 0.22 ? 0 : Math.min(4, 1 + Math.floor((sp - 0.22) / 0.78 * 4)));
    meter.style.width = (sp * 100) + "%";

    // 5. Timeline: the line draws itself and each stage lights up as you pass it.
    var r = timeline.getBoundingClientRect();
    var tp = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.25), 0, 1);
    timeline.style.setProperty("--tl", tp.toFixed(3));
    $$("li", timeline).forEach(function (li, i, all) { li.classList.toggle("lit", tp >= i / all.length); });

    // Chapter readout and nav highlight.
    var cur = 0;
    chapters.forEach(function (c, i) { if (c.getBoundingClientRect().top <= vh * 0.45) cur = i; });
    var c = chapters[cur], cr = c.getBoundingClientRect();
    chName.textContent = c.getAttribute("data-chapter");
    chBar.style.height = (clamp((vh * 0.45 - cr.top) / cr.height, 0, 1) * 100) + "%";
    document.body.classList.toggle("on-dark", cur === chapters.length - 1 && cr.top < vh * 0.6);
    document.body.classList.toggle("hud-on", cur > 0);
    var id = c.id === "story" || c.id === "hero" ? "" : c.id;
    navLinks.forEach(function (l) { l.classList.toggle("active", l.getAttribute("href") === "#" + id); });
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener("resize", onScroll);

  // Story: tabs and the parts themselves jump to that step.
  function goStep(n) { jumpTo(story, 0.22 + (n - 0.5) / 4 * 0.78); }
  $$("[data-tab]", story).forEach(function (t) { t.addEventListener("click", function () { goStep(+t.getAttribute("data-tab")); }); });
  legParts.forEach(function (g) {
    var n = +g.getAttribute("data-part");
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.addEventListener("click", function () { goStep(n); });
    g.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); goStep(n); } });
  });
  // Hero: the robot's head follows the cursor.
  var head = $("#heroHead"), eye = $("#heroEye");
  if (head && !reduceMotion) {
    window.addEventListener("pointermove", function (ev) {
      var b = heroArt.getBoundingClientRect();
      if (b.bottom < 0) return;
      var hx = b.left + b.width * 0.78, hy = b.top + b.height * 0.3;
      var dx = clamp((ev.clientX - hx) / (window.innerWidth * 0.5), -1, 1);
      var dy = clamp((ev.clientY - hy) / (window.innerHeight * 0.5), -1, 1);
      head.setAttribute("transform", "rotate(" + (dy * 9 - dx * 3).toFixed(2) + " 830 263)");
      eye.setAttribute("cx", (902 + dx * 5).toFixed(1));
      eye.setAttribute("cy", (263 + dy * 4).toFixed(1));
    }, { passive: true });
  }

  // Hero scanner: a beam sweeps from head to tail, shows the robot's insides as it
  // passes, pings each healthy joint, then locks onto the broken cable in the rear leg.
  var beam = $("#beam"), band = $("#xrBand"), pings = $$(".ping", heroArt);
  if (beam && reduceMotion) { heroArt.classList.add("found"); }
  else if (beam) {
    var X0 = 1000, X1 = 360, SWEEP = 2800, PERIOD = 7500, FADE = 350;
    var tStart = performance.now() + 3000, lastX = X0 + 1, found = false;
    var sweepEase = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var frame = function (now) {
      requestAnimationFrame(frame);
      var t = now - tStart;
      if (t < 0 || heroArt.style.opacity === "0") return;
      var c = t % PERIOD, p = Math.min(c / SWEEP, 1);
      var x = X0 + (X1 - X0) * sweepEase(p);
      var vis = c < SWEEP ? Math.min(1, c / 200) : Math.max(0, 1 - (c - SWEEP) / FADE);
      beam.style.opacity = vis;
      band.style.opacity = vis;
      beam.setAttribute("transform", "translate(" + x.toFixed(1) + " 0)");
      band.setAttribute("x", x.toFixed(1));
      pings.forEach(function (pg) {
        var px = +pg.getAttribute("data-x");
        if (lastX > px && x <= px) { pg.classList.remove("go"); void pg.getBoundingClientRect(); pg.classList.add("go"); }
      });
      if (!found && x <= 481) { found = true; heroArt.classList.add("found"); }
      lastX = c < SWEEP ? x : X0 + 1;
    };
    requestAnimationFrame(frame);
  }

  // Targeting reticle that follows the pointer and reads out its position.
  var ret = $("#reticle"), retXY = $("#reticleXY");
  if (ret && !reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var rx = 0, ry = 0, tx = 0, ty = 0, rafR = 0;
    var pad4 = function (n) { return ("0000" + Math.round(n)).slice(-4); };
    var moveR = function () {
      rx += (tx - rx) * 0.28; ry += (ty - ry) * 0.28;
      ret.style.transform = "translate(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px)";
      rafR = (Math.abs(tx - rx) > 0.3 || Math.abs(ty - ry) > 0.3) ? requestAnimationFrame(moveR) : 0;
    };
    window.addEventListener("pointermove", function (ev) {
      tx = ev.clientX; ty = ev.clientY;
      ret.classList.add("on");
      retXY.textContent = "X " + pad4(ev.clientX) + " · Y " + pad4(ev.clientY + window.scrollY);
      var hot = ev.target.closest && ev.target.closest("a, button, summary, label, input, select, textarea, .ex, [role=radio]");
      ret.classList.toggle("hot", !!hot);
      if (!rafR) rafR = requestAnimationFrame(moveR);
    }, { passive: true });
    document.addEventListener("pointerleave", function () { ret.classList.remove("on"); });
  }

  // Fade sections in as they arrive.
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); ro.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  // Repair footage: play silently while on screen, pause when scrolled away.
  // Without JS, or with reduced motion, the video keeps its controls and waits for a tap.
  $$(".bench-video").forEach(function (v) {
    if (reduceMotion || !("IntersectionObserver" in window)) { return; }
    v.removeAttribute("controls");
    v.muted = true;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          if (v.preload === "none") { v.preload = "auto"; }
          var p = v.play();
          if (p && p.catch) { p.catch(function () { v.setAttribute("controls", ""); }); }
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.4 }).observe(v);
  });

  // ---------------------------------------------------------------------------
  // Symptom checker
  // ---------------------------------------------------------------------------
  var SYMPTOMS = [
    { t: "Won't power on", c: ["Battery pack or charger", "Power distribution board", "A protection that tripped after a fall or short"], w: "Remote check first, then workshop", f: "Try a fully charged battery and note any lights or beeps." },
    { t: "Limps, wobbles or falls", c: ["Joint calibration drift", "A worn or pinched cable in a leg", "A weak joint motor or encoder"], w: "Often remote; workshop if it's hardware", f: "Film it walking for ten seconds and send us the video." },
    { t: "Joint or motor error code", c: ["Motor overheating or a driver fault", "A loose connector", "An encoder fault"], w: "Workshop", f: "Note the exact error code and which joint it names." },
    { t: "Won't connect, app or SDK issues", c: ["Firmware and app versions don't match", "Network or IP settings", "Controller pairing"], w: "Usually remote", f: "Tell us your firmware version and how you connect (app, SDK or ROS 2)." },
    { t: "Battery drains fast", c: ["Ageing cells", "A battery management (BMS) fault", "A joint drawing too much current"], w: "Workshop", f: "Note how long a full charge lasts now compared with when it was new." },
    { t: "Cracked shell or broken bracket", c: ["Damage from a fall", "Fatigue at a mounting point"], w: "Workshop, often with 3D-printed parts", f: "Send photos of the damage from a few angles." },
    { t: "Hand or gripper not responding", c: ["A finger actuator or tendon", "A cable or connector at the wrist", "Driver or firmware"], w: "Workshop or remote", f: "Tell us which fingers are affected and film the hand opening and closing." }
  ];
  var symList = $("#symList"), symIdx = 0;
  SYMPTOMS.forEach(function (s, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "sym";
    b.setAttribute("role", "radio");
    b.textContent = s.t;
    b.addEventListener("click", function () { showSymptom(i); });
    b.addEventListener("keydown", function (ev) {
      var k = ev.key === "ArrowDown" || ev.key === "ArrowRight" ? 1 : ev.key === "ArrowUp" || ev.key === "ArrowLeft" ? -1 : 0;
      if (k) { ev.preventDefault(); var n = (i + k + SYMPTOMS.length) % SYMPTOMS.length; showSymptom(n); symList.children[n].focus(); }
    });
    symList.appendChild(b);
  });
  function showSymptom(i) {
    symIdx = i;
    var s = SYMPTOMS[i], res = $("#symResult");
    Array.prototype.forEach.call(symList.children, function (b, n) {
      b.setAttribute("aria-checked", n === i ? "true" : "false");
      b.tabIndex = n === i ? 0 : -1;
    });
    res.classList.remove("swap"); void res.offsetWidth; res.classList.add("swap");
    $("#symTitle").textContent = s.t;
    $("#symCauses").innerHTML = s.c.map(function (x) { return "<li>" + x + "</li>"; }).join("");
  }
  showSymptom(0);

  // ---------------------------------------------------------------------------
  // Enquiry form
  // ---------------------------------------------------------------------------
  var form = $("#enquiryForm"), status = $("#formStatus"), btn = $("#submitBtn");
  var robotInput = $("#f-robot"), msg = $("#f-msg");

  var ref;
  function newRef() {
    var d = new Date();
    ref = "VR-" + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") +
      String(d.getDate()).padStart(2, "0") + "-" + Math.random().toString(36).slice(2, 5).toUpperCase();
    $("#jobRef").textContent = ref;
  }
  newRef();

  function helpType() { var c = $('input[name="help_type"]:checked', form); return c ? c.value : ""; }
  function chooseHelp(value) { var r = $('input[name="help_type"][value="' + value + '"]', form); if (r) r.checked = true; }
  $$("[data-help]").forEach(function (a) { a.addEventListener("click", function () { chooseHelp(a.getAttribute("data-help")); }); });
  $("#symSend").addEventListener("click", function () {
    chooseHelp("Repair");
    var line = "Symptom: " + SYMPTOMS[symIdx].t + ".";
    if (msg.value.indexOf(line) === -1) msg.value = line + (msg.value ? "\n" + msg.value : "\n");
    $("#enquire").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    setTimeout(function () { robotInput.focus({ preventScroll: true }); }, reduceMotion ? 0 : 700);
  });

  function setStatus(text, kind) { status.textContent = text; status.className = "form-status" + (kind ? " " + kind : ""); }
  function clearErrors() {
    $$(".invalid", form).forEach(function (el) { el.classList.remove("invalid"); });
    $$(".field-error", form).forEach(function (el) { el.remove(); });
    $$("[aria-invalid]", form).forEach(function (el) { el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby"); });
  }
  function markInvalid(input, text) {
    var holder = input.type === "checkbox" ? input.closest(".consent") : input.closest(".field");
    holder.classList.add("invalid");
    if (input.type !== "checkbox") {
      var err = document.createElement("span");
      err.className = "field-error";
      err.id = input.id + "-err";
      err.textContent = text;
      holder.appendChild(err);
      input.setAttribute("aria-describedby", err.id);
    }
    input.setAttribute("aria-invalid", "true");
  }
  function validate() {
    clearErrors();
    var firstBad = null;
    $$("[required]", form).forEach(function (input) {
      var ok = input.type === "checkbox" ? input.checked : input.value.trim() !== "";
      var text = "Please fill this in.";
      if (ok && input.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) { ok = false; text = "Please enter a valid email address."; }
      if (!ok) { markInvalid(input, text); if (!firstBad) firstBad = input; }
    });
    if (firstBad) {
      firstBad.focus();
      setStatus(firstBad.type === "checkbox" ? "Please agree to the privacy notice so we can reply." : "Please check the highlighted fields.", "err");
      return false;
    }
    return true;
  }
  form.addEventListener("input", function (ev) {
    var holder = ev.target.closest(".invalid");
    if (holder) {
      holder.classList.remove("invalid");
      var err = $(".field-error", holder);
      if (err) err.remove();
      ev.target.removeAttribute("aria-invalid");
    }
  });
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (form.botcheck.checked) return;
    if (!validate()) return;
    if (!formKey) {
      setStatus(waNumber ? "The form isn't connected yet. Please message us on WhatsApp for now." : "The form isn't connected yet. Please try again later.", "err");
      return;
    }
    var payload = { access_key: formKey, subject: (cfg.emailSubject || "New enquiry") + " [" + ref + "] " + helpType(), from_name: "VATEL Robotics website", job_ref: ref, botcheck: false };
    new FormData(form).forEach(function (v, k) { if (k !== "botcheck") payload[k] = v; });
    payload.replyto = payload.email;
    btn.disabled = true;
    setStatus("Sending…", "");
    fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); })
      .then(function (res) {
        if (res.ok && res.body && res.body.success) {
          var sentRef = ref;
          form.reset(); newRef();
          setStatus("Sent. Your reference is " + sentRef + ". We'll reply within 2–3 working days.", "ok");
        } else { throw new Error((res.body && res.body.message) || "Send failed"); }
      })
      .catch(function () {
        setStatus(waNumber ? "Sorry, that didn't send. Please try again, or message us on WhatsApp." : "Sorry, that didn't send. Please try again in a moment.", "err");
      })
      .then(function () { btn.disabled = false; });
  });

  onScroll();
})();
