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
    var MAX_LIFT = 8;

    function measure() {
      centres = words.map(function (word) {
        var r = word.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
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
