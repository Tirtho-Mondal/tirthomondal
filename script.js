/* Tirtho Mondal — academic homepage
   1. Mobile "Menu" dropdown
   2. abstract / bibtex toggles on publications
   3. Highlight the current section in the nav while scrolling
   4. Draggable gallery strip (drag changes its direction)
   5. Footer year
   6. Email links (address is assembled here so it is not in the HTML)
   The page works fully without JavaScript; this only adds conveniences. */

(function () {
  "use strict";

  /* ---------- 1. Mobile menu ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.getElementById("nav-menu");

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    menu.hidden = !open;
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    // Close after choosing a section.
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });

    // Close on Escape.
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });

    // Close if the screen grows to desktop width.
    var wide = window.matchMedia("(min-width: 768px)");
    var onWide = function () {
      if (wide.matches) setMenu(false);
    };
    if (wide.addEventListener) wide.addEventListener("change", onWide);
    else if (wide.addListener) wide.addListener(onWide);
  }

  /* ---------- 2. abstract / bibtex toggles ---------- */
  document.querySelectorAll(".toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = document.getElementById(btn.dataset.target);
      if (!target) return;
      var open = target.hidden;

      // Only one extra (abstract or bibtex) open per publication.
      var pub = btn.closest(".pub");
      if (pub) {
        pub.querySelectorAll(".extra").forEach(function (el) {
          el.hidden = true;
        });
        pub.querySelectorAll(".toggle").forEach(function (b) {
          b.setAttribute("aria-expanded", "false");
        });
      }

      target.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  /* ---------- 3. Highlight the current section in the nav ---------- */
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll('.nav-links a[href^="#"], .nav-menu a[href^="#"]')
  );
  var sections = [];
  navLinks.forEach(function (a) {
    var sec = document.getElementById(a.getAttribute("href").slice(1));
    if (sec && sections.indexOf(sec) === -1) sections.push(sec);
  });

  function setActive(id) {
    navLinks.forEach(function (a) {
      var on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  var ticking = false;
  var lockUntil = 0; // after a click, keep the clicked link lit while the page scrolls there
  var lockTimer = null;

  function updateActive() {
    ticking = false;
    if (Date.now() < lockUntil) return;
    var current = "";
    // Switch as soon as a section reaches the upper third of the screen.
    var offset = Math.max(120, window.innerHeight * 0.35);
    sections.forEach(function (sec) {
      if (sec.getBoundingClientRect().top <= offset) current = sec.id;
    });
    // At the very bottom, the last (short) section wins.
    var doc = document.documentElement;
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2 && sections.length) {
      current = sections[sections.length - 1].id;
    }
    setActive(current);
  }

  if (sections.length) {
    // Clicking a nav link highlights it immediately.
    navLinks.forEach(function (a) {
      a.addEventListener("click", function () {
        setActive(a.getAttribute("href").slice(1));
        lockUntil = Date.now() + 1500;
      });
    });

    window.addEventListener("scroll", function () {
      // Release the click lock once scrolling has stopped.
      if (lockUntil) {
        clearTimeout(lockTimer);
        lockTimer = setTimeout(function () {
          lockUntil = 0;
        }, 120);
      }
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateActive);
      }
    }, { passive: true });
    window.addEventListener("resize", updateActive);
    updateActive();
  }

  /* ---------- 4. Draggable gallery strip ----------
     Takes over from the CSS animation. Drag left or right with the mouse
     (or a finger) and the strip keeps sliding that way after release. */
  var gallery = document.querySelector(".gallery");
  var track = gallery && gallery.querySelector(".gallery-track");
  if (track && window.requestAnimationFrame) {
    gallery.classList.add("is-draggable");

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var smallScreen = window.matchMedia("(max-width: 640px)");
    var offset = 0;        // px, kept within (-half, 0]
    var direction = -1;    // -1 = slides left, 1 = slides right
    var velocity = 0;      // px/s, current speed (eases toward cruise speed)
    var dragging = false;
    var dragMoved = false;
    var lastX = 0;
    var lastMoveTime = 0;
    var dragVelocity = 0;
    var lastFrame = 0;

    var half = function () {
      return track.scrollWidth / 2; // one full set of photos
    };
    var cruise = function () {
      // Same pace as the CSS fallback: one set every 35 s (28 s on phones).
      return reduceMotion.matches ? 0 : half() / (smallScreen.matches ? 28 : 35);
    };
    var wrap = function () {
      var h = half();
      if (!h) return;
      offset = offset % h;
      if (offset > 0) offset -= h;
    };
    var draw = function () {
      track.style.transform = "translateX(" + offset + "px)";
    };

    var frame = function (now) {
      var dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.1) : 0;
      lastFrame = now;
      if (!dragging) {
        var target = direction * cruise();
        // Ease from the release speed back to the cruise speed.
        velocity += (target - velocity) * Math.min(1, dt * 2.5);
        offset += velocity * dt;
        wrap();
        draw();
      }
      window.requestAnimationFrame(frame);
    };
    window.requestAnimationFrame(frame);

    gallery.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = true;
      dragMoved = false;
      lastX = e.clientX;
      lastMoveTime = e.timeStamp;
      dragVelocity = 0;
      gallery.classList.add("is-dragging");
    });

    gallery.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      if (!dx) return;
      if (!dragMoved && Math.abs(dx) > 3) {
        dragMoved = true;
        // Keep receiving moves even if the pointer leaves the strip.
        if (gallery.setPointerCapture) gallery.setPointerCapture(e.pointerId);
      }
      var dt = Math.max((e.timeStamp - lastMoveTime) / 1000, 0.001);
      dragVelocity = dx / dt;
      direction = dx < 0 ? -1 : 1;
      offset += dx;
      wrap();
      draw();
      lastX = e.clientX;
      lastMoveTime = e.timeStamp;
    });

    var endDrag = function (e) {
      if (!dragging) return;
      dragging = false;
      gallery.classList.remove("is-dragging");
      // A quick flick carries some momentum; a slow drag just resumes cruising.
      var still = e && e.timeStamp - lastMoveTime > 80;
      var max = 4000;
      velocity = still ? direction * cruise()
        : Math.max(-max, Math.min(max, dragVelocity));
      lastFrame = 0;
    };
    gallery.addEventListener("pointerup", endDrag);
    gallery.addEventListener("pointercancel", endDrag);
    gallery.addEventListener("lostpointercapture", endDrag);

    // A drag should not open the photo it started on; a plain click still does.
    gallery.addEventListener("click", function (e) {
      if (dragMoved) {
        e.preventDefault();
        dragMoved = false;
      }
    }, true);
    gallery.addEventListener("dragstart", function (e) {
      e.preventDefault();
    });
    window.addEventListener("resize", wrap);
  }

  /* ---------- 5. Footer year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- 6. Email links ---------- */
  document.querySelectorAll("a.js-email").forEach(function (a) {
    var addr = a.getAttribute("data-u") + "@" + a.getAttribute("data-d");
    var q = a.getAttribute("data-q");
    a.href = "mailto:" + addr + (q ? "?" + q : "");
    if (!q) a.textContent = addr;
  });
})();
