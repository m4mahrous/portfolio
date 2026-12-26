/* Mohamed Mahrous — portfolio
   Tabs, hash routing, and the hero light.
   No dependencies, no build step. */

(function () {
  "use strict";

  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduce = function () { return reduceQuery.matches; };

  /* ---------------- tabs ---------------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  var panels = tabs.map(function (t) {
    return document.getElementById(t.getAttribute("aria-controls"));
  });
  var names = tabs.map(function (t) { return t.getAttribute("data-tab"); });
  var tabbar = document.querySelector(".tabbar");
  var current = 0;
  var version = 0;

  var titles = { work: "Work", about: "About", contact: "Contact" };

  function setTabState(index) {
    tabs.forEach(function (t, i) {
      var on = i === index;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
  }

  function setHash(name, push) {
    var url = "#" + name;
    if (location.hash === url) return;
    try {
      if (push) history.pushState(null, "", url);
      else history.replaceState(null, "", url);
    } catch (e) {
      location.hash = name;
    }
  }

  function scrollToPanel(panel) {
    if (!panel) return;
    var bar = tabbar ? tabbar.getBoundingClientRect().height : 0;
    var top = panel.getBoundingClientRect().top + window.pageYOffset - bar - 12;
    if (window.pageYOffset > top + 4) {
      window.scrollTo({ top: Math.max(0, top), behavior: reduce() ? "auto" : "smooth" });
    }
  }

  function commit(index, opts) {
    var panel = panels[index];
    if (!panel) return;

    panels.forEach(function (p, i) {
      if (i !== index) {
        p.hidden = true;
        p.classList.remove("is-in", "is-out");
      }
    });

    panel.hidden = false;
    panel.classList.remove("is-out", "is-in");

    // the interaction layer listens for this to cascade the panel's contents in
    panel.dispatchEvent(new CustomEvent("panel:shown"));

    if (!opts.instant && !reduce()) {
      // restart the entrance animation
      void panel.offsetWidth;
      panel.classList.add("is-in");
    }

    var changed = current !== index;
    current = index;
    document.title = "Mohamed Mahrous — " + (titles[names[index]] || "Work");

    if (opts.hash !== false) setHash(names[index], opts.push);
    if (changed && !opts.instant) scrollToPanel(panel);
  }

  function show(index, opts) {
    opts = opts || {};
    var v = ++version;
    var outgoing = panels[current];
    setTabState(index);

    if (
      !opts.instant &&
      !reduce() &&
      outgoing &&
      outgoing !== panels[index] &&
      !outgoing.hidden
    ) {
      outgoing.classList.add("is-out");
      window.setTimeout(function () {
        if (v !== version) return;
        commit(index, opts);
      }, 95);
    } else {
      commit(index, opts);
    }
  }

  function indexFromHash() {
    var name = (location.hash || "").replace("#", "");
    var i = names.indexOf(name);
    return i;
  }

  if (tabs.length && tabbar) {
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
        event.preventDefault();
        if (i === current) {
          setHash(names[i], false);
          return;
        }
        show(i, { push: true });
      });
    });

    tabbar.addEventListener("keydown", function (event) {
      var next = current;
      if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      else return;
      event.preventDefault();
      show(next, { push: true });
      tabs[next].focus();
    });

    // in-page links that point at a tab (the brand mark, for example)
    document.addEventListener("click", function (event) {
      var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
      if (!link) return;
      var name = link.getAttribute("href").slice(1);
      var i = names.indexOf(name);
      if (i < 0 || link.getAttribute("role") === "tab") return;
      event.preventDefault();
      show(i, { push: true });
    });

    function onHashChange() {
      var i = indexFromHash();
      if (i >= 0 && i !== current) show(i, { hash: false });
    }
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onHashChange);

    var start = indexFromHash();
    setTabState(start < 0 ? 0 : start);
    current = 0;
    commit(start < 0 ? 0 : start, { instant: true, hash: false });
    if (start < 0) setHash(names[0], false);
  }

  /* ---------------- hero light and word lift ---------------- */
  var hero = document.querySelector(".hero");
  var words = hero ? Array.prototype.slice.call(hero.querySelectorAll(".display .word")) : [];

  if (hero && words.length) {
    var centres = [];
    var lift = words.map(function () { return 0; });
    var target = { x: 0, y: 0 };
    var pos = { x: 0, y: 0 };
    var inside = false;
    var frame = null;
    var RADIUS = 280;
    var MAX_LIFT = 10;

    // The pointer position is tracked in the hero's own coordinate space,
    // so the word centres have to be measured in that same space. Measuring
    // them in viewport coordinates put every centre off by the hero's offset
    // and the lift almost never fired.
    function measure() {
      var hr = hero.getBoundingClientRect();
      centres = words.map(function (word) {
        var r = word.getBoundingClientRect();
        return {
          x: r.left + r.width / 2 - hr.left,
          y: r.top + r.height / 2 - hr.top
        };
      });
    }

    function tick() {
      frame = null;
      var moving = false;

      pos.x += (target.x - pos.x) * 0.14;
      pos.y += (target.y - pos.y) * 0.14;
      if (Math.abs(target.x - pos.x) > 0.4 || Math.abs(target.y - pos.y) > 0.4) moving = true;

      hero.style.setProperty("--gx", pos.x.toFixed(1) + "px");
      hero.style.setProperty("--gy", pos.y.toFixed(1) + "px");

      for (var i = 0; i < words.length; i++) {
        var c = centres[i];
        var want = 0;
        if (inside && c) {
          var dx = pos.x - c.x;
          var dy = pos.y - c.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          want = Math.max(0, 1 - d / RADIUS);
          want = want * want;
        }
        lift[i] += (want - lift[i]) * 0.16;
        if (Math.abs(want - lift[i]) > 0.002) moving = true;
        words[i].style.transform =
          "translate3d(0," + (-MAX_LIFT * lift[i]).toFixed(2) + "px,0)";
      }

      if (moving || inside) frame = requestAnimationFrame(tick);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(tick);
    }

    // Only a real mouse or pen drives this. Touch, and reduced motion, never do.
    function fromPointer(event) {
      return !reduce() && (!event.pointerType || event.pointerType === "mouse" || event.pointerType === "pen");
    }

    hero.addEventListener("pointerenter", function (event) {
      if (!fromPointer(event)) return;
      var r = hero.getBoundingClientRect();
      measure();
      target.x = event.clientX - r.left;
      target.y = event.clientY - r.top;
      if (!inside) {
        pos.x = target.x;
        pos.y = target.y;
      }
      inside = true;
      hero.classList.add("is-live");
      schedule();
    });

    hero.addEventListener("pointermove", function (event) {
      if (!fromPointer(event)) return;
      var r = hero.getBoundingClientRect();
      target.x = event.clientX - r.left;
      target.y = event.clientY - r.top;
      if (!inside) {
        measure();
        pos.x = target.x;
        pos.y = target.y;
        inside = true;
        hero.classList.add("is-live");
      }
      schedule();
    });

    hero.addEventListener("pointerleave", function () {
      inside = false;
      hero.classList.remove("is-live");
      schedule();
    });

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(measure, 150);
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure);
    }
    measure();
  }
})();

/* ============================================================
   Interaction layer
   ------------------------------------------------------------
   The same vocabulary on every section of both pages:
   reveal, spotlight, lift, sweep, nudge, tilt, drift, count.
   Plain DOM, no dependencies. Everything below checks
   prefers-reduced-motion and does nothing when it is set.
   ============================================================ */

(function () {
  "use strict";

  var root = document.documentElement;
  var reduceQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fineQ = window.matchMedia("(hover: hover) and (pointer: fine)");

  function reduce() { return reduceQ.matches; }
  function fine() { return fineQ.matches; }

  /* ---------------------------------------------------------
     1. Reveal
     Every block that carries meaning enters the same way: it
     rises 18px and fades, once, in reading order. The tab
     panels get the same cascade when you switch to them.
     --------------------------------------------------------- */

  var REVEAL_SELECTOR = [
    ".hero .eyebrow", ".hero .display", ".hero .lede", ".hero .hero-meta",
    ".panel-head h2", ".panel-head .deck", ".panel-head .meta-row",
    ".note",
    ".case-num", ".case h3", ".case-desc", ".case .stack", ".case-link",
    ".case-media figure", ".flow",
    ".series-head .eyebrow", ".series-title", ".series-head .deck",
    ".series-cards > li", ".series-foot",
    ".portrait", ".about-copy", ".bg-list > li", ".tool-groups", ".contact-card",
    ".cs-head .eyebrow", ".cs-title", ".cs-head .lede", ".cs-head .meta-row",
    ".cs-stats", ".cs-sec", ".cs-flow", ".cs-back"
  ].join(",");

  var revealObserver = null;

  function reveal(el) {
    if (!el || el.classList.contains("is-shown")) return;
    el.classList.add("is-shown");
    var strip = function () {
      el.removeAttribute("data-reveal");
      el.style.removeProperty("--d");
    };
    var done = function (event) {
      if (event && event.target !== el) return;
      el.removeEventListener("transitionend", done);
      strip();
    };
    el.addEventListener("transitionend", done);
    window.setTimeout(strip, 1600);
  }

  function initReveal() {
    if (reduce()) return;
    root.classList.add("has-reveal");

    if ("IntersectionObserver" in window) {
      revealObserver = new IntersectionObserver(function (entries) {
        var batch = entries.filter(function (e) { return e.isIntersecting; });
        batch.sort(function (a, b) {
          return a.boundingClientRect.top - b.boundingClientRect.top;
        });
        batch.forEach(function (entry, i) {
          entry.target.style.setProperty("--d", Math.min(i * 60, 300) + "ms");
          reveal(entry.target);
          revealObserver.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    }

    var els = document.querySelectorAll(REVEAL_SELECTOR);
    Array.prototype.forEach.call(els, function (el) {
      if (el.closest("[data-no-reveal]")) return;
      el.setAttribute("data-reveal", "");
      if (revealObserver) revealObserver.observe(el);
    });
  }

  /* a panel was just shown: bring in whatever is on screen, in order */
  function revealIn(scope) {
    if (!scope || reduce()) return;
    var list = scope.querySelectorAll("[data-reveal]:not(.is-shown)");
    var vh = window.innerHeight;
    var n = 0;
    Array.prototype.forEach.call(list, function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) {
        el.style.setProperty("--d", Math.min(n * 60, 300) + "ms");
        reveal(el);
        n++;
      }
    });
  }

  document.addEventListener("panel:shown", function (event) {
    revealIn(event.target);
  });

  /* ---------------------------------------------------------
     2. Spotlight
     The hero's pointer light becomes a site-wide layer: any
     glass surface carries a soft light that follows the pointer.
     --------------------------------------------------------- */

  function initSpotlight() {
    if (!fine()) return;
    var spots = document.querySelectorAll(".spot");
    Array.prototype.forEach.call(spots, function (el) {
      el.addEventListener("pointermove", function (event) {
        if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") return;
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (event.clientX - r.left).toFixed(0) + "px");
        el.style.setProperty("--my", (event.clientY - r.top).toFixed(0) + "px");
      });
    });
  }

  /* ---------------------------------------------------------
     3. Tilt
     Screenshots lean a couple of degrees toward the pointer.
     Small enough to read as weight, not as a toy.
     --------------------------------------------------------- */

  function initTilt() {
    if (!fine() || reduce()) return;
    var shots = document.querySelectorAll(".shot");
    Array.prototype.forEach.call(shots, function (el) {
      var frame = null, rx = 0, ry = 0, tx = 0, ty = 0, held = false;

      function step() {
        frame = null;
        rx += (tx - rx) * 0.16;
        ry += (ty - ry) * 0.16;
        el.style.setProperty("--rx", rx.toFixed(2) + "deg");
        el.style.setProperty("--ry", ry.toFixed(2) + "deg");
        if (Math.abs(tx - rx) > 0.02 || Math.abs(ty - ry) > 0.02 || held) {
          frame = window.requestAnimationFrame(step);
        }
      }
      function kick() { if (!frame) frame = window.requestAnimationFrame(step); }

      el.addEventListener("pointermove", function (event) {
        if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") return;
        var r = el.getBoundingClientRect();
        var px = (event.clientX - r.left) / r.width - 0.5;
        var py = (event.clientY - r.top) / r.height - 0.5;
        tx = -py * 2.2;
        ty = px * 2.6;
        held = true;
        kick();
      });
      el.addEventListener("pointerleave", function () {
        held = false; tx = 0; ty = 0; kick();
      });
    });
  }

  /* ---------------------------------------------------------
     4. Tab indicator
     One underline that travels between the tabs, instead of
     three that blink on and off.
     --------------------------------------------------------- */

  function initTabIndicator() {
    var bar = document.querySelector(".tabbar");
    if (!bar) return;
    var tabs = Array.prototype.slice.call(bar.querySelectorAll('[role="tab"]'));
    if (tabs.length < 2) return;

    var ind = document.createElement("span");
    ind.className = "tab-ind";
    ind.setAttribute("aria-hidden", "true");
    bar.appendChild(ind);
    root.classList.add("has-ind");

    function move() {
      var active = bar.querySelector('[role="tab"][aria-selected="true"]') || tabs[0];
      if (!active) return;
      var br = bar.getBoundingClientRect();
      var tr = active.getBoundingClientRect();
      ind.style.width = tr.width + "px";
      ind.style.transform = "translate3d(" + (tr.left - br.left) + "px,0,0)";
      ind.style.opacity = "1";
    }

    move();
    window.requestAnimationFrame(move);

    if ("MutationObserver" in window) {
      var mo = new MutationObserver(move);
      tabs.forEach(function (t) {
        mo.observe(t, { attributes: true, attributeFilter: ["aria-selected"] });
      });
    }
    window.addEventListener("resize", move);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(move);
  }

  /* ---------------------------------------------------------
     5. Count
     Numbers that carry the argument count up to themselves the
     first time they are on screen. Ranges count on both ends.
     --------------------------------------------------------- */

  function initCount() {
    var figs = document.querySelectorAll("[data-to]");
    if (!figs.length) return;

    function run(el) {
      var a = parseFloat(el.getAttribute("data-to"));
      var bAttr = el.getAttribute("data-to-b");
      var b = bAttr === null ? null : parseFloat(bAttr);
      var write = function (x, y) {
        el.textContent = y === null ? String(x) : x + "\u2013" + y;
      };
      if (reduce() || !("requestAnimationFrame" in window)) {
        write(a, b);
        return;
      }
      var dur = 900, t0 = null;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur);
        var e = 1 - Math.pow(1 - p, 3);
        write(Math.round(a * e), b === null ? null : Math.round(b * e));
        if (p < 1) window.requestAnimationFrame(step);
        else write(a, b);
      }
      window.requestAnimationFrame(step);
    }

    if (!("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(figs, run);
      return;
    }
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        run(entry.target);
        co.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(figs, function (el) { co.observe(el); });
  }

  /* ---------------------------------------------------------
     6. Copy
     The email is one tap away instead of a text selection.
     --------------------------------------------------------- */

  function copyFallback(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function initCopy() {
    var btns = document.querySelectorAll("[data-copy]");
    Array.prototype.forEach.call(btns, function (btn) {
      var label = btn.querySelector(".copy-label");
      var live = btn.parentNode ? btn.parentNode.querySelector(".copy-live") : null;
      var rest = label ? label.textContent : "";
      var timer = null;

      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy") || "";
        var settle = function (ok) {
          btn.classList.toggle("is-copied", ok);
          if (label) label.textContent = ok ? "Copied" : "Select it instead";
          if (live) live.textContent = ok ? "Email address copied to the clipboard" : "Copy failed";
          window.clearTimeout(timer);
          timer = window.setTimeout(function () {
            btn.classList.remove("is-copied");
            if (label) label.textContent = rest;
            if (live) live.textContent = "";
          }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            function () { settle(true); },
            function () { settle(copyFallback(text)); }
          );
        } else {
          settle(copyFallback(text));
        }
      });
    });
  }

  /* ---------------------------------------------------------
     7. Scroll: reading progress, stuck header, drift, hero fade
     One loop, one rAF, nothing else on the scroll event.
     --------------------------------------------------------- */

  function initScroll() {
    var progress = document.querySelector(".read-progress");
    var wrap = document.querySelector(".tabbar-wrap");
    var heroInner = document.querySelector(".hero-inner");
    var drifters = Array.prototype.slice.call(
      document.querySelectorAll(".shot img, .portrait img")
    );
    var queued = false;

    function paint() {
      queued = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;

      if (progress) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        progress.style.transform = "scaleX(" + p.toFixed(4) + ")";
      }

      if (wrap) {
        wrap.classList.toggle("is-stuck", wrap.getBoundingClientRect().top <= 0.5);
      }

      if (reduce()) return;

      var vh = window.innerHeight;

      if (heroInner) {
        var hy = Math.min(1, Math.max(0, y / (vh * 0.75)));
        heroInner.style.opacity = (1 - hy * 0.6).toFixed(3);
        heroInner.style.transform = "translate3d(0," + (hy * 26).toFixed(1) + "px,0)";
      }

      for (var i = 0; i < drifters.length; i++) {
        var el = drifters[i];
        var r = el.getBoundingClientRect();
        if (r.bottom < -120 || r.top > vh + 120) continue;
        var off = (r.top + r.height / 2 - vh / 2) / vh;
        var py = Math.max(-6, Math.min(6, off * -14));
        el.style.setProperty("--py", py.toFixed(1));
      }
    }

    function onScroll() {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(paint);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    paint();
  }

  /* ---------------------------------------------------------
     boot
     --------------------------------------------------------- */

  initReveal();
  initTabIndicator();
  initSpotlight();
  initTilt();
  initCount();
  initCopy();
  initScroll();

  window.requestAnimationFrame(function () {
    revealIn(document);
  });

  if (reduceQ.addEventListener) {
    reduceQ.addEventListener("change", function () {
      // switching the OS setting mid-session: drop the layer, show everything
      if (reduceQ.matches) {
        Array.prototype.forEach.call(
          document.querySelectorAll("[data-reveal]"),
          function (el) { el.classList.add("is-shown"); el.removeAttribute("data-reveal"); }
        );
      }
    });
  }
})();
